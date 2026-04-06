import { GitCompareArrows, X } from "lucide-react";
import { useCompare } from "@/contexts/CompareContext";
import { useNavigate } from "react-router-dom";

export default function CompareBar() {
  const { compareList, removeFromCompare, clearCompare } = useCompare();
  const navigate = useNavigate();

  if (compareList.length === 0) return null;

  return (
    <div className="fixed bottom-[calc(0.75rem+env(safe-area-inset-bottom,0px))] left-3 right-3 z-50 md:bottom-5 md:left-auto md:right-5 md:w-[380px]">
      <div className="overflow-hidden rounded-2xl border border-border/60 bg-background/95 shadow-[0_16px_40px_-18px_rgba(0,0,0,0.38)] backdrop-blur-xl">
        <div className="flex items-center justify-between border-b border-border/50 px-4 py-3">
          <p className="inline-flex items-center gap-2 text-sm font-semibold text-foreground">
            <GitCompareArrows className="h-4 w-4 text-primary" />
            Compare ({compareList.length}/3)
          </p>
          <button
            type="button"
            onClick={clearCompare}
            className="text-xs font-semibold text-muted-foreground transition-colors hover:text-foreground"
          >
            Clear all
          </button>
        </div>

        <div className="max-h-40 space-y-2 overflow-y-auto px-4 py-3">
          {compareList.map((p) => (
            <div key={p.id} className="flex items-center justify-between rounded-xl border border-border/60 bg-card px-3 py-2.5">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-foreground">{p.name}</p>
                <p className="truncate text-xs text-muted-foreground">{p.location}</p>
              </div>
              <button
                type="button"
                onClick={() => removeFromCompare(p.id)}
                className="ml-3 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                aria-label={`Remove ${p.name} from compare`}
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-2 border-t border-border/50 px-4 py-3">
          <button
            type="button"
            onClick={() => navigate("/compare")}
            disabled={compareList.length < 2}
            className="col-span-2 inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Compare Now
          </button>
        </div>
      </div>
    </div>
  );
}
