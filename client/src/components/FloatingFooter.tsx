import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export type FloatingFooterItem = {
  id: string;
  label: string;
  icon: ReactNode;
  onClick: () => void;
  accent?: "primary" | "whatsapp" | "muted";
  ariaLabel?: string;
};

type Props = {
  items: FloatingFooterItem[];
  className?: string;
};

/** Mobile floating action bar — flush to bottom; maroon fills the safe area. */
export default function FloatingFooter({ items, className }: Props) {
  if (!items.length) return null;

  const cols =
    items.length === 2 ? "grid-cols-2" : items.length >= 4 ? "grid-cols-4" : "grid-cols-3";

  return (
    <div className={cn("fixed inset-x-0 bottom-0 z-50 md:hidden", className)}>
      <nav
        aria-label="Quick actions"
        className="mx-auto max-w-none overflow-hidden rounded-none border-x-0 border-t border-primary/20 bg-primary shadow-[0_-4px_24px_rgba(110,9,1,0.22)] pb-[env(safe-area-inset-bottom,0px)] md:max-w-md md:rounded-2xl md:border md:pb-0"
      >
        <div className={cn("grid h-[4.25rem]", cols)}>
          {items.map((item, index) => (
            <button
              key={item.id}
              type="button"
              onClick={item.onClick}
              aria-label={item.ariaLabel || item.label}
              className={cn(
                "flex flex-col items-center justify-center gap-0.5 px-1 font-body text-[10px] font-semibold transition active:scale-[0.98] sm:text-[11px]",
                index > 0 && "border-l border-primary-foreground/15",
                item.accent === "whatsapp"
                  ? "text-[#25D366]"
                  : item.accent === "muted"
                    ? "text-primary-foreground/75"
                    : "text-primary-foreground",
              )}
            >
              <span className="flex h-6 w-6 items-center justify-center [&_svg]:h-5 [&_svg]:w-5">
                {item.icon}
              </span>
              <span className="max-w-[5.5rem] truncate leading-tight">{item.label}</span>
            </button>
          ))}
        </div>
      </nav>
    </div>
  );
}
