/* eslint-disable @typescript-eslint/no-explicit-any */
declare const google: any;

export type HeatPoint = { lat: number; lng: number; weight?: number };

type OverlayOptions = {
  radius?: number;
  opacity?: number;
  maxIntensity?: number;
};

/**
 * Canvas heatmap via OverlayView — replacement for deprecated google.maps.visualization.HeatmapLayer.
 */
export function createCanvasHeatmapOverlay(
  map: any,
  points: HeatPoint[],
  options: OverlayOptions = {},
): any {
  const radius = options.radius ?? 24;
  const opacity = options.opacity ?? 0.78;
  const maxIntensity = options.maxIntensity ?? 4;

  class CanvasHeatmapOverlay extends google.maps.OverlayView {
    private canvas: HTMLCanvasElement | null = null;
    private points: HeatPoint[];

    constructor(pts: HeatPoint[]) {
      super();
      this.points = pts;
    }

    onAdd() {
      this.canvas = document.createElement("canvas");
      this.canvas.style.position = "absolute";
      this.canvas.style.pointerEvents = "none";
      this.canvas.style.opacity = String(opacity);
      const panes = this.getPanes();
      panes?.overlayLayer?.appendChild(this.canvas);
    }

    draw() {
      const projection = this.getProjection();
      const mapInstance = this.getMap();
      const canvas = this.canvas;
      if (!projection || !mapInstance || !canvas) return;

      const bounds = mapInstance.getBounds?.();
      if (!bounds) return;

      const ne = projection.fromLatLngToDivPixel(bounds.getNorthEast());
      const sw = projection.fromLatLngToDivPixel(bounds.getSouthWest());
      if (!ne || !sw) return;

      const width = Math.max(1, Math.abs(ne.x - sw.x));
      const height = Math.max(1, Math.abs(ne.y - sw.y));
      const left = Math.min(ne.x, sw.x);
      const top = Math.min(ne.y, sw.y);

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.ceil(width * dpr);
      canvas.height = Math.ceil(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      canvas.style.left = `${left}px`;
      canvas.style.top = `${top}px`;

      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      for (const point of this.points) {
        const pixel = projection.fromLatLngToDivPixel(
          new google.maps.LatLng(point.lat, point.lng),
        );
        if (!pixel) continue;
        const x = pixel.x - left;
        const y = pixel.y - top;
        const weight = Math.min(1, (point.weight ?? 1) / maxIntensity);
        const r = radius * (0.75 + weight * 0.4);
        // Soft outer ring then hard core — reads as “heat at this place”
        const gradient = ctx.createRadialGradient(x, y, 0, x, y, r);
        gradient.addColorStop(0, `rgba(110, 9, 1, ${0.85 * weight + 0.15})`);
        gradient.addColorStop(0.25, `rgba(180, 40, 25, ${0.55 * weight + 0.12})`);
        gradient.addColorStop(0.55, `rgba(200, 161, 90, ${0.32 * weight + 0.08})`);
        gradient.addColorStop(1, "rgba(110, 9, 1, 0)");
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    onRemove() {
      this.canvas?.remove();
      this.canvas = null;
    }

    setPoints(pts: HeatPoint[]) {
      this.points = pts;
      this.draw();
    }
  }

  const overlay = new CanvasHeatmapOverlay(points);
  overlay.setMap(map);
  return overlay;
}
