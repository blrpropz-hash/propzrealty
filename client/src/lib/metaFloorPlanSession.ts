import {
  classifyBuyerIntent,
  computeEngagementScore,
  configTrackingKey,
  type EngagementSignals,
} from "@/lib/metaBuyerIntelligence";
import {
  trackBrochureDownloadMeta,
  trackFloorPlanViewContent,
  trackHighIntentFloorPlan,
  type FloorPlanMetaContext,
  type FloorPlanViewReason,
} from "@/lib/metaEvents";

const VIEW_COOLDOWN_MS = 28_000;
const HIGH_INTENT_COOLDOWN_MS = 120_000;

type SessionStore = {
  signals: EngagementSignals;
  viewedKeys: Set<string>;
  viewCooldown: Map<string, number>;
  highIntentFiredAt: number;
  dwellTimer: ReturnType<typeof setInterval> | null;
  sectionOpened: boolean;
};

const sessions = new Map<string, SessionStore>();

function getStore(projectId: string): SessionStore {
  let store = sessions.get(projectId);
  if (!store) {
    store = {
      signals: {
        viewedConfigCount: 0,
        bhkSwitchCount: 0,
        zoomOpenCount: 0,
        carouselInteractionCount: 0,
        brochureDownloadCount: 0,
        whatsappClickCount: 0,
        dwellSeconds: 0,
      },
      viewedKeys: new Set(),
      viewCooldown: new Map(),
      highIntentFiredAt: 0,
      dwellTimer: null,
      sectionOpened: false,
    };
    sessions.set(projectId, store);
  }
  return store;
}

function currentScore(store: SessionStore): number {
  return computeEngagementScore({
    ...store.signals,
    viewedConfigCount: store.viewedKeys.size,
  });
}

function maybeFireHighIntent(ctx: FloorPlanMetaContext, store: SessionStore, unitType?: string) {
  const now = Date.now();
  if (now - store.highIntentFiredAt < HIGH_INTENT_COOLDOWN_MS) return;

  const score = currentScore(store);
  const viewedMultiple = store.viewedKeys.size >= 2;
  const strongEngagement =
    score >= 50 ||
    (store.signals.zoomOpenCount >= 1 && viewedMultiple) ||
    store.signals.brochureDownloadCount >= 1;

  if (!strongEngagement) return;

  store.highIntentFiredAt = now;
  trackHighIntentFloorPlan({
    ...ctx,
    unitType,
    engagementScore: score,
    dwellSeconds: store.signals.dwellSeconds,
    buyerIntent: classifyBuyerIntent(score),
    viewedMultipleConfigs: viewedMultiple,
  });
}

function canFireView(store: SessionStore, signature: string): boolean {
  const last = store.viewCooldown.get(signature) || 0;
  if (Date.now() - last < VIEW_COOLDOWN_MS) return false;
  store.viewCooldown.set(signature, Date.now());
  return true;
}

export function startFloorPlanDwellTracking(projectId: string) {
  const store = getStore(projectId);
  if (store.dwellTimer) return;
  store.dwellTimer = setInterval(() => {
    store.signals.dwellSeconds += 1;
  }, 1000);
}

export function stopFloorPlanDwellTracking(projectId: string) {
  const store = sessions.get(projectId);
  if (!store?.dwellTimer) return;
  clearInterval(store.dwellTimer);
  store.dwellTimer = null;
}

export function trackFloorPlanSectionOpen(ctx: FloorPlanMetaContext) {
  const store = getStore(ctx.projectId || "unknown");
  if (store.sectionOpened) return;
  store.sectionOpened = true;
  startFloorPlanDwellTracking(ctx.projectId || "unknown");
  trackFloorPlanViewContent(ctx, "section_open");
}

export function trackFloorPlanInteraction(
  ctx: FloorPlanMetaContext,
  reason: FloorPlanViewReason,
  unit?: { type: string; size: string; price: string },
) {
  const projectId = ctx.projectId || "unknown";
  const store = getStore(projectId);
  const signature = `${reason}:${unit ? configTrackingKey(unit.type, unit.size) : "global"}`;

  if (reason === "bhk_change") store.signals.bhkSwitchCount += 1;
  if (reason === "carousel_scroll") store.signals.carouselInteractionCount += 1;
  if (reason === "zoom_open") store.signals.zoomOpenCount += 1;

  if (unit) {
    const key = configTrackingKey(unit.type, unit.size);
    if (!store.viewedKeys.has(key)) {
      store.viewedKeys.add(key);
      store.signals.viewedConfigCount = store.viewedKeys.size;
    }
  }

  if (!canFireView(store, signature)) {
    maybeFireHighIntent(ctx, store, unit?.type || ctx.unitType);
    return;
  }

  trackFloorPlanViewContent(
    {
      ...ctx,
      unitType: unit?.type || ctx.unitType,
      size: unit?.size || ctx.size,
      price: unit?.price || ctx.price,
    },
    reason,
  );

  maybeFireHighIntent(ctx, store, unit?.type || ctx.unitType);
}

export function trackFloorPlanBrochure(ctx: FloorPlanMetaContext, unitType?: string) {
  const store = getStore(ctx.projectId || "unknown");
  store.signals.brochureDownloadCount += 1;
  trackBrochureDownloadMeta({ ...ctx, unitType });
  maybeFireHighIntent(ctx, store, unitType);
}

export function trackFloorPlanWhatsAppIntent(ctx: FloorPlanMetaContext, unitType?: string) {
  const store = getStore(ctx.projectId || "unknown");
  store.signals.whatsappClickCount += 1;
  maybeFireHighIntent(ctx, store, unitType);
}

export function getFloorPlanEngagementSnapshot(projectId: string) {
  const store = getStore(projectId);
  const score = currentScore(store);
  return {
    score,
    intent: classifyBuyerIntent(score),
    viewedConfigs: store.viewedKeys.size,
  };
}
