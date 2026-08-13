import { StaticPageDocument } from "@/components/StaticPageDocument";
import { useStaticPage } from "@/hooks/useStaticPage";
import { useSiteSettings } from "@/contexts/SiteSettingsContext";
import { getMailtoHref } from "@/lib/siteSettings";

export default function PrivacyPolicy() {
  const { content, layoutMode, blocks, loading, isDraftPreview } = useStaticPage("privacy-policy");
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
        contact.email ? (
          <p className="text-sm text-muted-foreground">
            Privacy contact:{" "}
            <a className="text-primary underline underline-offset-2" href={getMailtoHref(contact.email)}>
              {contact.email}
            </a>
          </p>
        ) : null
      }
    />
  );
}
