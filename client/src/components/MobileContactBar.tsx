import { Phone, MessageCircle } from "lucide-react";
import { lazy, Suspense, useState } from "react";
import { useLocation } from "react-router-dom";
import { trackCta } from "@/lib/ctaTracker";
import { useSiteSettings } from "@/contexts/SiteSettingsContext";
import { getTelHref, getWhatsAppHref } from "@/lib/siteSettings";

const WhatsAppLeadGate = lazy(() => import("@/components/WhatsAppLeadGate"));

export default function MobileContactBar() {
  const [showWhatsAppGate, setShowWhatsAppGate] = useState(false);
  const location = useLocation();
  const { contact } = useSiteSettings();
  const callHref = getTelHref(contact.phonePrimary);
  const whatsappUrl = getWhatsAppHref(contact.whatsapp);

  if (location.pathname.startsWith("/projects/")) {
    return null;
  }

  if (location.pathname === "/") {
    return null;
  }

  return (
    <>
      <div className="fixed inset-x-0 bottom-0 z-50 border-t border-border bg-background pb-[env(safe-area-inset-bottom,0px)] md:hidden">
        <div className="flex h-14 items-center justify-around">
          <a
            href={callHref}
            onClick={() => trackCta({ ctaType: "call", project: "Mobile Bar" })}
            className="flex flex-1 flex-col items-center"
          >
            <Phone className="h-5 w-5 text-primary" />
            <span className="text-xs">Call</span>
          </a>

          <button
            type="button"
            onClick={() => {
              trackCta({ ctaType: "whatsapp", project: "Mobile Bar" });
              setShowWhatsAppGate(true);
            }}
            className="flex flex-1 flex-col items-center"
          >
            <MessageCircle className="h-5 w-5 text-green-500" />
            <span className="text-xs">WhatsApp</span>
          </button>
        </div>
      </div>

      {showWhatsAppGate ? (
        <Suspense fallback={null}>
          <WhatsAppLeadGate
            isOpen={showWhatsAppGate}
            onClose={() => setShowWhatsAppGate(false)}
            whatsappUrl={whatsappUrl}
            projectInterested="Mobile WhatsApp"
            location={typeof window !== "undefined" ? window.location.pathname : ""}
          />
        </Suspense>
      ) : null}
    </>
  );
}
