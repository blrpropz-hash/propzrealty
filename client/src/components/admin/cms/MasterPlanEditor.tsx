import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import MediaPicker from "@/components/admin/MediaPicker";
import { processImageSrc } from "@/lib/imageUtils";
import type { ProjectMasterPlan } from "@/cms/types";
import { emptyMasterPlan } from "@/cms/types";
import { useState } from "react";
import { Trash2 } from "lucide-react";

type Props = {
  value?: ProjectMasterPlan | null;
  onChange: (next: ProjectMasterPlan) => void;
};

export default function MasterPlanEditor({ value, onChange }: Props) {
  const mp: ProjectMasterPlan = { ...emptyMasterPlan(), ...(value || {}) };
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pdfPickerOpen, setPdfPickerOpen] = useState(false);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="font-medium">Master Plan module</p>
          <p className="text-sm text-muted-foreground">
            Dedicated site master plan — separate from unit floor plans. Hidden on the public page when disabled or empty.
          </p>
        </div>
        <Switch
          checked={Boolean(mp.enabled)}
          onCheckedChange={(enabled) => onChange({ ...mp, enabled })}
        />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <Label>Title</Label>
          <Input
            value={mp.title}
            onChange={(e) => onChange({ ...mp, title: e.target.value })}
            placeholder="Master Plan"
            disabled={!mp.enabled}
          />
        </div>
        <div>
          <Label>PDF URL</Label>
          <div className="flex gap-2">
            <Input
              value={mp.pdfUrl}
              onChange={(e) => onChange({ ...mp, pdfUrl: e.target.value })}
              placeholder="https://…"
              disabled={!mp.enabled}
            />
            <Button type="button" variant="outline" disabled={!mp.enabled} onClick={() => setPdfPickerOpen(true)}>
              Library
            </Button>
          </div>
        </div>
      </div>
      <div>
        <Label>Description</Label>
        <Textarea
          rows={3}
          value={mp.description}
          onChange={(e) => onChange({ ...mp, description: e.target.value })}
          disabled={!mp.enabled}
        />
      </div>
      <div>
        <div className="mb-2 flex items-center justify-between">
          <Label>Images</Label>
          <Button type="button" size="sm" variant="secondary" disabled={!mp.enabled} onClick={() => setPickerOpen(true)}>
            Add from library
          </Button>
        </div>
        {mp.images.length === 0 ? (
          <p className="text-sm text-muted-foreground">No master plan images yet.</p>
        ) : (
          <div className="space-y-3">
            {mp.images.map((img, index) => (
              <div
                key={`${img.url}-${index}`}
                className="flex flex-col gap-3 rounded-lg border p-3 sm:flex-row sm:items-start"
              >
                <div className="relative h-28 w-full shrink-0 overflow-hidden rounded-lg border bg-muted sm:w-44">
                  <img
                    src={processImageSrc(img.url)}
                    alt={img.alt || "Master plan preview"}
                    className="h-full w-full object-cover"
                  />
                  <Button
                    type="button"
                    size="icon"
                    variant="destructive"
                    className="absolute right-1 top-1 h-7 w-7"
                    onClick={() =>
                      onChange({
                        ...mp,
                        images: mp.images.filter((_, i) => i !== index),
                      })
                    }
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
                <div className="min-w-0 flex-1 space-y-2">
                  <div>
                    <Label className="text-xs">Image URL</Label>
                    <Input
                      value={img.url}
                      onChange={(e) => {
                        const images = mp.images.map((row, i) =>
                          i === index ? { ...row, url: e.target.value } : row,
                        );
                        onChange({ ...mp, images });
                      }}
                      className="text-xs"
                      disabled={!mp.enabled}
                    />
                  </div>
                  <div>
                    <Label className="text-xs">Alt text</Label>
                    <Input
                      value={img.alt || ""}
                      onChange={(e) => {
                        const images = mp.images.map((row, i) =>
                          i === index ? { ...row, alt: e.target.value } : row,
                        );
                        onChange({ ...mp, images });
                      }}
                      placeholder={mp.title ? `${mp.title} — view ${index + 1}` : "Master plan image description"}
                      className="text-xs"
                      disabled={!mp.enabled}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <MediaPicker
        open={pickerOpen}
        onOpenChange={setPickerOpen}
        multi
        max={40}
        title="Master plan images"
        acceptTypes={["image"]}
        onSelect={() => {}}
        onSelectMany={(assets) => {
          const next = [
            ...mp.images,
            ...assets.map((a, i) => ({
              url: a.fileUrl,
              alt: a.altText || a.title || "Master plan",
              order: mp.images.length + i,
            })),
          ];
          onChange({ ...mp, images: next });
        }}
      />
      <MediaPicker
        open={pdfPickerOpen}
        onOpenChange={setPdfPickerOpen}
        title="Master plan PDF"
        acceptTypes={["document"]}
        onSelect={(asset) => onChange({ ...mp, pdfUrl: asset.fileUrl })}
      />
    </div>
  );
}
