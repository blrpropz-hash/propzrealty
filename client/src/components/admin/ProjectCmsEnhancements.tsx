import type { Dispatch, SetStateAction } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import type { Project } from "@/services/projectService";
import { computeProjectCompleteness } from "@/lib/projectCompleteness";
import { extractLatLngFromMapLink, isValidMapLatLng } from "@/lib/mapLocation";
import { MapPinned, Plus, Trash2 } from "lucide-react";

type Props = {
  formData: Project;
  setFormData: Dispatch<SetStateAction<Project>>;
};

export function ProjectCompletenessMeter({ formData }: { formData: Project }) {
  const { score, checks } = computeProjectCompleteness(formData);
  const missing = checks.filter((c) => !c.ok).map((c) => c.label);
  const tone = score >= 80 ? "bg-emerald-500" : score >= 50 ? "bg-amber-500" : "bg-red-500";

  return (
    <div className="rounded-xl border border-border/60 bg-card p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">Completeness</p>
          <p className="text-sm text-muted-foreground">Fill media, location, SEO, and units to raise the score.</p>
        </div>
        <p className="font-display text-2xl font-bold tabular-nums">{score}%</p>
      </div>
      <div className="mt-3 h-2 overflow-hidden rounded-full bg-muted">
        <div className={`h-full transition-all ${tone}`} style={{ width: `${score}%` }} />
      </div>
      {missing.length ? (
        <p className="mt-2 text-xs text-muted-foreground">Missing: {missing.slice(0, 6).join(" · ")}{missing.length > 6 ? "…" : ""}</p>
      ) : (
        <p className="mt-2 text-xs text-emerald-700">Listing looks complete for publish.</p>
      )}
    </div>
  );
}

export function ProjectLocationCmsFields({ formData, setFormData }: Props) {
  const lat = formData.latitude;
  const lng = formData.longitude;
  const hasCoords =
    typeof lat === "number" && typeof lng === "number" && isValidMapLatLng(lat, lng);
  const mapEmbed = hasCoords
    ? `https://maps.google.com/maps?q=${lat},${lng}&z=15&output=embed`
    : formData.locationLink
      ? `https://maps.google.com/maps?q=${encodeURIComponent(formData.locationLink)}&output=embed`
      : "";

  const extractCoords = () => {
    const parsed = extractLatLngFromMapLink(formData.locationLink);
    if (!parsed) return;
    setFormData((prev) => ({ ...prev, latitude: parsed.lat, longitude: parsed.lng }));
  };

  const patchNearby = (index: number, field: "category" | "name" | "distance", value: string) => {
    setFormData((prev) => {
      const list = [...(prev.nearbyPlaces || [])];
      list[index] = { ...list[index], [field]: value };
      return { ...prev, nearbyPlaces: list };
    });
  };

  const patchPair = (
    key: "specifications" | "connectivity",
    index: number,
    field: "label" | "value",
    value: string,
  ) => {
    setFormData((prev) => {
      const list = [...(prev[key] || [])];
      list[index] = { ...list[index], [field]: value };
      return { ...prev, [key]: list };
    });
  };

  return (
    <div className="space-y-6 border-t border-border/60 pt-4">
      <div className="grid gap-4 md:grid-cols-3">
        <div>
          <Label>Latitude</Label>
          <Input
            type="number"
            step="any"
            value={lat ?? ""}
            onChange={(e) =>
              setFormData((prev) => ({
                ...prev,
                latitude: e.target.value === "" ? null : Number(e.target.value),
              }))
            }
            placeholder="12.97…"
          />
        </div>
        <div>
          <Label>Longitude</Label>
          <Input
            type="number"
            step="any"
            value={lng ?? ""}
            onChange={(e) =>
              setFormData((prev) => ({
                ...prev,
                longitude: e.target.value === "" ? null : Number(e.target.value),
              }))
            }
            placeholder="77.59…"
          />
        </div>
        <div className="flex items-end">
          <Button type="button" variant="outline" className="w-full gap-2" onClick={extractCoords}>
            <MapPinned className="h-4 w-4" />
            Auto extract from Maps URL
          </Button>
        </div>
      </div>

      {mapEmbed ? (
        <div className="overflow-hidden rounded-xl border border-border/60">
          <iframe title="Map preview" src={mapEmbed} className="h-56 w-full" loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
        </div>
      ) : (
        <p className="text-xs text-muted-foreground">Paste a Google Maps URL or set lat/lng to preview the map.</p>
      )}

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label>Nearby places</Label>
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="gap-1"
            onClick={() =>
              setFormData((prev) => ({
                ...prev,
                nearbyPlaces: [...(prev.nearbyPlaces || []), { category: "", name: "", distance: "" }],
              }))
            }
          >
            <Plus className="h-3.5 w-3.5" /> Add
          </Button>
        </div>
        {(formData.nearbyPlaces || []).map((place, index) => (
          <div key={`nearby-${index}`} className="grid gap-2 rounded-lg border p-2 md:grid-cols-[1fr_1.4fr_0.8fr_auto]">
            <Input placeholder="Category" value={place.category || ""} onChange={(e) => patchNearby(index, "category", e.target.value)} />
            <Input placeholder="Place name" value={place.name || ""} onChange={(e) => patchNearby(index, "name", e.target.value)} />
            <Input placeholder="Distance" value={place.distance || ""} onChange={(e) => patchNearby(index, "distance", e.target.value)} />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() =>
                setFormData((prev) => ({
                  ...prev,
                  nearbyPlaces: (prev.nearbyPlaces || []).filter((_, i) => i !== index),
                }))
              }
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        ))}
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label>Specifications</Label>
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="gap-1"
            onClick={() =>
              setFormData((prev) => ({
                ...prev,
                specifications: [...(prev.specifications || []), { label: "", value: "" }],
              }))
            }
          >
            <Plus className="h-3.5 w-3.5" /> Add
          </Button>
        </div>
        {(formData.specifications || []).map((row, index) => (
          <div key={`spec-${index}`} className="grid gap-2 md:grid-cols-[1fr_1.5fr_auto]">
            <Input placeholder="Label" value={row.label} onChange={(e) => patchPair("specifications", index, "label", e.target.value)} />
            <Input placeholder="Value" value={row.value} onChange={(e) => patchPair("specifications", index, "value", e.target.value)} />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() =>
                setFormData((prev) => ({
                  ...prev,
                  specifications: (prev.specifications || []).filter((_, i) => i !== index),
                }))
              }
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        ))}
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label>Connectivity</Label>
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="gap-1"
            onClick={() =>
              setFormData((prev) => ({
                ...prev,
                connectivity: [...(prev.connectivity || []), { label: "", value: "" }],
              }))
            }
          >
            <Plus className="h-3.5 w-3.5" /> Add
          </Button>
        </div>
        {(formData.connectivity || []).map((row, index) => (
          <div key={`conn-${index}`} className="grid gap-2 md:grid-cols-[1fr_1.5fr_auto]">
            <Input placeholder="Label" value={row.label} onChange={(e) => patchPair("connectivity", index, "label", e.target.value)} />
            <Input placeholder="Value" value={row.value} onChange={(e) => patchPair("connectivity", index, "value", e.target.value)} />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() =>
                setFormData((prev) => ({
                  ...prev,
                  connectivity: (prev.connectivity || []).filter((_, i) => i !== index),
                }))
              }
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ProjectVisibilityCmsFields({ formData, setFormData }: Props) {
  const flags: Array<{ key: keyof Project; label: string; hint: string }> = [
    { key: "isFeatured", label: "Featured / Trending", hint: "Shows in homepage “Trending” collection" },
    { key: "isTrending", label: "Trending badge", hint: "Optional badge on cards / listings" },
    { key: "isLuxury", label: "Luxury", hint: "Force into homepage “Luxury Residences” (also auto: price above ₹2 Cr)" },
    { key: "isReadyToMove", label: "Ready To Move", hint: "Ready-to-move filter / badge" },
    { key: "isNewLaunch", label: "New Launch", hint: "Shows in homepage “New Launches” collection" },
  ];

  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {flags.map(({ key, label, hint }) => (
        <label key={String(key)} className="flex items-start justify-between gap-3 rounded-lg border px-3 py-2 text-sm">
          <span>
            <span className="font-medium">{label}</span>
            <span className="mt-0.5 block text-[11px] leading-snug text-muted-foreground">{hint}</span>
          </span>
          <Switch
            checked={Boolean(formData[key])}
            onCheckedChange={(checked) => setFormData((prev) => ({ ...prev, [key]: checked }))}
          />
        </label>
      ))}
      <label className="flex items-center justify-between rounded-lg border px-3 py-2 text-sm sm:col-span-2">
        <span>Published on site (when approved)</span>
        <Switch
          checked={formData.isPublished !== false}
          onCheckedChange={(checked) => setFormData((prev) => ({ ...prev, isPublished: checked }))}
        />
      </label>
    </div>
  );
}

export function ProjectSeoCmsFields({ formData, setFormData }: Props) {
  return (
    <div className="space-y-3 border-t border-border/60 pt-4">
      <div>
        <Label>Canonical URL</Label>
        <Input
          value={formData.canonicalUrl || ""}
          onChange={(e) => setFormData((prev) => ({ ...prev, canonicalUrl: e.target.value }))}
          placeholder="https://propzrealty.in/projects/…"
        />
      </div>
      <div>
        <Label>OG image URL</Label>
        <Input
          value={formData.ogImage || ""}
          onChange={(e) => setFormData((prev) => ({ ...prev, ogImage: e.target.value }))}
          placeholder="Media Library URL (or leave blank for cover)"
        />
      </div>
      <div>
        <Label>Schema markup (JSON-LD override, optional)</Label>
        <Textarea
          rows={5}
          value={formData.schemaMarkup || ""}
          onChange={(e) => setFormData((prev) => ({ ...prev, schemaMarkup: e.target.value }))}
          placeholder='{"@type":"Residence",...} — leave empty to use auto schema'
          className="font-mono text-xs"
        />
      </div>
    </div>
  );
}
