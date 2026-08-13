import { Sparkles, X } from "lucide-react";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog";
import OtpAuthForm from "@/components/auth/OtpAuthForm";
import { MODAL_BODY, MODAL_CONTENT_SHELL } from "@/lib/modalLayout";
import { processImageSrc } from "@/lib/imageUtils";
import type { Project } from "@/services/projectService";
import type { UnitConfigItem } from "@/components/projects/FloorPlansPricing";
import { getProjectPublicName } from "@/lib/projectDetailSections";
import ProjectHeroLocationBar from "@/components/projects/ProjectHeroLocationBar";

type Props = {
  open: boolean;
  onClose: () => void;
  project: Project;
  unit?: UnitConfigItem | null;
  onSuccess?: () => void;
  footerNote?: string;
};

/** Compact centered login popup — original exclusive-details style. */
export default function FloorPlanLeadModal({
  open,
  onClose,
  project,
  unit: _unit = null,
  onSuccess,
  footerNote,
}: Props) {
  const heroSrc = processImageSrc(project.image);
  const projectLabel = getProjectPublicName(project);
  const location = String(project.location || project.area || "").trim();

  const handleSuccess = () => {
    onSuccess?.();
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent hideClose flush className={`${MODAL_CONTENT_SHELL} max-w-md`}>
        <DialogTitle className="sr-only">
          Login to unlock {projectLabel} details
        </DialogTitle>

        <div className="relative shrink-0">
          <div className="relative aspect-[16/9] min-h-[11rem] w-full overflow-hidden bg-muted sm:min-h-[12.5rem]">
            {heroSrc ? (
              <img
                src={heroSrc}
                alt={project.imageAlt || project.name}
                className="h-full w-full object-cover object-center"
                fetchPriority="high"
                decoding="async"
              />
            ) : (
              <div className="flex h-full items-center justify-center bg-primary/10 text-sm text-muted-foreground">
                {project.name}
              </div>
            )}
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/45 to-transparent" />
            {location ? <ProjectHeroLocationBar location={location} /> : null}
          </div>

          <span className="absolute left-2.5 top-2.5 inline-flex items-center gap-1 rounded-full border border-white/20 bg-black/45 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-white">
            <Sparkles className="h-2.5 w-2.5" aria-hidden />
            Exclusive
          </span>

          <DialogClose
            className="absolute right-2.5 top-2.5 z-10 flex h-7 w-7 items-center justify-center rounded-full bg-black/50 text-white hover:bg-black/65"
            aria-label="Close"
          >
            <X className="h-3.5 w-3.5" aria-hidden />
          </DialogClose>
        </div>

        <div className={`${MODAL_BODY} relative -mt-3 rounded-t-2xl bg-card pt-4`}>
          <h3 className="text-center font-display text-lg font-bold leading-snug text-foreground sm:text-xl">
            {projectLabel}
          </h3>
          <p className="mt-1 text-center text-[11px] leading-snug text-muted-foreground">
            Login with OTP to download brochure and floor plans
          </p>

          <OtpAuthForm
            key={open ? "brochure-open" : "brochure-closed"}
            idPrefix="brochure-lead"
            className="mt-3"
            compact
            compactConsent
            onSuccess={handleSuccess}
          />

          {footerNote ? (
            <p className="mt-2 text-center text-[10px] text-muted-foreground">
              {footerNote}
            </p>
          ) : null}
        </div>
      </DialogContent>
    </Dialog>
  );
}
