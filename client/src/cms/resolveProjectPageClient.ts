import type { ContentBlock, ProjectPageLayout, ResolvedProjectPage } from "@/cms/types";
import { emptyMasterPlan, emptyPageLayout } from "@/cms/types";
import type { Project } from "@/services/projectService";

/** Prefer API-resolved page; otherwise synthesize a minimal legacy-compatible shape. */
export function getResolvedProjectPage(project: Project): ResolvedProjectPage {
  if (project.resolvedPage && Array.isArray(project.resolvedPage.blocks)) {
    const mode = project.resolvedPage.mode === "blocks" ? "blocks" : "legacy";
    return {
      mode,
      blocks: (project.resolvedPage.blocks as ContentBlock[]).filter((b) => b && b.enabled !== false),
      nav: project.resolvedPage.nav || project.pageLayout?.nav || [],
      seo: project.pageLayout?.seo || {},
      masterPlan: {
        enabled: Boolean(project.masterPlan?.enabled),
        title: project.masterPlan?.title || "",
        description: project.masterPlan?.description || "",
        images: project.masterPlan?.images || [],
        pdfUrl: project.masterPlan?.pdfUrl || "",
      },
      masterPlanVisible: Boolean(
        project.masterPlan?.enabled &&
          ((project.masterPlan?.images?.length ?? 0) > 0 ||
            String(project.masterPlan?.pdfUrl || "").trim()),
      ),
    };
  }

  const layout: ProjectPageLayout = {
    ...emptyPageLayout(),
    ...(project.pageLayout || {}),
    mode: project.pageLayout?.mode === "blocks" ? "blocks" : "legacy",
    blocks: Array.isArray(project.pageLayout?.blocks)
      ? (project.pageLayout!.blocks as ContentBlock[])
      : [],
  };

  const masterPlan = {
    ...emptyMasterPlan(),
    ...(project.masterPlan || {}),
  };

  const blocks =
    layout.mode === "blocks" && layout.blocks.length
      ? layout.blocks.filter((b) => b.enabled !== false)
      : [];

  return {
    mode: layout.mode,
    blocks,
    nav: layout.nav || [],
    seo: layout.seo || {},
    masterPlan,
    masterPlanVisible: Boolean(
      masterPlan.enabled && (masterPlan.images?.length || masterPlan.pdfUrl),
    ),
  };
}

export function findBlock(
  blocks: ContentBlock[],
  type: string,
  propsSource?: string,
): ContentBlock | undefined {
  return blocks.find((b) => {
    if (b.type !== type) return false;
    if (!propsSource) return true;
    return String((b.props as { source?: string } | undefined)?.source || "") === propsSource;
  });
}

export function isBlockTypeEnabled(
  resolved: ResolvedProjectPage,
  type: string,
): boolean {
  if (resolved.mode !== "blocks" || !resolved.blocks.length) return true;
  const match = resolved.blocks.find((b) => b.type === type);
  if (!match) return true;
  return match.enabled !== false;
}

export function blockCopy(
  resolved: ResolvedProjectPage,
  type: string,
  fallback: { title?: string; lead?: string; body?: string } = {},
): { title?: string; lead?: string; body?: string; eyebrow?: string } {
  const block = findBlock(resolved.blocks, type);
  if (!block) return fallback;
  return {
    title: block.title || fallback.title,
    lead: block.subtitle || fallback.lead,
    body: block.body || fallback.body,
    eyebrow: block.eyebrow,
  };
}
