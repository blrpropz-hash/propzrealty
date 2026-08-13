export type ProjectVideoEmbeds = {
  youtubeEmbedUrl: string | null;
  youtubeWatchUrl: string | null;
  instagramReelEmbedUrl: string | null;
  instagramReelPageUrl: string | null;
};

function trimUrl(raw?: string): string {
  return String(raw || "").trim();
}

/** Extract YouTube video id from common URL shapes. */
export function getYoutubeVideoId(url: string): string | null {
  const value = trimUrl(url);
  if (!value) return null;

  try {
    const parsed = new URL(value);
    const host = parsed.hostname.replace(/^www\./, "");

    if (host === "youtu.be") {
      const id = parsed.pathname.replace(/^\//, "").split("/")[0];
      return id || null;
    }

    if (host === "youtube.com" || host === "m.youtube.com" || host === "music.youtube.com") {
      if (parsed.pathname.startsWith("/embed/")) {
        return parsed.pathname.split("/")[2] || null;
      }
      if (parsed.pathname.startsWith("/shorts/")) {
        return parsed.pathname.split("/")[2] || null;
      }
      const v = parsed.searchParams.get("v");
      return v || null;
    }
  } catch {
    const short = value.match(/(?:youtu\.be\/|v=)([A-Za-z0-9_-]{6,})/);
    if (short?.[1]) return short[1];
  }

  return null;
}

/** Instagram reel / post shortcode for /reel/{code}/ or /p/{code}/ */
export function getInstagramShortcode(url: string): string | null {
  const value = trimUrl(url);
  if (!value) return null;

  try {
    const parsed = new URL(value);
    const host = parsed.hostname.replace(/^www\./, "");
    if (host !== "instagram.com") return null;

    const match = parsed.pathname.match(/^\/(reel|p|tv)\/([A-Za-z0-9_-]+)/i);
    return match?.[2] || null;
  } catch {
    const fallback = value.match(/instagram\.com\/(?:reel|p|tv)\/([A-Za-z0-9_-]+)/i);
    return fallback?.[1] || null;
  }
}

export function resolveProjectVideoEmbeds(
  youtubeUrl?: string,
  instagramReelUrl?: string,
): ProjectVideoEmbeds {
  const ytId = getYoutubeVideoId(trimUrl(youtubeUrl));
  const igCode = getInstagramShortcode(trimUrl(instagramReelUrl));
  const igPath = trimUrl(instagramReelUrl).includes("/p/")
    ? "p"
    : "reel";

  return {
    youtubeEmbedUrl: ytId ? `https://www.youtube-nocookie.com/embed/${ytId}?rel=0` : null,
    youtubeWatchUrl: ytId ? `https://www.youtube.com/watch?v=${ytId}` : trimUrl(youtubeUrl) || null,
    instagramReelEmbedUrl: igCode
      ? `https://www.instagram.com/${igPath}/${igCode}/embed`
      : null,
    instagramReelPageUrl: igCode
      ? `https://www.instagram.com/${igPath}/${igCode}/`
      : trimUrl(instagramReelUrl) || null,
  };
}

export function projectHasVideos(youtubeUrl?: string, instagramReelUrl?: string): boolean {
  const embeds = resolveProjectVideoEmbeds(youtubeUrl, instagramReelUrl);
  return Boolean(embeds.youtubeEmbedUrl || embeds.instagramReelEmbedUrl);
}
