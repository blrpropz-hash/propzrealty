import { Link } from "react-router-dom";
import { Mail, MapPin, Phone } from "lucide-react";
import { StaticPageDocument } from "@/components/StaticPageDocument";
import { useStaticPage } from "@/hooks/useStaticPage";
import { useSiteSettings } from "@/contexts/SiteSettingsContext";
import {
  formatPhoneDisplay,
  getMailtoHref,
  getTelHref,
} from "@/lib/siteSettings";

export default function Contact() {
  const { content, layoutMode, blocks, loading, isDraftPreview } = useStaticPage("contact");
  const { contact } = useSiteSettings();

  if (loading || !content) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background text-sm text-muted-foreground">
        Loading…
      </div>
    );
  }

  return (
    <StaticPageDocument
      content={content}
      layoutMode={layoutMode}
      blocks={blocks}
      isDraftPreview={isDraftPreview}
      footerExtra={
        <div className="space-y-4 rounded-2xl border border-border/60 bg-card p-6">
          <h2 className="text-xl font-semibold">Office & channels</h2>
          <div className="space-y-3 text-sm">
            {contact.phonePrimary ? (
              <a href={getTelHref(contact.phonePrimary)} className="flex items-center gap-3 font-medium text-foreground hover:text-primary">
                <Phone className="h-4 w-4 text-primary" />
                {formatPhoneDisplay(contact.phonePrimary)}
              </a>
            ) : null}
            {contact.email ? (
              <a href={getMailtoHref(contact.email)} className="flex items-center gap-3 font-medium text-foreground hover:text-primary">
                <Mail className="h-4 w-4 text-primary" />
                {contact.email}
              </a>
            ) : null}
            {contact.address ? (
              <p className="flex items-start gap-3 text-muted-foreground">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                {contact.mapsUrl ? (
                  <a href={contact.mapsUrl} target="_blank" rel="noopener noreferrer" className="hover:text-primary">
                    {contact.address}
                  </a>
                ) : (
                  contact.address
                )}
              </p>
            ) : null}
            {contact.businessHours ? (
              <p className="text-muted-foreground">Hours: {contact.businessHours}</p>
            ) : null}
          </div>
          {content.ctaText && content.ctaLink ? (
            <Link
              to={content.ctaLink}
              className="inline-flex rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground"
            >
              {content.ctaText}
            </Link>
          ) : null}
        </div>
      }
    />
  );
}
