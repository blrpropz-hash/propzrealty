import { useEffect, useRef, useState } from "react";
import type { Project } from "@/services/projectService";
import { getProjectGeocodeQuery, getProjectStoredLatLng } from "@/lib/mapLocation";
import { getProjectPublicName } from "@/lib/projectDetailSections";
import { loadGoogleMapsApi, hasNativeHeatmapLayer } from "@/lib/googleMapsLoader";
import { createCanvasHeatmapOverlay } from "@/lib/canvasHeatmapOverlay";
import { BRAND_MAROON } from "@/lib/brandColors";
import { cn } from "@/lib/utils";

/* eslint-disable @typescript-eslint/no-explicit-any */
declare const google: any;

const MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || "";

type AreaCenter = { lat: number; lng: number; name: string };

type Props = {
  projects: Project[];
  area: AreaCenter;
  focusedId: string | null;
  onFocusProject: (id: string) => void;
  className?: string;
};

type ResolvedPin = {
  id: string;
  name: string;
  position: { lat: number; lng: number };
};

const geocodeCache = new Map<string, { lat: number; lng: number }>();

function projectId(project: Project): string {
  return String(project.id || project._id || "");
}

function markerIcon(active: boolean) {
  const color = active ? BRAND_MAROON : "#5F5752";
  const size = active ? 38 : 30;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 36"><path d="M12 0C5.4 0 0 5.4 0 12c0 9 12 24 12 24s12-15 12-24C24 5.4 18.6 0 12 0z" fill="${color}" stroke="white" stroke-width="1.5"/><circle cx="12" cy="12" r="4.5" fill="white"/></svg>`;
  return {
    url: `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`,
    scaledSize: new google.maps.Size(size, size * 1.5),
    anchor: new google.maps.Point(size / 2, size * 1.5),
  };
}

async function resolveProjectPins(projects: Project[]): Promise<ResolvedPin[]> {
  if (!projects.length) return [];

  const geocoder = new google.maps.Geocoder();
  const geocode = (address: string) =>
    new Promise<{ lat: number; lng: number } | null>((resolve) => {
      const cached = geocodeCache.get(address);
      if (cached) {
        resolve(cached);
        return;
      }
      geocoder.geocode({ address }, (results: any[], status: string) => {
        if (status === "OK" && results?.[0]?.geometry?.location) {
          const loc = results[0].geometry.location;
          const point = { lat: loc.lat(), lng: loc.lng() };
          geocodeCache.set(address, point);
          resolve(point);
          return;
        }
        if (status === "REQUEST_DENIED" || status === "OVER_QUERY_LIMIT") {
          console.warn(`[Propz] Geocode ${status} for:`, address);
        }
        resolve(null);
      });
    });

  const resolved: ResolvedPin[] = [];
  for (const project of projects) {
    const id = projectId(project);
    if (!id) continue;

    const stored = getProjectStoredLatLng(project);
    if (stored) {
      resolved.push({
        id,
        name: getProjectPublicName(project),
        position: stored,
      });
      continue;
    }

    const address = getProjectGeocodeQuery(project);
    const position = await geocode(address);
    if (!position) continue;

    resolved.push({
      id,
      name: getProjectPublicName(project),
      position,
    });

    await new Promise((r) => setTimeout(r, 50));
  }

  return resolved;
}

function buildHeatmapData(pins: ResolvedPin[]) {
  return pins.map((pin) => ({
    location: new google.maps.LatLng(pin.position.lat, pin.position.lng),
    weight: 2.5,
  }));
}

function attachHeatmap(map: any, pins: ResolvedPin[]) {
  const radius = pins.length <= 3 ? 28 : 22;
  const opacity = 0.78;
  const maxIntensity = 4;

  if (hasNativeHeatmapLayer()) {
    return new google.maps.visualization.HeatmapLayer({
      data: buildHeatmapData(pins),
      map,
      radius,
      opacity,
      dissipating: true,
      maxIntensity,
      gradient: [
        "rgba(110, 9, 1, 0)",
        "rgba(200, 161, 90, 0.35)",
        "rgba(220, 120, 50, 0.55)",
        "rgba(180, 40, 25, 0.8)",
        "rgba(110, 9, 1, 0.95)",
        "rgba(60, 2, 0, 1)",
      ],
    });
  }

  return createCanvasHeatmapOverlay(
    map,
    pins.map((pin) => ({ lat: pin.position.lat, lng: pin.position.lng, weight: 2.5 })),
    { radius, opacity, maxIntensity },
  );
}

export default function LuxuryAreaProjectsMap({
  projects,
  area,
  focusedId,
  onFocusProject,
  className,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);
  const heatmapRef = useRef<any>(null);
  const markersRef = useRef<any[]>([]);
  const pinsRef = useRef<ResolvedPin[]>([]);
  const onFocusRef = useRef(onFocusProject);
  const [mapsReady, setMapsReady] = useState(false);
  const [loadingPins, setLoadingPins] = useState(false);
  const [pinCount, setPinCount] = useState(0);
  const [error, setError] = useState<string | null>(null);
  /** Visible project-name chip (always shown on pin click — not tied to focus toggle). */
  const [activeLabel, setActiveLabel] = useState<{ id: string; name: string } | null>(null);

  useEffect(() => {
    onFocusRef.current = onFocusProject;
  }, [onFocusProject]);

  useEffect(() => {
    if (!MAPS_API_KEY) {
      setError("Add VITE_GOOGLE_MAPS_API_KEY to enable the Google heatmap.");
      return;
    }

    let cancelled = false;
    setMapsReady(false);
    setError(null);

    loadGoogleMapsApi(MAPS_API_KEY)
      .then(() => {
        if (!cancelled) setMapsReady(true);
      })
      .catch((err: Error) => {
        if (!cancelled) setError(err.message || "Could not load Google Maps");
      });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!mapsReady || !containerRef.current || mapRef.current) return;

    mapRef.current = new google.maps.Map(containerRef.current, {
      center: { lat: area.lat, lng: area.lng },
      zoom: 13,
      mapTypeControl: false,
      streetViewControl: false,
      fullscreenControl: true,
      // Prevent Google place labels / POIs from opening external Maps
      clickableIcons: false,
      keyboardShortcuts: false,
      styles: [
        { featureType: "poi", stylers: [{ visibility: "off" }] },
        { featureType: "transit", elementType: "labels.icon", stylers: [{ visibility: "off" }] },
      ],
    });

    mapRef.current.addListener("click", () => {
      setActiveLabel(null);
    });
  }, [mapsReady, area.lat, area.lng]);

  useEffect(() => {
    if (!mapsReady || !mapRef.current) return;

    let cancelled = false;
    setLoadingPins(true);
    setError(null);
    setActiveLabel(null);

    markersRef.current.forEach((marker) => marker.setMap(null));
    markersRef.current = [];
    pinsRef.current = [];
    if (heatmapRef.current) {
      heatmapRef.current.setMap(null);
      heatmapRef.current = null;
    }

    resolveProjectPins(projects)
      .then((pins) => {
        if (cancelled || !mapRef.current) return;

        pinsRef.current = pins;
        setPinCount(pins.length);

        if (!pins.length) {
          mapRef.current.setCenter({ lat: area.lat, lng: area.lng });
          mapRef.current.setZoom(13);
          setError("No project coordinates found. Enable Geocoding API or add lat/lng on projects.");
          return;
        }

        // Heatmap first (under markers), then clickable markers on top
        try {
          heatmapRef.current = attachHeatmap(mapRef.current, pins);
          setError(null);
        } catch (heatmapErr) {
          console.warn("[Propz] Heatmap failed; markers still shown", heatmapErr);
          setError(null);
        }

        const bounds = new google.maps.LatLngBounds();
        markersRef.current = pins.map((pin) => {
          bounds.extend(pin.position);
          const marker = new google.maps.Marker({
            map: mapRef.current,
            position: pin.position,
            title: pin.name,
            icon: markerIcon(focusedId === pin.id),
            zIndex: focusedId === pin.id ? 1000 : 100,
            optimized: false,
            clickable: true,
          });
          marker.addListener("click", (event: any) => {
            // Stop map click from clearing the label immediately
            if (event?.domEvent?.stopPropagation) event.domEvent.stopPropagation();
            if (event?.stop) event.stop();
            setActiveLabel({ id: pin.id, name: pin.name });
            onFocusRef.current(pin.id);
          });
          return marker;
        });

        if (pins.length === 1) {
          mapRef.current.setCenter(pins[0].position);
          mapRef.current.setZoom(15);
        } else {
          mapRef.current.fitBounds(bounds, { top: 48, right: 48, bottom: 48, left: 48 });
          google.maps.event.addListenerOnce(mapRef.current, "idle", () => {
            const z = mapRef.current?.getZoom?.();
            if (typeof z === "number" && z > 15) mapRef.current.setZoom(15);
            if (typeof z === "number" && z < 12) mapRef.current.setZoom(12);
          });
        }
      })
      .catch((err) => {
        console.error("[Propz] resolveProjectPins failed", err);
        if (!cancelled) {
          setError(err?.message || "Could not place project pins for this corridor.");
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingPins(false);
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mapsReady, projects, area.lat, area.lng]);

  useEffect(() => {
    if (!mapRef.current || !markersRef.current.length) return;

    markersRef.current.forEach((marker, index) => {
      const pin = pinsRef.current[index];
      if (!pin) return;
      const active = focusedId === pin.id || activeLabel?.id === pin.id;
      marker.setIcon(markerIcon(active));
      marker.setZIndex(active ? 1000 : 100);
    });
  }, [focusedId, activeLabel?.id]);

  useEffect(() => {
    if (!mapRef.current || !focusedId) return;
    const focused = pinsRef.current.find((pin) => pin.id === focusedId);
    if (!focused) return;
    mapRef.current.panTo(focused.position);
    if ((mapRef.current.getZoom?.() || 0) < 14) {
      mapRef.current.setZoom(14);
    }
    // Sync name chip when focus comes from listing cards (not from map dismiss)
    setActiveLabel({ id: focused.id, name: focused.name });
  }, [focusedId]);

  if (!MAPS_API_KEY) {
    return (
      <div
        className={cn(
          "absolute inset-0 flex items-center justify-center bg-luxury-bg px-6 text-center",
          className,
        )}
      >
        <div className="max-w-sm rounded-xl border border-luxury-border bg-white p-4 shadow-sm">
          <p className="font-display text-sm font-semibold text-luxury-heading">Google Heatmap required</p>
          <p className="mt-1.5 text-xs leading-relaxed text-luxury-muted">
            Set <code className="rounded bg-luxury-bg px-1">VITE_GOOGLE_MAPS_API_KEY</code> with Maps JavaScript
            API (and Geocoding) enabled. No non-Google map is used here.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className={cn("absolute inset-0", className)}>
      <div ref={containerRef} className="h-full w-full" />

      {activeLabel ? (
        <div className="pointer-events-none absolute left-1/2 top-3 z-[5] w-[min(92%,320px)] -translate-x-1/2">
          <div className="rounded-xl border border-luxury-border bg-white px-3.5 py-2.5 text-center shadow-[0_10px_30px_-12px_rgba(43,33,29,0.45)]">
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-luxury-muted">Selected project</p>
            <p className="mt-0.5 font-display text-sm font-semibold leading-snug text-luxury-heading">
              {activeLabel.name}
            </p>
          </div>
        </div>
      ) : null}

      {loadingPins ? (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-white/40 text-xs font-medium text-luxury-heading">
          Building Google heatmap…
        </div>
      ) : null}
      {error ? (
        <div className="pointer-events-none absolute bottom-3 right-3 z-[2] max-w-[280px] rounded-lg bg-white/95 px-2.5 py-1.5 text-[10px] text-luxury-muted shadow">
          {error}
        </div>
      ) : null}
      {!loadingPins && pinCount > 0 && !error ? (
        <div className="pointer-events-none absolute bottom-3 right-3 z-[2] space-y-1.5">
          <div className="rounded-lg bg-white/95 px-2.5 py-1.5 text-[10px] shadow">
            <p className="font-semibold text-luxury-heading">
              {pinCount} project{pinCount === 1 ? "" : "s"} · click a pin for name
            </p>
            <div className="mt-1 flex items-center gap-1.5 text-luxury-muted">
              <span className="h-2 w-6 rounded-full bg-gradient-to-r from-[#C8A15A]/50 via-[#B42819] to-[#6E0901]" />
              <span>Gold = nearby · Maroon = project spot</span>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
