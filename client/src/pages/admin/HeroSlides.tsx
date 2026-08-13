import { useCallback, useEffect, useMemo, useState } from "react";
import AdminLayout from "@/components/admin/AdminLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import {
  AlertCircle,
  CheckCircle,
  GripVertical,
  ImageIcon,
  Loader2,
  Plus,
  Save,
  Trash2,
  Eye,
} from "lucide-react";
import {
  createAdminHeroSlide,
  deleteAdminHeroSlide,
  getAdminHeroSlides,
  reorderAdminHeroSlides,
  seedStarterHeroSlides,
  updateAdminHeroSlide,
  uploadHeroSlideImage,
  type HeroSlide,
} from "@/services/heroSlideService";

const EMPTY_FORM: Partial<HeroSlide> = {
  heading: "",
  subtitle: "",
  cta1Label: "",
  cta1Url: "",
  cta2Label: "",
  cta2Url: "",
  overlayStrength: 0,
  textAlignment: "left",
  animationType: "fade",
  isEnabled: true,
  showText: false,
  scheduleStart: null,
  scheduleEnd: null,
};

export default function AdminHeroSlides() {
  const [slides, setSlides] = useState<HeroSlide[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [form, setForm] = useState<Partial<HeroSlide>>(EMPTY_FORM);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");
  const [dragId, setDragId] = useState<string | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);

  const selected = useMemo(() => slides.find((s) => s._id === selectedId) || null, [slides, selectedId]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getAdminHeroSlides();
      setSlides(data);
      if (!selectedId && data[0]) setSelectedId(data[0]._id);
    } catch {
      setError("Failed to load hero slides.");
    } finally {
      setLoading(false);
    }
  }, [selectedId]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (selected) {
      setForm({ ...selected });
    } else {
      setForm(EMPTY_FORM);
    }
  }, [selected]);

  const handleCreate = async () => {
    setSaving(true);
    setError("");
    try {
      const res = await createAdminHeroSlide({ ...EMPTY_FORM, overlayStrength: 0, showText: false });
      await load();
      setSelectedId(res.data._id);
      setSuccess("New slide created. Upload a 2560×1080 banner image.");
    } catch {
      setError("Failed to create slide.");
    } finally {
      setSaving(false);
    }
  };

  const handleSeedStarters = async () => {
    if (
      !window.confirm(
        "Install / replace homepage banners with the 2 starter creatives? Existing slides will be removed.",
      )
    )
      return;
    setSaving(true);
    setError("");
    try {
      const res = await seedStarterHeroSlides({ replace: true });
      await load();
      if (res.data?.[0]?._id) setSelectedId(res.data[0]._id);
      setSuccess(res.message || "Starter banners installed.");
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        "Failed to install starter banners.";
      setError(msg);
    } finally {
      setSaving(false);
    }
  };

  const handleSave = async () => {
    if (!selectedId) return;
    setSaving(true);
    setError("");
    try {
      await updateAdminHeroSlide(selectedId, form);
      await load();
      setSuccess("Slide saved.");
    } catch {
      setError("Failed to save slide.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!selectedId || !window.confirm("Delete this hero slide?")) return;
    setSaving(true);
    try {
      await deleteAdminHeroSlide(selectedId);
      setSelectedId(null);
      await load();
      setSuccess("Slide deleted.");
    } catch {
      setError("Failed to delete slide.");
    } finally {
      setSaving(false);
    }
  };

  const handleImageUpload = async (kind: "desktop" | "mobile", file: File) => {
    if (!selectedId) return;
    setSaving(true);
    setError("");
    try {
      await uploadHeroSlideImage(selectedId, kind, file);
      await load();
      setSuccess(`${kind === "desktop" ? "Desktop" : "Mobile"} image uploaded.`);
    } catch {
      setError("Image upload failed.");
    } finally {
      setSaving(false);
    }
  };

  const handleDropReorder = async (targetId: string) => {
    if (!dragId || dragId === targetId) return;
    const ids = slides.map((s) => s._id);
    const from = ids.indexOf(dragId);
    const to = ids.indexOf(targetId);
    if (from < 0 || to < 0) return;
    ids.splice(from, 1);
    ids.splice(to, 0, dragId);
    setSaving(true);
    try {
      const res = await reorderAdminHeroSlides(ids);
      setSlides(res.data);
      setSuccess("Slide order updated.");
    } catch {
      setError("Failed to reorder slides.");
    } finally {
      setSaving(false);
      setDragId(null);
    }
  };

  const patch = (key: keyof HeroSlide, value: unknown) => setForm((prev) => ({ ...prev, [key]: value }));

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold text-foreground">Homepage Banners</h1>
            <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
              Full image is always shown (no crop, no stretch). Export at exactly{" "}
              <strong>2560 × 1080</strong> — same file for mobile and desktop. Fill the whole canvas;
              do not add empty side margins in the design file.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {slides.length === 0 ? (
              <Button variant="outline" onClick={() => void handleSeedStarters()} disabled={saving} className="gap-2">
                <ImageIcon className="h-4 w-4" /> Install 2 starter banners
              </Button>
            ) : null}
            <Button onClick={() => void handleCreate()} disabled={saving} className="gap-2">
              <Plus className="h-4 w-4" /> Add banner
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

        <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Slides</CardTitle>
              <CardDescription>Drag to reorder. Only enabled + scheduled slides appear on the homepage.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              {loading ? (
                <div className="flex justify-center py-8"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>
              ) : slides.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No banners yet. Install the 2 starter banners or click Add banner.
                </p>
              ) : (
                slides.map((slide, index) => (
                  <button
                    key={slide._id}
                    type="button"
                    draggable
                    onDragStart={() => setDragId(slide._id)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => void handleDropReorder(slide._id)}
                    onClick={() => setSelectedId(slide._id)}
                    className={`flex w-full items-center gap-2 rounded-xl border px-3 py-2.5 text-left transition ${
                      selectedId === slide._id ? "border-primary bg-primary/5" : "border-border hover:bg-muted/40"
                    }`}
                  >
                    <GripVertical className="h-4 w-4 shrink-0 text-muted-foreground" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{slide.heading || `Banner ${index + 1}`}</p>
                      <p className="text-xs text-muted-foreground">{slide.isEnabled ? "Published" : "Disabled"}</p>
                    </div>
                  </button>
                ))
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">{selected ? "Edit Slide" : "Select a slide"}</CardTitle>
              {selected ? (
                <CardDescription>Upload banners, optional tagline, optional click-through link, schedule, and order.</CardDescription>
              ) : null}
            </CardHeader>
            <CardContent className="space-y-6">
              {!selected ? (
                <p className="text-sm text-muted-foreground">Select a slide from the list or create a new one.</p>
              ) : (
                <>
                  <div className="max-w-xl">
                    <ImageUploadField
                      label="Banner image (2560×1080)"
                      hint="Required: 2560×1080. Full image shown. Same file for all devices."
                      preview={selected.desktopImageUrl || selected.mobileImageUrl}
                      onUpload={(file) => void handleImageUpload("desktop", file)}
                      disabled={saving}
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-6 rounded-xl border border-border/60 p-4">
                    <div className="flex items-center gap-3">
                      <Switch checked={form.showText === true} onCheckedChange={(v) => patch("showText", v)} id="showText" />
                      <Label htmlFor="showText">Show small tagline on slide</Label>
                    </div>
                    <div className="flex items-center gap-3">
                      <Switch checked={form.isEnabled !== false} onCheckedChange={(v) => patch("isEnabled", v)} id="enabled" />
                      <Label htmlFor="enabled">Publish slide</Label>
                    </div>
                  </div>

                  <div className="grid gap-4 md:grid-cols-2">
                    <Field label="Tagline (optional, small text)">
                      <Input
                        value={form.heading || ""}
                        onChange={(e) => patch("heading", e.target.value)}
                        placeholder="Leave empty for image-only slide"
                        disabled={form.showText !== true}
                      />
                    </Field>
                    <Field label="Click-through link (optional)">
                      <Input
                        value={form.cta1Url || ""}
                        onChange={(e) => patch("cta1Url", e.target.value)}
                        placeholder="/projects/slug or full URL"
                      />
                    </Field>
                    <Field label="Bottom gradient strength (0–100)">
                      <Input
                        type="number"
                        min={0}
                        max={100}
                        value={form.overlayStrength ?? 15}
                        onChange={(e) => patch("overlayStrength", Number(e.target.value))}
                      />
                    </Field>
                    <Field label="Schedule Start">
                      <Input
                        type="datetime-local"
                        value={form.scheduleStart ? String(form.scheduleStart).slice(0, 16) : ""}
                        onChange={(e) => patch("scheduleStart", e.target.value || null)}
                      />
                    </Field>
                    <Field label="Schedule End">
                      <Input
                        type="datetime-local"
                        value={form.scheduleEnd ? String(form.scheduleEnd).slice(0, 16) : ""}
                        onChange={(e) => patch("scheduleEnd", e.target.value || null)}
                      />
                    </Field>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <Button onClick={() => void handleSave()} disabled={saving} className="gap-2">
                      {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                      Save
                    </Button>
                    <Button variant="outline" onClick={() => setPreviewOpen(true)} className="gap-2">
                      <Eye className="h-4 w-4" /> Preview
                    </Button>
                    <Button variant="destructive" onClick={() => void handleDelete()} disabled={saving} className="gap-2">
                      <Trash2 className="h-4 w-4" /> Delete
                    </Button>
                  </div>

                  {previewOpen ? (
                    <div className="overflow-hidden rounded-2xl border border-border">
                      <div className="relative aspect-[16/9] bg-muted/40">
                        {(selected.desktopImageUrl || selected.mobileImageUrl) ? (
                          <img
                            src={selected.desktopImageUrl || selected.mobileImageUrl}
                            alt=""
                            className="h-full w-full object-contain"
                          />
                        ) : null}
                        <div
                          className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/50 to-transparent"
                          style={{ opacity: (form.overlayStrength ?? 15) / 50 + 0.3 }}
                        />
                        {form.showText && form.heading ? (
                          <div className="absolute bottom-6 left-6">
                            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-white/90">{form.heading}</p>
                          </div>
                        ) : null}
                      </div>
                      <div className="flex justify-end bg-muted/30 p-2">
                        <Button size="sm" variant="ghost" onClick={() => setPreviewOpen(false)}>Close preview</Button>
                      </div>
                    </div>
                  ) : null}
                </>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </AdminLayout>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <Label className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</Label>
      {children}
    </div>
  );
}

function ImageUploadField({
  label,
  hint,
  preview,
  onUpload,
  disabled,
}: {
  label: string;
  hint?: string;
  preview?: string;
  onUpload: (file: File) => void;
  disabled?: boolean;
}) {
  return (
    <div className="rounded-xl border border-dashed border-border p-4">
      <p className="mb-1 text-sm font-medium">{label}</p>
      {hint ? <p className="mb-2 text-xs text-muted-foreground">{hint}</p> : null}
      {preview ? (
        <img src={preview} alt="" className="mb-3 aspect-[16/9] w-full rounded-lg object-contain bg-[#F5ECDD]" />
      ) : (
        <div className="mb-3 flex aspect-[16/9] items-center justify-center rounded-lg bg-muted/40">
          <ImageIcon className="h-8 w-8 text-muted-foreground" />
        </div>
      )}
      <Input
        type="file"
        accept="image/jpeg,image/png,image/webp"
        disabled={disabled}
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) onUpload(file);
        }}
      />
    </div>
  );
}
