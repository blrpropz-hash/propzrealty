import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import AdminLayout from "@/components/admin/AdminLayout";
import AdminFormattedTextarea from "@/components/admin/AdminFormattedTextarea";
import MediaPicker from "@/components/admin/MediaPicker";
import StaticPageBlockEditor from "@/components/admin/cms/StaticPageBlockEditor";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  AlertCircle,
  Archive,
  ArrowLeft,
  CheckCircle,
  ExternalLink,
  Eye,
  FolderOpen,
  Loader2,
  Save,
  Trash2,
  Upload,
} from "lucide-react";
import {
  archiveStaticPage,
  getAdminStaticPage,
  publishStaticPage,
  saveStaticPageDraft,
  type StaticPageAdmin,
  type StaticPageContent,
} from "@/services/staticPageService";
import type { ContentBlock } from "@/cms/types";

const emptyContent = (): StaticPageContent => ({
  title: "",
  subtitle: "",
  eyebrow: "",
  body: "",
  heroImageUrl: "",
  images: [],
  ctaText: "",
  ctaLink: "",
  bookingTitle: "",
  bookingSubtitle: "",
  seoTitle: "",
  seoDescription: "",
  ogImage: "",
  canonicalUrl: "",
  noindex: false,
});

export default function AdminPageEdit() {
  const { key = "" } = useParams();
  const [page, setPage] = useState<StaticPageAdmin | null>(null);
  const [draft, setDraft] = useState<StaticPageContent>(emptyContent());
  const [layoutMode, setLayoutMode] = useState<"simple" | "blocks">("simple");
  const [draftBlocks, setDraftBlocks] = useState<ContentBlock[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");
  const [picker, setPicker] = useState<"hero" | "og" | "gallery" | null>(null);

  const load = useCallback(async () => {
    if (!key) return;
    setLoading(true);
    setError("");
    try {
      const data = await getAdminStaticPage(key);
      setPage(data);
      setDraft({ ...emptyContent(), ...data.draft });
      setLayoutMode(data.layoutMode || "simple");
      setDraftBlocks(Array.isArray(data.draftBlocks) ? data.draftBlocks : []);
    } catch {
      setError("Failed to load page.");
    } finally {
      setLoading(false);
    }
  }, [key]);

  useEffect(() => {
    void load();
  }, [load]);

  const patch = (partial: Partial<StaticPageContent>) => setDraft((prev) => ({ ...prev, ...partial }));

  const handleSave = async () => {
    if (!key) return;
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      const data = await saveStaticPageDraft(key, draft, { layoutMode, draftBlocks });
      setPage(data);
      setDraft({ ...emptyContent(), ...data.draft });
      setDraftBlocks(Array.isArray(data.draftBlocks) ? data.draftBlocks : []);
      setLayoutMode(data.layoutMode || "simple");
      setSuccess("Draft saved.");
    } catch {
      setError("Failed to save draft.");
    } finally {
      setSaving(false);
    }
  };

  const handlePublish = async () => {
    if (!key) return;
    setPublishing(true);
    setError("");
    setSuccess("");
    try {
      const data = await publishStaticPage(key, draft, { layoutMode, draftBlocks });
      setPage(data);
      setDraft({ ...emptyContent(), ...data.draft });
      setDraftBlocks(Array.isArray(data.draftBlocks) ? data.draftBlocks : []);
      setLayoutMode(data.layoutMode || "simple");
      setSuccess("Page published.");
    } catch {
      setError("Failed to publish.");
    } finally {
      setPublishing(false);
    }
  };

  const handleArchive = async () => {
    if (!key) return;
    setSaving(true);
    try {
      const data = await archiveStaticPage(key);
      setPage(data);
      setSuccess("Page archived. Public site falls back to defaults.");
    } catch {
      setError("Failed to archive.");
    } finally {
      setSaving(false);
    }
  };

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
          <AlertDescription>Page not found.</AlertDescription>
        </Alert>
        <Button asChild className="mt-4" variant="outline">
          <Link to="/admin/pages">Back to Pages</Link>
        </Button>
      </AdminLayout>
    );
  }

  const previewPath = page.key === "not-found" ? "/this-page-does-not-exist-preview" : page.path;

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <Button type="button" variant="ghost" size="sm" className="mb-2 gap-1 px-0" asChild>
              <Link to="/admin/pages">
                <ArrowLeft className="h-4 w-4" /> Pages
              </Link>
            </Button>
            <h1 className="font-display text-2xl font-bold text-foreground">{page.label}</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Slug: <code>/{page.slug}</code> · Status: {page.status}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" className="gap-2" asChild>
              <Link to={`${previewPath}?page_preview=1`} target="_blank" rel="noreferrer">
                <Eye className="h-4 w-4" />
                Preview
                <ExternalLink className="h-3.5 w-3.5 opacity-60" />
              </Link>
            </Button>
            <Button type="button" variant="secondary" className="gap-2" disabled={saving} onClick={() => void handleSave()}>
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              Save draft
            </Button>
            <Button type="button" className="gap-2" disabled={publishing} onClick={() => void handlePublish()}>
              {publishing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
              Publish
            </Button>
            <Button type="button" variant="outline" className="gap-2" disabled={saving} onClick={() => void handleArchive()}>
              <Archive className="h-4 w-4" />
              Archive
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

        <Tabs value={layoutMode} onValueChange={(v) => setLayoutMode(v as "simple" | "blocks")} className="space-y-4">
          <TabsList>
            <TabsTrigger value="simple">Simple Editor</TabsTrigger>
            <TabsTrigger value="blocks">Block Builder</TabsTrigger>
          </TabsList>

          <TabsContent value="blocks" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Page Sections (Blocks)</CardTitle>
                <CardDescription>Add, reorder, and edit sections. Each section becomes a block on the public page.</CardDescription>
              </CardHeader>
              <CardContent>
                <StaticPageBlockEditor blocks={draftBlocks} onChange={setDraftBlocks} />
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle className="text-base">SEO</CardTitle>
                <CardDescription>Meta title, description, canonical, OG image, index/noindex.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-1.5">
                  <Label>SEO title</Label>
                  <Input value={draft.seoTitle} onChange={(e) => patch({ seoTitle: e.target.value })} />
                </div>
                <div className="space-y-1.5">
                  <Label>SEO description</Label>
                  <Input value={draft.seoDescription} onChange={(e) => patch({ seoDescription: e.target.value })} />
                </div>
                <div className="space-y-1.5">
                  <Label>Canonical URL</Label>
                  <Input value={draft.canonicalUrl} onChange={(e) => patch({ canonicalUrl: e.target.value })} placeholder="https://propzrealty.in/…" />
                </div>
                <div className="space-y-2">
                  <Label>OG image</Label>
                  {draft.ogImage ? (
                    <div className="flex items-center gap-3 rounded-lg border p-2">
                      <img src={draft.ogImage} alt="" className="h-14 w-24 rounded object-cover" />
                      <Input value={draft.ogImage} onChange={(e) => patch({ ogImage: e.target.value })} />
                      <Button type="button" variant="outline" size="sm" onClick={() => patch({ ogImage: "" })}>Clear</Button>
                    </div>
                  ) : null}
                  <Button type="button" variant="outline" size="sm" className="gap-2" onClick={() => setPicker("og")}>
                    <FolderOpen className="h-4 w-4" /> Choose from Media Library
                  </Button>
                </div>
                <label className="flex items-center gap-2 text-sm">
                  <Switch checked={draft.noindex} onCheckedChange={(noindex) => patch({ noindex })} />
                  Noindex (hide from search engines)
                </label>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="simple">
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Content</CardTitle>
              <CardDescription>Title, subtitle, rich text, and Media Library images.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label>Eyebrow</Label>
                  <Input value={draft.eyebrow} onChange={(e) => patch({ eyebrow: e.target.value })} />
                </div>
                <div className="space-y-1.5">
                  <Label>Title</Label>
                  <Input value={draft.title} onChange={(e) => patch({ title: e.target.value })} />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label>Subtitle</Label>
                <Input value={draft.subtitle} onChange={(e) => patch({ subtitle: e.target.value })} />
              </div>
              <AdminFormattedTextarea
                label="Rich text body"
                value={draft.body}
                onChange={(body) => patch({ body })}
                rows={14}
                hint="Supports **bold**, [links](/path), ## Headings, lists, and ![alt](url) images from Media Library URLs."
              />
              {(page.key === "thank-you" || page.key === "contact") && (
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label>CTA text</Label>
                    <Input value={draft.ctaText} onChange={(e) => patch({ ctaText: e.target.value })} />
                  </div>
                  <div className="space-y-1.5">
                    <Label>CTA link</Label>
                    <Input value={draft.ctaLink} onChange={(e) => patch({ ctaLink: e.target.value })} />
                  </div>
                </div>
              )}
              {page.key === "thank-you" ? (
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label>Booking title</Label>
                    <Input value={draft.bookingTitle} onChange={(e) => patch({ bookingTitle: e.target.value })} />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Booking subtitle</Label>
                    <Input value={draft.bookingSubtitle} onChange={(e) => patch({ bookingSubtitle: e.target.value })} />
                  </div>
                </div>
              ) : null}
              <div className="space-y-2">
                <Label>Hero image</Label>
                {draft.heroImageUrl ? (
                  <div className="flex items-center gap-3 rounded-lg border p-2">
                    <img src={draft.heroImageUrl} alt="" className="h-14 w-24 rounded object-cover" />
                    <Input value={draft.heroImageUrl} onChange={(e) => patch({ heroImageUrl: e.target.value })} />
                    <Button type="button" variant="outline" size="sm" onClick={() => patch({ heroImageUrl: "" })}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                ) : (
                  <p className="text-xs text-muted-foreground">No hero image</p>
                )}
                <Button type="button" variant="outline" size="sm" className="gap-2" onClick={() => setPicker("hero")}>
                  <FolderOpen className="h-4 w-4" /> Choose from Media Library
                </Button>
              </div>
              <div className="space-y-2">
                <Label>Gallery images</Label>
                <div className="grid gap-2 sm:grid-cols-2">
                  {draft.images.map((img, index) => (
                    <div key={`${img.url}-${index}`} className="rounded-lg border p-2">
                      <img src={img.url} alt={img.alt} className="mb-2 aspect-video w-full rounded object-cover" />
                      <Input
                        className="mb-2"
                        value={img.alt || ""}
                        placeholder="Alt text"
                        onChange={(e) => {
                          const images = [...draft.images];
                          images[index] = { ...images[index], alt: e.target.value };
                          patch({ images });
                        }}
                      />
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => patch({ images: draft.images.filter((_, i) => i !== index) })}
                      >
                        Remove
                      </Button>
                    </div>
                  ))}
                </div>
                <Button type="button" variant="outline" size="sm" className="gap-2" onClick={() => setPicker("gallery")}>
                  <FolderOpen className="h-4 w-4" /> Add from Media Library
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">SEO</CardTitle>
              <CardDescription>Meta title, description, canonical, OG image, index/noindex.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-1.5">
                <Label>SEO title</Label>
                <Input value={draft.seoTitle} onChange={(e) => patch({ seoTitle: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label>SEO description</Label>
                <Input value={draft.seoDescription} onChange={(e) => patch({ seoDescription: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label>Canonical URL</Label>
                <Input value={draft.canonicalUrl} onChange={(e) => patch({ canonicalUrl: e.target.value })} placeholder="https://propzrealty.in/…" />
              </div>
              <div className="space-y-2">
                <Label>OG image</Label>
                {draft.ogImage ? (
                  <div className="flex items-center gap-3 rounded-lg border p-2">
                    <img src={draft.ogImage} alt="" className="h-14 w-24 rounded object-cover" />
                    <Input value={draft.ogImage} onChange={(e) => patch({ ogImage: e.target.value })} />
                    <Button type="button" variant="outline" size="sm" onClick={() => patch({ ogImage: "" })}>
                      Clear
                    </Button>
                  </div>
                ) : null}
                <Button type="button" variant="outline" size="sm" className="gap-2" onClick={() => setPicker("og")}>
                  <FolderOpen className="h-4 w-4" /> Choose from Media Library
                </Button>
              </div>
              <label className="flex items-center gap-2 text-sm">
                <Switch checked={draft.noindex} onCheckedChange={(noindex) => patch({ noindex })} />
                Noindex (hide from search engines)
              </label>
            </CardContent>
          </Card>
        </div>
          </TabsContent>
        </Tabs>
      </div>

      <MediaPicker
        open={Boolean(picker)}
        onOpenChange={(open) => {
          if (!open) setPicker(null);
        }}
        title="Choose media"
        description="Select from Media Library. Direct upload is disabled here."
        acceptTypes={["image", "logo"]}
        allowUpload={false}
        onSelect={(asset) => {
          if (picker === "hero") patch({ heroImageUrl: asset.fileUrl });
          if (picker === "og") patch({ ogImage: asset.fileUrl });
          if (picker === "gallery") {
            patch({
              images: [...draft.images, { url: asset.fileUrl, alt: asset.altText || asset.title || "", key: asset._id }],
            });
          }
          setPicker(null);
        }}
      />
    </AdminLayout>
  );
}
