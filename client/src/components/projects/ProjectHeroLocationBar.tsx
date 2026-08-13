import { cn } from "@/lib/utils";

type Props = {
  location: string;
  className?: string;
};

/** Frosted bar over hero images — white text covers baked-in address on marketing renders. */
export default function ProjectHeroLocationBar({ location, className }: Props) {
  const text = String(location || "").trim();
  if (!text) return null;

  return (
    <div
      className={cn(
        "pointer-events-none absolute inset-x-0 bottom-0 z-[4] border-t border-white/15 bg-black/60 px-3 py-2.5 backdrop-blur-md sm:px-4 sm:py-3",
        className,
      )}
    >
      <p className="text-center font-body text-[11px] font-semibold leading-snug text-white drop-shadow-sm sm:text-xs md:text-sm">
        {text}
      </p>
    </div>
  );
}
