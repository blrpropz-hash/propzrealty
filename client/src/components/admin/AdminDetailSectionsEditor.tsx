import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import AdminFormattedTextarea from "@/components/admin/AdminFormattedTextarea";
import type { Project } from "@/services/projectService";
import type { ProjectDetailSections, ProjectSectionKey } from "@/lib/projectDetailSections";
import { getDefaultSectionCopy, getProjectPublicName } from "@/lib/projectDetailSections";

const SECTION_FIELDS: {
  key: ProjectSectionKey;
  label: string;
  showTitle?: boolean;
  showLead?: boolean;
  showIntro?: boolean;
  showBody?: boolean;
  leadRows?: number;
  richLead?: boolean;
}[] = [
  { key: "gallery", label: "Gallery", showTitle: true, showLead: true, showBody: true, leadRows: 2, richLead: true },
  { key: "amenities", label: "Amenities", showTitle: true, showLead: true, showBody: true, leadRows: 3, richLead: true },
  { key: "location", label: "Location", showTitle: true, showLead: true, showBody: true, leadRows: 3, richLead: true },
  {
    key: "faq",
    label: "FAQs",
    showTitle: true,
    showLead: true,
    showBody: true,
    showIntro: true,
    leadRows: 2,
  },
  { key: "videos", label: "Videos & Instagram", showTitle: true, showLead: true, showBody: true, leadRows: 2 },
  { key: "virtualTour", label: "360° virtual view", showTitle: true, showLead: true, showBody: true, leadRows: 2 },
  {
    key: "expertOpinion",
    label: "Expert opinion",
    showTitle: true,
    showLead: true,
    showBody: true,
    leadRows: 2,
  },
  { key: "similarProjects", label: "Similar projects", showTitle: true, showLead: true, showBody: true },
];

type Props = {
  project: Pick<Project, "name" | "publicDisplayName" | "type" | "location" | "area">;
  detailSections: ProjectDetailSections;
  onChange: (sections: ProjectDetailSections) => void;
};

export default function AdminDetailSectionsEditor({ project, detailSections, onChange }: Props) {
  const [open, setOpen] = useState(true);
  const displayName = getProjectPublicName(project as Project);
  const defaults = getDefaultSectionCopy(project as Project, displayName);

  const patchSection = (
    key: ProjectSectionKey,
    field: "title" | "lead" | "intro" | "body",
    value: string,
  ) => {
    onChange({
      ...detailSections,
      [key]: {
        ...(detailSections[key] ?? {}),
        [field]: value,
      },
    });
  };

  const sectionValue = (key: ProjectSectionKey, field: "title" | "lead" | "intro" | "body") =>
    detailSections[key]?.[field] ?? "";

  return (
    <div
      id="admin-other-page-sections"
      className="grid grid-cols-1 gap-5 border border-gray-300 rounded-lg bg-gray-50 overflow-hidden"
    >
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between gap-3 p-4 text-left hover:bg-gray-100/80"
      >
        <div>
          <h3 className="text-sm font-semibold text-gray-900">Other page sections</h3>
          <p className="text-xs text-gray-500 mt-0.5">
            Gallery, amenities, location, FAQs, videos, expert note — heading &amp; subheading for each.
            Floor plans are edited in the block above.
          </p>
        </div>
        <ChevronDown
          className={`h-5 w-5 shrink-0 text-gray-500 transition-transform ${open ? "rotate-180" : ""}`}
          aria-hidden
        />
      </button>

      {open ? (
        <div className="space-y-4 px-4 pb-4">
          {SECTION_FIELDS.map(({ key, label, showTitle, showLead, showIntro, showBody, leadRows, richLead }) => {
        const def = defaults[key];
        return (
          <div key={key} className="rounded-lg border border-gray-200 bg-white p-3 space-y-2">
            <p className="text-xs font-semibold text-gray-800">{label}</p>
            {showTitle ? (
              <div>
                <label className="block text-[11px] font-medium text-gray-600 mb-1">Heading</label>
                <Input
                  value={sectionValue(key, "title")}
                  onChange={(e) => patchSection(key, "title", e.target.value)}
                  placeholder={def.title}
                />
              </div>
            ) : null}
            {showLead ? (
              richLead ? (
                <AdminFormattedTextarea
                  label="Subheading / intro"
                  value={sectionValue(key, "lead")}
                  onChange={(v) => patchSection(key, "lead", v)}
                  placeholder={def.lead || "Optional text under the heading"}
                  rows={leadRows ?? 3}
                />
              ) : (
                <div>
                  <label className="block text-[11px] font-medium text-gray-600 mb-1">Subheading</label>
                  <Textarea
                    value={sectionValue(key, "lead")}
                    onChange={(e) => patchSection(key, "lead", e.target.value)}
                    placeholder={def.lead || "Optional intro under the heading"}
                    rows={leadRows ?? 2}
                  />
                </div>
              )
            ) : null}
            {showIntro ? (
              <div>
                <label className="block text-[11px] font-medium text-gray-600 mb-1">
                  Short intro before FAQ list
                </label>
                <Textarea
                  value={sectionValue(key, "intro")}
                  onChange={(e) => patchSection(key, "intro", e.target.value)}
                  placeholder={def.intro}
                  rows={2}
                />
              </div>
            ) : null}
            {showBody ? (
              <AdminFormattedTextarea
                label="Section paragraphs"
                value={sectionValue(key, "body")}
                onChange={(v) => patchSection(key, "body", v)}
                placeholder={
                  key === "expertOpinion"
                    ? "Full expert note (leave empty for auto-generated text)"
                    : "Main SEO paragraphs for this section. Blank line between paragraphs. Use **text** for bold."
                }
                rows={key === "expertOpinion" ? 5 : 6}
              />
            ) : null}
          </div>
        );
      })}
        </div>
      ) : null}
    </div>
  );
}
