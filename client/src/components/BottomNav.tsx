import { Home, Search, Heart, Phone, MapPin } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { useState } from "react";
import WhatsAppLeadGate from "@/components/WhatsAppLeadGate";
import { trackCta } from "@/lib/ctaTracker";
import { useSiteSettings } from "@/contexts/SiteSettingsContext";
import { getTelHref, getWhatsAppHref } from "@/lib/siteSettings";

const BottomNav = () => {
  const location = useLocation();
  const [showWhatsAppGate, setShowWhatsAppGate] = useState(false);
  const { contact } = useSiteSettings();
  const callHref = getTelHref(contact.phonePrimary);
  const whatsappUrl = getWhatsAppHref(contact.whatsapp);

  const tabs = [
    { path: "/", icon: Home, label: "Home" },
    { path: "/projects", icon: Search, label: "Projects" },
    { path: "/shortlist", icon: Heart, label: "Shortlist" },
    { path: "/why-propz", icon: MapPin, label: "Why Propz" },
  ];

  return (
    <>
      <div className="fixed bottom-[calc(3.75rem+env(safe-area-inset-bottom,0px))] right-4 z-50 flex flex-col gap-2.5 md:hidden depth-shell">
        <a
          href={callHref}
          onClick={() => trackCta({ ctaType: "call", project: "Bottom Nav" })}
          className="liquid-glass-pill flex h-12 w-12 items-center justify-center rounded-2xl text-primary transition-transform hover:scale-105 active:scale-95 depth-card"
          aria-label="Call us"
        >
          <Phone size={20} strokeWidth={2} />
        </a>
        <button
          type="button"
          onClick={() => {
            trackCta({ ctaType: "whatsapp", project: "Bottom Nav" });
            setShowWhatsAppGate(true);
          }}
          className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-glass transition-transform hover:scale-105 active:scale-95 depth-card"
          aria-label="WhatsApp"
        >
          <span className="text-[10px] font-black leading-none">WA</span>
        </button>
      </div>

      <div className="liquid-glass fixed inset-x-0 bottom-0 z-40 overflow-hidden border-t border-white/40 pb-[env(safe-area-inset-bottom,0px)] depth-card md:hidden">
        <div className="flex h-[3.75rem] items-stretch">
          {tabs.map((tab) => {
            const isActive = location.pathname === tab.path;
            const Icon = tab.icon;
            return (
              <Link
                key={tab.path}
                to={tab.path}
                className="flex flex-1 flex-col items-center justify-center gap-0.5 px-1 transition-colors"
              >
                <span
                  className={`flex h-9 w-9 items-center justify-center rounded-xl transition-all ${isActive ? "bg-primary text-primary-foreground shadow-soft" : "text-muted-foreground"}`}
                >
                  <Icon className="h-5 w-5" strokeWidth={isActive ? 2.5 : 1.8} />
                </span>
                <span className={`text-[10px] font-semibold ${isActive ? "text-primary" : "text-muted-foreground"}`}>
                  {tab.label}
                </span>
              </Link>
            );
          })}
        </div>
      </div>

      <WhatsAppLeadGate
        isOpen={showWhatsAppGate}
        onClose={() => setShowWhatsAppGate(false)}
        whatsappUrl={whatsappUrl}
        projectInterested="WhyPropz Bottom Nav WhatsApp"
        location={location.pathname}
      />
    </>
  );
};

export default BottomNav;
