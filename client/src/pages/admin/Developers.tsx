import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import AdminLayout from "@/components/admin/AdminLayout";
import { apiClient } from "@/lib/apiClient";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { isAxiosError } from "axios";
import { Building2, Pencil, Search } from "lucide-react";

type ProjectRef = {
  _id: string;
  name: string;
  slug?: string;
  approvalStatus?: string;
  isPublished?: boolean;
};

type DeveloperNameGroup = {
  name: string;
  projectCount: number;
  projects: ProjectRef[];
};

function apiErrMessage(err: unknown): string {
  if (isAxiosError(err)) {
    const d = err.response?.data as { message?: string } | undefined;
    if (d?.message) return d.message;
    return err.message || "Request failed";
  }
  return err instanceof Error ? err.message : "Something went wrong";
}

/**
 * Admin builder-name directory — group projects by developer string and
 * correct typos / alternate full names. No portal username/password.
 */
const AdminDevelopers: React.FC = () => {
  const { toast } = useToast();
  const [groups, setGroups] = useState<DeveloperNameGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchInput, setSearchInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [editingFrom, setEditingFrom] = useState<string | null>(null);
  const [editTo, setEditTo] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const t = window.setTimeout(() => setSearchQuery(searchInput.trim()), 250);
    return () => window.clearTimeout(t);
  }, [searchInput]);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      const res = await apiClient.get("/admin/developer-names", {
        params: searchQuery ? { search: searchQuery } : undefined,
      });
      setGroups(Array.isArray(res.data?.data) ? res.data.data : []);
    } catch (err) {
      toast({
        title: "Could not load builders",
        description: apiErrMessage(err),
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  }, [searchQuery, toast]);

  useEffect(() => {
    void load();
  }, [load]);

  const totalProjects = useMemo(
    () => groups.reduce((sum, g) => sum + (g.projectCount || 0), 0),
    [groups],
  );

  const startEdit = (name: string) => {
    setEditingFrom(name);
    setEditTo(name);
  };

  const cancelEdit = () => {
    setEditingFrom(null);
    setEditTo("");
  };

  const applyRename = async () => {
    if (!editingFrom) return;
    const to = editTo.trim();
    if (!to) {
      toast({ title: "Enter the corrected name", variant: "destructive" });
      return;
    }
    if (to === editingFrom) {
      cancelEdit();
      return;
    }
    const ok = window.confirm(
      `Rename "${editingFrom}" → "${to}" on all matching projects?\n\nThis updates the developer/builder name field only. It does not create any login.`,
    );
    if (!ok) return;

    try {
      setSaving(true);
      const res = await apiClient.post("/admin/developer-names/rename", {
        from: editingFrom,
        to,
      });
      toast({
        title: "Developer name updated",
        description:
          res.data?.message ||
          `Updated projects using "${editingFrom}" to "${to}".`,
      });
      cancelEdit();
      await load();
    } catch (err) {
      toast({
        title: "Rename failed",
        description: apiErrMessage(err),
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold">Builders</h1>
            <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
              Names used on projects (from docs/brochures). Search, group, and correct
              alternate spellings. No developer logins — portal access is not used.
            </p>
          </div>
          <p className="text-sm text-muted-foreground">
            {groups.length} name{groups.length === 1 ? "" : "s"} · {totalProjects} project
            {totalProjects === 1 ? "" : "s"}
          </p>
        </div>

        <div className="relative max-w-md">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search builder or project name…"
            className="h-10 pl-9"
            aria-label="Search builders"
          />
        </div>

        {loading ? (
          <div className="rounded-xl border bg-card p-10 text-center text-muted-foreground">
            Loading builders…
          </div>
        ) : groups.length === 0 ? (
          <div className="rounded-xl border bg-card p-10 text-center text-muted-foreground">
            No developer names found on projects.
          </div>
        ) : (
          <div className="space-y-3">
            {groups.map((group) => {
              const isEditing = editingFrom === group.name;
              return (
                <div
                  key={group.name}
                  className="rounded-xl border border-border/60 bg-card p-4 shadow-sm"
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <Building2 className="h-4 w-4 shrink-0 text-primary" />
                        <h2 className="truncate font-semibold text-foreground">{group.name}</h2>
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {group.projectCount} project{group.projectCount === 1 ? "" : "s"}
                      </p>
                      {isEditing ? (
                        <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center">
                          <Input
                            value={editTo}
                            onChange={(e) => setEditTo(e.target.value)}
                            placeholder="Corrected full name"
                            className="sm:max-w-sm"
                            autoFocus
                            onKeyDown={(e) => {
                              if (e.key === "Enter") void applyRename();
                              if (e.key === "Escape") cancelEdit();
                            }}
                          />
                          <div className="flex gap-2">
                            <Button
                              type="button"
                              size="sm"
                              disabled={saving}
                              onClick={() => void applyRename()}
                            >
                              {saving ? "Saving…" : "Save name"}
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              disabled={saving}
                              onClick={cancelEdit}
                            >
                              Cancel
                            </Button>
                          </div>
                        </div>
                      ) : null}
                    </div>
                    {!isEditing ? (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="gap-1.5 shrink-0"
                        onClick={() => startEdit(group.name)}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Correct name
                      </Button>
                    ) : null}
                  </div>

                  {group.projects.length > 0 ? (
                    <ul className="mt-3 flex flex-wrap gap-2 border-t border-border/50 pt-3">
                      {group.projects.map((p) => (
                        <li key={p._id}>
                          <Link
                            to={`/admin/edit-project/${p._id}`}
                            className="inline-flex rounded-full border border-border/70 bg-muted/40 px-2.5 py-1 text-xs font-medium text-foreground hover:border-primary/40 hover:text-primary"
                          >
                            {p.name || "Untitled"}
                          </Link>
                        </li>
                      ))}
                      {group.projectCount > group.projects.length ? (
                        <li className="inline-flex items-center px-2 text-xs text-muted-foreground">
                          +{group.projectCount - group.projects.length} more
                        </li>
                      ) : null}
                    </ul>
                  ) : null}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </AdminLayout>
  );
};

export default AdminDevelopers;
