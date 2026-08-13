import { useEffect, useState } from "react";
import { MessageCircle, Phone, Calendar } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  scrollToProjectSection,
  PROJECT_SECTION_SCROLL_OFFSET_PX,
} from "@/lib/inPageNav";
import { LANDING_INNER } from "@/lib/projectLandingLayout";
import { getTelHref, normalizePhoneDigits } from "@/lib/siteSettings";

const LINKS = [
  { id: "highlights", label: "Overview" },
  { id: "unit-configuration", label: "Pricing" },
  { id: "about", label: "About" },
  { id: "amenities", label: "Amenities" },
  { id: "location", label: "Location" },
] as const;

type NavLink = { id: string; label: string };

type Props = {
  projectName: string;
  phoneNumber?: string;
  onCall?: () => void;
  onWhatsApp?: () => void;
  onBookVisit?: () => void;
  /** Category / listing pages — keep Call/WhatsApp/Advisor, hide in-page section tabs */
  hideSectionLinks?: boolean;
  /** CMS nav override — `id` is the DOM section id (see BLOCK_TYPE_TO_SECTION_ID). Falls back to LINKS when omitted/empty. */
  links?: NavLink[];
};

/** Compact sticky conversion header (~70px) with Call / WhatsApp / Talk to Advisor. */
export default function ProjectLandingNav({
  projectName,
  phoneNumber,
  onCall,
  onWhatsApp,
  onBookVisit,
  hideSectionLinks = false,
  links: linksProp,
}: Props) {
  const LINKS_RESOLVED: readonly NavLink[] =
    linksProp && linksProp.length ? linksProp : LINKS;
  const [activeId, setActiveId] = useState<string>(LINKS_RESOLVED[0]?.id ?? "hero");

  useEffect(() => {
    setActiveId(LINKS_RESOLVED[0]?.id ?? "hero");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [linksProp]);

  useEffect(() => {
    if (hideSectionLinks) return;
    const els = LINKS_RESOLVED.map(({ id }) => document.getElementById(id)).filter(
      (el): el is HTMLElement => Boolean(el),
    );
    if (!els.length) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        const id = visible[0]?.target?.id;
        if (id) setActiveId(id);
      },
      {
        rootMargin: `-${PROJECT_SECTION_SCROLL_OFFSET_PX + 40}px 0px -55% 0px`,
        threshold: [0.08, 0.2],
      },
    );
    els.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hideSectionLinks, linksProp]);

  const tel = phoneNumber ? getTelHref(normalizePhoneDigits(phoneNumber) || phoneNumber) : undefined;

  return (
    <header className="sticky top-[88px] z-[55] border-b border-border/70 bg-card/95 backdrop-blur-md md:top-[100px]">
      <div
        className={`${LANDING_INNER} flex h-[56px] items-center justify-between gap-3 sm:h-[62px]`}
      >
        <div className="min-w-0">
          <p className="truncate font-display text-sm font-bold text-foreground md:text-base">
            {projectName}
          </p>
        </div>

        {!hideSectionLinks ? (
          <nav
            aria-label={`${projectName} sections`}
            className="hidden items-center gap-0.5 xl:flex"
          >
            {LINKS_RESOLVED.map(({ id, label }) => (
              <a
                key={id}
                href={`#${id}`}
                onClick={(e) => {
                  e.preventDefault();
                  scrollToProjectSection(id);
                  setActiveId(id);
                }}
                className={cn(
                  "rounded-full px-3 py-1.5 font-body text-[13px] font-semibold transition-colors",
                  activeId === id
                    ? "bg-primary/10 text-primary"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {label}
              </a>
            ))}
          </nav>
        ) : null}

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          {tel ? (
            <a
              href={tel}
              onClick={onCall}
              className="hidden min-h-9 items-center gap-1.5 rounded-full border border-border px-3 py-2 font-body text-xs font-bold text-foreground hover:border-primary hover:text-primary sm:inline-flex"
            >
              <Phone className="h-3.5 w-3.5 text-primary" />
              Call
            </a>
          ) : null}
          {onWhatsApp ? (
            <button
              type="button"
              onClick={onWhatsApp}
              className="hidden min-h-9 items-center gap-1.5 rounded-full border border-border px-3 py-2 font-body text-xs font-bold text-foreground hover:border-primary hover:text-primary md:inline-flex"
            >
              <MessageCircle className="h-3.5 w-3.5 text-primary" />
              WhatsApp
            </button>
          ) : null}
          {onBookVisit ? (
            <button
              type="button"
              onClick={onBookVisit}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-primary px-3.5 py-2 font-body text-xs font-bold text-primary-foreground shadow-sm transition hover:bg-primary/90 sm:px-4"
            >
              <Calendar className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Talk to Advisor</span>
              <span className="sm:hidden">Advisor</span>
            </button>
          ) : null}
        </div>
      </div>

      {!hideSectionLinks ? (
        <div className="scrollbar-hide flex gap-1 overflow-x-auto border-t border-border/50 px-3 py-1.5 xl:hidden [-webkit-overflow-scrolling:touch]">
          {LINKS_RESOLVED.map(({ id, label }) => (
            <a
              key={id}
              href={`#${id}`}
              onClick={(e) => {
                e.preventDefault();
                scrollToProjectSection(id);
                setActiveId(id);
              }}
              className={cn(
                "shrink-0 rounded-full px-3 py-1.5 font-body text-xs font-semibold",
                activeId === id
                  ? "bg-primary text-primary-foreground"
                  : "bg-secondary text-muted-foreground",
              )}
            >
              {label}
            </a>
          ))}
        </div>
      ) : null}
    </header>
  );
}
