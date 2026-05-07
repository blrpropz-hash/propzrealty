import React, { useCallback, useEffect, useState } from "react";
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
import { useToast } from "@/hooks/use-toast";
import { isAxiosError } from "axios";
import { Plus } from "lucide-react";

function apiErrMessage(err: unknown): string {
  if (isAxiosError(err)) {
    const d = err.response?.data as { message?: string } | undefined;
    if (d?.message) return d.message;
    return err.message || "Request failed";
  }
  return err instanceof Error ? err.message : "Something went wrong";
}

const ADMIN_PROJECTS_FETCH_LIMIT = 100;

const Projects: React.FC = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [projects, setProjects] = useState<Project[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [workflowStatus, setWorkflowStatus] = useState<"all" | "draft" | "approved" | "rejected">("all");
  const [projectToDelete, setProjectToDelete] = useState<string | null>(null);
  const [rejectTarget, setRejectTarget] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const fetchProjects = useCallback(async () => {
    try {
      setIsLoading(true);
      const response = await getAdminProjects(
        1,
        ADMIN_PROJECTS_FETCH_LIMIT,
        "",
        workflowStatus === "all" ? "" : workflowStatus
      );
      setProjects(Array.isArray(response?.data) ? response.data : []);
    } catch (err) {
      toast({
        title: "Could not load projects",
        description: apiErrMessage(err),
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  }, [workflowStatus, toast]);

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

  return (
    <AdminLayout>
      <div className="space-y-6 max-w-[1600px]">
        <div className="flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Projects</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Publish to the live site, take offline, draft, reject, edit, or delete. Tooltips explain each action.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <label className="text-sm text-muted-foreground sr-only">Filter by review</label>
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

        {isLoading ? (
          <div className="rounded-xl border bg-card p-12 text-center text-muted-foreground">Loading projects…</div>
        ) : (
          <ProjectTable
            projects={projects}
            onEdit={handleEdit}
            onDelete={(id) => setProjectToDelete(id)}
            onPublish={(id) => void runMutation(id, "Published — live on site", () => publishProject(id))}
            onUnpublish={(id) =>
              void runMutation(id, "Taken offline", () => unpublishProject(id))
            }
            onReject={(id) => setRejectTarget(id)}
            onDraft={(id) => void runMutation(id, "Moved to draft", () => draftProject(id))}
          />
        )}

        {busyId ? (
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
