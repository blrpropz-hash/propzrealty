import { Input } from "@/components/ui/input";
import AdminFormattedTextarea from "@/components/admin/AdminFormattedTextarea";
import AdminFaqEditor from "@/components/admin/AdminFaqEditor";
import type { Project } from "@/services/projectService";
import type { ProjectDetailSections } from "@/lib/projectDetailSections";
import { getDefaultSectionCopy, getProjectPublicName } from "@/lib/projectDetailSections";
import {
  getDefaultHighlightItems,
  normalizeHighlightItems,
  type ProjectHighlightItem,
} from "@/lib/projectHighlights";
import { getDefaultProjectFaqs } from "@/lib/projectFaqs";
import type { ProjectFaqInput } from "@/lib/projectFaqs";

type Props = {
  project: Project;
  detailSections: ProjectDetailSections;
  highlightItems: ProjectHighlightItem[];
  faqs: ProjectFaqInput[];
  onDetailSectionsChange: (sections: ProjectDetailSections) => void;
  onHighlightItemsChange: (items: ProjectHighlightItem[]) => void;
  onFaqsChange: (faqs: ProjectFaqInput[]) => void;
};

export default function AdminProjectExtrasEditor({
  project,
  detailSections,
  highlightItems,
  faqs,
  onDetailSectionsChange,
  onHighlightItemsChange,
  onFaqsChange,
}: Props) {
  const displayName = getProjectPublicName(project);
  const defaults = getDefaultSectionCopy(project, displayName);
  const developerDef = defaults.developer;
  const developer = detailSections.developer ?? {};
  const rows = normalizeHighlightItems(highlightItems, project);

  const patchDeveloper = (field: "title" | "lead" | "body", value: string) => {
    onDetailSectionsChange({
      ...detailSections,
      developer: { ...(detailSections.developer ?? {}), [field]: value },
    });
  };

  const updateHighlight = (index: number, field: "label" | "value", value: string) => {
    const next = rows.map((row, i) => (i === index ? { ...row, [field]: value } : row));
    onHighlightItemsChange(next);
  };

  const resetHighlights = () => {
    onHighlightItemsChange(getDefaultHighlightItems(project));
  };

  return (
    <section
      id="admin-project-extras"
      className="rounded-xl border-2 border-emerald-600/30 bg-emerald-50/40 p-5 space-y-6 scroll-mt-4"
    >
      <div>
        <h3 className="text-base font-semibold text-gray-900">Developer, highlights &amp; FAQ list</h3>
        <p className="text-xs text-gray-600 mt-1">
          Controls the developer block, the hero stats strip, and each FAQ question/answer on the live page.
        </p>
      </div>

      <div className="rounded-lg border border-emerald-200/80 bg-white p-4 space-y-3">
        <p className="text-xs font-semibold text-gray-800">Developer block</p>
        <div>
          <label className="block text-[11px] font-medium text-gray-600 mb-1">Section heading</label>
          <Input
            value={developer.title ?? ""}
            onChange={(e) => patchDeveloper("title", e.target.value)}
            placeholder={developerDef.title}
          />
        </div>
        <AdminFormattedTextarea
          label="Subheading"
          value={developer.lead ?? ""}
          onChange={(v) => patchDeveloper("lead", v)}
          placeholder="Leave empty for auto text (listings count & areas). e.g. Isha Corp builds premium homes in East Bengaluru."
          rows={2}
        />
        <AdminFormattedTextarea
          label="Extra paragraphs (optional)"
          value={developer.body ?? ""}
          onChange={(v) => patchDeveloper("body", v)}
          placeholder="Optional copy above the developer profile card. Use **text** for bold."
          rows={4}
        />
      </div>

      <div className="rounded-lg border border-emerald-200/80 bg-white p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-semibold text-gray-800">Highlights strip (under hero)</p>
          <button
            type="button"
            onClick={resetHighlights}
            className="text-xs font-medium text-primary hover:underline"
          >
            Reset from project fields
          </button>
        </div>
        <p className="text-[11px] text-gray-500">
          Five stats shown below the hero image. Edit labels and values; leave value empty to show —.
        </p>
        <div className="space-y-2">
          {rows.map((row, index) => (
            <div key={index} className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <Input
                value={row.label}
                onChange={(e) => updateHighlight(index, "label", e.target.value)}
                placeholder="Label"
                aria-label={`Highlight ${index + 1} label`}
              />
              <Input
                value={row.value}
                onChange={(e) => updateHighlight(index, "value", e.target.value)}
                placeholder="Value"
                aria-label={`Highlight ${index + 1} value`}
              />
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-lg border border-emerald-200/80 bg-white p-4 space-y-3">
        <p className="text-xs font-semibold text-gray-800">FAQ questions &amp; answers</p>
        <p className="text-[11px] text-gray-500">
          On Google Doc import, existing FAQs are kept; missing standard rows are auto-added, then doc add-ons.
          Edit or add Q&amp;A rows here anytime.
        </p>
        <AdminFaqEditor
          faqs={faqs}
          onChange={onFaqsChange}
          onLoadSuggested={() => {
            onFaqsChange(
              getDefaultProjectFaqs(project).map(({ question, answer }) => ({ question, answer })),
            );
          }}
          suggestedLabel="Load auto-generated FAQs"
        />
      </div>
    </section>
  );
}
