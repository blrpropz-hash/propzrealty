import { Search } from "lucide-react";
import { useState } from "react";

interface HomeSearchStripProps {
  onSearch: (query: string) => void;
}

const QUICK_FILTERS = ["Apartments", "Villas", "Plots", "New Launch"];

export default function HomeSearchStrip({ onSearch }: HomeSearchStripProps) {
  const [query, setQuery] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSearch(query.trim());
  };

  return (
    <section className="border-b border-border/40 bg-background">
      <div className="container py-6 md:py-8">
        <form
          onSubmit={handleSubmit}
          className="mx-auto flex max-w-3xl flex-col gap-2 overflow-hidden rounded-2xl border border-border/60 bg-card p-2 shadow-sm sm:flex-row sm:items-stretch"
        >
          <div className="flex flex-1 items-center gap-3 rounded-xl bg-muted/40 px-4">
            <Search className="h-5 w-5 shrink-0 text-primary" />
            <input
              type="search"
              placeholder="Search by project, area, or developer..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="w-full border-0 bg-transparent py-3.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="shrink-0 rounded-xl bg-primary px-6 py-3.5 text-sm font-bold text-primary-foreground transition-all hover:bg-primary/90 active:scale-[0.98] sm:px-8"
          >
            Search Homes
          </button>
        </form>

        <div className="mx-auto mt-4 flex max-w-3xl flex-wrap items-center justify-center gap-2">
          {QUICK_FILTERS.map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() => onSearch(tag)}
              className="rounded-full border border-border/70 bg-card px-4 py-2 text-xs font-semibold text-foreground transition-all hover:border-primary/40 hover:text-primary"
            >
              {tag}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
