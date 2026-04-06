import { Search, Shield } from "lucide-react";
import { useState } from "react";
import heroBg from "@/assets/hero-bg.jpg";

interface HeroSectionProps {
  onSearch: (query: string) => void;
}

const QUICK_FILTERS = ["Apartments", "Villas", "Plots", "Ready to Move", "New Launch"];

export default function HeroSection({ onSearch }: HeroSectionProps) {
  const [query, setQuery] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSearch(query.trim());
  };

  return (
    <section className="relative min-h-[min(82vh,900px)] overflow-hidden">
      {/* Background */}
      <div className="absolute inset-0">
        <img src={heroBg} alt="Bengaluru skyline" className="h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-b from-slate-950/90 via-slate-900/70 to-slate-950/95" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_55%_at_50%_-15%,hsl(var(--primary)/0.35),transparent_60%)]" />
      </div>

      {/* Content */}
      <div className="relative flex min-h-[min(82vh,900px)] flex-col items-center justify-center px-4 py-16 text-center md:py-28">
        <div className="mx-auto w-full max-w-4xl">

          {/* Trust badge */}
          <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.08] px-4 py-2 text-[11px] font-bold uppercase tracking-[0.18em] text-white/75 backdrop-blur-md animate-fade-in">
            <Shield className="h-3.5 w-3.5 text-emerald-400" strokeWidth={2.5} />
            Bengaluru · Verified Listings
          </div>

          {/* Headline */}
          <h1
            className="mt-5 text-balance text-4xl font-bold leading-[1.08] tracking-tight text-white animate-fade-in md:text-6xl lg:text-[4rem]"
            style={{ animationDelay: "0.08s" }}
          >
            Find Your Perfect{" "}
            <span className="bg-gradient-to-r from-rose-300 to-red-400 bg-clip-text text-transparent">
              Home
            </span>{" "}
            in Bengaluru
          </h1>

          {/* Subtitle */}
          <p
            className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-white/70 animate-fade-in md:text-lg"
            style={{ animationDelay: "0.16s" }}
          >
            Apartments, villas, and plots from trusted developers — compare, shortlist, and book guided site visits.
          </p>

          {/* Search form */}
          <form
            onSubmit={handleSubmit}
            className="mx-auto mt-9 flex max-w-2xl animate-fade-in flex-col gap-2 overflow-hidden rounded-2xl bg-white p-2 shadow-[0_20px_60px_-10px_rgba(0,0,0,0.55)] sm:flex-row sm:items-stretch"
            style={{ animationDelay: "0.24s" }}
          >
            <div className="flex flex-1 items-center gap-3 rounded-xl bg-slate-50 px-4">
              <Search className="h-5 w-5 shrink-0 text-primary" />
              <input
                type="text"
                placeholder="Search by project, area, or developer…"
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

          <p
            className="mt-3 text-xs font-medium tracking-wide text-white/65 animate-fade-in"
            style={{ animationDelay: "0.28s" }}
          >
            Try "Whitefield", "Ready to Move", or a developer name.
          </p>

          {/* Quick filters */}
          <div
            className="mt-5 flex flex-wrap justify-center gap-2 animate-fade-in"
            style={{ animationDelay: "0.32s" }}
          >
            {QUICK_FILTERS.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => onSearch(tag)}
                className="rounded-full border border-white/20 bg-white/[0.07] px-4 py-2 text-xs font-semibold text-white/85 backdrop-blur-sm transition-all hover:-translate-y-0.5 hover:border-white/35 hover:bg-white/15 hover:text-white active:scale-95"
              >
                {tag}
              </button>
            ))}
          </div>

        </div>
      </div>
    </section>
  );
}
