import { useCallback, useEffect, useRef, useState } from "react";
import AdminLayout from "@/components/admin/AdminLayout";
import MediaPicker from "@/components/admin/MediaPicker";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  AlertCircle,
  CheckCircle,
  FileText,
  Film,
  Grid3X3,
  ImageIcon,
  LayoutList,
  Loader2,
  RefreshCw,
  Search,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { processImageSrc } from "@/lib/imageUtils";
import {
  deleteMedia,
  formatFileSize,
  getMediaById,
  getMediaFolders,
  isImageMedia,
  isVideoMedia,
  listMedia,
  MEDIA_TYPE_OPTIONS,
  updateMedia,
  uploadMediaFile,
  type MediaAsset,
  type MediaType,
  type MediaUsageRef,
} from "@/services/mediaService";

type ViewMode = "grid" | "list";
type QueueItem = {
  id: string;
  file: File;
  progress: number;
  status: "pending" | "uploading" | "done" | "error";
  error?: string;
  result?: MediaAsset;
};

function Thumb({ asset, className }: { asset: MediaAsset; className?: string }) {
  if (isImageMedia(asset)) {
    return (
      <img
        src={processImageSrc(asset.fileUrl)}
        alt={asset.altText || asset.title}
        className={cn("object-cover", className)}
        loading="lazy"
      />
    );
  }
  if (isVideoMedia(asset)) {
    return (
      <div className={cn("flex flex-col items-center justify-center gap-1 bg-muted text-muted-foreground", className)}>
        <Film className="h-7 w-7" />
        <span className="text-[10px] uppercase">Video</span>
      </div>
    );
  }
  return (
    <div className={cn("flex flex-col items-center justify-center gap-1 bg-muted text-muted-foreground", className)}>
      <FileText className="h-7 w-7" />
      <span className="max-w-[90%] truncate px-1 text-[10px]">{asset.originalName || "Doc"}</span>
    </div>
  );
}

export default function AdminMediaLibrary() {
  const [view, setView] = useState<ViewMode>("grid");
  const [q, setQ] = useState("");
  const [mediaType, setMediaType] = useState<MediaType | "">("");
  const [folder, setFolder] = useState("");
  const [sort, setSort] = useState<"newest" | "oldest" | "name" | "size">("newest");
  const [page, setPage] = useState(1);
  const [items, setItems] = useState<MediaAsset[]>([]);
  const [folders, setFolders] = useState<string[]>([]);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");
  const [selected, setSelected] = useState<MediaAsset | null>(null);
  const [usage, setUsage] = useState<MediaUsageRef[]>([]);
  const [saving, setSaving] = useState(false);
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [dragOver, setDragOver] = useState(false);
  const [pickerDemoOpen, setPickerDemoOpen] = useState(false);
  const [pickerDemoUrl, setPickerDemoUrl] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const limit = 24;

  const loadFolders = useCallback(async () => {
    try {
      setFolders(await getMediaFolders());
    } catch {
      // ignore
    }
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const { data, meta } = await listMedia({ q, mediaType, folder, sort, page, limit });
      setItems(data);
      setTotal(meta?.total ?? data.length);
      setPages(meta?.pages ?? 1);
    } catch {
      setError("Failed to load media library.");
    } finally {
      setLoading(false);
    }
  }, [q, mediaType, folder, sort, page]);

  useEffect(() => {
    void load();
    void loadFolders();
  }, [load, loadFolders]);

  const openDetails = async (asset: MediaAsset) => {
    setSelected(asset);
    setUsage([]);
    try {
      const detail = await getMediaById(asset._id);
      setSelected(detail.data);
      setUsage(detail.usage);
    } catch {
      // keep list item
    }
  };

  const processQueue = async (itemsToUpload: QueueItem[]) => {
    for (const item of itemsToUpload) {
      setQueue((prev) =>
        prev.map((qItem) => (qItem.id === item.id ? { ...qItem, status: "uploading", progress: 0 } : qItem)),
      );
      try {
        const result = await uploadMediaFile(item.file, {
          folder: folder || "general",
          mediaType: mediaType || undefined,
          onProgress: (pct) => {
            setQueue((prev) => prev.map((qItem) => (qItem.id === item.id ? { ...qItem, progress: pct } : qItem)));
          },
        });
        setQueue((prev) =>
          prev.map((qItem) =>
            qItem.id === item.id ? { ...qItem, status: "done", progress: 100, result } : qItem,
          ),
        );
      } catch (err) {
        setQueue((prev) =>
          prev.map((qItem) =>
            qItem.id === item.id
              ? {
                  ...qItem,
                  status: "error",
                  error: err instanceof Error ? err.message : "Upload failed",
                }
              : qItem,
          ),
        );
      }
    }
    await load();
    await loadFolders();
    setSuccess("Upload finished.");
  };

  const enqueueFiles = (fileList: FileList | File[]) => {
    const files = Array.from(fileList);
    if (!files.length) return;
    const next: QueueItem[] = files.map((file) => ({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      file,
      progress: 0,
      status: "pending" as const,
    }));
    setQueue((prev) => [...next, ...prev]);
    void processQueue(next);
  };

  const retryItem = (id: string) => {
    const item = queue.find((qItem) => qItem.id === id);
    if (!item) return;
    const retry: QueueItem = { ...item, status: "pending", progress: 0, error: undefined };
    setQueue((prev) => prev.map((qItem) => (qItem.id === id ? retry : qItem)));
    void processQueue([retry]);
  };

  const handleSaveDetails = async () => {
    if (!selected) return;
    setSaving(true);
    setError("");
    try {
      const updated = await updateMedia(selected._id, {
        title: selected.title,
        altText: selected.altText,
        description: selected.description,
        tags: selected.tags,
        folder: selected.folder,
        mediaType: selected.mediaType,
      });
      setSelected(updated);
      setItems((prev) => prev.map((i) => (i._id === updated._id ? updated : i)));
      setSuccess("Media details saved.");
      await loadFolders();
    } catch {
      setError("Failed to save media details.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (force = false) => {
    if (!selected) return;
    setSaving(true);
    setError("");
    try {
      await deleteMedia(selected._id, force);
      setSuccess("Media deleted.");
      setSelected(null);
      setUsage([]);
      await load();
    } catch (err: unknown) {
      const e = err as { inUse?: boolean; usage?: MediaUsageRef[]; message?: string };
      if (e.inUse) {
        setUsage(e.usage || []);
        setError(
          "This file appears to be in use. Review references below, then confirm delete if you still want to remove it.",
        );
      } else {
        setError(e.message || "Failed to delete media.");
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl font-bold text-foreground">Media Library</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Central library for images, videos, documents, brochures, logos, and icons.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" onClick={() => setPickerDemoOpen(true)}>
              Open Media Picker
            </Button>
            <Button type="button" className="gap-2" onClick={() => fileInputRef.current?.click()}>
              <Upload className="h-4 w-4" />
              Upload
            </Button>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              className="hidden"
              accept="image/*,video/mp4,video/webm,application/pdf,.ico"
              onChange={(e) => {
                if (e.target.files) enqueueFiles(e.target.files);
                e.target.value = "";
              }}
            />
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

        {pickerDemoUrl ? (
          <Alert>
            <ImageIcon className="h-4 w-4" />
            <AlertDescription>
              Picker selected: <a className="underline" href={pickerDemoUrl} target="_blank" rel="noreferrer">{pickerDemoUrl}</a>
            </AlertDescription>
          </Alert>
        ) : null}

        <Card
          className={cn(
            "border-dashed transition-colors",
            dragOver ? "border-primary bg-primary/5" : "border-border/60",
          )}
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragOver(false);
            if (e.dataTransfer.files?.length) enqueueFiles(e.dataTransfer.files);
          }}
        >
          <CardContent className="flex flex-col items-center justify-center gap-2 py-8 text-center">
            <Upload className="h-8 w-8 text-muted-foreground" />
            <p className="text-sm font-medium">Drag & drop files here, or use Upload</p>
            <p className="text-xs text-muted-foreground">Images, PDF, MP4/WEBM, ICO · single or multiple</p>
          </CardContent>
        </Card>

        {queue.length > 0 ? (
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Upload queue</CardTitle>
              <CardDescription>Progress and retry for failed items</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {queue.slice(0, 12).map((item) => (
                <div key={item.id} className="rounded-lg border border-border/60 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-sm font-medium">{item.file.name}</p>
                    <div className="flex items-center gap-2">
                      <Badge variant="secondary">{item.status}</Badge>
                      {item.status === "error" ? (
                        <Button type="button" size="sm" variant="outline" className="gap-1" onClick={() => retryItem(item.id)}>
                          <RefreshCw className="h-3.5 w-3.5" /> Retry
                        </Button>
                      ) : null}
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        className="h-8 w-8"
                        onClick={() => setQueue((prev) => prev.filter((qItem) => qItem.id !== item.id))}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                  {(item.status === "uploading" || item.status === "pending") && (
                    <Progress value={item.progress} className="mt-2 h-2" />
                  )}
                  {item.error ? <p className="mt-1 text-xs text-destructive">{item.error}</p> : null}
                </div>
              ))}
            </CardContent>
          </Card>
        ) : null}

        <div className="flex flex-wrap items-end gap-2">
          <div className="relative min-w-[200px] flex-1">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              className="pl-8"
              placeholder="Search title, alt, tags…"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  setPage(1);
                  void load();
                }
              }}
            />
          </div>
          <div className="space-y-1">
            <Label className="text-xs">Type</Label>
            <select
              className="h-10 rounded-md border border-input bg-background px-3 text-sm"
              value={mediaType}
              onChange={(e) => {
                setMediaType(e.target.value as MediaType | "");
                setPage(1);
              }}
            >
              {MEDIA_TYPE_OPTIONS.map((o) => (
                <option key={o.value || "all"} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1">
            <Label className="text-xs">Folder</Label>
            <select
              className="h-10 rounded-md border border-input bg-background px-3 text-sm"
              value={folder}
              onChange={(e) => {
                setFolder(e.target.value);
                setPage(1);
              }}
            >
              <option value="">All folders</option>
              {folders.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1">
            <Label className="text-xs">Sort</Label>
            <select
              className="h-10 rounded-md border border-input bg-background px-3 text-sm"
              value={sort}
              onChange={(e) => {
                setSort(e.target.value as typeof sort);
                setPage(1);
              }}
            >
              <option value="newest">Newest</option>
              <option value="oldest">Oldest</option>
              <option value="name">Name</option>
              <option value="size">Size</option>
            </select>
          </div>
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              setPage(1);
              void load();
            }}
          >
            Apply
          </Button>
          <div className="ml-auto flex gap-1">
            <Button type="button" variant={view === "grid" ? "default" : "outline"} size="icon" onClick={() => setView("grid")}>
              <Grid3X3 className="h-4 w-4" />
            </Button>
            <Button type="button" variant={view === "list" ? "default" : "outline"} size="icon" onClick={() => setView("list")}>
              <LayoutList className="h-4 w-4" />
            </Button>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
          <div>
            {loading ? (
              <div className="flex h-48 items-center justify-center text-muted-foreground">
                <Loader2 className="h-6 w-6 animate-spin" />
              </div>
            ) : items.length === 0 ? (
              <Card>
                <CardContent className="flex h-48 flex-col items-center justify-center gap-2 text-sm text-muted-foreground">
                  <ImageIcon className="h-8 w-8 opacity-50" />
                  No media yet. Upload files to get started.
                </CardContent>
              </Card>
            ) : view === "grid" ? (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
                {items.map((asset) => (
                  <button
                    key={asset._id}
                    type="button"
                    onClick={() => void openDetails(asset)}
                    className={cn(
                      "overflow-hidden rounded-xl border bg-card text-left transition hover:border-primary/40",
                      selected?._id === asset._id ? "border-primary ring-2 ring-primary/20" : "border-border/60",
                    )}
                  >
                    <div className="aspect-square overflow-hidden">
                      <Thumb asset={asset} className="h-full w-full" />
                    </div>
                    <div className="space-y-1 p-2.5">
                      <p className="truncate text-xs font-semibold">{asset.title || asset.originalName}</p>
                      <div className="flex items-center justify-between gap-1">
                        <Badge variant="secondary" className="text-[10px]">
                          {asset.mediaType}
                        </Badge>
                        <span className="text-[10px] text-muted-foreground">{formatFileSize(asset.fileSize)}</span>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            ) : (
              <div className="overflow-hidden rounded-xl border border-border/60">
                <table className="w-full text-sm">
                  <thead className="bg-muted/40 text-left text-xs text-muted-foreground">
                    <tr>
                      <th className="px-3 py-2 font-medium">Preview</th>
                      <th className="px-3 py-2 font-medium">Title</th>
                      <th className="px-3 py-2 font-medium">Type</th>
                      <th className="px-3 py-2 font-medium">Folder</th>
                      <th className="px-3 py-2 font-medium">Size</th>
                      <th className="px-3 py-2 font-medium">Created</th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((asset) => (
                      <tr
                        key={asset._id}
                        className={cn(
                          "cursor-pointer border-t border-border/50 hover:bg-muted/30",
                          selected?._id === asset._id && "bg-primary/5",
                        )}
                        onClick={() => void openDetails(asset)}
                      >
                        <td className="px-3 py-2">
                          <div className="h-10 w-10 overflow-hidden rounded-md">
                            <Thumb asset={asset} className="h-full w-full" />
                          </div>
                        </td>
                        <td className="max-w-[180px] truncate px-3 py-2 font-medium">{asset.title || asset.originalName}</td>
                        <td className="px-3 py-2">
                          <Badge variant="secondary">{asset.mediaType}</Badge>
                        </td>
                        <td className="px-3 py-2 text-muted-foreground">{asset.folder}</td>
                        <td className="px-3 py-2 text-muted-foreground">{formatFileSize(asset.fileSize)}</td>
                        <td className="px-3 py-2 text-muted-foreground">
                          {asset.createdAt ? new Date(asset.createdAt).toLocaleDateString() : "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <div className="mt-4 flex items-center justify-between text-sm text-muted-foreground">
              <span>
                {total} asset{total === 1 ? "" : "s"} · page {page} of {pages}
              </span>
              <div className="flex gap-2">
                <Button type="button" variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                  Previous
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={page >= pages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                </Button>
              </div>
            </div>
          </div>

          <Card className="h-fit lg:sticky lg:top-4">
            <CardHeader>
              <CardTitle className="text-base">Media details</CardTitle>
              <CardDescription>{selected ? "Edit metadata and preview" : "Select an asset"}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {!selected ? (
                <p className="text-sm text-muted-foreground">Click a file to preview and edit details.</p>
              ) : (
                <>
                  <div className="aspect-video overflow-hidden rounded-lg border border-border/60 bg-muted/20">
                    {isImageMedia(selected) ? (
                      <img src={selected.fileUrl} alt={selected.altText || selected.title} className="h-full w-full object-contain" />
                    ) : isVideoMedia(selected) ? (
                      <video src={selected.fileUrl} controls className="h-full w-full object-contain" />
                    ) : (
                      <div className="flex h-full flex-col items-center justify-center gap-2 p-4 text-center text-sm">
                        <FileText className="h-10 w-10 text-muted-foreground" />
                        <a href={selected.fileUrl} target="_blank" rel="noreferrer" className="text-primary underline">
                          Open file
                        </a>
                      </div>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <Label>Title</Label>
                    <Input value={selected.title} onChange={(e) => setSelected({ ...selected, title: e.target.value })} />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Alt text</Label>
                    <Input value={selected.altText} onChange={(e) => setSelected({ ...selected, altText: e.target.value })} />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Description</Label>
                    <Textarea
                      rows={3}
                      value={selected.description}
                      onChange={(e) => setSelected({ ...selected, description: e.target.value })}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Tags (comma-separated)</Label>
                    <Input
                      value={(selected.tags || []).join(", ")}
                      onChange={(e) =>
                        setSelected({
                          ...selected,
                          tags: e.target.value
                            .split(/[,;]+/)
                            .map((t) => t.trim())
                            .filter(Boolean),
                        })
                      }
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-1.5">
                      <Label>Folder</Label>
                      <Input value={selected.folder} onChange={(e) => setSelected({ ...selected, folder: e.target.value })} />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Media type</Label>
                      <select
                        className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                        value={selected.mediaType}
                        onChange={(e) => setSelected({ ...selected, mediaType: e.target.value as MediaType })}
                      >
                        {MEDIA_TYPE_OPTIONS.filter((o) => o.value).map((o) => (
                          <option key={o.value} value={o.value}>
                            {o.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="rounded-lg bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
                    <p>Created: {selected.createdAt ? new Date(selected.createdAt).toLocaleString() : "—"}</p>
                    <p>Size: {formatFileSize(selected.fileSize)}</p>
                    <p>
                      Dimensions:{" "}
                      {selected.width && selected.height ? `${selected.width} × ${selected.height}` : "—"}
                    </p>
                    <p className="mt-1 break-all">URL: {selected.fileUrl}</p>
                  </div>

                  {usage.length > 0 ? (
                    <div className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900">
                      <p className="mb-1 font-semibold">Appears to be in use:</p>
                      <ul className="list-disc space-y-0.5 pl-4">
                        {usage.map((u, i) => (
                          <li key={`${u.source}-${u.label}-${i}`}>
                            {u.source}: {u.label}
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : null}

                  <div className="flex flex-wrap gap-2">
                    <Button type="button" onClick={() => void handleSaveDetails()} disabled={saving}>
                      {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                      Save details
                    </Button>
                    <Button type="button" variant="destructive" className="gap-1" disabled={saving} onClick={() => void handleDelete(false)}>
                      <Trash2 className="h-4 w-4" />
                      Delete
                    </Button>
                    {usage.length > 0 || error.includes("in use") ? (
                      <Button type="button" variant="outline" disabled={saving} onClick={() => void handleDelete(true)}>
                        Force delete
                      </Button>
                    ) : null}
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <MediaPicker
        open={pickerDemoOpen}
        onOpenChange={setPickerDemoOpen}
        title="Media Picker"
        description="Reusable picker for Homepage, Projects, Branding, SEO, and more."
        onSelect={(asset) => setPickerDemoUrl(asset.fileUrl)}
      />
    </AdminLayout>
  );
}
