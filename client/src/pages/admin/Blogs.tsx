import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import AdminLayout from "@/components/admin/AdminLayout";
import { BlogMarkdownEditor } from "@/components/admin/BlogMarkdownEditor";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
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
import {
  ExternalLink,
  ImagePlus,
  Loader2,
  Plus,
  RefreshCw,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import {
  createAdminBlogPost,
  deleteAdminBlogPost,
  getAdminBlogPosts,
  seedDefaultAdminBlogPosts,
  updateAdminBlogPost,
  type BlogPost,
} from "@/services/blogService";
import ProjectImportWizard from "@/components/admin/cms/ProjectImportWizard";
import { apiClient } from "@/lib/apiClient";
import { processImageSrc } from "@/lib/imageUtils";
import { estimateReadMinutes } from "@/lib/blogUi";
import { estimateSeoScore } from "@/lib/blogMarkdownOps";

const EMPTY: BlogPost = {
  slug: "",
  title: "",
  excerpt: "",
  content: "",
  seoTitle: "",
  seoDescription: "",
  seoKeywords: "",
  featuredImage: "",
  author: "Propz Realty Experts",
  projectSlug: "",
  projectUrl: "",
  isPublished: true,
};

const DRAFT_KEY = "propz-admin-blog-draft-v1";

type DraftPayload = {
  editSlug: string | null;
  form: BlogPost;
  savedAt: number;
};

function apiErr(err: unknown): string {
  if (isAxiosError(err)) return (err.response?.data as { message?: string })?.message || err.message;
  return err instanceof Error ? err.message : "Request failed";
}

function slugify(raw: string): string {
  return raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 120);
}

async function uploadAdminFile(file: File, altText = "", onProgress?: (pct: number) => void): Promise<string> {
  const fd = new FormData();
  fd.append("file", file);
  if (altText) fd.append("altText", altText);
  const res = await apiClient.post("/admin/upload", fd, {
    onUploadProgress: (event) => {
      if (!onProgress || !event.total) return;
      onProgress(Math.round((event.loaded / event.total) * 100));
    },
  });
  return res.data.data.fileUrl as string;
}

function readDraft(): DraftPayload | null {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as DraftPayload;
  } catch {
    return null;
  }
}

function writeDraft(editSlug: string | null, form: BlogPost) {
  try {
    const payload: DraftPayload = { editSlug, form, savedAt: Date.now() };
    localStorage.setItem(DRAFT_KEY, JSON.stringify(payload));
  } catch {
    // ignore quota errors
  }
}

function clearDraft() {
  try {
    localStorage.removeItem(DRAFT_KEY);
  } catch {
    // ignore
  }
}

export default function AdminBlogs() {
  const { toast } = useToast();
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [editSlug, setEditSlug] = useState<string | null>(null);
  const [form, setForm] = useState<BlogPost>(EMPTY);
  const [draftRestored, setDraftRestored] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [coverUploading, setCoverUploading] = useState(false);
  const [coverPct, setCoverPct] = useState(0);
  const coverInputRef = useRef<HTMLInputElement>(null);
  const draftTimer = useRef<number | null>(null);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setPosts(await getAdminBlogPosts());
    } catch (err) {
      toast({ title: "Could not load blogs", description: apiErr(err), variant: "destructive" });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!open) return;
    if (draftTimer.current) window.clearTimeout(draftTimer.current);
    draftTimer.current = window.setTimeout(() => {
      writeDraft(editSlug, form);
    }, 2500);
    return () => {
      if (draftTimer.current) window.clearTimeout(draftTimer.current);
    };
  }, [form, editSlug, open]);

  const openCreate = () => {
    const draft = readDraft();
    if (draft && draft.editSlug === null && (draft.form.title || draft.form.content || draft.form.excerpt)) {
      setEditSlug(null);
      setForm({ ...EMPTY, ...draft.form });
      setDraftRestored(true);
      setOpen(true);
      return;
    }
    setEditSlug(null);
    setForm({ ...EMPTY });
    setDraftRestored(false);
    setOpen(true);
  };

  const openEdit = (post: BlogPost) => {
    const draft = readDraft();
    if (
      draft &&
      draft.editSlug === post.slug &&
      (draft.form.title || draft.form.content || draft.form.excerpt)
    ) {
      setEditSlug(post.slug);
      setForm({ ...post, ...draft.form, slug: post.slug });
      setDraftRestored(true);
      setOpen(true);
      return;
    }
    setEditSlug(post.slug);
    setForm({ ...post });
    setDraftRestored(false);
    setOpen(true);
  };

  const save = async () => {
    try {
      setSaving(true);
      const payload = {
        ...form,
        slug: form.slug || slugify(form.title),
      };
      if (editSlug) await updateAdminBlogPost(editSlug, payload);
      else await createAdminBlogPost(payload);
      clearDraft();
      toast({ title: editSlug ? "Blog updated" : "Blog created" });
      setOpen(false);
      await load();
    } catch (err) {
      toast({ title: "Save failed", description: apiErr(err), variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const seed = async () => {
    try {
      setSeeding(true);
      const r = await seedDefaultAdminBlogPosts();
      toast({ title: "Seeded", description: `${r.total} posts (${r.created} new)` });
      await load();
    } catch (err) {
      toast({ title: "Seed failed", description: apiErr(err), variant: "destructive" });
    } finally {
      setSeeding(false);
    }
  };

  const handleImportApplied = (result: { changedFields: string[]; post?: Record<string, unknown> }) => {
    const draft = result.post as Partial<BlogPost> | undefined;
    if (draft) {
      setForm((prev) => ({
        ...prev,
        title: draft.title || prev.title,
        excerpt: draft.excerpt || prev.excerpt,
        slug: prev.slug || draft.slug || prev.slug,
        content: draft.content || prev.content,
        seoDescription: draft.seoDescription || prev.seoDescription,
      }));
    }
    toast({
      title: result.changedFields.length ? "Import applied" : "Nothing to import",
      description: result.changedFields.length
        ? `Filled ${result.changedFields.join(", ")}. Review and click Save.`
        : "No fields could be extracted from the document.",
    });
  };

  const onCoverFile = async (file: File | undefined) => {
    if (!file) return;
    setCoverUploading(true);
    setCoverPct(0);
    try {
      const url = await uploadAdminFile(file, form.title || "Blog cover", setCoverPct);
      setForm((prev) => ({ ...prev, featuredImage: url }));
      toast({ title: "Cover image uploaded" });
    } catch {
      toast({ title: "Cover upload failed", variant: "destructive" });
    } finally {
      setCoverUploading(false);
    }
  };

  const charCount = (form.content || "").length;
  const wordCount = (form.content || "").trim().split(/\s+/).filter(Boolean).length;
  const readMin = estimateReadMinutes(form.content, form.excerpt);
  const seo = useMemo(
    () =>
      estimateSeoScore({
        title: form.title,
        excerpt: form.excerpt,
        content: form.content || "",
        seoTitle: form.seoTitle,
        seoDescription: form.seoDescription,
        seoKeywords: form.seoKeywords,
        featuredImage: form.featuredImage,
        slug: form.slug,
      }),
    [form],
  );
  const slugPreview = form.slug || slugify(form.title) || "your-post-slug";
  const coverSrc = form.featuredImage ? processImageSrc(form.featuredImage) || form.featuredImage : "";

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold">Blog</h1>
            <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
              Expert reviews and guides with full SEO. Link each post to a project page for backlinks.
            </p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => void seed()} disabled={seeding}>
              {seeding ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <RefreshCw className="mr-2 h-4 w-4" />}
              Load Isha HiLife sample
            </Button>
            <Button
              variant="outline"
              onClick={() => {
                if (!open) openCreate();
                setImportOpen(true);
              }}
              className="gap-2"
            >
              <Sparkles className="h-4 w-4" /> Import DOCX / HTML
            </Button>
            <Button onClick={openCreate}>
              <Plus className="mr-2 h-4 w-4" /> Add post
            </Button>
          </div>
        </div>

        <div className="rounded-xl border border-border/70 bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Title</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={3} className="py-8 text-center">
                    <Loader2 className="mx-auto h-5 w-5 animate-spin" />
                  </TableCell>
                </TableRow>
              ) : posts.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={3} className="py-8 text-center text-muted-foreground">
                    No posts yet — click &quot;Load Isha HiLife sample&quot;
                  </TableCell>
                </TableRow>
              ) : (
                posts.map((p) => (
                  <TableRow key={p.slug}>
                    <TableCell>
                      <div className="font-medium">{p.title}</div>
                      <div className="text-xs text-muted-foreground">/blog/{p.slug}</div>
                    </TableCell>
                    <TableCell>
                      <Badge variant={p.isPublished ? "default" : "secondary"}>
                        {p.isPublished ? "Published" : "Draft"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Button variant="ghost" size="sm" asChild>
                          <a href={`/blog/${p.slug}`} target="_blank" rel="noopener noreferrer">
                            <ExternalLink className="h-4 w-4" />
                          </a>
                        </Button>
                        <Button variant="outline" size="sm" onClick={() => openEdit(p)}>
                          Edit
                        </Button>
                        <Button
                          variant="destructive"
                          size="sm"
                          onClick={async () => {
                            if (!confirm("Delete this post?")) return;
                            await deleteAdminBlogPost(p.slug);
                            await load();
                          }}
                        >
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

      <Dialog
        open={open}
        onOpenChange={(next) => {
          if (!next) writeDraft(editSlug, form);
          setOpen(next);
        }}
      >
        <DialogContent className="flex max-h-[94vh] max-w-5xl flex-col gap-0 overflow-hidden p-0">
          <DialogHeader className="shrink-0 space-y-1 border-b border-border/60 px-6 py-4 text-left">
            <DialogTitle>{editSlug ? "Edit blog" : "New blog"}</DialogTitle>
            <DialogDescription>
              Use the toolbar for formatting. Content is still saved as the same text format the public blog
              already renders — no HTML, no new parser.
              {draftRestored ? (
                <span className="mt-1 block text-amber-700 dark:text-amber-400">
                  Local draft restored. Click Save to publish to the server.
                </span>
              ) : (
                <span className="mt-1 block text-muted-foreground">
                  Drafts autosave in this browser every few seconds.
                </span>
              )}
            </DialogDescription>
          </DialogHeader>

          <div className="min-h-0 flex-1 overflow-y-auto px-6 py-4">
            <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_240px]">
              <div className="space-y-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1 sm:col-span-2">
                    <Label>Title</Label>
                    <Input
                      value={form.title}
                      onChange={(e) => {
                        const title = e.target.value;
                        setForm((prev) => ({
                          ...prev,
                          title,
                          slug: editSlug ? prev.slug : prev.slug || slugify(title),
                        }));
                      }}
                      placeholder="Expert review title"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label>Slug</Label>
                    <Input
                      value={form.slug}
                      onChange={(e) => setForm({ ...form, slug: slugify(e.target.value) })}
                      disabled={!!editSlug}
                    />
                    <p className="text-[11px] text-muted-foreground">
                      Preview: <span className="font-medium text-foreground">/blog/{slugPreview}</span>
                    </p>
                  </div>
                  <div className="space-y-1">
                    <Label>Project URL (backlink)</Label>
                    <Input
                      value={form.projectUrl}
                      onChange={(e) => setForm({ ...form, projectUrl: e.target.value })}
                      placeholder="/projects/whitefield/..."
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <Label>Excerpt</Label>
                  <Textarea
                    rows={2}
                    value={form.excerpt}
                    onChange={(e) => setForm({ ...form, excerpt: e.target.value })}
                    placeholder="Short summary shown on the blog listing and SEO snippet"
                  />
                  <p className="text-[11px] text-muted-foreground">{form.excerpt.length} characters</p>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <Label>Cover image</Label>
                    <span className="text-[11px] text-muted-foreground">Uses existing /admin/upload</span>
                  </div>
                  {coverSrc ? (
                    <div className="overflow-hidden rounded-xl border border-border/60">
                      <img
                        src={coverSrc}
                        alt={form.title || "Cover"}
                        className="aspect-[16/10] w-full object-cover"
                      />
                      <div className="flex flex-wrap gap-2 border-t border-border/50 bg-muted/20 p-2">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={coverUploading}
                          onClick={() => coverInputRef.current?.click()}
                        >
                          <Upload className="mr-1.5 h-3.5 w-3.5" />
                          Replace
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          disabled={coverUploading}
                          onClick={() => setForm((prev) => ({ ...prev, featuredImage: "" }))}
                        >
                          <Trash2 className="mr-1.5 h-3.5 w-3.5" />
                          Remove
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      className="flex w-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border/80 bg-muted/20 px-4 py-10 text-sm text-muted-foreground transition hover:border-primary/40 hover:bg-muted/40"
                      onClick={() => coverInputRef.current?.click()}
                      disabled={coverUploading}
                    >
                      {coverUploading ? (
                        <Loader2 className="h-5 w-5 animate-spin" />
                      ) : (
                        <ImagePlus className="h-5 w-5" />
                      )}
                      {coverUploading ? `Uploading ${coverPct}%` : "Upload cover image"}
                    </button>
                  )}
                  {coverUploading ? <Progress value={coverPct} className="h-2" /> : null}
                  <input
                    ref={coverInputRef}
                    type="file"
                    accept="image/jpeg,image/jpg,image/png,image/webp"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      e.target.value = "";
                      void onCoverFile(file);
                    }}
                  />
                </div>

                <div className="space-y-2">
                  <Label>Content</Label>
                  <BlogMarkdownEditor
                    value={form.content || ""}
                    onChange={(content) => setForm((prev) => ({ ...prev, content }))}
                    previewTitle={form.title}
                    previewExcerpt={form.excerpt}
                    previewCoverUrl={form.featuredImage}
                  />
                  <p className="text-[11px] text-muted-foreground">
                    {wordCount} words · {charCount} characters · ~{readMin} min read
                  </p>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1 sm:col-span-2">
                    <Label>SEO title</Label>
                    <Input
                      value={form.seoTitle}
                      onChange={(e) => setForm({ ...form, seoTitle: e.target.value })}
                      placeholder="Defaults to post title if empty"
                    />
                    <p className="text-[11px] text-muted-foreground">
                      {(form.seoTitle || form.title).length}/60 recommended
                    </p>
                  </div>
                  <div className="space-y-1 sm:col-span-2">
                    <Label>SEO description</Label>
                    <Textarea
                      rows={2}
                      value={form.seoDescription}
                      onChange={(e) => setForm({ ...form, seoDescription: e.target.value })}
                      placeholder="Defaults to excerpt if empty"
                    />
                    <p className="text-[11px] text-muted-foreground">
                      {(form.seoDescription || form.excerpt).length}/160 recommended
                    </p>
                  </div>
                  <div className="space-y-1 sm:col-span-2">
                    <Label>SEO keywords (comma-separated)</Label>
                    <Input
                      value={form.seoKeywords}
                      onChange={(e) => setForm({ ...form, seoKeywords: e.target.value })}
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between rounded-lg border px-3 py-2">
                  <Label>Published</Label>
                  <Switch
                    checked={!!form.isPublished}
                    onCheckedChange={(v) => setForm({ ...form, isPublished: v })}
                  />
                </div>
              </div>

              <aside className="space-y-4 lg:sticky lg:top-0 lg:self-start">
                <div className="rounded-xl border border-border/70 bg-muted/20 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold">SEO score</p>
                    <Badge variant={seo.score >= 70 ? "default" : "secondary"}>{seo.score}/100</Badge>
                  </div>
                  <Progress value={seo.score} className="mt-3 h-2" />
                  {seo.tips.length ? (
                    <ul className="mt-3 space-y-1.5 text-[11px] leading-relaxed text-muted-foreground">
                      {seo.tips.map((tip) => (
                        <li key={tip}>• {tip}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-3 text-[11px] text-muted-foreground">Looking solid — ready to publish.</p>
                  )}
                </div>

                <div className="rounded-xl border border-border/70 bg-muted/20 p-4 text-[11px] leading-relaxed text-muted-foreground">
                  <p className="font-semibold text-foreground">Writing tips</p>
                  <ul className="mt-2 space-y-1.5">
                    <li>• Select text, then click Bold / Link.</li>
                    <li>• Heading inserts <code>##</code> for the current block.</li>
                    <li>• Images upload, then insert as standalone blocks.</li>
                    <li>• Preview uses the live public renderer.</li>
                  </ul>
                </div>
              </aside>
            </div>
          </div>

          <DialogFooter className="shrink-0 border-t border-border/60 px-6 py-4 sm:justify-between">
            <p className="hidden text-xs text-muted-foreground sm:block">
              Server save only happens when you click Save.
            </p>
            <div className="flex gap-2">
              <Button
                variant="outline"
                onClick={() => {
                  writeDraft(editSlug, form);
                  setOpen(false);
                }}
              >
                Cancel
              </Button>
              <Button onClick={() => void save()} disabled={saving || !form.title.trim() || !(form.content || "").trim()}>
                {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                Save
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ProjectImportWizard
        open={importOpen}
        onOpenChange={setImportOpen}
        kind="blog"
        onApplied={handleImportApplied}
      />
    </AdminLayout>
  );
}
