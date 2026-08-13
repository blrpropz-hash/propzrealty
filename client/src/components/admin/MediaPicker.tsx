import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import {
  Check,
  FileText,
  Film,
  ImageIcon,
  Loader2,
  Search,
  Upload,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { processImageSrc } from "@/lib/imageUtils";
import {
  formatFileSize,
  isImageMedia,
  isVideoMedia,
  listMedia,
  MEDIA_TYPE_OPTIONS,
  uploadMediaFile,
  type MediaAsset,
  type MediaType,
} from "@/services/mediaService";

export type MediaPickerProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Single-select confirm (always called with first selection for backward compat). */
  onSelect: (asset: MediaAsset) => void;
  /** Multi-select confirm. When `multi` is true, prefer this. */
  onSelectMany?: (assets: MediaAsset[]) => void;
  /** Enable multi-select mode. */
  multi?: boolean;
  /** Max selections when multi. */
  max?: number;
  /** Pre-selected asset ids (multi). */
  selectedIds?: string[];
  acceptTypes?: MediaType[];
  title?: string;
  description?: string;
  allowUpload?: boolean;
  folder?: string;
};

const UPLOAD_CONCURRENCY = 4;

async function mapPool<T, R>(items: T[], concurrency: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const results: R[] = [];
  let i = 0;
  const workers = Array.from({ length: Math.min(concurrency, items.length) }, async () => {
    while (i < items.length) {
      const idx = i++;
      results[idx] = await fn(items[idx]);
    }
  });
  await Promise.all(workers);
  return results;
}

function MediaThumb({ asset }: { asset: MediaAsset }) {
  if (isImageMedia(asset)) {
    return (
      <img
        src={processImageSrc(asset.fileUrl)}
        alt={asset.altText || asset.title}
        className="h-full w-full object-cover"
        loading="lazy"
      />
    );
  }
  if (isVideoMedia(asset)) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center gap-1 bg-muted text-muted-foreground">
        <Film className="h-8 w-8" />
        <span className="text-[10px] font-medium uppercase">Video</span>
      </div>
    );
  }
  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-1 bg-muted text-muted-foreground">
      <FileText className="h-8 w-8" />
      <span className="max-w-[90%] truncate px-1 text-[10px] font-medium">{asset.originalName || "File"}</span>
    </div>
  );
}

/**
 * Media Library picker — single or multi select, cursor-style page pagination, parallel uploads.
 */
export default function MediaPicker({
  open,
  onOpenChange,
  onSelect,
  onSelectMany,
  multi = false,
  max = 100,
  selectedIds,
  acceptTypes,
  title = "Choose media",
  description = "Select an asset from the Media Library or upload a new file.",
  allowUpload = true,
  folder,
}: MediaPickerProps) {
  const [q, setQ] = useState("");
  const [mediaType, setMediaType] = useState<MediaType | "">("");
  const [items, setItems] = useState<MediaAsset[]>([]);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [selectedMap, setSelectedMap] = useState<Record<string, MediaAsset>>({});
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const typeFilterOptions = useMemo(() => {
    if (!acceptTypes?.length) return MEDIA_TYPE_OPTIONS;
    return MEDIA_TYPE_OPTIONS.filter((o) => !o.value || acceptTypes.includes(o.value as MediaType));
  }, [acceptTypes]);

  const selectedList = useMemo(() => Object.values(selectedMap), [selectedMap]);

  const load = useCallback(
    async (pageNum = 1, append = false) => {
      if (append) setLoadingMore(true);
      else setLoading(true);
      setError("");
      try {
        const effectiveType =
          mediaType || (acceptTypes?.length === 1 ? acceptTypes[0] : undefined);
        const { data, meta } = await listMedia({
          q,
          mediaType: effectiveType || "",
          folder,
          page: pageNum,
          limit: 48,
          sort: "newest",
        });
        let next = data;
        if (acceptTypes?.length) {
          next = data.filter((a) => acceptTypes.includes(a.mediaType));
        }
        setItems((prev) => (append ? [...prev, ...next] : next));
        setPage(meta?.page || pageNum);
        setPages(meta?.pages || 1);
      } catch {
        setError("Failed to load media.");
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [q, mediaType, folder, acceptTypes],
  );

  useEffect(() => {
    if (!open) return;
    setSelectedMap({});
    setPage(1);
    void load(1, false);
  }, [open, load]);

  useEffect(() => {
    if (!open || !selectedIds?.length) return;
    // Soft-mark known ids once items load
    setSelectedMap((prev) => {
      const next = { ...prev };
      for (const asset of items) {
        if (selectedIds.includes(asset._id) && !next[asset._id]) next[asset._id] = asset;
      }
      return next;
    });
  }, [open, selectedIds, items]);

  const toggleSelect = (asset: MediaAsset) => {
    if (!multi) {
      setSelectedMap({ [asset._id]: asset });
      return;
    }
    setSelectedMap((prev) => {
      const next = { ...prev };
      if (next[asset._id]) {
        delete next[asset._id];
        return next;
      }
      if (Object.keys(next).length >= max) return prev;
      next[asset._id] = asset;
      return next;
    });
  };

  const selectAllInView = () => {
    if (!multi) return;
    setSelectedMap((prev) => {
      const next = { ...prev };
      for (const asset of items) {
        if (Object.keys(next).length >= max) break;
        next[asset._id] = asset;
      }
      return next;
    });
  };

  const handleUpload = async (files: FileList | null) => {
    if (!files?.length) return;
    setUploading(true);
    setProgress(0);
    setError("");
    try {
      const list = Array.from(files);
      let done = 0;
      const uploaded = await mapPool(list, UPLOAD_CONCURRENCY, async (file) => {
        const asset = await uploadMediaFile(file, {
          folder: folder || "general",
          mediaType: acceptTypes?.[0],
          onProgress: () => {
            done += 1;
            setProgress(Math.round((done / list.length) * 100));
          },
        });
        return asset;
      });
      await load(1, false);
      if (multi) {
        setSelectedMap((prev) => {
          const next = { ...prev };
          for (const a of uploaded) {
            if (Object.keys(next).length >= max) break;
            next[a._id] = a;
          }
          return next;
        });
      } else if (uploaded[uploaded.length - 1]) {
        setSelectedMap({ [uploaded[uploaded.length - 1]._id]: uploaded[uploaded.length - 1] });
      }
    } catch {
      setError("Upload failed. Try again.");
    } finally {
      setUploading(false);
      setProgress(0);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const confirm = () => {
    if (!selectedList.length) return;
    if (multi && onSelectMany) {
      onSelectMany(selectedList);
    } else {
      onSelect(selectedList[0]);
      onSelectMany?.(selectedList);
    }
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[90vh] max-w-4xl flex-col gap-4 overflow-hidden">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>
            {description}
            {multi ? ` Multi-select up to ${max}.` : ""}
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-wrap items-end gap-2">
          <div className="relative min-w-[180px] flex-1">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              className="pl-8"
              placeholder="Search…"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") void load(1, false);
              }}
            />
          </div>
          <div className="space-y-1">
            <Label className="text-xs">Type</Label>
            <select
              className="h-10 rounded-md border border-input bg-background px-3 text-sm"
              value={mediaType}
              onChange={(e) => setMediaType(e.target.value as MediaType | "")}
            >
              {typeFilterOptions.map((o) => (
                <option key={o.value || "all"} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>
          <Button type="button" variant="outline" onClick={() => void load(1, false)} disabled={loading}>
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Search"}
          </Button>
          {multi ? (
            <Button type="button" variant="secondary" onClick={selectAllInView}>
              Select all in view
            </Button>
          ) : null}
          {allowUpload ? (
            <>
              <input
                ref={fileRef}
                type="file"
                className="hidden"
                multiple
                accept="image/*,video/mp4,video/webm,application/pdf,.ico"
                onChange={(e) => void handleUpload(e.target.files)}
              />
              <Button type="button" variant="secondary" className="gap-2" disabled={uploading} onClick={() => fileRef.current?.click()}>
                {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                Upload
              </Button>
            </>
          ) : null}
        </div>

        {uploading ? <Progress value={progress} className="h-2" /> : null}
        {error ? <p className="text-sm text-destructive">{error}</p> : null}
        {multi && selectedList.length ? (
          <p className="text-xs text-muted-foreground">{selectedList.length} selected</p>
        ) : null}

        <div className="min-h-0 flex-1 overflow-y-auto rounded-lg border border-border/60 bg-muted/10 p-3">
          {loading && !items.length ? (
            <div className="flex h-40 items-center justify-center text-muted-foreground">
              <Loader2 className="h-6 w-6 animate-spin" />
            </div>
          ) : items.length === 0 ? (
            <div className="flex h-40 flex-col items-center justify-center gap-2 text-sm text-muted-foreground">
              <ImageIcon className="h-8 w-8 opacity-50" />
              No media found
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
              {items.map((asset) => {
                const active = Boolean(selectedMap[asset._id]);
                return (
                  <button
                    key={asset._id}
                    type="button"
                    onClick={() => toggleSelect(asset)}
                    className={cn(
                      "group relative overflow-hidden rounded-xl border bg-background text-left transition",
                      active ? "border-primary ring-2 ring-primary/30" : "border-border/60 hover:border-primary/40",
                    )}
                  >
                    <div className="aspect-square overflow-hidden">
                      <MediaThumb asset={asset} />
                    </div>
                    {active ? (
                      <span className="absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded-full bg-primary text-primary-foreground">
                        <Check className="h-3.5 w-3.5" />
                      </span>
                    ) : null}
                    <div className="space-y-0.5 p-2">
                      <p className="truncate text-xs font-medium">{asset.title || asset.originalName}</p>
                      <div className="flex items-center gap-1">
                        <Badge variant="secondary" className="text-[10px]">
                          {asset.mediaType}
                        </Badge>
                        <span className="text-[10px] text-muted-foreground">{formatFileSize(asset.fileSize)}</span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
          {page < pages ? (
            <div className="mt-3 flex justify-center">
              <Button
                type="button"
                variant="outline"
                disabled={loadingMore}
                onClick={() => void load(page + 1, true)}
              >
                {loadingMore ? <Loader2 className="h-4 w-4 animate-spin" /> : "Load more"}
              </Button>
            </div>
          ) : null}
        </div>

        <DialogFooter className="gap-2 sm:gap-0">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="button" disabled={!selectedList.length} onClick={confirm}>
            {multi ? `Use ${selectedList.length || ""} selected` : "Use selected"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
