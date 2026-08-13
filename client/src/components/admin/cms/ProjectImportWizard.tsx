import { useRef, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { AlertCircle, FileUp, Loader2, Sparkles, Upload } from "lucide-react";
import {
  applyBlogImport,
  applyProjectImport,
  previewBlogImport,
  previewProjectImport,
  BLOG_IMPORT_FIELD_LABELS,
  PROJECT_IMPORT_FIELD_LABELS,
  type ImportReport,
} from "@/services/cmsImportService";

type Kind = "project" | "blog";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  kind: Kind;
  /** Project id (required to apply) or blog id (optional — omit to get a draft-only apply result). */
  targetId?: string;
  onApplied: (result: { changedFields: string[]; project?: Record<string, unknown>; post?: Record<string, unknown> }) => void;
  title?: string;
  description?: string;
};

function confidenceColor(pct: number): string {
  if (pct >= 80) return "text-emerald-700 bg-emerald-50 border-emerald-200";
  if (pct >= 50) return "text-amber-700 bg-amber-50 border-amber-200";
  return "text-red-700 bg-red-50 border-red-200";
}

/**
 * Import wizard: upload a DOCX (or paste a Google Doc URL for projects) and preview a
 * field-by-field confidence report, then apply — with or without overwriting existing values.
 * Shared by the project admin form (`/admin/import/project`) and the blog admin
 * (`/admin/import/blog`).
 */
export default function ProjectImportWizard({
  open,
  onOpenChange,
  kind,
  targetId,
  onApplied,
  title,
  description,
}: Props) {
  const [docUrl, setDocUrl] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [applying, setApplying] = useState(false);
  const [error, setError] = useState("");
  const [preview, setPreview] = useState<ImportReport | null>(null);
  const [overwrite, setOverwrite] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const fieldLabels = kind === "project" ? PROJECT_IMPORT_FIELD_LABELS : BLOG_IMPORT_FIELD_LABELS;
  const supportsGoogleDoc = kind === "project";
  const canApply = kind === "blog" || Boolean(targetId);

  const reset = () => {
    setDocUrl("");
    setFile(null);
    setPreview(null);
    setError("");
    setOverwrite(false);
  };

  const handlePreview = async () => {
    if (!file && !docUrl.trim()) {
      setError(
        supportsGoogleDoc
          ? "Upload a DOCX file or paste a Google Doc link."
          : "Upload a DOCX or HTML file.",
      );
      return;
    }
    setLoading(true);
    setError("");
    setPreview(null);
    try {
      const result =
        kind === "project"
          ? await previewProjectImport({ file: file || undefined, googleDocUrl: file ? undefined : docUrl.trim() })
          : await previewBlogImport({ file: file || undefined });
      setPreview(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Import preview failed");
    } finally {
      setLoading(false);
    }
  };

  const handleApply = async () => {
    if (!preview) return;
    setApplying(true);
    setError("");
    try {
      if (kind === "project") {
        if (!targetId) {
          setError("Save the project first, then apply the import.");
          return;
        }
        const result = await applyProjectImport({ projectId: targetId, report: preview, overwrite });
        onApplied({ changedFields: result.changedFields, project: result.project });
      } else {
        const result = await applyBlogImport({ blogId: targetId, report: preview, overwrite });
        onApplied({ changedFields: result.changedFields, post: result.post });
      }
      onOpenChange(false);
      reset();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Import apply failed");
    } finally {
      setApplying(false);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) reset();
        onOpenChange(next);
      }}
    >
      <DialogContent className="flex max-h-[90vh] max-w-2xl flex-col gap-4 overflow-hidden">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="h-4.5 w-4.5 text-primary" />
            {title || (kind === "project" ? "Import project (DOCX / Google Doc)" : "Import blog post (DOCX / HTML)")}
          </DialogTitle>
          <DialogDescription>
            {description ||
              (kind === "project"
                ? "Upload a Word document or paste a shared Google Docs link. We'll extract fields and show a confidence report before anything is applied."
                : "Upload a Word document or HTML export. We'll extract title, excerpt, and content before anything is applied.")}
          </DialogDescription>
        </DialogHeader>

        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto pr-1">
          <div className={supportsGoogleDoc ? "grid gap-3 sm:grid-cols-2" : "grid gap-3"}>
            <div className="space-y-1.5">
              <Label>Upload {supportsGoogleDoc ? "DOCX" : "DOCX / HTML"}</Label>
              <input
                ref={fileRef}
                type="file"
                accept={supportsGoogleDoc ? ".docx,.doc" : ".docx,.doc,.html,.htm,.txt"}
                className="hidden"
                onChange={(e) => {
                  setFile(e.target.files?.[0] || null);
                  setDocUrl("");
                }}
              />
              <Button
                type="button"
                variant="outline"
                className="w-full justify-start gap-2"
                onClick={() => fileRef.current?.click()}
                disabled={loading}
              >
                <FileUp className="h-4 w-4" />
                {file ? file.name : supportsGoogleDoc ? "Choose .docx file" : "Choose .docx / .html file"}
              </Button>
            </div>
            {supportsGoogleDoc ? (
              <div className="space-y-1.5">
                <Label>Or paste Google Doc URL</Label>
                <Input
                  value={docUrl}
                  onChange={(e) => {
                    setDocUrl(e.target.value);
                    setFile(null);
                  }}
                  placeholder="https://docs.google.com/document/d/.../edit"
                  disabled={loading}
                />
              </div>
            ) : null}
          </div>

          {kind === "project" && !canApply ? (
            <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>Save the project first — Apply requires an existing project id. You can still preview now.</span>
            </div>
          ) : null}

          {error ? (
            <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          ) : null}

          {!preview ? (
            <Button
              type="button"
              onClick={() => void handlePreview()}
              disabled={loading || (!file && !docUrl.trim())}
              className="gap-2"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
              {loading ? "Reading document…" : "Preview import"}
            </Button>
          ) : (
            <div className="space-y-3">
              {preview.warnings?.length ? (
                <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                  {preview.warnings.join(" · ")}
                </div>
              ) : null}
              <div className="rounded-lg border border-border/60">
                <div className="border-b border-border/60 bg-muted/30 px-3 py-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Confidence report {preview.aiAssisted ? "· AI-assisted" : ""}
                </div>
                <div className="max-h-[280px] overflow-y-auto divide-y divide-border/40">
                  {Object.keys(preview.fields).length === 0 ? (
                    <p className="px-3 py-4 text-sm text-muted-foreground">
                      No fields detected — check the document matches the write-up template.
                    </p>
                  ) : (
                    Object.entries(preview.fields).map(([fieldId, entry]) => (
                      <div key={fieldId} className="flex items-start justify-between gap-3 px-3 py-2 text-sm">
                        <div className="min-w-0">
                          <p className="font-medium text-foreground">{fieldLabels[fieldId] || fieldId}</p>
                          {entry.value?.title || entry.value?.body ? (
                            <p className="mt-0.5 truncate text-xs text-muted-foreground">
                              {entry.value.title || entry.value.body}
                            </p>
                          ) : null}
                        </div>
                        <Badge variant="outline" className={`shrink-0 border ${confidenceColor(entry.confidence)}`}>
                          {Math.round(entry.confidence)}%
                        </Badge>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <label className="flex items-center gap-2 text-sm">
                <Checkbox checked={overwrite} onCheckedChange={(v) => setOverwrite(Boolean(v))} />
                Overwrite fields that already have a value
              </label>
            </div>
          )}
        </div>

        <DialogFooter className="gap-2 sm:gap-0">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          {preview ? (
            <>
              <Button type="button" variant="secondary" onClick={() => setPreview(null)} disabled={applying}>
                Back
              </Button>
              <Button type="button" onClick={() => void handleApply()} disabled={applying || !canApply}>
                {applying ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                Apply import
              </Button>
            </>
          ) : null}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
