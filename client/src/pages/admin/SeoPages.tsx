import { useCallback, useEffect, useMemo, useState } from "react";
import AdminLayout from "@/components/admin/AdminLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import { isAxiosError } from "axios";
import { ExternalLink, Loader2, Plus, RefreshCw, Search } from "lucide-react";
import {
  createAdminSeoListing,
  deleteAdminSeoListing,
  getAdminSeoListings,
  seedDefaultAdminSeoListings,
  updateAdminSeoListing,
  type AdminSeoListing,
} from "@/services/seoListingService";

const EMPTY_FORM: AdminSeoListing = {
  slug: "",
  bhk: null,
  propertyType: "apartment",
  areaSlug: null,
  areaLabel: null,
  title: "",
  description: "",
  h1: "",
  intro: "",
  canonicalUrl: "",
  seoKeywords: "",
  isPublished: true,
  featured: false,
  sortOrder: 0,
};

function apiErrMessage(err: unknown): string {
  if (isAxiosError(err)) {
    const d = err.response?.data as { message?: string } | undefined;
    if (d?.message) return d.message;
    return err.message || "Request failed";
  }
  return err instanceof Error ? err.message : "Something went wrong";
}

export default function AdminSeoPages() {
  const { toast } = useToast();
  const [pages, setPages] = useState<AdminSeoListing[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [editingSlug, setEditingSlug] = useState<string | null>(null);
  const [form, setForm] = useState<AdminSeoListing>(EMPTY_FORM);

  const fetchPages = useCallback(async () => {
    try {
      setLoading(true);
      const data = await getAdminSeoListings();
      setPages(Array.isArray(data) ? data : []);
    } catch (err) {
      toast({ title: "Could not load SEO pages", description: apiErrMessage(err), variant: "destructive" });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    void fetchPages();
  }, [fetchPages]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return pages;
    return pages.filter(
      (p) =>
        p.slug.includes(q) ||
        p.h1.toLowerCase().includes(q) ||
        p.title.toLowerCase().includes(q) ||
        String(p.areaLabel || "").toLowerCase().includes(q),
    );
  }, [pages, search]);

  const openCreate = () => {
    setEditingSlug(null);
    setForm({ ...EMPTY_FORM });
    setDialogOpen(true);
  };

  const openEdit = (page: AdminSeoListing) => {
    setEditingSlug(page.slug);
    setForm({ ...page });
    setDialogOpen(true);
  };

  const handleSeed = async () => {
    try {
      setSeeding(true);
      const result = await seedDefaultAdminSeoListings();
      toast({
        title: "Default SEO pages loaded",
        description: `${result.total} pages (${result.created} new, ${result.updated} updated)`,
      });
      await fetchPages();
    } catch (err) {
      toast({ title: "Seed failed", description: apiErrMessage(err), variant: "destructive" });
    } finally {
      setSeeding(false);
    }
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      const payload = {
        ...form,
        canonicalUrl: form.canonicalUrl || `https://propzrealty.in/${form.slug}`,
      };
      if (editingSlug) {
        await updateAdminSeoListing(editingSlug, payload);
        toast({ title: "SEO page updated" });
      } else {
        await createAdminSeoListing(payload);
        toast({ title: "SEO page created" });
      }
      setDialogOpen(false);
      await fetchPages();
    } catch (err) {
      toast({ title: "Save failed", description: apiErrMessage(err), variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (slug: string) => {
    if (!window.confirm(`Delete SEO page /${slug}?`)) return;
    try {
      await deleteAdminSeoListing(slug);
      toast({ title: "SEO page deleted" });
      await fetchPages();
    } catch (err) {
      toast({ title: "Delete failed", description: apiErrMessage(err), variant: "destructive" });
    }
  };

  const updateField = <K extends keyof AdminSeoListing>(key: K, value: AdminSeoListing[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">SEO Pages</h1>
            <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
              Manage landing pages like <code className="text-xs">/2-bhk-flats-in-bangalore</code>. Published pages
              are indexable and included in the sitemap. Rebuild and redeploy the frontend after major changes so
              prerendered HTML stays in sync.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => void handleSeed()} disabled={seeding}>
              {seeding ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <RefreshCw className="mr-2 h-4 w-4" />}
              Load defaults
            </Button>
            <Button onClick={openCreate}>
              <Plus className="mr-2 h-4 w-4" />
              Add page
            </Button>
          </div>
        </div>

        <div className="relative max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            className="pl-9"
            placeholder="Search slug, title, or area…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="rounded-xl border border-border/70 bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Page</TableHead>
                <TableHead>Filter</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={4} className="py-10 text-center text-muted-foreground">
                    <Loader2 className="mx-auto h-5 w-5 animate-spin" />
                  </TableCell>
                </TableRow>
              ) : filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={4} className="py-10 text-center text-muted-foreground">
                    No SEO pages yet. Click <strong>Load defaults</strong> to import all 92 standard pages.
                  </TableCell>
                </TableRow>
              ) : (
                filtered.map((page) => (
                  <TableRow key={page.slug}>
                    <TableCell>
                      <div className="font-medium">{page.h1}</div>
                      <div className="text-xs text-muted-foreground">/{page.slug}</div>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {page.bhk ? `${page.bhk} BHK` : "—"}
                      {page.areaLabel ? ` · ${page.areaLabel}` : ""}
                      <div className="text-xs capitalize">{page.propertyType}</div>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1.5">
                        <Badge variant={page.isPublished ? "default" : "secondary"}>
                          {page.isPublished ? "Published" : "Draft"}
                        </Badge>
                        {page.featured ? <Badge variant="outline">Featured</Badge> : null}
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Button variant="ghost" size="sm" asChild>
                          <a href={`/${page.slug}`} target="_blank" rel="noopener noreferrer">
                            <ExternalLink className="h-4 w-4" />
                          </a>
                        </Button>
                        <Button variant="outline" size="sm" onClick={() => openEdit(page)}>
                          Edit
                        </Button>
                        <Button variant="destructive" size="sm" onClick={() => void handleDelete(page.slug)}>
                          Delete
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingSlug ? "Edit SEO page" : "Add SEO page"}</DialogTitle>
            <DialogDescription>
              These pages appear at the site root (e.g. /2-bhk-flats-in-whitefield) and filter matching projects.
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-2 sm:grid-cols-2">
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="seo-slug">URL slug</Label>
              <Input
                id="seo-slug"
                value={form.slug}
                onChange={(e) => updateField("slug", e.target.value)}
                placeholder="2-bhk-flats-in-whitefield"
                disabled={Boolean(editingSlug)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="seo-bhk">BHK (optional)</Label>
              <Input id="seo-bhk" value={form.bhk || ""} onChange={(e) => updateField("bhk", e.target.value || null)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="seo-type">Property type</Label>
              <Input
                id="seo-type"
                value={form.propertyType}
                onChange={(e) => updateField("propertyType", e.target.value)}
                placeholder="apartment"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="seo-area-slug">Area slug (optional)</Label>
              <Input
                id="seo-area-slug"
                value={form.areaSlug || ""}
                onChange={(e) => updateField("areaSlug", e.target.value || null)}
                placeholder="whitefield"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="seo-area-label">Area label (optional)</Label>
              <Input
                id="seo-area-label"
                value={form.areaLabel || ""}
                onChange={(e) => updateField("areaLabel", e.target.value || null)}
                placeholder="Whitefield"
              />
            </div>
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="seo-title">Meta title</Label>
              <Input id="seo-title" value={form.title} onChange={(e) => updateField("title", e.target.value)} />
            </div>
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="seo-h1">Page H1</Label>
              <Input id="seo-h1" value={form.h1} onChange={(e) => updateField("h1", e.target.value)} />
            </div>
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="seo-description">Meta description</Label>
              <Textarea
                id="seo-description"
                rows={3}
                value={form.description}
                onChange={(e) => updateField("description", e.target.value)}
              />
            </div>
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="seo-intro">Intro paragraph</Label>
              <Textarea id="seo-intro" rows={4} value={form.intro} onChange={(e) => updateField("intro", e.target.value)} />
            </div>
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="seo-keywords">SEO keywords (comma-separated)</Label>
              <Input
                id="seo-keywords"
                value={form.seoKeywords || ""}
                onChange={(e) => updateField("seoKeywords", e.target.value)}
                placeholder="2 bhk flats whitefield, apartments in whitefield"
              />
            </div>
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="seo-canonical">Canonical URL</Label>
              <Input
                id="seo-canonical"
                value={form.canonicalUrl}
                onChange={(e) => updateField("canonicalUrl", e.target.value)}
                placeholder="https://propzrealty.in/your-slug"
              />
            </div>
            <div className="flex items-center justify-between rounded-lg border border-border/70 px-3 py-2">
              <Label htmlFor="seo-published">Published (indexable)</Label>
              <Switch
                id="seo-published"
                checked={Boolean(form.isPublished)}
                onCheckedChange={(checked) => updateField("isPublished", checked)}
              />
            </div>
            <div className="flex items-center justify-between rounded-lg border border-border/70 px-3 py-2">
              <Label htmlFor="seo-featured">Featured on home/footer</Label>
              <Switch
                id="seo-featured"
                checked={Boolean(form.featured)}
                onCheckedChange={(checked) => updateField("featured", checked)}
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={() => void handleSave()} disabled={saving}>
              {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}
