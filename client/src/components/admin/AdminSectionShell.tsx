import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type Props = {
  step: number;
  title: string;
  description?: string;
  id?: string;
  children: ReactNode;
  className?: string;
};

/** Matches public project page section order — one block per live-page area. */
export default function AdminSectionShell({
  step,
  title,
  description,
  id,
  children,
  className,
}: Props) {
  return (
    <section
      id={id}
      className={cn(
        "scroll-mt-4 rounded-xl border border-border bg-card p-5 shadow-sm space-y-4",
        className,
      )}
    >
      <header className="border-b border-border/60 pb-3">
        <p className="font-body text-[10px] font-bold uppercase tracking-[0.16em] text-primary/70">
          Section {step}
        </p>
        <h3 className="mt-0.5 font-display text-lg font-semibold text-foreground">{title}</h3>
        {description ? (
          <p className="mt-1 font-body text-xs leading-relaxed text-muted-foreground">
            {description}
          </p>
        ) : null}
      </header>
      {children}
    </section>
  );
}
