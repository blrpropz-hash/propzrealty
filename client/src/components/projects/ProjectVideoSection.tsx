import { ExternalLink, Instagram, Play } from "lucide-react";
import { resolveProjectVideoEmbeds } from "@/lib/projectMedia";
import { cn } from "@/lib/utils";

type ProjectVideoSectionProps = {
  projectName: string;
  youtubeUrl?: string;
  instagramReelUrl?: string;
  className?: string;
};

export default function ProjectVideoSection({
  projectName,
  youtubeUrl,
  instagramReelUrl,
  className,
}: ProjectVideoSectionProps) {
  const embeds = resolveProjectVideoEmbeds(youtubeUrl, instagramReelUrl);

  if (!embeds.youtubeEmbedUrl && !embeds.instagramReelEmbedUrl) {
    return null;
  }

  return (
    <div className={cn("space-y-4", className)}>
      {embeds.youtubeEmbedUrl ? (
        <div>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display text-lg font-bold text-foreground md:text-xl">
              Project video
            </h3>
            {embeds.youtubeWatchUrl ? (
              <a
                href={embeds.youtubeWatchUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-10 items-center gap-1.5 text-sm font-semibold text-primary hover:underline font-body"
              >
                <Play className="h-4 w-4" aria-hidden />
                Watch on YouTube
                <ExternalLink className="h-3.5 w-3.5" aria-hidden />
              </a>
            ) : null}
          </div>
          <div className="aspect-video overflow-hidden rounded-xl border border-border bg-black">
            <iframe
              title={`${projectName} — YouTube video`}
              src={embeds.youtubeEmbedUrl}
              className="h-full w-full"
              loading="lazy"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
              referrerPolicy="strict-origin-when-cross-origin"
            />
          </div>
        </div>
      ) : null}

      {embeds.instagramReelEmbedUrl ? (
        <div>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display text-lg font-bold text-foreground md:text-xl">
              Instagram reel
            </h3>
            {embeds.instagramReelPageUrl ? (
              <a
                href={embeds.instagramReelPageUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-10 items-center gap-1.5 text-sm font-semibold text-primary hover:underline font-body"
              >
                <Instagram className="h-4 w-4" aria-hidden />
                Open on Instagram
                <ExternalLink className="h-3.5 w-3.5" aria-hidden />
              </a>
            ) : null}
          </div>
          <div className="mx-auto max-w-[420px] overflow-hidden rounded-xl border border-border bg-card">
            <iframe
              title={`${projectName} — Instagram reel`}
              src={embeds.instagramReelEmbedUrl}
              className="min-h-[580px] w-full border-0 sm:min-h-[640px]"
              loading="lazy"
              allowFullScreen
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>
        </div>
      ) : null}
    </div>
  );
}
