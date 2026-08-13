import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import AdminFormattedTextarea from "@/components/admin/AdminFormattedTextarea";
import type { Project } from "@/services/projectService";
import { getDefaultSectionCopy, getProjectPublicName } from "@/lib/projectDetailSections";

type Props = {
  project: Project;
  title: string;
  lead: string;
  guestMessage: string;
  body: string;
  onTitleChange: (value: string) => void;
  onLeadChange: (value: string) => void;
  onGuestMessageChange: (value: string) => void;
  onBodyChange: (value: string) => void;
};

export default function AdminFloorPlansSectionEditor({
  project,
  title,
  lead,
  guestMessage,
  body,
  onTitleChange,
  onLeadChange,
  onGuestMessageChange,
  onBodyChange,
}: Props) {
  const displayName = getProjectPublicName(project);
  const defaults = getDefaultSectionCopy(project, displayName);
  const unitDefaults = defaults.unitConfiguration;

  return (
    <div className="space-y-4">
      <div>
        <label className="block text-sm font-medium mb-2">Section heading</label>
        <Input
          value={title}
          onChange={(e) => onTitleChange(e.target.value)}
          placeholder={unitDefaults.title}
        />
      </div>

      <div>
        <label className="block text-sm font-medium mb-2">Section subheading</label>
        <Textarea
          value={lead}
          onChange={(e) => onLeadChange(e.target.value)}
          placeholder={
            unitDefaults.lead ||
            "Floor plans and master plans are shared on request — sign in or use WhatsApp to get the layout."
          }
          rows={3}
        />
        <p className="text-[11px] text-gray-500 mt-1">
          Shown under the heading for everyone (logged in or not).
        </p>
      </div>

      <div>
        <label className="block text-sm font-medium mb-2">Guest message (not signed in)</label>
        <Textarea
          value={guestMessage}
          onChange={(e) => onGuestMessageChange(e.target.value)}
          placeholder="Sign in to request floor plans and master plans. We share layouts on WhatsApp after verification."
          rows={3}
        />
        <p className="text-[11px] text-gray-500 mt-1">
          Shown in the login popup when someone taps a floor plan without signing in. Leave empty to
          use the subheading text above.
        </p>
      </div>

      <AdminFormattedTextarea
        label="Section paragraphs"
        value={body}
        onChange={onBodyChange}
        placeholder="e.g. COMFORT CRAFTED TO PERFECTION — full floor plan & master plan SEO copy. Blank line between paragraphs."
        rows={8}
      />
    </div>
  );
}
