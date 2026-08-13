import { X, MapPin, Calendar, Building, Shield, Heart, GitCompare, CalendarCheck, MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Project } from "@/services/projectService";
import { processImageSrc } from "@/lib/imageUtils";
import { toAbsoluteAssetUrl } from "@/lib/absoluteUrl";
import WhatsAppLeadGate from "@/components/WhatsAppLeadGate";
import { useState } from "react";
import { getProjectPublicName } from "@/lib/projectDetailSections";
import { useSiteSettings } from "@/contexts/SiteSettingsContext";
import { getWhatsAppHref, normalizePhoneDigits } from "@/lib/siteSettings";

interface ProjectDetailModalProps {
  project: Project;
  onClose: () => void;
  onShortlist: (project: Project) => void;
  isShortlisted: boolean;
}

export default function ProjectDetailModal({
  project,
  onClose,
  onShortlist,
  isShortlisted,
}: ProjectDetailModalProps) {
  const displayName = getProjectPublicName(project);
  const [showWhatsAppGate, setShowWhatsAppGate] = useState(false);
  const { contact } = useSiteSettings();
  const phoneNumber =
    normalizePhoneDigits(project.phone) ||
    normalizePhoneDigits(contact.whatsapp) ||
    normalizePhoneDigits(contact.phonePrimary);
  const brochureAbs = toAbsoluteAssetUrl(project.brochureUrl);
  const costSheetAbs = toAbsoluteAssetUrl(project.costSheetUrl);
  const docLines: string[] = [];
  if (brochureAbs) docLines.push(`Brochure: ${brochureAbs}`);
  if (costSheetAbs) docLines.push(`Cost sheet: ${costSheetAbs}`);
  const docBlock = docLines.length ? `\n\n${docLines.join("\n")}` : "";
  const whatsappMsg = `Hi Propz Realty, I'm interested in ${displayName}.${docBlock}\n\nPlease share more details.`;
  const whatsappUrl = getWhatsAppHref(phoneNumber, whatsappMsg);

  return (
    <div className="fixed inset-0 z-[100] flex items-start justify-center overflow-y-auto overflow-x-hidden bg-foreground/60 backdrop-blur-sm p-4">
      <div className="relative w-full max-w-4xl max-w-[calc(100vw-2rem)] bg-card rounded-2xl shadow-hero animate-slide-up my-4 md:my-8">
        <button
          onClick={onClose}
          className="absolute top-3 right-3 z-10 p-2 rounded-full bg-card/90 backdrop-blur hover:bg-muted transition-colors"
          aria-label="Close"
        >
          <X className="h-5 w-5" />
        </button>

        {/* Hero Image */}
        <div className="relative aspect-[16/9] overflow-hidden rounded-t-2xl md:aspect-[21/9]">
          <img
            src={processImageSrc(project.image)}
            alt={project.imageAlt || displayName}
            className="h-full w-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-foreground/50 to-transparent" />
          <div className="absolute bottom-4 left-4 right-4 md:bottom-6 md:left-6">
            <span className="inline-block px-3 py-1 text-xs font-semibold rounded-full bg-primary text-primary-foreground mb-2">
              {project.status}
            </span>
            <h2 className="font-display text-xl md:text-3xl font-bold text-primary-foreground">
              {displayName}
            </h2>
            <p className="text-primary-foreground/80 text-xs md:text-sm mt-1">{project.developer}</p>
          </div>
        </div>

        {/* Content */}
        <div className="p-4 md:p-8">
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4 mb-5 md:mb-6">
            <InfoItem icon={MapPin} label="Location" value={project.location} />
            <InfoItem icon={Building} label="Configuration" value={project.sizes} />
            <InfoItem icon={Calendar} label="Possession" value={project.possession} />
            <InfoItem icon={Shield} label="RERA" value={project.rera.slice(-12)} />
          </div>

          <div className="bg-muted rounded-xl p-3 md:p-4 mb-5 md:mb-6">
            <p className="text-xs md:text-sm text-muted-foreground">Starting Price</p>
            <p className="font-display text-lg md:text-xl font-bold text-primary">
              {project.priceRange || "On Request"}
            </p>
          </div>

          <div className="mb-5 md:mb-6">
            <h3 className="font-display text-base md:text-lg font-semibold mb-2">About This Project</h3>
            <p className="text-sm text-muted-foreground leading-relaxed font-body line-clamp-3 md:line-clamp-none">{project.description}</p>
          </div>

          <div className="mb-6 md:mb-8">
            <h3 className="font-display text-base md:text-lg font-semibold mb-3">Amenities</h3>
            <div className="flex flex-wrap gap-2">
              {project.amenities.slice(0, 6).map((a) => (
                <span key={a} className="px-2.5 py-1 text-xs md:text-sm bg-muted rounded-full text-foreground font-body">
                  {a}
                </span>
              ))}
              {project.amenities.length > 6 && (
                <span className="px-2.5 py-1 text-xs md:text-sm bg-muted rounded-full text-primary font-medium font-body">
                  +{project.amenities.length - 6} more
                </span>
              )}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="space-y-3">
            <button
              type="button"
              onClick={() => setShowWhatsAppGate(true)}
              className="flex items-center justify-center gap-2 w-full py-3 md:py-3.5 rounded-xl bg-whatsapp text-primary-foreground font-semibold text-sm md:text-base transition-all hover:opacity-90"
            >
              <MessageCircle className="h-5 w-5" />
              Get Brochure on WhatsApp
            </button>

            <div className="grid grid-cols-3 gap-2 md:gap-3">
              <Button
                variant="outline"
                className="rounded-xl py-2.5 md:py-3 h-auto flex flex-col items-center gap-1"
                onClick={() => onShortlist(project)}
              >
                <Heart className={`h-4 md:h-5 w-4 md:w-5 ${isShortlisted ? "fill-primary text-primary" : ""}`} />
                <span className="text-xs">Shortlist</span>
              </Button>
              <Button
                variant="outline"
                className="rounded-xl py-2.5 md:py-3 h-auto flex flex-col items-center gap-1"
              >
                <GitCompare className="h-4 md:h-5 w-4 md:w-5" />
                <span className="text-xs">Compare</span>
              </Button>
              <Button
                variant="outline"
                className="rounded-xl py-2.5 md:py-3 h-auto flex flex-col items-center gap-1"
              >
                <CalendarCheck className="h-4 md:h-5 w-4 md:w-5" />
                <span className="text-xs">Book Visit</span>
              </Button>
            </div>
          </div>
        </div>

        <WhatsAppLeadGate
          isOpen={showWhatsAppGate}
          onClose={() => setShowWhatsAppGate(false)}
          whatsappUrl={whatsappUrl}
          projectInterested={project.name}
          location={project.location || "WhyPropz"}
        />
      </div>
    </div>
  );
}

function InfoItem({ icon: Icon, label, value }: { icon: React.ElementType; label: string; value: string }) {
  return (
    <div className="flex items-start gap-2">
      <Icon className="h-4 w-4 text-primary mt-0.5 shrink-0" />
      <div>
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="text-sm font-medium text-foreground line-clamp-1">{value}</p>
      </div>
    </div>
  );
}
