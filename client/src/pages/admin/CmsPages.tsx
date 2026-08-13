import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import AdminLayout from "@/components/admin/AdminLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { AlertCircle, ExternalLink, FileText, Loader2, Pencil, Plus, Trash2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import {
  createCmsPage,
  deleteCmsPage,
  listAdminCmsPages,
  type CmsPage,
  type CmsPageTemplate,
} from "@/services/cmsPageService";

function slugify(raw: string): string {
  return raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 120);
}

function statusVariant(status: CmsPage["status"]): "default" | "secondary" | "outline" {
  if (status === "published") return "default";
  if (status === "archived") return "outline";
  return "secondary";
}

export default function CmsPages() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [pages, setPages] = useState<CmsPage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [open, setOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [label, setLabel] = useState("");
  const [slug, setSlug] = useState("");
  const [template, setTemplate] = useState<CmsPageTemplate>("blank");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setPages(await listAdminCmsPages());
    } catch {
      setError("Failed to load pages. The Enterprise CMS pages API may not be deployed yet.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handleCreate = async () => {
    if (!label.trim()) return;
    setCreating(true);
    try {
      const page = await createCmsPage({
        label: label.trim(),
        slug: (slug.trim() || slugify(label)).replace(/^\/+/, ""),
        template,
      });
      toast({ title: "Page created" });
      setOpen(false);
      setLabel("");
      setSlug("");
      setTemplate("blank");
      navigate(`/admin/cms-pages/${page._id}`);
    } catch (err) {
      toast({
        title: "Create failed",
        description: err instanceof Error ? err.message : "Could not create page",
        variant: "destructive",
      });
    } finally {
      setCreating(false);
    }
  };

  const handleDelete = async (page: CmsPage) => {
    if (!confirm(`Delete "${page.label}"?`)) return;
    try {
      await deleteCmsPage(page._id);
      toast({ title: "Page deleted" });
      await load();
    } catch (err) {
      toast({
        title: "Delete failed",
        description: err instanceof Error ? err.message : "Could not delete page",
        variant: "destructive",
      });
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">
              Enterprise CMS
            </p>
            <h1 className="font-display text-2xl font-bold text-foreground">CMS Pages</h1>
            <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
              Free-form block pages served at <code className="rounded bg-muted px-1">/p/:slug</code> — landing
              pages, campaigns, and one-off content that doesn't fit projects or blog posts.
            </p>
          </div>
          <Button onClick={() => setOpen(true)} className="gap-2">
            <Plus className="h-4 w-4" /> New page
          </Button>
        </div>

        {error ? (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : null}

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Page list</CardTitle>
            <CardDescription>Draft pages are not publicly visible until published.</CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex h-32 items-center justify-center text-muted-foreground">
                <Loader2 className="h-6 w-6 animate-spin" />
              </div>
            ) : pages.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">
                No CMS pages yet — click "New page" to create one.
              </p>
            ) : (
              <div className="overflow-hidden rounded-xl border border-border/60">
                <table className="w-full text-sm">
                  <thead className="bg-muted/40 text-left text-xs text-muted-foreground">
                    <tr>
                      <th className="px-4 py-3 font-medium">Page</th>
                      <th className="px-4 py-3 font-medium">Slug</th>
                      <th className="px-4 py-3 font-medium">Status</th>
                      <th className="px-4 py-3 font-medium">Updated</th>
                      <th className="px-4 py-3 font-medium" />
                    </tr>
                  </thead>
                  <tbody>
                    {pages.map((page) => (
                      <tr key={page._id} className="border-t border-border/50">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2 font-medium">
                            <FileText className="h-4 w-4 text-muted-foreground" />
                            {page.label}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-muted-foreground">/p/{page.slug}</td>
                        <td className="px-4 py-3">
                          <Badge variant={statusVariant(page.status)}>{page.status}</Badge>
                        </td>
                        <td className="px-4 py-3 text-xs text-muted-foreground">
                          {page.updatedAt ? new Date(page.updatedAt).toLocaleString() : "—"}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex justify-end gap-2">
                            <Button type="button" variant="outline" size="sm" className="gap-1" asChild>
                              <Link to={`/p/${page.slug}`} target="_blank" rel="noreferrer">
                                <ExternalLink className="h-3.5 w-3.5" />
                                View
                              </Link>
                            </Button>
                            <Button type="button" size="sm" className="gap-1" asChild>
                              <Link to={`/admin/cms-pages/${page._id}`}>
                                <Pencil className="h-3.5 w-3.5" />
                                Edit
                              </Link>
                            </Button>
                            <Button
                              type="button"
                              variant="destructive"
                              size="sm"
                              onClick={() => void handleDelete(page)}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>New CMS page</DialogTitle>
            <DialogDescription>Add blocks after creating — this just reserves the slug.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label>Label</Label>
              <Input
                value={label}
                onChange={(e) => {
                  setLabel(e.target.value);
                  setSlug((prev) => (prev ? prev : slugify(e.target.value)));
                }}
                placeholder="e.g. Bengaluru Investor Guide"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Slug</Label>
              <Input value={slug} onChange={(e) => setSlug(slugify(e.target.value))} placeholder="investor-guide" />
              <p className="text-[11px] text-muted-foreground">
                URL: <span className="font-mono">/p/{slug || "your-slug"}</span>
              </p>
            </div>
            <div className="space-y-1.5">
              <Label>Template</Label>
              <Select value={template} onValueChange={(v) => setTemplate(v as CmsPageTemplate)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="blank">Blank</SelectItem>
                  <SelectItem value="marketing">Marketing</SelectItem>
                  <SelectItem value="legal">Legal</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="button" onClick={() => void handleCreate()} disabled={creating || !label.trim()}>
              {creating ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              Create
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}
