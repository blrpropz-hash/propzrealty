import { useCallback, useEffect, useRef, useState, type ReactNode, type KeyboardEvent } from "react";
import {
  Bold,
  Heading2,
  ImagePlus,
  Link2,
  List,
  ListOrdered,
  Minus,
  Quote,
  Redo2,
  Undo2,
  Eye,
  PenLine,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { BlogContent } from "@/lib/blogContent";
import { apiClient } from "@/lib/apiClient";
import { processImageSrc } from "@/lib/imageUtils";
import { cn } from "@/lib/utils";
import {
  applyBulletList,
  applyHeading,
  applyNumberedList,
  applyQuote,
  insertDivider,
  insertImage,
  insertLink,
  wrapBold,
  type EditorSelection,
  type EditorSnapshot,
} from "@/lib/blogMarkdownOps";

type Props = {
  value: string;
  onChange: (next: string) => void;
  className?: string;
  /** Optional fields so Preview matches the public post layout. */
  previewTitle?: string;
  previewExcerpt?: string;
  previewCoverUrl?: string;
};

type HistoryState = {
  past: EditorSnapshot[];
  present: EditorSnapshot;
  future: EditorSnapshot[];
};

function isMac(): boolean {
  if (typeof navigator === "undefined") return false;
  return /Mac|iPhone|iPad|iPod/i.test(navigator.platform || navigator.userAgent);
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

function ToolbarButton({
  label,
  onClick,
  active,
  disabled,
  children,
}: {
  label: string;
  onClick: () => void;
  active?: boolean;
  disabled?: boolean;
  children: ReactNode;
}) {
  return (
    <Button
      type="button"
      variant={active ? "secondary" : "ghost"}
      size="sm"
      className={cn("h-8 w-8 shrink-0 p-0", active && "bg-muted")}
      title={label}
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
    >
      {children}
    </Button>
  );
}

export function BlogMarkdownEditor({
  value,
  onChange,
  className,
  previewTitle,
  previewExcerpt,
  previewCoverUrl,
}: Props) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const selectionRef = useRef<EditorSelection>({ start: 0, end: 0 });
  const historyRef = useRef<HistoryState>({
    past: [],
    present: { value, selection: { start: 0, end: 0 } },
    future: [],
  });
  const [tab, setTab] = useState<"editor" | "preview">("editor");
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);

  const [linkOpen, setLinkOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState("https://");
  const [linkLabel, setLinkLabel] = useState("");

  const [imageOpen, setImageOpen] = useState(false);
  const [imageUrl, setImageUrl] = useState("");
  const [imageCaption, setImageCaption] = useState("");
  const [uploading, setUploading] = useState(false);
  const [uploadPct, setUploadPct] = useState(0);
  const [uploadError, setUploadError] = useState("");

  const syncHistoryFlags = useCallback(() => {
    setCanUndo(historyRef.current.past.length > 0);
    setCanRedo(historyRef.current.future.length > 0);
  }, []);

  const rememberSelection = useCallback(() => {
    const el = textareaRef.current;
    if (!el) return;
    selectionRef.current = { start: el.selectionStart, end: el.selectionEnd };
  }, []);

  const applySnapshot = useCallback(
    (snapshot: EditorSnapshot, pushHistory: boolean) => {
      if (pushHistory) {
        const hist = historyRef.current;
        hist.past = [...hist.past.slice(-49), hist.present];
        hist.present = snapshot;
        hist.future = [];
        syncHistoryFlags();
      } else {
        historyRef.current.present = snapshot;
      }
      onChange(snapshot.value);
      requestAnimationFrame(() => {
        const el = textareaRef.current;
        if (!el) return;
        el.focus();
        el.setSelectionRange(snapshot.selection.start, snapshot.selection.end);
        selectionRef.current = snapshot.selection;
      });
    },
    [onChange, syncHistoryFlags],
  );

  const runTransform = useCallback(
    (fn: (value: string, selection: EditorSelection) => EditorSnapshot) => {
      rememberSelection();
      const selection = selectionRef.current;
      const snapshot = fn(value, selection);
      applySnapshot(snapshot, true);
    },
    [applySnapshot, rememberSelection, value],
  );

  const undo = useCallback(() => {
    const hist = historyRef.current;
    if (!hist.past.length) return;
    const previous = hist.past[hist.past.length - 1];
    hist.past = hist.past.slice(0, -1);
    hist.future = [hist.present, ...hist.future];
    hist.present = previous;
    syncHistoryFlags();
    onChange(previous.value);
    requestAnimationFrame(() => {
      const el = textareaRef.current;
      if (!el) return;
      el.focus();
      el.setSelectionRange(previous.selection.start, previous.selection.end);
      selectionRef.current = previous.selection;
    });
  }, [onChange, syncHistoryFlags]);

  const redo = useCallback(() => {
    const hist = historyRef.current;
    if (!hist.future.length) return;
    const next = hist.future[0];
    hist.future = hist.future.slice(1);
    hist.past = [...hist.past, hist.present];
    hist.present = next;
    syncHistoryFlags();
    onChange(next.value);
    requestAnimationFrame(() => {
      const el = textareaRef.current;
      if (!el) return;
      el.focus();
      el.setSelectionRange(next.selection.start, next.selection.end);
      selectionRef.current = next.selection;
    });
  }, [onChange, syncHistoryFlags]);

  useEffect(() => {
    const present = historyRef.current.present;
    if (present.value !== value) {
      historyRef.current.present = { value, selection: selectionRef.current };
    }
  }, [value]);

  const openLinkDialog = useCallback(() => {
    rememberSelection();
    const { start, end } = selectionRef.current;
    setLinkLabel(value.slice(start, end));
    setLinkUrl("https://");
    setLinkOpen(true);
  }, [rememberSelection, value]);

  const confirmLink = () => {
    const snapshot = insertLink(value, selectionRef.current, linkUrl, linkLabel || undefined);
    applySnapshot(snapshot, true);
    setLinkOpen(false);
  };

  const openImagePicker = () => {
    rememberSelection();
    setUploadError("");
    setUploadPct(0);
    setImageUrl("");
    setImageCaption("");
    fileInputRef.current?.click();
  };

  const onFileChosen = async (file: File | undefined) => {
    if (!file) return;
    setUploading(true);
    setUploadError("");
    setUploadPct(0);
    setImageOpen(true);
    try {
      const url = await uploadAdminFile(file, "", setUploadPct);
      setImageUrl(url);
      setImageCaption(file.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " "));
      setUploadPct(100);
    } catch {
      setUploadError("Upload failed. Please try again.");
    } finally {
      setUploading(false);
    }
  };

  const confirmImage = () => {
    if (!imageUrl.trim()) return;
    const snapshot = insertImage(value, selectionRef.current, imageUrl, imageCaption);
    applySnapshot(snapshot, true);
    setImageOpen(false);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    const meta = isMac() ? event.metaKey : event.ctrlKey;
    if (!meta) return;

    const key = event.key.toLowerCase();
    if (key === "b" && !event.shiftKey) {
      event.preventDefault();
      runTransform(wrapBold);
      return;
    }
    if (key === "k" && !event.shiftKey) {
      event.preventDefault();
      openLinkDialog();
      return;
    }
    if (key === "z" && !event.shiftKey) {
      event.preventDefault();
      undo();
      return;
    }
    if (key === "y" || (key === "z" && event.shiftKey)) {
      event.preventDefault();
      redo();
      return;
    }
    if (event.shiftKey && event.code === "Digit7") {
      event.preventDefault();
      runTransform(applyNumberedList);
      return;
    }
    if (event.shiftKey && event.code === "Digit8") {
      event.preventDefault();
      runTransform(applyBulletList);
    }
  };

  const mod = isMac() ? "⌘" : "Ctrl";

  return (
    <div className={cn("overflow-hidden rounded-xl border border-border/70 bg-card", className)}>
      <Tabs value={tab} onValueChange={(v) => setTab(v as "editor" | "preview")}>
        <div className="sticky top-0 z-10 border-b border-border/60 bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/80">
          <div className="flex flex-wrap items-center justify-between gap-2 px-2 py-2 sm:px-3">
            <TabsList className="h-9">
              <TabsTrigger value="editor" className="gap-1.5 text-xs sm:text-sm">
                <PenLine className="h-3.5 w-3.5" />
                Editor
              </TabsTrigger>
              <TabsTrigger value="preview" className="gap-1.5 text-xs sm:text-sm">
                <Eye className="h-3.5 w-3.5" />
                Preview
              </TabsTrigger>
            </TabsList>
            <p className="hidden text-[11px] text-muted-foreground md:block">
              Buttons insert the same format the public blog already understands.
            </p>
          </div>

          {tab === "editor" ? (
            <div className="flex flex-wrap items-center gap-0.5 border-t border-border/40 px-1.5 py-1.5 sm:px-2">
              <ToolbarButton label={`Bold (${mod}+B)`} onClick={() => runTransform(wrapBold)}>
                <Bold className="h-4 w-4" />
              </ToolbarButton>
              <ToolbarButton label="Heading" onClick={() => runTransform(applyHeading)}>
                <Heading2 className="h-4 w-4" />
              </ToolbarButton>
              <ToolbarButton label={`Link (${mod}+K)`} onClick={openLinkDialog}>
                <Link2 className="h-4 w-4" />
              </ToolbarButton>
              <ToolbarButton label="Quote" onClick={() => runTransform(applyQuote)}>
                <Quote className="h-4 w-4" />
              </ToolbarButton>
              <ToolbarButton label={`Bullet list (${mod}+Shift+8)`} onClick={() => runTransform(applyBulletList)}>
                <List className="h-4 w-4" />
              </ToolbarButton>
              <ToolbarButton
                label={`Numbered list (${mod}+Shift+7)`}
                onClick={() => runTransform(applyNumberedList)}
              >
                <ListOrdered className="h-4 w-4" />
              </ToolbarButton>
              <ToolbarButton label="Divider" onClick={() => runTransform(insertDivider)}>
                <Minus className="h-4 w-4" />
              </ToolbarButton>
              <ToolbarButton label="Image" onClick={openImagePicker}>
                <ImagePlus className="h-4 w-4" />
              </ToolbarButton>
              <div className="mx-1 hidden h-5 w-px bg-border sm:block" />
              <ToolbarButton label={`Undo (${mod}+Z)`} onClick={undo} disabled={!canUndo}>
                <Undo2 className="h-4 w-4" />
              </ToolbarButton>
              <ToolbarButton label={`Redo (${mod}+Y)`} onClick={redo} disabled={!canRedo}>
                <Redo2 className="h-4 w-4" />
              </ToolbarButton>
            </div>
          ) : null}
        </div>

        <TabsContent value="editor" className="mt-0 focus-visible:outline-none">
          <Textarea
            ref={textareaRef}
            value={value}
            onChange={(e) => {
              const next = e.target.value;
              const selection = {
                start: e.target.selectionStart,
                end: e.target.selectionEnd,
              };
              selectionRef.current = selection;
              const hist = historyRef.current;
              hist.past = [...hist.past.slice(-49), hist.present];
              hist.present = { value: next, selection };
              hist.future = [];
              syncHistoryFlags();
              onChange(next);
            }}
            onSelect={rememberSelection}
            onClick={rememberSelection}
            onKeyUp={rememberSelection}
            onKeyDown={onKeyDown}
            rows={18}
            spellCheck
            className="min-h-[22rem] resize-y rounded-none border-0 bg-transparent px-4 py-4 font-mono text-[13px] leading-relaxed shadow-none focus-visible:ring-0 md:min-h-[26rem] md:text-sm"
            placeholder={"Write your expert review…\n\nUse the toolbar for headings, bold, links, lists, and images."}
          />
        </TabsContent>

        <TabsContent value="preview" className="mt-0 focus-visible:outline-none">
          <div className="max-h-[32rem] overflow-y-auto bg-background px-4 py-6 md:px-8">
            {value.trim() || previewTitle || previewExcerpt ? (
              <article className="mx-auto max-w-3xl">
                {previewTitle ? (
                  <header className="mb-8">
                    <h1 className="font-display text-3xl font-bold leading-tight text-foreground md:text-[2.35rem]">
                      {previewTitle}
                    </h1>
                    {previewExcerpt ? (
                      <p className="mt-4 text-lg leading-relaxed text-muted-foreground">{previewExcerpt}</p>
                    ) : null}
                  </header>
                ) : null}
                {previewCoverUrl ? (
                  <div className="mb-10 overflow-hidden rounded-2xl border border-border/50 shadow-card">
                    <img
                      src={processImageSrc(previewCoverUrl) || previewCoverUrl}
                      alt={previewTitle || "Cover"}
                      className="aspect-[16/10] w-full object-cover"
                    />
                  </div>
                ) : null}
                {value.trim() ? (
                  <BlogContent content={value} />
                ) : (
                  <p className="text-sm text-muted-foreground">Add body content to preview the article.</p>
                )}
              </article>
            ) : (
              <p className="py-16 text-center text-sm text-muted-foreground">
                Nothing to preview yet — write in the Editor tab.
              </p>
            )}
          </div>
        </TabsContent>
      </Tabs>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/jpg,image/png,image/webp"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          void onFileChosen(file);
        }}
      />

      <Dialog open={linkOpen} onOpenChange={setLinkOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Insert link</DialogTitle>
            <DialogDescription>
              Creates <code className="text-xs">[text](url)</code> — the same format the public blog already uses.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-3">
            <div className="space-y-1">
              <Label>Link text</Label>
              <Input value={linkLabel} onChange={(e) => setLinkLabel(e.target.value)} placeholder="Visit project" />
            </div>
            <div className="space-y-1">
              <Label>URL</Label>
              <Input
                value={linkUrl}
                onChange={(e) => setLinkUrl(e.target.value)}
                placeholder="https://… or /projects/…"
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    confirmLink();
                  }
                }}
              />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setLinkOpen(false)}>
              Cancel
            </Button>
            <Button type="button" onClick={confirmLink} disabled={!linkUrl.trim()}>
              Insert link
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={imageOpen} onOpenChange={setImageOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Insert image</DialogTitle>
            <DialogDescription>
              Uploads via the existing admin endpoint, then inserts{" "}
              <code className="text-xs">![caption](url)</code>.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-3">
            {uploading || uploadPct > 0 ? (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>{uploading ? "Uploading…" : "Uploaded"}</span>
                  <span>{uploadPct}%</span>
                </div>
                <Progress value={uploadPct} className="h-2" />
              </div>
            ) : null}
            {uploadError ? <p className="text-sm text-destructive">{uploadError}</p> : null}
            {imageUrl ? (
              <div className="overflow-hidden rounded-lg border border-border/60 bg-muted/20">
                <img
                  src={processImageSrc(imageUrl) || imageUrl}
                  alt={imageCaption || "Upload preview"}
                  className="mx-auto h-auto max-h-64 w-full object-contain"
                />
              </div>
            ) : null}
            <div className="space-y-1">
              <Label>Caption</Label>
              <Input
                value={imageCaption}
                onChange={(e) => setImageCaption(e.target.value)}
                placeholder="Describe the photo"
                disabled={uploading || !imageUrl}
              />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setImageOpen(false)}>
              Cancel
            </Button>
            <Button type="button" onClick={confirmImage} disabled={uploading || !imageUrl.trim()}>
              {uploading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              Insert image
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
