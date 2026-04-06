/**
 * Utility functions for handling image URLs, including Google Drive links
 */

import { getApiBaseUrl } from "@/lib/apiBase";

/**
 * Converts a Google Drive share link to a direct image URL
 *
 * Google Drive share links come in formats like:
 * - https://drive.google.com/file/d/FILE_ID/view?usp=sharing
 * - https://drive.google.com/file/d/FILE_ID/view?usp=drive_link
 * - https://drive.google.com/open?id=FILE_ID
 * - https://drive.google.com/uc?export=download&id=FILE_ID
 *
 * Direct link format needed:
 * - https://drive.google.com/uc?export=view&id=FILE_ID
 * OR thumbnail format:
 * - https://drive.google.com/thumbnail?id=FILE_ID&sz=w1000-h1000
 */
export function convertDriveLink(url: string): string {
  if (!url || typeof url !== "string") {
    return url;
  }

  if (!url.includes("drive.google.com")) {
    return url;
  }

  let fileId = "";

  const fileMatch = url.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
  if (fileMatch) {
    fileId = fileMatch[1];
  }

  if (!fileId) {
    const openMatch = url.match(/[?&]id=([a-zA-Z0-9_-]+)/);
    if (openMatch) {
      fileId = openMatch[1];
    }
  }

  if (fileId) {
    return `https://drive.google.com/thumbnail?id=${fileId}&sz=w1200-h800`;
  }

  return url;
}

/** Public folder: client/public/static/projects — avoids clashing with Vite's /assets build output. */
const PROJECT_MEDIA_PREFIX = "static/projects";

/**
 * Re-point /uploads/* URLs to the configured API origin (or same-origin /uploads for Vite proxy).
 * Fixes DB values like http://localhost:5000/uploads/... when the app is opened on 127.0.0.1 or HTTPS.
 */
function normalizeAbsoluteUploadUrl(url: string): string {
  if (!/^https?:\/\//i.test(url)) return url;
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return url;
  }
  if (!parsed.pathname.startsWith("/uploads")) return url;
  const api = getApiBaseUrl();
  const suffix = `${parsed.pathname}${parsed.search}${parsed.hash}`;
  if (api) {
    return `${api.replace(/\/+$/, "")}${suffix}`;
  }
  return suffix;
}

function resolveBundledProjectFile(imageSrc: string): string {
  let trimmed = imageSrc.trim();
  if (!trimmed) return trimmed;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (trimmed.startsWith("data:") || trimmed.startsWith("blob:")) return trimmed;

  if (trimmed.startsWith("/uploads")) {
    const api = getApiBaseUrl();
    if (api) {
      return `${api.replace(/\/+$/, "")}${trimmed}`;
    }
    return trimmed;
  }

  // Legacy: older data used /assets/projects/ — same files now under /static/projects/
  if (trimmed.startsWith("/assets/projects/")) {
    trimmed = trimmed.slice("/assets/projects/".length);
  }

  if (trimmed.startsWith("/")) return trimmed;

  const explicitOrigin =
    typeof import.meta.env.VITE_PROJECT_IMAGE_ORIGIN === "string"
      ? import.meta.env.VITE_PROJECT_IMAGE_ORIGIN.trim().replace(/\/+$/, "")
      : "";
  if (explicitOrigin) {
    // External hosts (e.g. propzrealty.in) expose files at /assets/projects/, not /static/projects/
    return `${explicitOrigin}/assets/projects/${encodeURI(trimmed)}`;
  }

  const base = import.meta.env.BASE_URL || "/";
  const prefix = base.endsWith("/") ? base : `${base}/`;
  return `${prefix}${PROJECT_MEDIA_PREFIX}/${trimmed}`;
}

/**
 * Process an image source that could be:
 * - A local import (ExistingAsset)
 * - A bundled filename (e.g. dsr-evoq.webp) → /static/projects/...
 * - A regular URL string
 * - A Google Drive share link
 */
export function processImageSrc(imageSrc: string | unknown): string {
  if (typeof imageSrc !== "string") {
    return imageSrc as string;
  }

  const trimmed = imageSrc.trim();
  if (!trimmed) {
    return "";
  }

  if (trimmed.includes("drive.google.com")) {
    return convertDriveLink(trimmed);
  }

  const afterUploads = normalizeAbsoluteUploadUrl(trimmed);
  return resolveBundledProjectFile(afterUploads);
}

export function processGalleryImages(images: string[]): string[] {
  if (!Array.isArray(images)) {
    return [];
  }

  return images.map(processImageSrc);
}
