import type { Project } from "@/services/projectService";

export const EXPERT_NAME = "Sumit K";
export const EXPERT_TITLE = "Founder & CEO, Propz Realty";

/** Short, project-specific expert note for the detail page (not indexed as separate FAQ). */
export function buildExpertOpinion(project: Project): string {
  const area = project.area || project.location || "Bengaluru";
  const typeLabel = project.type
    ? `${project.type.charAt(0).toUpperCase()}${project.type.slice(1)}`
    : "homes";
  const status = project.status || "active";
  const price = project.priceRange || "competitive pricing";
  const possession = project.possession ? ` Possession is slated for ${project.possession}.` : "";

  if (status === "Ready to Move") {
    return `${project.name} is a practical pick for buyers who want to move in without long waits — ${typeLabel} in ${area} at ${price}, with inventory you can evaluate with a Propz advisor.${possession} We shortlist projects like this when the builder track record and commute to major job hubs check out.`;
  }

  if (status === "New Launch" || status === "Upcoming") {
    return `${project.name} suits early planners exploring ${typeLabel} in ${area} — ${status.toLowerCase()} positioning at ${price} can mean better configuration choice if you validate the master plan and payment schedule with guidance.${possession} Speak with an advisor before launch-phase premiums move.`;
  }

  return `${project.name} is worth a serious look for ${typeLabel} buyers in ${area} — ${status} at ${price} with transparent Propz listings (no brokerage on listed homes).${possession} Talk to a Propz advisor to review floor plans and arrange guided visits only if this project fits your personal match.`;
}
