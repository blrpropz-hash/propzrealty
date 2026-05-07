import { useState, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { Menu, X, Heart, LogIn, LogOut, MapPin, Building2, Phone, Home, Search, GitCompareArrows, Info } from "lucide-react";
import { cn } from "@/lib/utils";
import { useCompare } from "@/contexts/CompareContext";
import { useShortlist } from "@/contexts/ShortlistContext";
import { clearAuthSession, getAuthChangeEventName, getStoredUser } from "@/services/authService";
import { useSiteSettings } from "@/contexts/SiteSettingsContext";
import { trackCta } from "@/lib/ctaTracker";
import PropzLogo from "@/assets/propz-logo.png";

const navLinks = [
  { label: "Home", path: "/", icon: Home },
  { label: "Projects", path: "/projects", icon: Search },
  { label: "Compare", path: "/compare", icon: GitCompareArrows },
  { label: "Shortlist", path: "/shortlist", icon: Heart },
  { label: "About", path: "/about", icon: Info },
  { label: "Why Propz Realty", path: "/why-propz", icon: null },
  { label: "My Visits", path: "/my-visits", icon: MapPin },
  { label: "Builders", path: "/developers", icon: Building2 },
];

function isNavActive(pathname: string, linkPath: string) {
  if (linkPath === "/") return pathname === "/";
  if (linkPath === "/developers") return pathname === "/developers" || pathname.startsWith("/developers/");
  return pathname === linkPath || pathname.startsWith(`${linkPath}/`);
}

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [userName, setUserName] = useState("");
  const [logoErrored, setLogoErrored] = useState(false);
  const location = useLocation();
  const { compareList } = useCompare();
  const { shortlistCount } = useShortlist();
  const { settings } = useSiteSettings();
  const logoSrc = !logoErrored && settings?.logoUrl ? settings.logoUrl : PropzLogo;

  useEffect(() => {
    setLogoErrored(false);
  }, [settings?.logoUrl]);

  useEffect(() => {
    const syncUser = () => {
      const user = getStoredUser();
      setUserName(user?.role === "admin" ? "" : user?.name || "");
    };

    syncUser();
    window.addEventListener(getAuthChangeEventName(), syncUser);

    return () => {
      window.removeEventListener(getAuthChangeEventName(), syncUser);
    };
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!mobileOpen) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMobileOpen(false);
      }
    };

    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [mobileOpen]);

  const isUserLoggedIn = Boolean(userName);

  const handleLogout = () => {
    clearAuthSession();
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-50 border-b border-white/45 bg-background/95 shadow-soft depth-shell">
      <div className="container flex h-14 items-center gap-2 md:h-16 md:gap-4">
        <Link to="/" className="flex shrink-0 items-center gap-2 transition-opacity hover:opacity-90">
          <img
            src={logoSrc}
            alt={settings?.siteName || "Propz Realty"}
            className="h-9 md:h-10"
            onError={() => setLogoErrored(true)}
          />
        </Link>

        <nav className="hidden min-w-0 flex-1 md:flex md:justify-center">
          <div className="scrollbar-hide max-w-full overflow-x-auto py-1 [-webkit-overflow-scrolling:touch]">
            <div className="mx-auto flex w-max items-center gap-0.5 rounded-full border border-white/45 bg-white/45 p-1.5 backdrop-blur-xl depth-card">
            {navLinks.map((link) => {
              const active = isNavActive(location.pathname, link.path);
              const Icon = link.icon;
              return (
                <Link
                  key={link.path}
                  to={link.path}
                  className={cn(
                    "relative flex items-center gap-1.5 rounded-full px-3 py-2 text-sm font-medium transition-colors duration-150 depth-shell",
                    active
                      ? "bg-background/95 text-foreground shadow-sm ring-1 ring-white/55"
                      : "text-muted-foreground hover:bg-white/70 hover:text-foreground"
                  )}
                >
                  {Icon && <Icon className="h-3.5 w-3.5" strokeWidth={active ? 2.5 : 2} />}
                  {link.label}
                  {link.path === "/compare" && compareList.length > 0 && (
                    <span className="ml-0.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[9px] font-bold text-primary-foreground">
                      {compareList.length}
                    </span>
                  )}
                  {link.path === "/shortlist" && shortlistCount > 0 && (
                    <span className="ml-0.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[9px] font-bold text-primary-foreground">
                      {shortlistCount}
                    </span>
                  )}
                </Link>
              );
            })}
            </div>
          </div>
        </nav>

        <div className="ml-auto flex shrink-0 items-center gap-2">
          <a
            href="tel:8951615151"
            onClick={() => trackCta({ ctaType: "call", project: "Navbar" })}
            className="hidden items-center gap-1.5 rounded-full border border-white/50 bg-white/45 px-3 py-2 text-xs font-semibold text-foreground transition-colors hover:border-primary/45 hover:text-primary lg:inline-flex"
          >
            <Phone className="h-3.5 w-3.5" />
            89516 15151
          </a>
          <div className="hidden md:flex md:items-center">
            {isUserLoggedIn ? (
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-2 rounded-full border border-border bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-muted"
              >
                <span className="max-w-[7rem] truncate">{userName}</span>
                <LogOut className="h-4 w-4 opacity-70" />
              </button>
            ) : (
              <Link
                to={`/login?redirect=${encodeURIComponent(location.pathname)}`}
                className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground shadow-soft transition-all hover:bg-primary/90 hover:-translate-y-px"
              >
                <LogIn className="h-4 w-4" />
                Login
              </Link>
            )}
          </div>
          <button
            type="button"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full text-foreground transition-colors hover:bg-white/60 md:hidden"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label="Toggle menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="animate-fade-in border-t border-white/45 bg-background/85 shadow-glass backdrop-blur-xl depth-card md:hidden">
          <nav className="container flex flex-col gap-0.5 py-3 pb-5">
            {navLinks.map((link) => {
              const active = isNavActive(location.pathname, link.path);
              const Icon = link.icon;
              return (
                <Link
                  key={link.path}
                  to={link.path}
                  onClick={() => setMobileOpen(false)}
                  className={cn(
                    "flex items-center justify-between rounded-xl px-4 py-3 text-sm font-medium transition-colors",
                    active
                      ? "bg-primary/12 font-semibold text-primary"
                      : "text-foreground hover:bg-muted hover:text-foreground"
                  )}
                >
                  <span className="flex items-center gap-3">
                    {Icon ? (
                      <span className={cn("flex h-8 w-8 items-center justify-center rounded-lg", active ? "bg-primary/18" : "bg-muted")}>
                        <Icon className="h-4 w-4" strokeWidth={active ? 2.5 : 2} />
                      </span>
                    ) : (
                      <span className={cn("flex h-8 w-8 items-center justify-center rounded-lg text-xs font-bold", active ? "bg-primary/18 text-primary" : "bg-muted text-muted-foreground")}>
                        W
                      </span>
                    )}
                    {link.label}
                  </span>
                  {link.path === "/compare" && compareList.length > 0 && (
                    <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-[10px] font-bold text-white">
                      {compareList.length}
                    </span>
                  )}
                  {link.path === "/shortlist" && shortlistCount > 0 && (
                    <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-[10px] font-bold text-white">
                      {shortlistCount}
                    </span>
                  )}
                </Link>
              );
            })}

            <div className="my-2 border-t border-border/45" />

            <a
              href="tel:8951615151"
              onClick={() => trackCta({ ctaType: "call", project: "Navbar Mobile" })}
              className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold text-foreground transition-colors hover:bg-muted"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/12">
                <Phone className="h-4 w-4 text-primary" />
              </span>
              Call Us: 89516 15151
            </a>

            {isUserLoggedIn ? (
              <button
                type="button"
                onClick={handleLogout}
                className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold text-foreground transition-colors hover:bg-muted"
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-muted">
                  <LogOut className="h-4 w-4" />
                </span>
                Logout ({userName})
              </button>
            ) : (
              <Link
                to={`/login?redirect=${encodeURIComponent(location.pathname)}`}
                onClick={() => setMobileOpen(false)}
                className="flex items-center gap-3 rounded-xl bg-primary px-4 py-3 text-sm font-bold text-primary-foreground shadow-soft transition-colors hover:bg-primary/90"
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/20">
                  <LogIn className="h-4 w-4" />
                </span>
                Login / Register
              </Link>
            )}
          </nav>
        </div>
      )}
    </header>
  );
}
