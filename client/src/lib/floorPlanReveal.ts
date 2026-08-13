/** Session unlock for blurred floor-plan / price cards after lead form. */
const KEY_PREFIX = "propz_fp_reveal_";

export function floorPlanRevealKey(projectId: string): string {
  return `${KEY_PREFIX}${projectId}`;
}

export function isFloorPlanRevealed(projectId: string): boolean {
  if (!projectId || typeof sessionStorage === "undefined") return false;
  try {
    return sessionStorage.getItem(floorPlanRevealKey(projectId)) === "1";
  } catch {
    return false;
  }
}

export function setFloorPlanRevealed(projectId: string): void {
  if (!projectId || typeof sessionStorage === "undefined") return;
  try {
    sessionStorage.setItem(floorPlanRevealKey(projectId), "1");
    window.dispatchEvent(
      new CustomEvent("propz:floor-plan-revealed", { detail: { projectId } }),
    );
  } catch {
    /* ignore */
  }
}
