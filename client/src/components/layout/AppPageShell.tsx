import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type AppPageShellProps = {
  children: ReactNode;
  className?: string;
  /** Default: full viewport + mesh gradient + antialiased body font */
  variant?: "mesh" | "plain";
};

/**
 * Consistent page wrapper for public routes — premium glass dashboard canvas.
 * Does not alter routing or data; presentation only.
 */
export function AppPageShell({ children, className, variant = "mesh" }: AppPageShellProps) {
  return (
    <div
      className={cn(
        "min-h-screen font-body antialiased scene-3d",
        variant === "mesh" ? "bg-mesh" : "bg-background",
        className,
      )}
    >
      {children}
    </div>
  );
}
