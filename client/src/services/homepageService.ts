import { apiClient } from "@/lib/apiClient";
import type { HomeSectionConfig } from "@/lib/homepageBuilder";

/** `blocks` is an Enterprise CMS opt-in (additive) — `catalog` (default) keeps the existing section-based homepage. */
export type HomepageLayoutMode = "catalog" | "blocks";

export type HomepageAdminPayload = {
  draftSections: HomeSectionConfig[];
  publishedSections: HomeSectionConfig[];
  draftUpdatedAt?: string | null;
  publishedAt?: string | null;
  layoutMode?: HomepageLayoutMode;
};

export async function getAdminHomepage(): Promise<HomepageAdminPayload> {
  const res = await apiClient.get<{ data: HomepageAdminPayload }>("/admin/homepage");
  return res.data.data;
}

export async function saveHomepageDraft(
  sections: HomeSectionConfig[],
  layoutMode?: HomepageLayoutMode,
): Promise<HomepageAdminPayload> {
  const res = await apiClient.put<{ data: HomepageAdminPayload }>("/admin/homepage/draft", {
    sections,
    ...(layoutMode !== undefined ? { layoutMode } : {}),
  });
  return res.data.data;
}

export async function publishHomepage(
  sections?: HomeSectionConfig[],
  layoutMode?: HomepageLayoutMode,
): Promise<HomepageAdminPayload> {
  const res = await apiClient.post<{ data: HomepageAdminPayload }>("/admin/homepage/publish", {
    sections,
    ...(layoutMode !== undefined ? { layoutMode } : {}),
  });
  return res.data.data;
}

export async function getHomepageDraftPreview(): Promise<{ sections: HomeSectionConfig[]; isDraftPreview: boolean }> {
  const res = await apiClient.get<{ data: { sections: HomeSectionConfig[]; isDraftPreview?: boolean } }>(
    "/admin/homepage/draft-preview",
  );
  return {
    sections: res.data.data.sections || [],
    isDraftPreview: Boolean(res.data.data.isDraftPreview),
  };
}
