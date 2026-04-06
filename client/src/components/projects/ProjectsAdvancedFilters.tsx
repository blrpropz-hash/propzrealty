import * as Slider from "@radix-ui/react-slider";
import { ShieldCheck, Sparkles, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";

type Props = {
  activeArea: string;
  setActiveArea: (v: string) => void;
  availableAreas: string[];
  activeBhk: string;
  setActiveBhk: (v: string) => void;
  availableBhkValues: string[];
  activePossession: string;
  setActivePossession: (v: string) => void;
  availablePossessionValues: string[];
  activeDeveloper: string;
  setActiveDeveloper: (v: string) => void;
  onDeveloperChange: (v: string) => void;
  availableDevelopers: string[];
  priceRange: [number, number];
  setPriceRange: (v: [number, number]) => void;
  selectedAmenities: string[];
  toggleAmenity: (label: string) => void;
  availableAmenities: string[];
  amenitiesMatch: "all" | "any";
  setAmenitiesMatch: (v: "all" | "any") => void;
  hasReraOnly: boolean;
  setHasReraOnly: (v: boolean) => void;
  activeFilterCount: number;
  onResetAll: () => void;
  /** Slightly tighter padding when embedded in sheet */
  compact?: boolean;
};

export default function ProjectsAdvancedFilters({
  activeArea,
  setActiveArea,
  availableAreas,
  activeBhk,
  setActiveBhk,
  availableBhkValues,
  activePossession,
  setActivePossession,
  availablePossessionValues,
  activeDeveloper,
  setActiveDeveloper,
  onDeveloperChange,
  availableDevelopers,
  priceRange,
  setPriceRange,
  selectedAmenities,
  toggleAmenity,
  availableAmenities,
  amenitiesMatch,
  setAmenitiesMatch,
  hasReraOnly,
  setHasReraOnly,
  activeFilterCount,
  onResetAll,
  compact,
}: Props) {
  return (
    <div className={cn("overflow-hidden rounded-3xl border border-border/40 bg-gradient-to-b from-card/95 to-muted/15 shadow-glass backdrop-blur-2xl", compact ? "" : "sticky top-24")}>
      <div className="border-b border-border/40 bg-muted/20 px-4 py-4 md:px-5">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-primary" strokeWidth={2} />
          <p className="text-sm font-semibold tracking-tight">Filters</p>
        </div>
        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
          Area, budget, BHK, possession, builder, amenities, and RERA-only option.
        </p>
      </div>

      <div className="space-y-6 p-4 md:p-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Micro-market</Label>
            <select
              value={activeArea}
              onChange={(e) => setActiveArea(e.target.value)}
              className="h-11 w-full rounded-xl border border-border/60 bg-background/80 px-3 text-sm shadow-sm backdrop-blur-md transition-colors focus:outline-none focus:ring-2 focus:ring-primary/30"
            >
              <option value="all">All areas</option>
              {availableAreas.map((area) => (
                <option key={area} value={area}>
                  {area}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-2">
            <Label className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Configuration</Label>
            <select
              value={activeBhk}
              onChange={(e) => setActiveBhk(e.target.value)}
              className="h-11 w-full rounded-xl border border-border/60 bg-background/80 px-3 text-sm shadow-sm backdrop-blur-md focus:outline-none focus:ring-2 focus:ring-primary/30"
            >
              <option value="all">Any BHK</option>
              {availableBhkValues.map((bhk) => (
                <option key={bhk} value={bhk}>
                  {bhk} BHK
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-2">
            <Label className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Possession</Label>
            <select
              value={activePossession}
              onChange={(e) => setActivePossession(e.target.value)}
              className="h-11 w-full rounded-xl border border-border/60 bg-background/80 px-3 text-sm shadow-sm backdrop-blur-md focus:outline-none focus:ring-2 focus:ring-primary/30"
            >
              <option value="all">Any timeline</option>
              {availablePossessionValues.map((v) => (
                <option key={v} value={v}>
                  {v}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-2">
            <Label className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Builder</Label>
            <select
              value={activeDeveloper}
              onChange={(e) => {
                const v = e.target.value;
                setActiveDeveloper(v);
                onDeveloperChange(v);
              }}
              className="h-11 w-full rounded-xl border border-border/60 bg-background/80 px-3 text-sm shadow-sm backdrop-blur-md focus:outline-none focus:ring-2 focus:ring-primary/30"
            >
              <option value="all">All builders</option>
              {availableDevelopers.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="rounded-2xl border border-border/50 bg-muted/15 p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-semibold">Budget · ₹ Lakhs</span>
            <span className="text-sm font-bold text-primary">
              {priceRange[0] === 0 ? "Any" : `₹${priceRange[0]} L`}
              {" · "}
              {priceRange[1] >= 500 ? "₹5 Cr+" : `₹${priceRange[1]} L`}
            </span>
          </div>
          <Slider.Root
            className="relative flex h-5 w-full touch-none select-none items-center"
            min={0}
            max={500}
            step={10}
            value={priceRange}
            onValueChange={(v) => setPriceRange(v as [number, number])}
          >
            <Slider.Track className="relative h-2 grow rounded-full bg-muted">
              <Slider.Range className="absolute h-full rounded-full bg-primary" />
            </Slider.Track>
            <Slider.Thumb className="block h-5 w-5 rounded-full border-2 border-primary bg-background shadow focus:outline-none focus:ring-2 focus:ring-primary" />
            <Slider.Thumb className="block h-5 w-5 rounded-full border-2 border-primary bg-background shadow focus:outline-none focus:ring-2 focus:ring-primary" />
          </Slider.Root>
          <div className="mt-2 flex justify-between text-[10px] text-muted-foreground md:text-xs">
            <span>0</span>
            <span>1 Cr</span>
            <span>2 Cr</span>
            <span>3 Cr</span>
            <span>4 Cr</span>
            <span>5 Cr+</span>
          </div>
        </div>

        <div>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <Label className="text-sm font-semibold">Amenities</Label>
            <div className="flex rounded-full border border-border/60 bg-muted/30 p-0.5 text-[11px] font-semibold">
              <button
                type="button"
                onClick={() => setAmenitiesMatch("all")}
                className={cn(
                  "rounded-full px-3 py-1 transition-colors",
                  amenitiesMatch === "all" ? "bg-background text-foreground shadow-sm" : "text-muted-foreground",
                )}
              >
                Match all
              </button>
              <button
                type="button"
                onClick={() => setAmenitiesMatch("any")}
                className={cn(
                  "rounded-full px-3 py-1 transition-colors",
                  amenitiesMatch === "any" ? "bg-background text-foreground shadow-sm" : "text-muted-foreground",
                )}
              >
                Match any
              </button>
            </div>
          </div>
          {availableAmenities.length === 0 ? (
            <p className="text-xs text-muted-foreground">No amenity tags on current listings.</p>
          ) : (
            <div className="flex max-h-44 flex-wrap gap-2 overflow-y-auto pr-1 md:max-h-52">
              {availableAmenities.map((a) => {
                const on = selectedAmenities.includes(a);
                return (
                  <button
                    key={a}
                    type="button"
                    onClick={() => toggleAmenity(a)}
                    className={cn(
                      "rounded-full border px-3 py-1.5 text-xs font-medium transition-all duration-200",
                      on
                        ? "border-primary bg-primary text-primary-foreground shadow-sm"
                        : "border-border/70 bg-background/60 hover:border-primary/40 hover:bg-muted/50",
                    )}
                  >
                    {a}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="flex flex-col gap-4 rounded-2xl border border-border/50 bg-card/60 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-primary" strokeWidth={2} />
            <div>
              <p className="text-sm font-semibold">RERA on file</p>
              <p className="text-xs text-muted-foreground">Only projects with a RERA reference in our records.</p>
            </div>
          </div>
          <Switch checked={hasReraOnly} onCheckedChange={setHasReraOnly} aria-label="RERA only" />
        </div>

        <Separator />

        {activeFilterCount > 0 ? (
          <Button
            type="button"
            variant="ghost"
            className="h-auto w-full justify-start gap-2 px-0 text-destructive hover:text-destructive"
            onClick={onResetAll}
          >
            <X className="h-4 w-4" />
            Reset all refinements
          </Button>
        ) : null}
      </div>
    </div>
  );
}
