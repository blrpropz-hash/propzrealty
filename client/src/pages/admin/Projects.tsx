import React, { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import AdminLayout from "@/components/admin/AdminLayout";
import ProjectTable from "@/components/admin/ProjectTable";
import {
  getAdminProjects,
  deleteProject,
  publishProject,
  rejectProject,
  draftProject,
  unpublishProject,
  cloneProject,
  bulkPublishProjects,
  bulkArchiveProjects,
  bulkDeleteProjects,
  bulkExportProjects,
  bulkImportProjects,
  Project,
} from "@/services/projectService";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { isAxiosError } from "axios";
import { Archive, Download, Plus, Search, Trash2, Upload, Rocket } from "lucide-react";

function apiErrMessage(err: unknown): string {
  if (isAxiosError(err)) {
    const d = err.response?.data as { message?: string } | undefined;
    if (d?.message) return d.message;
    return err.message || "Request failed";
  }
  return err instanceof Error ? err.message : "Something went wrong";
}

const ADMIN_PROJECTS_FETCH_LIMIT = 200;

const Projects: React.FC = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const importRef = useRef<HTMLInputElement>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [workflowStatus, setWorkflowStatus] = useState<"all" | "draft" | "approved" | "rejected">("all");
  const [searchInput, setSearchInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [projectToDelete, setProjectToDelete] = useState<string | null>(null);
  const [rejectTarget, setRejectTarget] = useState<string | null>(null);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [bulkBusy, setBulkBusy] = useState(false);

  useEffect(() => {
    const t = window.setTimeout(() => setSearchQuery(searchInput.trim()), 300);
    return () => window.clearTimeout(t);
  }, [searchInput]);

  const fetchProjects = useCallback(async () => {
    try {
      setIsLoading(true);
      const response = await getAdminProjects(
        1,
        ADMIN_PROJECTS_FETCH_LIMIT,
        searchQuery,
        workflowStatus === "all" ? "" : workflowStatus
      );
      setProjects(Array.isArray(response?.data) ? response.data : []);
      setSelectedIds([]);
    } catch (err) {
      toast({
        title: "Could not load projects",
        description: apiErrMessage(err),
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  }, [workflowStatus, searchQuery, toast]);

  useEffect(() => {
    void fetchProjects();
  }, [fetchProjects]);

  const runMutation = async (id: string, label: string, fn: () => Promise<unknown>) => {
    try {
      setBusyId(id);
      await fn();
      toast({ title: label });
      await fetchProjects();
    } catch (err) {
      toast({
        title: "Action failed",
        description: apiErrMessage(err),
        variant: "destructive",
      });
    } finally {
      setBusyId(null);
    }
  };

  const runBulk = async (label: string, fn: () => Promise<unknown>) => {
    if (!selectedIds.length) {
      toast({ title: "Select at least one project", variant: "destructive" });
      return;
    }
    try {
      setBulkBusy(true);
      await fn();
      toast({ title: label });
      await fetchProjects();
    } catch (err) {
      toast({ title: "Bulk action failed", description: apiErrMessage(err), variant: "destructive" });
    } finally {
      setBulkBusy(false);
    }
  };

  const handleEdit = (id: string) => {
    navigate(`/admin/edit-project/${id}`);
  };

  const handleDelete = async (id: string) => {
    try {
      setBusyId(id);
      await deleteProject(id);
      toast({ title: "Project deleted" });
      setProjects((prev) => prev.filter((p) => p._id !== id));
      setProjectToDelete(null);
    } catch (err) {
      toast({
        title: "Delete failed",
        description: apiErrMessage(err),
        variant: "destructive",
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleClone = (id: string) =>
    void runMutation(id, "Project cloned as draft", async () => {
      const cloned = await cloneProject(id);
      const newId = cloned?._id;
      if (newId) navigate(`/admin/edit-project/${newId}`);
    });

  const handleExport = async () => {
    try {
      setBulkBusy(true);
      const payload = await bulkExportProjects(selectedIds);
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `propz-projects-export-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      toast({ title: `Exported ${payload.count ?? payload.data?.length ?? 0} project(s)` });
    } catch (err) {
      toast({ title: "Export failed", description: apiErrMessage(err), variant: "destructive" });
    } finally {
      setBulkBusy(false);
    }
  };

  const handleImportFile = async (file: File) => {
    try {
      setBulkBusy(true);
      const text = await file.text();
      const parsed = JSON.parse(text) as { data?: Project[]; projects?: Project[] } | Project[];
      const rows = Array.isArray(parsed)
        ? parsed
        : Array.isArray(parsed.data)
          ? parsed.data
          : Array.isArray(parsed.projects)
            ? parsed.projects
            : [];
      if (!rows.length) throw new Error("JSON has no projects array");
      const result = await bulkImportProjects(rows);
      const created = result?.data?.createdCount ?? 0;
      toast({ title: `Imported ${created} project(s) as drafts` });
      await fetchProjects();
    } catch (err) {
      toast({ title: "Import failed", description: apiErrMessage(err), variant: "destructive" });
    } finally {
      setBulkBusy(false);
      if (importRef.current) importRef.current.value = "";
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6 max-w-[1600px]">
        <div className="flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Projects</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              CMS for listings — completeness score, homepage flags, clone, and bulk publish/archive/export.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative min-w-[220px] flex-1 sm:max-w-xs">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search project, builder, location…"
                className="h-10 pl-9"
                aria-label="Search projects"
              />
            </div>
            <select
              value={workflowStatus}
              onChange={(e) => setWorkflowStatus(e.target.value as typeof workflowStatus)}
              className="rounded-lg border border-input bg-background px-3 py-2 text-sm"
            >
              <option value="all">All reviews</option>
              <option value="draft">Draft</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
            </select>
            <Button asChild className="rounded-lg">
              <Link to="/admin/add-project">
                <Plus className="h-4 w-4 mr-2" />
                Add project
              </Link>
            </Button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-border/60 bg-card p-3">
          <span className="text-xs text-muted-foreground mr-1">{selectedIds.length} selected</span>
          <Button
            type="button"
            size="sm"
            variant="secondary"
            className="gap-1"
            disabled={bulkBusy || !selectedIds.length}
            onClick={() => void runBulk("Published selected", () => bulkPublishProjects(selectedIds))}
          >
            <Rocket className="h-3.5 w-3.5" /> Bulk publish
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="gap-1"
            disabled={bulkBusy || !selectedIds.length}
            onClick={() => void runBulk("Archived selected", () => bulkArchiveProjects(selectedIds))}
          >
            <Archive className="h-3.5 w-3.5" /> Bulk archive
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="gap-1"
            disabled={bulkBusy || !selectedIds.length}
            onClick={() => setBulkDeleteOpen(true)}
          >
            <Trash2 className="h-3.5 w-3.5" /> Bulk delete
          </Button>
          <Button type="button" size="sm" variant="outline" className="gap-1" disabled={bulkBusy} onClick={() => void handleExport()}>
            <Download className="h-3.5 w-3.5" /> Export JSON
          </Button>
          <input
            ref={importRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void handleImportFile(file);
            }}
          />
          <Button type="button" size="sm" variant="outline" className="gap-1" disabled={bulkBusy} onClick={() => importRef.current?.click()}>
            <Upload className="h-3.5 w-3.5" /> Import JSON
          </Button>
        </div>

        {isLoading ? (
          <div className="rounded-xl border bg-card p-12 text-center text-muted-foreground">Loading projects…</div>
        ) : (
          <ProjectTable
            projects={projects}
            selectedIds={selectedIds}
            onToggleSelect={(id) =>
              setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))
            }
            onToggleSelectAll={() => {
              const ids = projects.map((p) => p._id!).filter(Boolean);
              setSelectedIds((prev) => (prev.length === ids.length ? [] : ids));
            }}
            onEdit={handleEdit}
            onDelete={(id) => setProjectToDelete(id)}
            onClone={handleClone}
            onPublish={(id) => void runMutation(id, "Published — live on site", () => publishProject(id))}
            onUnpublish={(id) =>
              void runMutation(id, "Taken offline", () => unpublishProject(id))
            }
            onReject={(id) => setRejectTarget(id)}
            onDraft={(id) => void runMutation(id, "Moved to draft", () => draftProject(id))}
          />
        )}

        {busyId || bulkBusy ? (
          <p className="text-xs text-muted-foreground text-center" aria-live="polite">
            Updating…
          </p>
        ) : null}

        <AlertDialog open={!!projectToDelete} onOpenChange={(o) => !o && setProjectToDelete(null)}>
          <AlertDialogContent>
            <AlertDialogTitle>Delete project?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently removes the listing from the database. This cannot be undone.
            </AlertDialogDescription>
            <div className="flex justify-end gap-2 pt-2">
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                onClick={() => projectToDelete && void handleDelete(projectToDelete)}
              >
                Delete
              </AlertDialogAction>
            </div>
          </AlertDialogContent>
        </AlertDialog>

        <AlertDialog open={bulkDeleteOpen} onOpenChange={setBulkDeleteOpen}>
          <AlertDialogContent>
            <AlertDialogTitle>Delete {selectedIds.length} project(s)?</AlertDialogTitle>
            <AlertDialogDescription>Permanent deletion. This cannot be undone.</AlertDialogDescription>
            <div className="flex justify-end gap-2 pt-2">
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                onClick={() => {
                  setBulkDeleteOpen(false);
                  void runBulk("Deleted selected", () => bulkDeleteProjects(selectedIds));
                }}
              >
                Delete
              </AlertDialogAction>
            </div>
          </AlertDialogContent>
        </AlertDialog>

        <AlertDialog open={!!rejectTarget} onOpenChange={(o) => !o && setRejectTarget(null)}>
          <AlertDialogContent>
            <AlertDialogTitle>Reject this listing?</AlertDialogTitle>
            <AlertDialogDescription>
              It will be hidden from the public site and marked as rejected. You can publish again later to approve it.
            </AlertDialogDescription>
            <div className="flex justify-end gap-2 pt-2">
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                className="bg-orange-600 hover:bg-orange-600/90"
                onClick={() => {
                  const id = rejectTarget;
                  setRejectTarget(null);
                  if (id) void runMutation(id, "Listing rejected", () => rejectProject(id));
                }}
              >
                Reject
              </AlertDialogAction>
            </div>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </AdminLayout>
  );
};

export default Projects;
