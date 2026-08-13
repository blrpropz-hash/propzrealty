import { Clock } from "lucide-react";
import { cn } from "@/lib/utils";

type Props = {
  author?: string;
  published?: string;
  readMin?: number;
  className?: string;
  size?: "sm" | "md";
};

export function BlogPostMeta({
  author = "Propz Realty",
  published,
  readMin,
  className,
  size = "md",
}: Props) {
  return (
    <p
      className={cn(
        "flex flex-wrap items-center gap-x-2 gap-y-1 text-muted-foreground",
        size === "sm" ? "text-xs" : "text-sm",
        className,
      )}
    >
      <span className="font-semibold text-foreground">{author}</span>
      {published ? (
        <>
          <span aria-hidden className="text-border">
            ·
          </span>
          <span>{published}</span>
        </>
      ) : null}
      {readMin ? (
        <>
          <span aria-hidden className="text-border">
            ·
          </span>
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3.5 w-3.5" aria-hidden />
            {readMin} min read
          </span>
        </>
      ) : null}
    </p>
  );
}
