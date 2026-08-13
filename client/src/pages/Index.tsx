import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { HomePageSections } from "@/components/home/HomePageSections";
import BlockRenderer from "@/cms/BlockRenderer";
import { getProjects, type Project } from "@/services/projectService";
import { projects as staticProjects } from "@/data/projects";
import { useCompare } from "@/contexts/CompareContext";
import { useShortlist } from "@/contexts/ShortlistContext";
import { applyJsonLd, applySeo } from "@/lib/seo";
import { buildOrganizationJsonLd, getOrganizationId } from "@/lib/organizationSchema";
import { DEFAULT_HOME_FAQS, normalizeFaqInputs } from "@/lib/projectFaqs";
import { useSiteSettings } from "@/contexts/SiteSettingsContext";
import { mergeHomeSections, type HomeSectionConfig } from "@/lib/homepageBuilder";
import { getHomepageDraftPreview } from "@/services/homepageService";
import { getStoredUser } from "@/services/authService";
import type { ContentBlock } from "@/cms/types";

export default function Index() {
  const { settings, contact, branding } = useSiteSettings();
  const [searchParams] = useSearchParams();
  const [projects, setProjects] = useState<Project[]>(staticProjects);
  const [previewSections, setPreviewSections] = useState<HomeSectionConfig[] | null>(null);
  const { addToCompare, removeFromCompare, isInCompare } = useCompare();
  const { isShortlisted, toggleShortlist } = useShortlist();

  const isDraftPreview = searchParams.get("hp_preview") === "1" || searchParams.get("previewHomepage") === "draft";

  useEffect(() => {
    let cancelled = false;
    getProjects()
      .then((data) => {
        if (!cancelled && data?.length) setProjects(data);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!isDraftPreview) {
      setPreviewSections(null);
      return;
    }
    const user = getStoredUser();
    if (user?.role !== "admin") return;
    let cancelled = false;
    getHomepageDraftPreview()
      .then((data) => {
        if (!cancelled) setPreviewSections(mergeHomeSections(data.sections));
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [isDraftPreview]);

  useEffect(() => {
    applySeo({
      title: "Propz Realty | Luxury Real Estate Advisory in Bengaluru",
      description:
        "Discover verified luxury apartments, villas, and plots with Propz Realty — Bengaluru's premium developer-to-buyer advisory.",
      keywords: ["luxury homes Bengaluru", "premium apartments Bangalore", "verified real estate advisory"],
      canonicalUrl: "https://propzrealty.in/",
    });

    const siteUrl = "https://propzrealty.in";
    const faqEntries = normalizeFaqInputs(settings?.homeFaqs);
    const faqs = faqEntries.length ? faqEntries : DEFAULT_HOME_FAQS;
    applyJsonLd(
      "home-organization",
      buildOrganizationJsonLd(siteUrl, { contact, branding, logoUrl: branding.logoUrl, siteName: branding.siteName }),
    );
    applyJsonLd("home-website", {
      "@context": "https://schema.org",
      "@type": "WebSite",
      "@id": `${siteUrl}#website`,
      url: siteUrl,
      name: branding.siteName || "Propz Realty",
      inLanguage: "en-IN",
      publisher: { "@id": getOrganizationId(siteUrl) },
    });
    applyJsonLd("home-faq", {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: faqs.map((f) => ({
        "@type": "Question",
        name: f.question,
        acceptedAnswer: { "@type": "Answer", text: f.answer },
      })),
    });
    return () => {
      applyJsonLd("home-organization", null);
      applyJsonLd("home-website", null);
      applyJsonLd("home-faq", null);
    };
  }, [settings?.homeFaqs, contact, branding]);

  const sections = useMemo(() => {
    if (previewSections) return previewSections;
    return mergeHomeSections(settings?.homepage?.sections);
  }, [previewSections, settings?.homepage?.sections]);

  const homepageBlocksMode =
    settings?.homepage?.layoutMode === "blocks" &&
    Array.isArray(settings?.homepage?.blocks) &&
    (settings.homepage.blocks as ContentBlock[]).length > 0;

  const cardHandlers = useMemo(
    () => ({
      isShortlisted,
      onShortlist: (id: string) => void toggleShortlist(id),
      isInCompare,
      onToggleCompare: (p: Project) =>
        isInCompare(p.id || String(p._id)) ? removeFromCompare(p.id || String(p._id)) : addToCompare(p),
    }),
    [addToCompare, isInCompare, isShortlisted, removeFromCompare, toggleShortlist],
  );

  return (
    <div className="min-h-screen bg-luxury-bg text-luxury-body">
      {isDraftPreview && previewSections ? (
        <div className="sticky top-[52px] z-[60] border-b border-amber-300 bg-amber-50 px-4 py-2 text-center text-xs font-semibold text-amber-900 md:top-[60px]">
          Draft preview — not published. Publish from Homepage Builder to go live.
        </div>
      ) : null}
      <main>
        {homepageBlocksMode ? (
          <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
            <BlockRenderer blocks={settings!.homepage!.blocks as ContentBlock[]} />
          </div>
        ) : (
          <HomePageSections projects={projects} sections={sections} {...cardHandlers} />
        )}
        <SiteFooter fullBleed />
      </main>
    </div>
  );
}
