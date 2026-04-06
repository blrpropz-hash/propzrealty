import { useCompare } from "@/contexts/CompareContext";
import { Link } from "react-router-dom";
import { X, GitCompareArrows } from "lucide-react";
import Navbar from "@/components/Navbar";
import { AppPageShell } from "@/components/layout/AppPageShell";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { buildCompareNarrative } from "@/lib/projectInsights";
import { getProjectUrl } from "@/lib/projectUrl";

const compareFields = [
  { key: "developer", label: "Developer" },
  { key: "location", label: "Location" },
  { key: "type", label: "Property Type" },
  { key: "status", label: "Status" },
  { key: "priceRange", label: "Price Range" },
  { key: "pricePerSqft", label: "Price/sqft" },
  { key: "sizes", label: "Configuration" },
  { key: "units", label: "Total Units" },
  { key: "possession", label: "Possession" },
  { key: "rera", label: "RERA No." },
] as const;

export default function Compare() {
  const { compareList, removeFromCompare, clearCompare } = useCompare();
  const guidance = buildCompareNarrative(compareList);

  return (
    <AppPageShell>
      <Navbar />
      <div className="container py-8 pb-28 md:pb-10">
        <div className="mb-10 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">Tools</p>
            <h1 className="heading-page mt-2 text-3xl font-bold md:text-4xl">Compare Projects</h1>
            <p className="mt-1 font-body text-muted-foreground">Side-by-side comparison of selected projects</p>
          </div>
          {compareList.length > 0 && (
            <button
              type="button"
              onClick={clearCompare}
              className="focus-ring rounded-xl px-4 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted/80 hover:text-foreground font-body"
            >
              Clear All
            </button>
          )}
        </div>

        {compareList.length < 2 ? (
          <div className="glass-panel mx-auto max-w-md py-16 text-center animate-scale-in">
            <GitCompareArrows className="mx-auto mb-4 h-16 w-16 text-primary/25" />
            <p className="font-display text-xl text-muted-foreground">Select at least 2 projects to compare</p>
            <Link
              to="/projects"
              className="focus-ring mt-6 inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground shadow-sm transition-all hover:bg-primary/90 font-body"
            >
              Browse Projects →
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {guidance.length > 0 && (
              <div className="rounded-2xl border border-border/50 bg-card p-5">
                <p className="text-xs font-bold uppercase tracking-[0.14em] text-primary">Guided Compare Story</p>
                <div className="mt-3 space-y-2">
                  {guidance.map((line, i) => (
                    <p key={line} className="text-sm text-foreground/90">
                      {i + 1}. {line}
                    </p>
                  ))}
                </div>
              </div>
            )}

            <div className="glass-panel overflow-hidden rounded-2xl shadow-glass">
              <table className="w-full border-collapse">
              {/* Header with images */}
              <thead>
                <tr>
                  <th className="min-w-[160px] border-b border-border/50 bg-muted/20 p-4 text-left backdrop-blur-sm">
                    <span className="text-sm font-medium text-muted-foreground font-body">Feature</span>
                  </th>
                  {compareList.map((p, i) => (
                    <th
                      key={p.id}
                      className="min-w-[220px] border-b border-border/50 bg-card/40 p-4 backdrop-blur-md"
                    >
                      <div className="relative">
                        <button
                          type="button"
                          onClick={() => removeFromCompare(p.id)}
                          className="absolute -right-1 -top-1 rounded-full bg-muted/90 p-1.5 shadow-sm transition-colors hover:bg-destructive hover:text-destructive-foreground"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                        <img
                          src={p.image}
                          alt={p.imageAlt || p.name}
                          className="mb-3 h-32 w-full rounded-xl object-cover shadow-sm"
                        />
                        <Link
                          to={getProjectUrl(p)}
                          className="font-display text-base font-bold text-foreground transition-colors hover:text-primary"
                        >
                          {p.name}
                        </Link>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {compareFields.map(({ key, label }, i) => (
                  <tr key={key} className={i % 2 === 0 ? "bg-background/30" : "bg-transparent"}>
                    <td className="p-4 text-sm font-medium text-muted-foreground font-body border-b">{label}</td>
                    {compareList.map((p) => (
                      <td key={p.id} className="p-4 text-sm text-foreground font-body border-b capitalize">
                        {p[key]}
                      </td>
                    ))}
                  </tr>
                ))}
                {/* Amenities row */}
                <tr>
                  <td className="p-4 text-sm font-medium text-muted-foreground font-body align-top">Amenities</td>
                  {compareList.map((p) => (
                    <td key={p.id} className="p-4">
                      <div className="flex flex-wrap gap-1.5">
                        {(p.amenities || []).map((a) => (
                          <span
                            key={a}
                            className="rounded-full bg-muted/80 px-2 py-1 text-xs text-foreground shadow-sm backdrop-blur-sm font-body"
                          >
                            {a}
                          </span>
                        ))}
                      </div>
                    </td>
                  ))}
                </tr>
              </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
      <SiteFooter />
    </AppPageShell>
  );
}
