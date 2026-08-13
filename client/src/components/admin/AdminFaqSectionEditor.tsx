import AdminFaqEditor from "@/components/admin/AdminFaqEditor";
import AdminSectionCopyFields from "@/components/admin/AdminSectionCopyFields";
import type { Project } from "@/services/projectService";
import type { ProjectDetailSections } from "@/lib/projectDetailSections";
import { getDefaultSectionCopy, getProjectPublicName } from "@/lib/projectDetailSections";
import { getDefaultProjectFaqs, type ProjectFaqInput } from "@/lib/projectFaqs";

type Props = {
  project: Project;
  detailSections: ProjectDetailSections;
  faqs: ProjectFaqInput[];
  onDetailSectionsChange: (sections: ProjectDetailSections) => void;
  onFaqsChange: (faqs: ProjectFaqInput[]) => void;
};

export default function AdminFaqSectionEditor({
  project,
  detailSections,
  faqs,
  onDetailSectionsChange,
  onFaqsChange,
}: Props) {
  const displayName = getProjectPublicName(project);
  const faqDefaults = getDefaultSectionCopy(project, displayName).faq;
  const faq = detailSections.faq ?? {};

  const patchFaq = (field: "title" | "lead" | "intro" | "body", value: string) => {
    onDetailSectionsChange({
      ...detailSections,
      faq: { ...(detailSections.faq ?? {}), [field]: value },
    });
  };

  return (
    <div className="space-y-4">
      <AdminSectionCopyFields
        defaults={faqDefaults}
        title={faq.title ?? ""}
        lead={faq.lead ?? ""}
        intro={faq.intro ?? ""}
        body={faq.body ?? ""}
        onTitleChange={(v) => patchFaq("title", v)}
        onLeadChange={(v) => patchFaq("lead", v)}
        onIntroChange={(v) => patchFaq("intro", v)}
        onBodyChange={(v) => patchFaq("body", v)}
        showIntro
        showBody={false}
        richLead
      />

      <div className="rounded-lg border border-border/60 bg-muted/20 p-3 space-y-3">
        <div>
          <p className="text-xs font-semibold text-foreground">FAQ questions &amp; answers</p>
          <p className="mt-1 text-[11px] text-muted-foreground">
            Google Doc import keeps existing FAQs, fills any missing standard 8 (price, RERA,
            possession…), then adds <strong>Add-on FAQs</strong> from the doc.
          </p>
        </div>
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
    </div>
  );
}
