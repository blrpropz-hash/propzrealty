import { lazy, Suspense, useMemo, useState } from "react";
import { CalendarDays, MessageCircle, Search } from "lucide-react";
import { useLocation } from "react-router-dom";
import FloatingFooter from "@/components/FloatingFooter";
import { toast } from "@/hooks/use-toast";
import { trackCta } from "@/lib/ctaTracker";
import { useSiteSettings } from "@/contexts/SiteSettingsContext";
import { getWhatsAppHref } from "@/lib/siteSettings";

const ExpertMeetingModal = lazy(() => import("@/components/ExpertMeetingModal"));
const WhatsAppLeadGate = lazy(() => import("@/components/WhatsAppLeadGate"));
const CustomSearchModal = lazy(() => import("@/components/leads/CustomSearchModal"));

/**
 * Home-only mobile floating footer:
 * Meet Expert | WhatsApp Us | Custom Search
 */
export default function HomeFloatingFooter() {
  const location = useLocation();
  const { contact } = useSiteSettings();
  const [showExpert, setShowExpert] = useState(false);
  const [showWhatsApp, setShowWhatsApp] = useState(false);
  const [showCustomSearch, setShowCustomSearch] = useState(false);

  const isHome = location.pathname === "/";
  const whatsappUrl = getWhatsAppHref(contact.whatsapp);

  const items = useMemo(
    () => [
      {
        id: "expert",
        label: "Meet Expert",
        icon: <CalendarDays className="h-5 w-5" />,
        accent: "primary" as const,
        onClick: () => {
          trackCta({ ctaType: "book-visit", project: "Home Floating - Talk To Expert" });
          setShowExpert(true);
        },
      },
      {
        id: "whatsapp",
        label: "WhatsApp Us",
        icon: <MessageCircle className="h-5 w-5" />,
        accent: "whatsapp" as const,
        onClick: () => {
          trackCta({ ctaType: "whatsapp", project: "Home Floating - WhatsApp" });
          setShowWhatsApp(true);
        },
      },
      {
        id: "search",
        label: "Custom Search",
        icon: <Search className="h-5 w-5" />,
        accent: "primary" as const,
        onClick: () => setShowCustomSearch(true),
      },
    ],
    [],
  );

  if (!isHome) return null;

  return (
    <>
      <FloatingFooter items={items} />
      <div className="h-[calc(5.5rem+env(safe-area-inset-bottom,0px))] md:hidden" aria-hidden />

      {showExpert ? (
        <Suspense fallback={null}>
          <ExpertMeetingModal
            open={showExpert}
            onClose={() => setShowExpert(false)}
            source="Home Floating - Talk To Expert"
          />
        </Suspense>
      ) : null}

      {showWhatsApp ? (
        <Suspense fallback={null}>
          <WhatsAppLeadGate
            isOpen={showWhatsApp}
            onClose={() => setShowWhatsApp(false)}
            whatsappUrl={whatsappUrl}
            projectInterested="Home Floating - WhatsApp"
            location="Home"
            leadSource="Home Floating - WhatsApp"
            pageType="home"
          />
        </Suspense>
      ) : null}

      {showCustomSearch ? (
        <Suspense fallback={null}>
          <CustomSearchModal
            open={showCustomSearch}
            onClose={() => setShowCustomSearch(false)}
            context={{
              leadSource: "Home Floating - Custom Search",
              projectInterested: "WhyPropz Custom Search",
              pageType: "home",
              submitLabel: "Find My Property",
              successMessage: "Our Property Expert will contact you shortly.",
            }}
            onSuccess={() => {
              setShowCustomSearch(false);
              toast({
                title: "Request received",
                description: "Our Property Expert will contact you shortly.",
              });
            }}
          />
        </Suspense>
      ) : null}
    </>
  );
}
