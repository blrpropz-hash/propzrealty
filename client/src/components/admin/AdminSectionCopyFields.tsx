import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import AdminFormattedTextarea from "@/components/admin/AdminFormattedTextarea";
import type { ProjectSectionCopy } from "@/lib/projectDetailSections";

type Props = {
  defaults: ProjectSectionCopy & { title: string };
  title: string;
  lead: string;
  intro?: string;
  body: string;
  onTitleChange: (value: string) => void;
  onLeadChange: (value: string) => void;
  onIntroChange?: (value: string) => void;
  onBodyChange: (value: string) => void;
  showTitle?: boolean;
  showLead?: boolean;
  showIntro?: boolean;
  showBody?: boolean;
  richLead?: boolean;
  bodyRows?: number;
  bodyPlaceholder?: string;
};

export default function AdminSectionCopyFields({
  defaults,
  title,
  lead,
  intro = "",
  body,
  onTitleChange,
  onLeadChange,
  onIntroChange,
  onBodyChange,
  showTitle = true,
  showLead = true,
  showIntro = false,
  showBody = true,
  richLead = false,
  bodyRows = 6,
  bodyPlaceholder,
}: Props) {
  return (
    <div className="space-y-3 rounded-lg border border-border/60 bg-muted/20 p-3">
      {showTitle ? (
        <div>
          <label className="mb-1 block text-[11px] font-medium text-muted-foreground">
            Section heading
          </label>
          <Input value={title} onChange={(e) => onTitleChange(e.target.value)} placeholder={defaults.title} />
        </div>
      ) : null}
      {showLead ? (
        richLead ? (
          <AdminFormattedTextarea
            label="Section subheading"
            value={lead}
            onChange={onLeadChange}
            placeholder={defaults.lead || "Optional line under the heading"}
            rows={2}
          />
        ) : (
          <div>
            <label className="mb-1 block text-[11px] font-medium text-muted-foreground">
              Section subheading
            </label>
            <Textarea
              value={lead}
              onChange={(e) => onLeadChange(e.target.value)}
              placeholder={defaults.lead || "Optional line under the heading"}
              rows={2}
            />
          </div>
        )
      ) : null}
      {showIntro && onIntroChange ? (
        <div>
          <label className="mb-1 block text-[11px] font-medium text-muted-foreground">
            Short intro (above list)
          </label>
          <Textarea
            value={intro}
            onChange={(e) => onIntroChange(e.target.value)}
            placeholder={defaults.intro}
            rows={2}
          />
        </div>
      ) : null}
      {showBody ? (
        <AdminFormattedTextarea
          label="Section paragraphs"
          value={body}
          onChange={onBodyChange}
          placeholder={
            bodyPlaceholder ||
            "Main copy for this section. Blank line between paragraphs. Use **text** for bold."
          }
          rows={bodyRows}
        />
      ) : null}
    </div>
  );
}
