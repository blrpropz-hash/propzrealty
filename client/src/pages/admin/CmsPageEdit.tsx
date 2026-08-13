import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import AdminLayout from "@/components/admin/AdminLayout";
import ProjectLayoutEditor from "@/components/admin/cms/ProjectLayoutEditor";
import BlockRenderer from "@/cms/BlockRenderer";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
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
  AlertCircle,
  Archive,
  ArrowLeft,
  CheckCircle,
  Eye,
  ExternalLink,
  Loader2,
  Save,
  Upload,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import type { ContentBlock, ProjectPageLayout } from "@/cms/types";
import { emptyPageLayout } from "@/cms/types";
import {
  archiveCmsPage,
  getAdminCmsPage,
  publishCmsPage,
  updateCmsPage,
  type CmsPage,
  type CmsPageSeo,
  type CmsPageTemplate,
} from "@/services/cmsPageService";

export default function CmsPageEdit() {
  const { id = "" } = useParams();
  const { toast } = useToast();
  const [page, setPage] = useState<CmsPage | null>(null);
  const [label, setLabel] = useState("");
  const [template, setTemplate] = useState<CmsPageTemplate>("blank");
  const [layout, setLayout] = useState<ProjectPageLayout>(emptyPageLayout());
  const [seo, setSeo] = useState<CmsPageSeo>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [archiving, setArchiving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [showPreview, setShowPreview] = useState(false);

  const load = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError("");
    try {
      const data = await getAdminCmsPage(id);
      setPage(data);
      setLabel(data.label || "");
      setTemplate(data.template || "blank");
      setSeo(data.draft?.seo || {});
      setLayout({
        ...emptyPageLayout(),
        mode: "blocks",
        blocks: (data.draft?.blocks || []) as ContentBlock[],
      });
    } catch {
      setError("Failed to load page. The Enterprise CMS pages API may not be deployed yet.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  // Autosave draft ~2.5s after edits (skip until loaded once).
  const skipAutosaveRef = useRef(true);
  useEffect(() => {
    if (!id || loading || !page) return;
    if (skipAutosaveRef.current) {
      skipAutosaveRef.current = false;
      return;
    }
    const timer = window.setTimeout(() => {
      void (async () => {
        try {
          await updateCmsPage(id, {
            label: label.trim() || page.label,
            template,
            draft: { blocks: layout.blocks, seo },
          });
          setSuccess("Draft autosaved.");
        } catch {
          /* ignore autosave errors — manual Save still available */
        }
      })();
    }, 2500);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- intentional debounce on layout/seo/label
  }, [id, layout.blocks, seo, label, template, loading]);

  const handleSave = async () => {
    if (!id) return;
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      const data = await updateCmsPage(id, { label: label.trim(), template, draft: { blocks: layout.blocks, seo } });
      setPage(data);
      setSuccess("Draft saved.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save page.");
    } finally {
      setSaving(false);
    }
  };

  const handlePublish = async () => {
    if (!id) return;
    setPublishing(true);
    setError("");
    setSuccess("");
    try {
      await updateCmsPage(id, { label: label.trim(), template });
      const data = await publishCmsPage(id, { blocks: layout.blocks, seo });
      setPage(data);
      toast({ title: "Page published" });
      setSuccess("Page published — live at /p/" + data.slug);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to publish page.");
    } finally {
      setPublishing(false);
    }
  };

  const handleArchive = async () => {
    if (!id) return;
    if (!confirm("Archive this page? It will be removed from /p/" + page?.slug + ".")) return;
    setArchiving(true);
    setError("");
    setSuccess("");
    try {
      const data = await archiveCmsPage(id);
      setPage(data);
      setSuccess("Page archived.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to archive page.");
    } finally {
      setArchiving(false);
    }
  };

  const enabledBlocks = layout.blocks.filter((b) => b.enabled !== false);

  if (loading) {
    return (
      <AdminLayout>
        <div className="flex h-48 items-center justify-center text-muted-foreground">
          <Loader2 className="h-6 w-6 animate-spin" />
        </div>
      </AdminLayout>
    );
  }

  if (!page) {
    return (
      <AdminLayout>
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error || "Page not found."}</AlertDescription>
        </Alert>
        <Button asChild className="mt-4" variant="outline">
          <Link to="/admin/cms-pages">Back to CMS Pages</Link>
        </Button>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <Button type="button" variant="ghost" size="sm" className="mb-2 gap-1 px-0" asChild>
              <Link to="/admin/cms-pages">
                <ArrowLeft className="h-4 w-4" /> CMS Pages
              </Link>
            </Button>
            <h1 className="font-display text-2xl font-bold text-foreground">{page.label}</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Slug: <code>/p/{page.slug}</code> · Status:{" "}
              <Badge variant={page.status === "published" ? "default" : page.status === "archived" ? "outline" : "secondary"}>
                {page.status}
              </Badge>
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" className="gap-2" onClick={() => setShowPreview((v) => !v)}>
              <Eye className="h-4 w-4" />
              {showPreview ? "Hide preview" : "Preview"}
            </Button>
            <Button type="button" variant="outline" className="gap-2" asChild>
              <Link to={`/p/${page.slug}`} target="_blank" rel="noreferrer">
                <ExternalLink className="h-4 w-4" /> Open live
              </Link>
            </Button>
            <Button
              type="button"
              variant="outline"
              className="gap-2 text-destructive hover:text-destructive"
              disabled={archiving || page.status === "archived"}
              onClick={() => void handleArchive()}
            >
              {archiving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Archive className="h-4 w-4" />}
              Archive
            </Button>
            <Button type="button" variant="secondary" className="gap-2" disabled={saving} onClick={() => void handleSave()}>
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              Save draft
            </Button>
            <Button type="button" className="gap-2" disabled={publishing} onClick={() => void handlePublish()}>
              {publishing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
              Publish
            </Button>
          </div>
        </div>

        {success ? (
          <Alert className="border-green-200 bg-green-50">
            <CheckCircle className="h-4 w-4 text-green-600" />
            <AlertDescription className="text-green-700">{success}</AlertDescription>
          </Alert>
        ) : null}
        {error ? (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : null}

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Page settings</CardTitle>
            <CardDescription>Label, template, and meta tags for this page.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Label</Label>
              <Input value={label} onChange={(e) => setLabel(e.target.value)} />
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
            <div className="space-y-1.5">
              <Label>SEO title</Label>
              <Input
                value={seo.title || ""}
                onChange={(e) => setSeo((prev) => ({ ...prev, title: e.target.value }))}
                placeholder="Defaults to label"
              />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label>SEO description</Label>
              <Textarea
                value={seo.description || ""}
                onChange={(e) => setSeo((prev) => ({ ...prev, description: e.target.value }))}
                rows={2}
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Blocks</CardTitle>
            <CardDescription>Add, reorder, and edit content blocks for this page.</CardDescription>
          </CardHeader>
          <CardContent>
            <ProjectLayoutEditor
              value={layout}
              onChange={(next) => setLayout({ ...next, mode: "blocks" })}
            />
          </CardContent>
        </Card>

        {showPreview ? (
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Live preview</CardTitle>
              <CardDescription>Renders enabled blocks using the public block renderer.</CardDescription>
            </CardHeader>
            <CardContent>
              {enabledBlocks.length === 0 ? (
                <p className="text-sm text-muted-foreground">No enabled blocks yet.</p>
              ) : (
                <div className="rounded-xl border border-border/60 bg-background p-4">
                  <BlockRenderer blocks={enabledBlocks} genericOnly />
                </div>
              )}
            </CardContent>
          </Card>
        ) : null}
      </div>
    </AdminLayout>
  );
}
