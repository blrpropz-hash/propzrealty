import { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  Menu,
  X,
  Heart,
  LogIn,
  LogOut,
  Phone,
  Search,
  ChevronDown,
  ChevronRight,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useShortlist } from "@/contexts/ShortlistContext";
import { clearAuthSession, getAuthChangeEventName, getStoredUser } from "@/services/authService";
import { useSiteSettings } from "@/contexts/SiteSettingsContext";
import { trackCta } from "@/lib/ctaTracker";
import { useNonEmptySeoListingGroups } from "@/hooks/useNonEmptySeoListingGroups";
import {
  enabledSortedCtas,
  enabledSortedLinks,
  getTelHref,
  getWhatsAppHref,
} from "@/lib/siteSettings";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import BrandLogo from "@/components/BrandLogo";
import ProjectSearchDialog from "@/components/ProjectSearchDialog";

function localityId(area: string) {
  return area
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function isNavActive(pathname: string, linkPath: string) {
  if (linkPath === "/") return pathname === "/";
  return pathname === linkPath || pathname.startsWith(`${linkPath}/`);
}

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [areasOpen, setAreasOpen] = useState(false);
  const [openLocality, setOpenLocality] = useState<string | null>(null);
  const [userName, setUserName] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { shortlistCount } = useShortlist();
  const { branding, contact, navigation } = useSiteSettings();
  const overHero = false;

  const desktopLinks = useMemo(() => enabledSortedLinks(navigation.desktopLinks), [navigation.desktopLinks]);
  const mobileLinks = useMemo(
    () => enabledSortedLinks(navigation.mobileLinks?.length ? navigation.mobileLinks : navigation.desktopLinks),
    [navigation.mobileLinks, navigation.desktopLinks],
  );
  const headerCtas = useMemo(() => enabledSortedCtas(navigation.headerCtas), [navigation.headerCtas]);
  const callPhone = contact.phonePrimary;
  const callHref = getTelHref(callPhone);

  const mid = Math.ceil(desktopLinks.length / 2) || 1;
  const desktopLeft = desktopLinks.slice(0, Math.min(2, mid));
  const desktopRight = desktopLinks.slice(desktopLeft.length);

  const { groups: areaGroups } = useNonEmptySeoListingGroups();

  useEffect(() => {
    const syncUser = () => {
      const user = getStoredUser();
      setUserName(user?.role === "admin" ? "" : user?.name || "");
    };
    syncUser();
    window.addEventListener(getAuthChangeEventName(), syncUser);
    return () => window.removeEventListener(getAuthChangeEventName(), syncUser);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
    setAreasOpen(false);
    setOpenLocality(null);
  }, [location.pathname]);

  useEffect(() => {
    if (!mobileOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [mobileOpen]);

  const isUserLoggedIn = Boolean(userName);

  const linkClass = (active: boolean) =>
    cn(
      "px-3 py-2 text-sm font-medium transition-colors",
      overHero
        ? active
          ? "text-white"
          : "text-white/80 hover:text-white"
        : active
          ? "text-luxury-primary"
          : "text-luxury-body hover:text-luxury-heading",
    );

  const resolveCtaHref = (cta: (typeof headerCtas)[number]) => {
    if (cta.type === "tel") return cta.href || callHref;
    if (cta.type === "whatsapp") return cta.href || getWhatsAppHref(contact.whatsapp);
    if (cta.type === "link") return cta.href || "#";
    return undefined;
  };

  const onCtaClick = (cta: (typeof headerCtas)[number]) => {
    if (cta.type === "tel") trackCta({ ctaType: "call", project: "Navbar" });
    if (cta.type === "whatsapp") trackCta({ ctaType: "whatsapp", project: "Navbar" });
    if (cta.type === "action" && cta.action === "custom_search") navigate("/projects");
  };

  const visibleTelOrPrimaryCtas = headerCtas.filter((c) => c.type === "tel" || c.type === "whatsapp" || c.type === "link");

  return (
    <>
      <header
        className={cn(
          "fixed inset-x-0 top-0 z-[70] w-full border-b transition-colors duration-300",
          overHero
            ? "border-white/15 bg-black/35 backdrop-blur-md"
            : "border-luxury-border bg-white/98 shadow-sm backdrop-blur-xl",
        )}
      >
        <div className="flex h-[52px] w-full items-center gap-2 px-3 md:h-[60px] md:gap-4 md:px-5 lg:px-6">
            <Link to="/" className="flex shrink-0 items-center">
              <BrandLogo
                src={branding.logoUrl}
                alt={branding.siteName || "Propz Realty"}
                className={cn("h-8 md:h-9 transition", overHero && "brightness-0 invert")}
              />
            </Link>

            <nav className="hidden flex-1 justify-center lg:flex">
              <ul className="flex items-center gap-0.5">
                {desktopLeft.map((link) =>
                  link.external ? (
                    <li key={link.id || link.href}>
                      <a href={link.href} target="_blank" rel="noopener noreferrer" className={linkClass(false)}>
                        {link.label}
                      </a>
                    </li>
                  ) : (
                    <li key={link.id || link.href}>
                      <Link to={link.href} className={linkClass(isNavActive(location.pathname, link.href))}>
                        {link.label}
                      </Link>
                    </li>
                  ),
                )}

                {navigation.showAreasMenu !== false ? (
                <li>
                  <DropdownMenu>
                    <DropdownMenuTrigger
                      className={cn(
                        linkClass(false),
                        "inline-flex items-center gap-1 outline-none",
                        overHero
                          ? "data-[state=open]:text-white"
                          : "data-[state=open]:text-luxury-primary",
                      )}
                    >
                      Areas
                      <ChevronDown className="h-3.5 w-3.5 opacity-70" />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent
                      align="start"
                      className="max-h-[min(70vh,480px)] w-56 overflow-y-auto border-luxury-border bg-white p-1.5"
                    >
                      <DropdownMenuLabel className="text-[10px] font-semibold uppercase tracking-[0.16em] text-luxury-muted">
                        Browse by locality
                      </DropdownMenuLabel>
                      <DropdownMenuSeparator className="bg-luxury-border" />
                      {areaGroups.map((group) => (
                        <DropdownMenuSub key={group.area}>
                          <DropdownMenuSubTrigger className="rounded-lg text-sm font-medium text-luxury-heading focus:bg-luxury-bg focus:text-luxury-primary data-[state=open]:bg-luxury-bg">
                            {group.area}
                          </DropdownMenuSubTrigger>
                          <DropdownMenuSubContent className="max-h-[min(60vh,420px)] w-64 overflow-y-auto border-luxury-border bg-white p-1.5">
                            <DropdownMenuLabel className="truncate text-xs font-semibold text-luxury-primary">
                              {group.area}
                            </DropdownMenuLabel>
                            <DropdownMenuSeparator className="bg-luxury-border" />
                            {group.links.slice(0, 12).map((link) => (
                              <DropdownMenuItem key={link.slug} asChild className="rounded-lg focus:bg-luxury-bg">
                                <Link to={`/${link.slug}`} className="cursor-pointer text-sm text-luxury-body">
                                  {link.h1}
                                </Link>
                              </DropdownMenuItem>
                            ))}
                            {group.links.length > 12 ? (
                              <DropdownMenuItem asChild className="rounded-lg focus:bg-luxury-bg">
                                <Link
                                  to={`/sitemap#locality-${localityId(group.area)}`}
                                  className="cursor-pointer text-sm font-semibold text-luxury-primary"
                                >
                                  View all in {group.area}
                                </Link>
                              </DropdownMenuItem>
                            ) : null}
                          </DropdownMenuSubContent>
                        </DropdownMenuSub>
                      ))}
                      <DropdownMenuSeparator className="bg-luxury-border" />
                      <DropdownMenuItem asChild className="rounded-lg focus:bg-luxury-bg">
                        <Link to="/sitemap" className="cursor-pointer text-sm font-semibold text-luxury-primary">
                          Full areas directory
                        </Link>
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </li>
                ) : null}

                {desktopRight.map((link) =>
                  link.external ? (
                    <li key={link.id || link.href}>
                      <a href={link.href} target="_blank" rel="noopener noreferrer" className={linkClass(false)}>
                        {link.label}
                      </a>
                    </li>
                  ) : (
                    <li key={link.id || link.href}>
                      <Link to={link.href} className={linkClass(isNavActive(location.pathname, link.href))}>
                        {link.label}
                      </Link>
                    </li>
                  ),
                )}
              </ul>
            </nav>

            <div className="ml-auto flex items-center gap-1 md:gap-2">
              <Link
                to="/shortlist"
                className={cn(
                  "hidden items-center gap-1.5 px-2.5 py-2 text-sm font-medium transition sm:inline-flex",
                  overHero ? "text-white/90 hover:text-white" : "text-luxury-body hover:text-luxury-heading",
                )}
              >
                <Heart className="h-4 w-4" />
                <span className="hidden xl:inline">Saved</span>
                {shortlistCount > 0 ? (
                  <span className={cn("rounded-full px-1.5 text-[10px] font-bold", overHero ? "bg-white text-luxury-primary" : "bg-luxury-primary text-white")}>
                    {shortlistCount}
                  </span>
                ) : null}
              </Link>
              {searchOpen ? (
                <ProjectSearchDialog open={searchOpen} onOpenChange={setSearchOpen} overHero={overHero} />
              ) : (
                <button
                  type="button"
                  aria-label="Search projects"
                  onClick={() => setSearchOpen(true)}
                  className={cn(
                    "inline-flex h-9 w-9 items-center justify-center transition",
                    overHero ? "text-white hover:bg-white/10" : "text-luxury-body hover:bg-luxury-bg",
                  )}
                >
                  <Search className="h-4 w-4" />
                </button>
              )}
              {visibleTelOrPrimaryCtas.slice(0, 2).map((cta) => {
                const href = resolveCtaHref(cta);
                if (cta.type === "action") {
                  return (
                    <button
                      key={cta.id}
                      type="button"
                      onClick={() => onCtaClick(cta)}
                      className={cn(
                        "hidden items-center gap-1.5 rounded-md px-3.5 py-2 text-xs font-semibold transition lg:inline-flex",
                        overHero ? "bg-white text-luxury-primary hover:bg-white/92" : "bg-luxury-primary text-white hover:bg-luxury-primary-hover",
                      )}
                    >
                      {cta.label}
                    </button>
                  );
                }
                return (
                  <a
                    key={cta.id}
                    href={href}
                    target={cta.type === "whatsapp" || (cta.type === "link" && cta.href?.startsWith("http")) ? "_blank" : undefined}
                    rel={cta.type === "whatsapp" ? "noopener noreferrer" : undefined}
                    onClick={() => onCtaClick(cta)}
                    className={cn(
                      "hidden items-center gap-1.5 rounded-md px-3.5 py-2 text-xs font-semibold transition lg:inline-flex",
                      overHero ? "bg-white text-luxury-primary hover:bg-white/92" : "bg-luxury-primary text-white hover:bg-luxury-primary-hover",
                    )}
                  >
                    {cta.type === "tel" ? <Phone className="h-3.5 w-3.5" /> : null}
                    {cta.label}
                  </a>
                );
              })}
              {isUserLoggedIn ? (
                <button
                  type="button"
                  onClick={() => clearAuthSession()}
                  className={cn(
                    "hidden items-center gap-2 rounded-md border px-3 py-1.5 text-sm font-medium md:inline-flex",
                    overHero ? "border-white/30 text-white" : "border-luxury-border text-luxury-heading",
                  )}
                >
                  <span className="max-w-[5rem] truncate">{userName}</span>
                  <LogOut className="h-4 w-4 opacity-70" />
                </button>
              ) : (
                <Link
                  to={`/login?redirect=${encodeURIComponent(location.pathname)}`}
                  className={cn(
                    "hidden items-center gap-2 rounded-md border px-3 py-1.5 text-sm font-semibold transition md:inline-flex",
                    overHero ? "border-white/35 text-white hover:bg-white/10" : "border-luxury-border text-luxury-heading hover:border-luxury-primary/35",
                  )}
                >
                  <LogIn className="h-4 w-4" />
                  Login
                </Link>
              )}
              <button
                type="button"
                className={cn(
                  "inline-flex h-10 w-10 items-center justify-center lg:hidden",
                  overHero ? "text-white" : "text-luxury-heading",
                )}
                onClick={() => setMobileOpen(true)}
                aria-label="Open menu"
              >
                <Menu className="h-5 w-5" />
              </button>
            </div>
        </div>
      </header>

      <div className="h-[52px] md:h-[60px]" aria-hidden />

      {mobileOpen ? (
        <div className="fixed inset-0 z-[80] lg:hidden">
          <button type="button" className="absolute inset-0 bg-black/40 backdrop-blur-sm" aria-label="Close menu" onClick={() => setMobileOpen(false)} />
          <div className="absolute inset-y-0 right-0 flex w-[min(100%,360px)] flex-col bg-luxury-bg shadow-2xl">
            <div className="flex items-center justify-between border-b border-luxury-border px-5 py-4">
              <BrandLogo src={branding.logoUrl} alt="" className="h-8" />
              <button type="button" onClick={() => setMobileOpen(false)} aria-label="Close">
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto px-4 py-4">
              {mobileLinks.slice(0, 2).map((link) =>
                link.external ? (
                  <a
                    key={link.id || link.href}
                    href={link.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center gap-3 rounded-2xl px-4 py-3.5 text-base font-medium text-luxury-heading hover:bg-white"
                  >
                    {link.label}
                  </a>
                ) : (
                  <Link
                    key={link.id || link.href}
                    to={link.href}
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center gap-3 rounded-2xl px-4 py-3.5 text-base font-medium text-luxury-heading hover:bg-white"
                  >
                    {link.label}
                  </Link>
                ),
              )}

              {navigation.showAreasMenu !== false ? (
              <div className="rounded-2xl">
                <button
                  type="button"
                  onClick={() => setAreasOpen((v) => !v)}
                  className="flex w-full items-center justify-between rounded-2xl px-4 py-3.5 text-base font-medium text-luxury-heading hover:bg-white"
                >
                  Areas
                  <ChevronDown className={cn("h-4 w-4 transition", areasOpen && "rotate-180")} />
                </button>
                {areasOpen ? (
                  <div className="mb-2 space-y-1 px-2 pb-2">
                    {areaGroups.map((group) => {
                      const open = openLocality === group.area;
                      return (
                        <div key={group.area} className="overflow-hidden rounded-xl bg-white">
                          <button
                            type="button"
                            onClick={() => setOpenLocality(open ? null : group.area)}
                            className="flex w-full items-center justify-between px-3.5 py-2.5 text-left text-sm font-semibold text-luxury-heading"
                          >
                            {group.area}
                            <ChevronRight className={cn("h-4 w-4 text-luxury-muted transition", open && "rotate-90")} />
                          </button>
                          {open ? (
                            <ul className="space-y-0.5 border-t border-luxury-border/70 px-2 py-2">
                              {group.links.slice(0, 10).map((link) => (
                                <li key={link.slug}>
                                  <Link
                                    to={`/${link.slug}`}
                                    onClick={() => setMobileOpen(false)}
                                    className="block rounded-lg px-2.5 py-2 text-[13px] leading-snug text-luxury-body hover:bg-luxury-bg hover:text-luxury-primary"
                                  >
                                    {link.h1}
                                  </Link>
                                </li>
                              ))}
                              <li>
                                <Link
                                  to={`/sitemap#locality-${localityId(group.area)}`}
                                  onClick={() => setMobileOpen(false)}
                                  className="block rounded-lg px-2.5 py-2 text-[13px] font-semibold text-luxury-primary"
                                >
                                  View all in {group.area}
                                </Link>
                              </li>
                            </ul>
                          ) : null}
                        </div>
                      );
                    })}
                    <Link
                      to="/sitemap"
                      onClick={() => setMobileOpen(false)}
                      className="block rounded-xl px-3.5 py-2.5 text-sm font-semibold text-luxury-primary hover:bg-white"
                    >
                      Full areas directory
                    </Link>
                  </div>
                ) : null}
              </div>
              ) : null}

              {mobileLinks.slice(2).map((link) =>
                link.external ? (
                  <a
                    key={link.id || link.href}
                    href={link.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center gap-3 rounded-2xl px-4 py-3.5 text-base font-medium text-luxury-heading hover:bg-white"
                  >
                    {link.label}
                  </a>
                ) : (
                  <Link
                    key={link.id || link.href}
                    to={link.href}
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center gap-3 rounded-2xl px-4 py-3.5 text-base font-medium text-luxury-heading hover:bg-white"
                  >
                    {link.label}
                  </Link>
                ),
              )}

              <Link
                to="/shortlist"
                onClick={() => setMobileOpen(false)}
                className="flex items-center gap-3 rounded-2xl px-4 py-3.5 text-base font-medium text-luxury-heading hover:bg-white"
              >
                Saved Properties
              </Link>
            </nav>
            <div className="space-y-2 border-t border-luxury-border p-4">
              <a
                href={callHref}
                onClick={() => trackCta({ ctaType: "call", project: "Navbar Mobile" })}
                className="flex w-full items-center justify-center gap-2 rounded-full bg-luxury-primary py-3 text-sm font-semibold text-white"
              >
                <Phone className="h-4 w-4" /> Call Advisor
              </a>
              {isUserLoggedIn ? (
                <button type="button" onClick={() => clearAuthSession()} className="flex w-full items-center justify-center gap-2 rounded-full border border-luxury-border py-3 text-sm font-semibold">
                  Logout
                </button>
              ) : (
                <Link to="/login" className="flex w-full items-center justify-center gap-2 rounded-full border border-luxury-border py-3 text-sm font-semibold">
                  Login
                </Link>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
