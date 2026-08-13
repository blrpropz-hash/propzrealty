import { Search, Shield, ArrowRight, CircleCheck, Sparkles, Clock3, Building2, BadgeCheck, MapPinned } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";

const HERO_MOBILE = "/hero/hero-bg-960.jpg";
const HERO_DESKTOP = "/hero/hero-bg-1280.jpg";
const HERO_MOBILE_WEBP = "/hero/hero-bg-960.webp";
const HERO_DESKTOP_WEBP = "/hero/hero-bg-1280.webp";

interface HeroSectionProps {
  onSearch: (query: string) => void;
}

const QUICK_FILTERS = ["Apartments", "Villas", "Plots", "New Launch"];

export default function HeroSection({ onSearch }: HeroSectionProps) {
  const [query, setQuery] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSearch(query.trim());
  };

  return (
    <section className="relative overflow-hidden">
      {/* Background */}
      <div className="absolute inset-0">
        <picture>
          <source media="(min-width: 768px)" srcSet={HERO_DESKTOP_WEBP} type="image/webp" />
          <source media="(min-width: 768px)" srcSet={HERO_DESKTOP} />
          <source srcSet={HERO_MOBILE_WEBP} type="image/webp" />
          <img
            src={HERO_MOBILE}
            alt="Bengaluru skyline"
            className="h-full w-full object-cover object-center"
            fetchPriority="high"
            decoding="async"
            width={1280}
            height={720}
          />
        </picture>
        <div className="absolute inset-0 bg-gradient-to-r from-slate-950/90 via-slate-950/70 to-slate-900/75" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_70%_65%_at_16%_28%,hsl(var(--primary)/0.28),transparent_70%)]" />
      </div>

      {/* Content */}
      <div className="relative px-4 py-14 md:py-20">
        <div className="container">
          <div className="grid items-center gap-10 lg:grid-cols-[1.15fr_0.85fr]">
            {/* Left content */}
            <div className="text-left">
              <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/[0.08] px-4 py-2 text-[11px] font-bold uppercase tracking-[0.18em] text-white/80 backdrop-blur-md">
                <Shield className="h-3.5 w-3.5 text-emerald-400" strokeWidth={2.5} />
                Bengaluru · Verified Listings
              </div>

              <h1 className="mt-5 max-w-2xl text-balance text-4xl font-bold leading-[1.06] tracking-tight text-white md:text-6xl">
                Find the Right
                <span className="text-rose-300"> Home </span>
                in Bengaluru
              </h1>

              <p className="mt-5 max-w-xl text-base leading-relaxed text-white/80 md:text-lg">
                Discover verified apartments, villas, and plots from trusted developers with transparent pricing and guided site visits.
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-3 text-sm text-white/85">
                <span className="inline-flex items-center gap-1.5"><CircleCheck className="h-4 w-4 text-emerald-400" /> RERA-verified projects</span>
                <span className="inline-flex items-center gap-1.5"><CircleCheck className="h-4 w-4 text-emerald-400" /> Real site visit support</span>
                <span className="inline-flex items-center gap-1.5"><CircleCheck className="h-4 w-4 text-emerald-400" /> No spam leads</span>
              </div>

              {/* Search form */}
              <form
                onSubmit={handleSubmit}
                className="mt-8 flex max-w-2xl flex-col gap-2 overflow-hidden rounded-2xl border border-white/15 bg-white/95 p-2 shadow-[0_24px_70px_-20px_rgba(0,0,0,0.55)] sm:flex-row sm:items-stretch"
              >
                <div className="flex flex-1 items-center gap-3 rounded-xl bg-slate-50 px-4">
                  <Search className="h-5 w-5 shrink-0 text-primary" />
                  <input
                    type="text"
                    placeholder="Search by project, area, or developer..."
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    className="w-full border-0 bg-transparent py-3.5 text-sm text-foreground placeholder:text-slate-400 focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="shrink-0 rounded-xl bg-primary px-6 py-3.5 text-sm font-bold text-white transition-all hover:bg-primary/90 active:scale-[0.97] sm:px-8"
                >
                  Search Homes
                </button>
              </form>

              <div className="mt-3 flex flex-wrap items-center gap-3 text-xs font-medium text-white/75">
                <span>Try "Whitefield"</span>
                <span>•</span>
                <span>"New Launch"</span>
                <span>•</span>
                <span>"Brigade"</span>
              </div>

              {/* Quick filters */}
              <div className="mt-5 flex flex-wrap gap-2">
                {QUICK_FILTERS.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => onSearch(tag)}
                    className="rounded-full border border-white/25 bg-white/[0.08] px-4 py-2 text-xs font-semibold text-white/90 backdrop-blur-sm transition-all hover:-translate-y-0.5 hover:border-white/40 hover:bg-white/15"
                  >
                    {tag}
                  </button>
                ))}
              </div>
            </div>

            {/* Right trust panel */}
            <div>
              <div className="rounded-3xl border border-white/20 bg-white/[0.08] p-6 backdrop-blur-lg shadow-[0_20px_65px_-25px_rgba(0,0,0,0.65)]">
                <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/[0.1] px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.15em] text-white/80">
                  <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                  Why buyers choose Propz Realty
                </div>
                <div className="mt-5 grid grid-cols-2 gap-3">
                  <div className="rounded-2xl border border-white/20 bg-gradient-to-b from-white/14 to-black/20 p-4">
                    <div className="mb-2 inline-flex h-7 w-7 items-center justify-center rounded-lg bg-white/15">
                      <BadgeCheck className="h-4 w-4 text-emerald-300" />
                    </div>
                    <p className="text-2xl font-bold text-white">500+</p>
                    <p className="mt-1 text-xs text-white/70">Verified projects</p>
                  </div>
                  <div className="rounded-2xl border border-white/20 bg-gradient-to-b from-white/14 to-black/20 p-4">
                    <div className="mb-2 inline-flex h-7 w-7 items-center justify-center rounded-lg bg-white/15">
                      <Clock3 className="h-4 w-4 text-amber-300" />
                    </div>
                    <p className="text-2xl font-bold text-white">8 AM-6 PM</p>
                    <p className="mt-1 text-xs text-white/70">Call support</p>
                  </div>
                  <div className="rounded-2xl border border-white/20 bg-gradient-to-b from-white/14 to-black/20 p-4">
                    <div className="mb-2 inline-flex h-7 w-7 items-center justify-center rounded-lg bg-white/15">
                      <Building2 className="h-4 w-4 text-sky-300" />
                    </div>
                    <p className="text-2xl font-bold text-white">Top</p>
                    <p className="mt-1 text-xs text-white/70">Developers listed</p>
                  </div>
                  <div className="rounded-2xl border border-white/20 bg-gradient-to-b from-white/14 to-black/20 p-4">
                    <div className="mb-2 inline-flex h-7 w-7 items-center justify-center rounded-lg bg-white/15">
                      <MapPinned className="h-4 w-4 text-rose-300" />
                    </div>
                    <p className="text-2xl font-bold text-white">Free</p>
                    <p className="mt-1 text-xs text-white/70">Guided site visits</p>
                  </div>
                </div>
                <div className="mt-5 grid gap-2 sm:grid-cols-2">
                  <Link
                    to="/projects"
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-4 py-3 text-sm font-bold text-foreground transition-colors hover:bg-white/90"
                  >
                    Explore Projects <ArrowRight className="h-4 w-4" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => onSearch("New Launch")}
                    className="inline-flex items-center justify-center rounded-xl border border-white/35 px-4 py-3 text-sm font-bold text-white transition-colors hover:bg-white/10"
                  >
                    New Launch
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
