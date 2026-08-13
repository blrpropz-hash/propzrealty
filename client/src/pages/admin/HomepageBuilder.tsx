import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import AdminLayout from "@/components/admin/AdminLayout";
import MediaPicker from "@/components/admin/MediaPicker";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Switch } from "@/components/ui/switch";
import {
  AlertCircle,
  CheckCircle,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Eye,
  FolderOpen,
  GripVertical,
  Loader2,
  Save,
  Upload,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  DEFAULT_HOME_SECTIONS,
  HOME_SECTION_LABELS,
  mergeHomeSections,
  type HomeSectionConfig,
  type HomeSectionId,
} from "@/lib/homepageBuilder";
import {
  getAdminHomepage,
  publishHomepage,
  saveHomepageDraft,
  type HomepageLayoutMode,
} from "@/services/homepageService";

export default function AdminHomepageBuilder() {
  const [sections, setSections] = useState<HomeSectionConfig[]>(DEFAULT_HOME_SECTIONS);
  const [expandedId, setExpandedId] = useState<HomeSectionId | null>("heatmap");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");
  const [draftUpdatedAt, setDraftUpdatedAt] = useState<string | null>(null);
  const [publishedAt, setPublishedAt] = useState<string | null>(null);
  const [mediaTargetId, setMediaTargetId] = useState<HomeSectionId | null>(null);
  const [dragId, setDragId] = useState<string | null>(null);
  const [layoutMode, setLayoutMode] = useState<HomepageLayoutMode>("catalog");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await getAdminHomepage();
      setSections(mergeHomeSections(data.draftSections));
      setDraftUpdatedAt(data.draftUpdatedAt || null);
      setPublishedAt(data.publishedAt || null);
      setLayoutMode(data.layoutMode === "blocks" ? "blocks" : "catalog");
    } catch (err: unknown) {
      const status = (err as { response?: { status?: number; data?: { message?: string } } })?.response?.status;
      const apiMessage = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      if (status === 401 || status === 403) {
        setError(apiMessage || "Session expired. Sign in again to load the homepage builder.");
      } else if (status === 404) {
        setError("Homepage API not found. Restart the API server and try again.");
      } else {
        setError(apiMessage || "Failed to load homepage builder.");
      }
      setSections(DEFAULT_HOME_SECTIONS);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const updateSection = (id: HomeSectionId, patch: Partial<HomeSectionConfig>) => {
    setSections((prev) => prev.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  };

  const move = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= sections.length) return;
    const next = [...sections];
    const [item] = next.splice(index, 1);
    next.splice(target, 0, item);
    setSections(next.map((s, i) => ({ ...s, order: i })));
  };

  const onDropReorder = (targetId: string) => {
    if (!dragId || dragId === targetId) return;
    const from = sections.findIndex((s) => s.id === dragId);
    const to = sections.findIndex((s) => s.id === targetId);
    if (from < 0 || to < 0) return;
    const next = [...sections];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    setSections(next.map((s, i) => ({ ...s, order: i })));
    setDragId(null);
  };

  const handleSaveDraft = async () => {
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      const data = await saveHomepageDraft(sections.map((s, i) => ({ ...s, order: i })), layoutMode);
      setSections(mergeHomeSections(data.draftSections));
      setDraftUpdatedAt(data.draftUpdatedAt || null);
      setLayoutMode(data.layoutMode === "blocks" ? "blocks" : "catalog");
      setSuccess("Draft saved. Open Preview to review before publishing.");
    } catch {
      setError("Failed to save draft.");
    } finally {
      setSaving(false);
    }
  };

  const handlePublish = async () => {
    setPublishing(true);
    setError("");
    setSuccess("");
    try {
      const data = await publishHomepage(sections.map((s, i) => ({ ...s, order: i })), layoutMode);
      setSections(mergeHomeSections(data.draftSections));
      setDraftUpdatedAt(data.draftUpdatedAt || null);
      setPublishedAt(data.publishedAt || null);
      setLayoutMode(data.layoutMode === "blocks" ? "blocks" : "catalog");
      setSuccess("Homepage published. Live site now uses this configuration.");
    } catch {
      setError("Failed to publish homepage.");
    } finally {
      setPublishing(false);
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">Website</p>
            <h1 className="font-display text-2xl font-bold text-foreground">Homepage Builder</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Enable, reorder, and edit existing homepage sections. Images via Media Library only.
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Draft: {draftUpdatedAt ? new Date(draftUpdatedAt).toLocaleString() : "not saved"} · Published:{" "}
              {publishedAt ? new Date(publishedAt).toLocaleString() : "defaults (live)"}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" className="gap-2" asChild>
              <Link to="/?hp_preview=1" target="_blank" rel="noreferrer">
                <Eye className="h-4 w-4" />
                Preview draft
                <ExternalLink className="h-3.5 w-3.5 opacity-60" />
              </Link>
            </Button>
            <Button type="button" variant="secondary" className="gap-2" disabled={saving || loading} onClick={() => void handleSaveDraft()}>
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              Save draft
            </Button>
            <Button type="button" className="gap-2" disabled={publishing || loading} onClick={() => void handlePublish()}>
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
            <CardTitle className="text-base">Layout mode</CardTitle>
            <CardDescription>
              Enterprise CMS opt-in — additive, off by default. Section builder below keeps working either way.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border/60 bg-muted/20 p-3">
            <div>
              <p className="text-sm font-medium text-foreground">Render homepage from CMS blocks</p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {layoutMode === "blocks"
                  ? "Blocks mode is on — a block-based homepage layout is served when configured. Off = the classic section builder below."
                  : "Off (default) — the homepage renders from the sections below, same as today."}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Label htmlFor="homepage-layout-mode" className="text-xs text-muted-foreground">
                {layoutMode === "blocks" ? "Blocks" : "Catalog"}
              </Label>
              <Switch
                id="homepage-layout-mode"
                checked={layoutMode === "blocks"}
                onCheckedChange={(checked) => setLayoutMode(checked ? "blocks" : "catalog")}
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Sections</CardTitle>
            <CardDescription>Drag to reorder, expand to edit copy and Media Library background.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {loading ? (
              <div className="flex h-32 items-center justify-center text-muted-foreground">
                <Loader2 className="h-6 w-6 animate-spin" />
              </div>
            ) : (
              sections.map((section, index) => {
                const open = expandedId === section.id;
                const label = HOME_SECTION_LABELS[section.id] || section.id;
                return (
                  <div
                    key={section.id}
                    draggable
                    onDragStart={() => setDragId(section.id)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => onDropReorder(section.id)}
                    className={cn(
                      "rounded-xl border bg-card transition",
                      open ? "border-primary/40 shadow-sm" : "border-border/60",
                      !section.enabled && "opacity-70",
                    )}
                  >
                    <div className="flex flex-wrap items-center gap-2 px-3 py-2.5">
                      <button type="button" className="cursor-grab text-muted-foreground" aria-label="Drag to reorder">
                        <GripVertical className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        className="flex min-w-0 flex-1 items-center gap-2 text-left"
                        onClick={() => setExpandedId(open ? null : section.id)}
                      >
                        <span className="text-xs font-medium text-muted-foreground">{index + 1}</span>
                        <span className="truncate font-semibold text-foreground">{label}</span>
                      </button>
                      <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                        <Label htmlFor={`en-${section.id}`} className="text-xs text-muted-foreground">
                          {section.enabled ? "On" : "Off"}
                        </Label>
                        <Switch
                          id={`en-${section.id}`}
                          checked={section.enabled !== false}
                          onCheckedChange={(checked) => updateSection(section.id, { enabled: checked })}
                        />
                        <Button type="button" variant="ghost" size="icon" className="h-8 w-8" onClick={() => move(index, -1)} disabled={index === 0}>
                          <ChevronUp className="h-4 w-4" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          onClick={() => move(index, 1)}
                          disabled={index === sections.length - 1}
                        >
                          <ChevronDown className="h-4 w-4" />
                        </Button>
                        <Button type="button" variant="ghost" size="icon" className="h-8 w-8" onClick={() => setExpandedId(open ? null : section.id)}>
                          {open ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                        </Button>
                      </div>
                    </div>

                    {open ? (
                      <div className="space-y-3 border-t border-border/60 px-4 py-4">
                        <div className="grid gap-3 sm:grid-cols-2">
                          <div className="space-y-1.5">
                            <Label>Eyebrow</Label>
                            <Input value={section.eyebrow} onChange={(e) => updateSection(section.id, { eyebrow: e.target.value })} />
                          </div>
                          <div className="space-y-1.5">
                            <Label>Title</Label>
                            <Input value={section.title} onChange={(e) => updateSection(section.id, { title: e.target.value })} />
                          </div>
                        </div>
                        <div className="space-y-1.5">
                          <Label>Subtitle</Label>
                          <Textarea rows={2} value={section.subtitle} onChange={(e) => updateSection(section.id, { subtitle: e.target.value })} />
                        </div>
                        <div className="space-y-1.5">
                          <Label>Description</Label>
                          <Textarea
                            rows={2}
                            value={section.description}
                            onChange={(e) => updateSection(section.id, { description: e.target.value })}
                          />
                        </div>
                        <div className="grid gap-3 sm:grid-cols-2">
                          <div className="space-y-1.5">
                            <Label>CTA text</Label>
                            <Input value={section.ctaText} onChange={(e) => updateSection(section.id, { ctaText: e.target.value })} />
                          </div>
                          <div className="space-y-1.5">
                            <Label>CTA link</Label>
                            <Input value={section.ctaLink} onChange={(e) => updateSection(section.id, { ctaLink: e.target.value })} placeholder="/projects" />
                          </div>
                        </div>
                        <div className="space-y-2">
                          <Label>Background image (Media Library)</Label>
                          {section.backgroundImageUrl ? (
                            <div className="flex items-center gap-3 rounded-lg border border-border/60 p-2">
                              <img src={section.backgroundImageUrl} alt="" className="h-14 w-24 rounded object-cover" />
                              <Input
                                value={section.backgroundImageUrl}
                                onChange={(e) => updateSection(section.id, { backgroundImageUrl: e.target.value })}
                              />
                              <Button type="button" variant="outline" size="sm" onClick={() => updateSection(section.id, { backgroundImageUrl: "" })}>
                                Clear
                              </Button>
                            </div>
                          ) : (
                            <p className="text-xs text-muted-foreground">No background selected.</p>
                          )}
                          <Button type="button" variant="outline" size="sm" className="gap-2" onClick={() => setMediaTargetId(section.id)}>
                            <FolderOpen className="h-4 w-4" />
                            Choose from Media Library
                          </Button>
                          {section.id === "hero" ? (
                            <p className="text-xs text-muted-foreground">
                              Hero slides are still managed under Homepage Banners. Optional background here is used when no admin slides exist.
                            </p>
                          ) : null}
                          {section.id === "faq" ? (
                            <p className="text-xs text-muted-foreground">FAQ Q&amp;A content is edited in Website Settings → Homepage FAQs.</p>
                          ) : null}
                        </div>
                      </div>
                    ) : null}
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>
      </div>

      <MediaPicker
        open={Boolean(mediaTargetId)}
        onOpenChange={(open) => {
          if (!open) setMediaTargetId(null);
        }}
        title="Section background"
        description="Pick an image from the Media Library. Direct upload is not available here."
        acceptTypes={["image", "logo"]}
        allowUpload={false}
        onSelect={(asset) => {
          if (!mediaTargetId) return;
          updateSection(mediaTargetId, { backgroundImageUrl: asset.fileUrl });
          setMediaTargetId(null);
        }}
      />
    </AdminLayout>
  );
}
