import { Input } from "@/components/ui/input";
import type { Project } from "@/services/projectService";
import {
  getDefaultHighlightItems,
  normalizeHighlightItems,
  type ProjectHighlightItem,
} from "@/lib/projectHighlights";

type Props = {
  project: Project;
  highlightItems: ProjectHighlightItem[];
  onChange: (items: ProjectHighlightItem[]) => void;
};

export default function AdminHighlightsEditor({ project, highlightItems, onChange }: Props) {
  const rows = normalizeHighlightItems(highlightItems, project);

  const update = (index: number, field: "label" | "value", value: string) => {
    onChange(rows.map((row, i) => (i === index ? { ...row, [field]: value } : row)));
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-body text-xs text-muted-foreground">
          Five stats shown below the hero on the live page. Only <strong>Starting Price</strong> is
          shown from pricing fields — edit labels here.
        </p>
        <button
          type="button"
          onClick={() => onChange(getDefaultHighlightItems(project))}
          className="text-xs font-medium text-primary hover:underline"
        >
          Reset from project fields
        </button>
      </div>
      <div className="space-y-2">
        {rows.map((row, index) => (
          <div key={index} className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <Input
              value={row.label}
              onChange={(e) => update(index, "label", e.target.value)}
              placeholder="Label"
              aria-label={`Highlight ${index + 1} label`}
            />
            <Input
              value={row.value}
              onChange={(e) => update(index, "value", e.target.value)}
              placeholder="Value"
              aria-label={`Highlight ${index + 1} value`}
            />
          </div>
        ))}
      </div>
    </div>
  );
}
