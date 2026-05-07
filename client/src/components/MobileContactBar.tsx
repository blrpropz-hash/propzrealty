import { Phone, MessageCircle, GitCompareArrows } from "lucide-react";
import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { cn } from "@/lib/utils";
import WhatsAppLeadGate from "@/components/WhatsAppLeadGate";
import { trackCta } from "@/lib/ctaTracker";

export default function MobileContactBar() {

  const [showWhatsAppGate, setShowWhatsAppGate] = useState(false);
  const location = useLocation();
  const phoneNumber = "8951615151";
  const whatsappUrl = `https://wa.me/91${phoneNumber}`;
  const onCompare = location.pathname === "/compare";

  if (location.pathname.startsWith("/projects/")) {
    return null;
  }

  return (
    <>
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t z-50 md:hidden">
        <div className="flex justify-around items-center h-14">

          <a href={`tel:${phoneNumber}`} onClick={() => trackCta({ ctaType: "call", project: "Mobile Bar" })} className="flex flex-col items-center flex-1">
            <Phone className="h-5 w-5 text-[#A52A2A]" />
            <span className="text-xs">Call</span>
          </a>

          <button type="button" onClick={() => { trackCta({ ctaType: "whatsapp", project: "Mobile Bar" }); setShowWhatsAppGate(true); }} className="flex flex-col items-center flex-1">
            <MessageCircle className="h-5 w-5 text-green-500" />
            <span className="text-xs">WhatsApp</span>
          </button>

          <Link
            to="/compare"
            className={cn(
              "flex flex-col items-center flex-1",
              onCompare ? "text-primary" : "text-foreground"
            )}
            aria-label="Compare projects"
            aria-current={onCompare ? "page" : undefined}
          >
            <GitCompareArrows className={cn("h-5 w-5", onCompare ? "text-primary" : "text-muted-foreground")} />
            <span className="text-xs font-medium">Compare</span>
          </Link>

        </div>
      </div>

      <WhatsAppLeadGate
        isOpen={showWhatsAppGate}
        onClose={() => setShowWhatsAppGate(false)}
        whatsappUrl={whatsappUrl}
        projectInterested="WhyPropz Mobile WhatsApp"
        location={typeof window !== "undefined" ? window.location.pathname : "WhyPropz"}
      />
    </>
  );
}