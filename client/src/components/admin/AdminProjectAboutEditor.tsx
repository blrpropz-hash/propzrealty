import { Input } from "@/components/ui/input";
import AdminFormattedTextarea from "@/components/admin/AdminFormattedTextarea";
import type { Project } from "@/services/projectService";
import { getDefaultSectionCopy, getProjectPublicName } from "@/lib/projectDetailSections";

type Props = {
  project: Project;
  description: string;
  aboutTitle: string;
  aboutLead: string;
  aboutBodyExtra: string;
  onDescriptionChange: (value: string) => void;
  onAboutTitleChange: (value: string) => void;
  onAboutLeadChange: (value: string) => void;
  onAboutBodyExtraChange: (value: string) => void;
};

export default function AdminProjectAboutEditor({
  project,
  description,
  aboutTitle,
  aboutLead,
  aboutBodyExtra,
  onDescriptionChange,
  onAboutTitleChange,
  onAboutLeadChange,
  onAboutBodyExtraChange,
}: Props) {
  const displayName = getProjectPublicName(project);
  const defaults = getDefaultSectionCopy(project, displayName);

  return (
    <div className="space-y-4">
      <div>
        <label className="block text-sm font-medium mb-2">Section heading</label>
        <Input
          value={aboutTitle}
          onChange={(e) => onAboutTitleChange(e.target.value)}
          placeholder={defaults.about.title}
        />
        <p className="text-[11px] text-gray-500 mt-1">
          Example: Project Details of Isha HiLife 2 &amp; 3 BHK Apartments Whitefield
        </p>
      </div>

      <div>
        <label className="block text-sm font-medium mb-2">Section subheading</label>
        <Input
          value={aboutLead}
          onChange={(e) => onAboutLeadChange(e.target.value)}
          placeholder={defaults.about.lead}
        />
        <p className="text-[11px] text-gray-500 mt-1">
          Short line under the heading (e.g. LIVE CONNECT GROW)
        </p>
      </div>

      <AdminFormattedTextarea
        label="Section paragraphs *"
        value={description}
        onChange={onDescriptionChange}
        placeholder="Main SEO paragraphs. Separate paragraphs with a blank line."
        rows={10}
        required
      />

      <AdminFormattedTextarea
        label="Additional paragraphs (optional)"
        value={aboutBodyExtra}
        onChange={onAboutBodyExtraChange}
        placeholder="Extra About copy shown below the main paragraphs (if needed)"
        rows={4}
      />
    </div>
  );
}
