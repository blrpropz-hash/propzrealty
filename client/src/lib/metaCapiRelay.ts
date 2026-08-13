import { getApiV1Url } from "@/lib/apiBase";
import { getMetaCookie } from "@/lib/metaPixel";

export type MetaRelayPayload = {
  eventName: string;
  eventId: string;
  eventSourceUrl?: string;
  customData?: Record<string, unknown>;
  userData?: {
    phone?: string;
    email?: string;
    firstName?: string;
    lastName?: string;
  };
};

/**
 * Server-side CAPI relay (deduped via shared event_id). Fire-and-forget with keepalive.
 */
export function relayMetaEvent(payload: MetaRelayPayload): void {
  try {
    const url = `${getApiV1Url()}/meta/events`;
    const body = JSON.stringify({
      event_name: payload.eventName,
      event_id: payload.eventId,
      event_source_url: payload.eventSourceUrl || (typeof window !== "undefined" ? window.location.href : ""),
      custom_data: payload.customData || {},
      user_data: payload.userData || {},
      fbp: getMetaCookie("_fbp"),
      fbc: getMetaCookie("_fbc"),
    });

    fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
      keepalive: true,
      credentials: "include",
    }).catch(() => {});
  } catch {
    // silent
  }
}
