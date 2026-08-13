/** Placeholder YouTube for Custom Search popup — replace via env when ready. */
export const CUSTOM_SEARCH_YOUTUBE_ID = String(
  import.meta.env.VITE_CUSTOM_SEARCH_YOUTUBE_ID || "ScMzIvxBSi4",
).trim();

export function getCustomSearchYoutubeEmbedUrl(): string {
  return `https://www.youtube.com/embed/${CUSTOM_SEARCH_YOUTUBE_ID}?rel=0&modestbranding=1`;
}
