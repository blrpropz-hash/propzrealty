import { useState, useEffect, useRef, useMemo } from "react";
import { Calendar as CalendarIcon, MapPin, ExternalLink, Route, Navigation2, Clock, AlertCircle, ChevronDown } from "lucide-react";
import { filterVisitsByDate, getUserSiteVisitsByDate, SiteVisit } from "@/services/siteVisitService";
import { formatVisitTimeDisplay } from "@/lib/visitTime";
import { visitDateKey, visitRowKey } from "@/lib/visitDate";
import { format, parseISO } from "date-fns";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { BRAND_MAROON } from "@/lib/brandColors";
import { cn } from "@/lib/utils";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Link } from "react-router-dom";
import { loadGoogleMapsApi } from "@/lib/googleMapsLoader";

/* eslint-disable @typescript-eslint/no-explicit-any */
declare const google: any;

const MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || "";
const ALL_VISITS_KEY = "__all__";

function mergeVisits(existing: SiteVisit[], incoming: SiteVisit[]): SiteVisit[] {
  const byId = new Map<string, SiteVisit>();
  [...existing, ...incoming].forEach((v) => {
    const id = String(v.id || v._id || `${v.projectName}-${v.date}-${v.time}`);
    byId.set(id, v);
  });
  return Array.from(byId.values()).sort((a, b) => {
    const d = visitDateKey(a.date).localeCompare(visitDateKey(b.date));
    if (d !== 0) return d;
    return (a.time || "").localeCompare(b.time || "");
  });
}

interface SiteVisitsByDate {
  [date: string]: SiteVisit[];
}

interface RouteLeg {
  from: string;
  to: string;
  distance: string;
  duration: string;
}

function markerIcon(number: number, isActive: boolean) {
  const color = isActive ? BRAND_MAROON : "#6b7280";
  const size = isActive ? 36 : 30;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}"><circle cx="${size / 2}" cy="${size / 2}" r="${size / 2 - 2}" fill="${color}" stroke="white" stroke-width="2.5"/><text x="50%" y="50%" dominant-baseline="central" text-anchor="middle" fill="white" font-size="${size * 0.42}" font-weight="bold" font-family="sans-serif">${number}</text></svg>`;
  return {
    url: `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`,
    scaledSize: new google.maps.Size(size, size),
    anchor: new google.maps.Point(size / 2, size / 2),
  };
}

const SiteVisitsMap = () => {
  const [visitsByDate, setVisitsByDate] = useState<SiteVisitsByDate>({});
  const [selectedDate, setSelectedDate] = useState("");
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [selectedVisitIndex, setSelectedVisitIndex] = useState(0);
  const [loading, setLoading] = useState(false);
  const hiddenDateInputRef = useRef<HTMLInputElement>(null);
  const [mapsReady, setMapsReady] = useState(false);
  const [mapsLoading, setMapsLoading] = useState(false);
  const [mapsLoadError, setMapsLoadError] = useState<string | null>(null);
  const [useIframeFallback, setUseIframeFallback] = useState(false);
  const [routeLegs, setRouteLegs] = useState<RouteLeg[]>([]);
  const [routeError, setRouteError] = useState<string | null>(null);
  const [totalDistance, setTotalDistance] = useState<string | null>(null);
  const [totalDuration, setTotalDuration] = useState<string | null>(null);

  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);
  const markersRef = useRef<any[]>([]);
  const polylineRef = useRef<any>(null);
  const infoWindowRef = useRef<any>(null);
  const geocodeCacheRef = useRef<Map<string, any>>(new Map());
  const mapIdleSeenRef = useRef(false);

  const fetchAllVisits = async () => {
    setLoading(true);
    try {
      const visits = await getUserSiteVisitsByDate("");
      setVisitsByDate((prev) => ({ ...prev, [ALL_VISITS_KEY]: visits }));
      if (selectedDate.trim()) {
        const key = visitDateKey(selectedDate);
        setVisitsByDate((prev) => ({ ...prev, [key]: filterVisitsByDate(visits, selectedDate) }));
      }
    } catch {
      // silent fail
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchAllVisits();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const allVisits = visitsByDate[ALL_VISITS_KEY] || [];

  const scheduledDateKeys = useMemo(() => {
    const keys = new Set<string>();
    allVisits.forEach((v) => {
      const key = visitDateKey(v.date);
      if (key) keys.add(key);
    });
    return Array.from(keys).sort();
  }, [allVisits]);

  const visits = useMemo(() => {
    if (!selectedDate.trim()) return allVisits;
    const key = visitDateKey(selectedDate);
    const cached = visitsByDate[key];
    if (cached?.length) return cached;
    return filterVisitsByDate(allVisits, selectedDate);
  }, [selectedDate, allVisits, visitsByDate]);

  const pickDate = (value: string) => {
    setSelectedDate(value);
    setCalendarOpen(false);
    if (value.trim()) {
      const key = visitDateKey(value);
      setVisitsByDate((prev) => ({
        ...prev,
        [key]: filterVisitsByDate(prev[ALL_VISITS_KEY] || [], value),
      }));
      void getUserSiteVisitsByDate(value).then((fresh) => {
        setVisitsByDate((prev) => ({
          ...prev,
          [ALL_VISITS_KEY]: mergeVisits(prev[ALL_VISITS_KEY] || [], fresh),
          [key]: fresh,
        }));
      });
    }
  };

  const clearDateFilter = () => {
    setSelectedDate("");
    setCalendarOpen(false);
  };

  useEffect(() => {
    setSelectedVisitIndex(0);
  }, [selectedDate, visits.length]);

  const activeVisit = visits[selectedVisitIndex] ?? visits[0];

  useEffect(() => {
    if (!MAPS_API_KEY) return;
    setMapsLoading(true);
    setMapsLoadError(null);
    loadGoogleMapsApi(MAPS_API_KEY)
      .then(() => {
        setMapsReady(true);
        setMapsLoading(false);
      })
      .catch(() => {
        setMapsLoading(false);
        setMapsLoadError("Google Maps failed to load. Check API key restrictions and allowed domains.");
        setRouteError("Google Maps failed to load. Check your API key.");
      });
  }, []);

  useEffect(() => {
    if (!mapsReady || !mapContainerRef.current || mapRef.current) return;

    mapIdleSeenRef.current = false;
    mapRef.current = new google.maps.Map(mapContainerRef.current, {
      center: { lat: 12.9716, lng: 77.5946 },
      zoom: 12,
      mapTypeControl: false,
      streetViewControl: false,
      fullscreenControl: true,
      zoomControl: true,
      styles: [{ featureType: "poi", elementType: "labels", stylers: [{ visibility: "off" }] }],
    });

    infoWindowRef.current = new google.maps.InfoWindow();
    google.maps.event.addListenerOnce(mapRef.current, "idle", () => {
      mapIdleSeenRef.current = true;
      setUseIframeFallback(false);
    });

    const watchdog = window.setTimeout(() => {
      if (!mapIdleSeenRef.current) {
        setMapsLoadError("Interactive map is taking too long. Showing fallback map view.");
        setUseIframeFallback(true);
      }
    }, 6000);

    return () => {
      window.clearTimeout(watchdog);
    };
  }, [mapsReady]);

  useEffect(() => {
    if (!mapsReady || !mapRef.current) return;

    let cancelled = false;
    markersRef.current.forEach((m) => m.setMap(null));
    markersRef.current = [];
    if (polylineRef.current) {
      polylineRef.current.setMap(null);
      polylineRef.current = null;
    }
    setRouteLegs([]);
    setRouteError(null);
    setTotalDistance(null);
    setTotalDuration(null);

    if (visits.length === 0) return;

    const appendSuffix = (loc: string) => (/bengaluru|bangalore/i.test(loc) ? loc : `${loc}, Bengaluru, India`);
    const geocoder = new google.maps.Geocoder();
    const geocodeAddress = async (cacheKey: string, address: string): Promise<any | null> => {
      const cached = geocodeCacheRef.current.get(cacheKey);
      if (cached) return cached;
      return new Promise((resolve) => {
        geocoder.geocode({ address }, (results: any[], status: string) => {
          if (status === "OK" && results?.[0]?.geometry?.location) {
            const loc = results[0].geometry.location;
            geocodeCacheRef.current.set(cacheKey, loc);
            resolve(loc);
            return;
          }
          resolve(null);
        });
      });
    };

    const renderVisits = async () => {
      const resolved = await Promise.all(
        visits.map((visit, index) => {
          const address = appendSuffix(visit.location);
          const cacheKey = `${visitRowKey(visit, index)}::${address}`;
          return geocodeAddress(cacheKey, address);
        }),
      );
      if (cancelled) return;

      const positions: Array<any | null> = new Array(visits.length).fill(null);
      const failed: string[] = [];
      resolved.forEach((pos, i) => {
        if (pos) positions[i] = pos;
        else failed.push(visits[i].projectName || `Stop ${i + 1}`);
      });

      if (visits.length === 1) {
        const onlyPos = positions[0];
        if (onlyPos) {
          mapRef.current.setCenter(onlyPos);
          mapRef.current.setZoom(14);
          markersRef.current = [addMarker(onlyPos, 1, visits[0], true)];
        } else {
          setRouteError("Could not locate this visit on map.");
        }
        return;
      }

      const bounds = new google.maps.LatLngBounds();
      const legsData: RouteLeg[] = [];
      const path: any[] = [];
      let totalMeters = 0;

      positions.forEach((pos, i) => {
        if (!pos) return;
        path.push(pos);
        bounds.extend(pos);
        markersRef.current.push(addMarker(pos, i + 1, visits[i], i === selectedVisitIndex));
      });

      if (path.length >= 2) {
        polylineRef.current = new google.maps.Polyline({
          path,
          geodesic: true,
          strokeColor: BRAND_MAROON,
          strokeOpacity: 0.75,
          strokeWeight: 4,
          map: mapRef.current,
        });
      }

      for (let i = 0; i < visits.length - 1; i += 1) {
        const fromPos = positions[i];
        const toPos = positions[i + 1];
        if (!fromPos || !toPos) continue;
        const meters = google.maps.geometry?.spherical?.computeDistanceBetween(fromPos, toPos) || 0;
        totalMeters += meters;
        const mins = Math.max(5, Math.round((meters / 1000 / 28) * 60));
        legsData.push({
          from: visits[i].projectName,
          to: visits[i + 1].projectName,
          distance: meters >= 1000 ? `${(meters / 1000).toFixed(1)} km` : `${Math.round(meters)} m`,
          duration: mins >= 60 ? `${Math.floor(mins / 60)}h ${mins % 60}m` : `${mins} min`,
        });
      }

      setRouteLegs(legsData);
      setTotalDistance(totalMeters > 0 ? `${(totalMeters / 1000).toFixed(1)} km` : null);
      const totalMins = legsData.reduce((sum, leg) => {
        const m = leg.duration.match(/(\d+)\s*min/);
        const h = leg.duration.match(/(\d+)h\s*(\d+)m/);
        if (h) return sum + Number(h[1]) * 60 + Number(h[2]);
        if (m) return sum + Number(m[1]);
        return sum;
      }, 0);
      setTotalDuration(totalMins > 0 ? (totalMins >= 60 ? `${Math.floor(totalMins / 60)}h ${totalMins % 60}m` : `${totalMins} min`) : null);

      if (markersRef.current.length > 0) {
        mapRef.current.fitBounds(bounds, 72);
        // Helps Google Maps redraw correctly after layout/date changes.
        window.setTimeout(() => {
          if (mapRef.current) {
            google.maps.event.trigger(mapRef.current, "resize");
          }
        }, 0);
      }

      if (failed.length > 0) {
        setRouteError(`Some locations could not be pinned: ${failed.slice(0, 3).join(", ")}${failed.length > 3 ? "..." : ""}.`);
      }
    };

    void renderVisits();

    return () => {
      cancelled = true;
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mapsReady, visits, selectedVisitIndex]);

  useEffect(() => {
    if (!mapsReady || !mapRef.current || !mapContainerRef.current) return;

    const triggerResize = () => {
      if (mapRef.current) google.maps.event.trigger(mapRef.current, "resize");
    };

    window.addEventListener("resize", triggerResize);
    const observer = new ResizeObserver(() => {
      window.requestAnimationFrame(triggerResize);
    });
    observer.observe(mapContainerRef.current);

    return () => {
      window.removeEventListener("resize", triggerResize);
      observer.disconnect();
    };
  }, [mapsReady, visits.length, selectedDate]);

  useEffect(() => {
    markersRef.current.forEach((marker, i) => {
      if (!mapsReady) return;
      marker.setIcon(markerIcon(i + 1, i === selectedVisitIndex));
      marker.setZIndex(i === selectedVisitIndex ? 10 : 1);
    });

    const marker = markersRef.current[selectedVisitIndex];
    if (marker && mapRef.current) {
      mapRef.current.panTo(marker.getPosition());
      if (mapRef.current.getZoom() < 14) mapRef.current.setZoom(14);
    }
  }, [selectedVisitIndex, mapsReady]);

  function addMarker(position: any, number: number, visit: SiteVisit, isActive: boolean): any {
    const marker = new google.maps.Marker({
      position,
      map: mapRef.current,
      icon: markerIcon(number, isActive),
      title: visit.projectName,
      zIndex: isActive ? 10 : 1,
    });

    marker.addListener("click", () => {
      setSelectedVisitIndex(number - 1);
      infoWindowRef.current?.setContent(
        `<div style="font-family:sans-serif;padding:6px 4px;min-width:180px"><p style="margin:0 0 4px;font-size:14px;font-weight:600;color:#111">${visit.projectName}</p><p style="margin:0 0 3px;font-size:12px;color:#6b7280">📍 ${visit.location}</p><p style="margin:0;font-size:12px;color:#6b7280">⏰ ${formatVisitTimeDisplay(visit.time)}</p></div>`,
      );
      infoWindowRef.current?.open(mapRef.current, marker);
    });

    return marker;
  }

  const todayDate = format(new Date(), "yyyy-MM-dd");
  const maxDate = format(new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), "yyyy-MM-dd");
  const middleStops = visits.slice(1, -1).map((v) => v.location).filter(Boolean);
  const encodedWaypoints = middleStops.map((loc) => encodeURIComponent(loc)).join("|");
  const waypointsQuery = encodedWaypoints ? `&waypoints=${encodedWaypoints}` : "";

  const mapUrl =
    visits.length <= 1
      ? activeVisit
        ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(activeVisit.location)}`
        : ""
      : `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(visits[0].location)}&destination=${encodeURIComponent(
          visits[visits.length - 1].location
        )}${waypointsQuery}&travelmode=driving`;
  const embeddedMapUrl =
    visits.length <= 1
      ? activeVisit
        ? `https://maps.google.com/maps?q=${encodeURIComponent(activeVisit.location)}&output=embed`
        : ""
      : visits.length > 1
        ? `https://maps.google.com/maps?output=embed&saddr=${encodeURIComponent(visits[0].location)}&daddr=${encodeURIComponent(
            visits[visits.length - 1].location
          )}${waypointsQuery}&dirflg=d`
        : "";
  // Prefer reliable iframe map render so users never see a blank map panel.
  const shouldUseIframeMap = Boolean(embeddedMapUrl) || useIframeFallback;

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-border/60 bg-card p-5 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-primary">Visit Planner</p>
            <h2 className="mt-1 text-2xl font-bold text-foreground font-display">My Site Visits</h2>
            <p className="mt-1 text-sm text-muted-foreground font-body">
              Review all upcoming visits, filter by date, and open optimized route in Google Maps.
            </p>
          </div>
          <Badge variant={selectedDate === todayDate ? "default" : "secondary"}>
          {selectedDate
            ? `${visits.length} visit${visits.length !== 1 ? "s" : ""} on this day`
            : `${visits.length} total visit${visits.length !== 1 ? "s" : ""}`}
          </Badge>
        </div>
      </div>

      <Card>
        <CardHeader className="pb-4">
          <CardTitle className="flex items-center gap-2">
            <CalendarIcon className="h-5 w-5" />
            Filter by Date
          </CardTitle>
          <CardDescription>
            Leave date empty to view all visits. Pick a date when you want a day-wise route.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <Popover open={calendarOpen} onOpenChange={setCalendarOpen}>
              <PopoverTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  className="h-12 w-full justify-between rounded-xl border-border/70 px-4 text-left font-normal sm:flex-1"
                >
                  <span className={selectedDate ? "text-foreground" : "text-muted-foreground"}>
                    {selectedDate
                      ? format(parseISO(selectedDate), "EEEE, d MMMM yyyy")
                      : "Choose a visit date"}
                  </span>
                  <ChevronDown className="h-4 w-4 shrink-0 opacity-60" />
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="single"
                  selected={selectedDate ? parseISO(selectedDate) : undefined}
                  onSelect={(day) => {
                    if (day) pickDate(format(day, "yyyy-MM-dd"));
                  }}
                  disabled={(day) => {
                    const key = format(day, "yyyy-MM-dd");
                    return key < todayDate || key > maxDate;
                  }}
                  initialFocus
                />
              </PopoverContent>
            </Popover>
            <input
              ref={hiddenDateInputRef}
              type="date"
              value={selectedDate}
              min={todayDate}
              max={maxDate}
              onChange={(e) => pickDate(e.target.value)}
              onInput={(e) => pickDate((e.target as HTMLInputElement).value)}
              className="sr-only"
              tabIndex={-1}
              aria-hidden
            />
            <Button
              type="button"
              variant="secondary"
              className="h-12 shrink-0 rounded-xl"
              onClick={() => hiddenDateInputRef.current?.showPicker?.() ?? hiddenDateInputRef.current?.click()}
            >
              <CalendarIcon className="mr-2 h-4 w-4" />
              System picker
            </Button>
            <Button
              onClick={clearDateFilter}
              disabled={!selectedDate}
              variant="secondary"
              className="h-12 shrink-0 rounded-xl"
            >
              Show All
            </Button>
            <Button onClick={() => void fetchAllVisits()} disabled={loading} variant="outline" className="h-12 shrink-0 rounded-xl">
              {loading ? "Loading…" : "Refresh"}
            </Button>
          </div>
          {scheduledDateKeys.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              <span className="w-full text-xs font-medium text-muted-foreground">Your scheduled dates</span>
              {scheduledDateKeys.map((dateKey) => (
                <button
                  key={dateKey}
                  type="button"
                  onClick={() => pickDate(dateKey)}
                  className={cn(
                    "rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors",
                    selectedDate === dateKey
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border/70 bg-muted/40 text-foreground hover:bg-muted",
                  )}
                >
                  {format(parseISO(dateKey), "d MMM yyyy")}
                  <span className="ml-1.5 opacity-80">
                    ({filterVisitsByDate(allVisits, dateKey).length})
                  </span>
                </button>
              ))}
            </div>
          ) : null}
        </CardContent>
      </Card>

      {visits.length > 0 ? (
        <div className="space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Visit Schedule</CardTitle>
              <CardDescription>
                {selectedDate ? "Showing visits for selected date." : "Showing all scheduled visits."}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              {visits.map((visit, index) => (
                <button
                  key={visitRowKey(visit, index)}
                  type="button"
                  onClick={() => setSelectedVisitIndex(index)}
                  className={`w-full rounded-xl border px-3 py-3 text-left transition ${
                    index === selectedVisitIndex ? "border-primary bg-primary/5" : "hover:bg-muted/40"
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="min-w-0 truncate text-sm font-semibold text-foreground">
                      {index + 1}. {visit.projectName}
                    </p>
                    <div className="flex items-center gap-2">
                      <Badge variant={index === selectedVisitIndex ? "default" : "secondary"} className="text-xs">
                        {formatVisitTimeDisplay(visit.time)}
                      </Badge>
                      <Badge variant="outline" className="text-xs">
                        {visit.date ? format(parseISO(visitDateKey(visit.date)), "dd MMM") : "-"}
                      </Badge>
                    </div>
                  </div>
                  <p className="mt-1 truncate text-xs text-muted-foreground">{visit.location}</p>
                </button>
              ))}
            </CardContent>
          </Card>

          <div className="grid gap-4 xl:grid-cols-[1.4fr_0.6fr] items-start">
          <Card className="overflow-hidden">
            <CardHeader className="pb-4">
              <CardTitle className="flex items-center gap-2">
                <Route className="h-5 w-5" />
                {selectedDate
                  ? `Route map — ${format(parseISO(selectedDate), "MMM dd, yyyy")}`
                  : "Route map — all visits"}
              </CardTitle>
              <CardDescription>Click a stop below to focus the map. Numbered pins match your visit order.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="relative isolate overflow-hidden rounded-2xl border border-border/60 bg-muted/20">
                {shouldUseIframeMap && embeddedMapUrl ? (
                  <iframe
                    title="Site visits map fallback"
                    src={embeddedMapUrl}
                    className="h-[420px] w-full"
                    loading="lazy"
                    style={{ border: 0 }}
                    allowFullScreen
                  />
                ) : (
                  <div ref={mapContainerRef} className="h-[420px] w-full" />
                )}
                {!MAPS_API_KEY ? (
                  <div className="absolute inset-0 z-10 flex h-[420px] flex-col items-center justify-center gap-3 bg-background/95 text-muted-foreground">
                    <AlertCircle className="h-8 w-8 opacity-50" />
                    <p className="text-sm font-medium">Google Maps API key not configured</p>
                    <p className="text-xs text-center max-w-xs">Add <code className="bg-muted px-1 rounded">VITE_GOOGLE_MAPS_API_KEY</code> to your environment and rebuild.</p>
                  </div>
                ) : mapsLoadError && !shouldUseIframeMap ? (
                  <div className="absolute inset-0 z-10 flex h-[420px] flex-col items-center justify-center gap-3 bg-background/95 text-muted-foreground">
                    <AlertCircle className="h-8 w-8 text-destructive/70" />
                    <p className="text-sm font-medium text-foreground">Could not load Google Maps</p>
                    <p className="text-xs text-center max-w-xs">{mapsLoadError}</p>
                  </div>
                ) : !mapsReady && !shouldUseIframeMap ? (
                  <div className="absolute inset-0 z-10 flex h-[420px] flex-col items-center justify-center gap-3 bg-background/95 text-muted-foreground">
                    <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary/30 border-t-primary" />
                    <p className="text-sm font-medium">{mapsLoading ? "Loading Google Maps..." : "Preparing map..."}</p>
                  </div>
                ) : null}
              </div>

              {routeError && (
                <div className="flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  {routeError}
                </div>
              )}

              {(routeLegs.length > 0 || totalDistance) && (
                <div className="rounded-2xl border bg-background">
                  <div className="flex items-center justify-between gap-3 border-b px-4 py-3">
                    <div className="flex items-center gap-2">
                      <Navigation2 className="h-4 w-4 text-primary" />
                      <span className="text-sm font-semibold text-foreground">Route summary</span>
                    </div>
                    <div className="flex items-center gap-3">
                      {totalDistance ? (
                        <Badge variant="secondary" className="text-xs gap-1">
                          <MapPin className="h-3 w-3" />
                          {totalDistance} total
                        </Badge>
                      ) : null}
                      {totalDuration ? (
                        <Badge variant="secondary" className="text-xs gap-1">
                          <Clock className="h-3 w-3" />
                          {totalDuration} total
                        </Badge>
                      ) : null}
                    </div>
                  </div>
                  <div className="divide-y">
                    {routeLegs.map((leg, i) => (
                      <div key={i} className="flex items-center gap-3 px-4 py-3">
                        <div className="flex shrink-0 items-center gap-1.5">
                          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-[11px] font-bold text-primary-foreground">{i + 1}</span>
                          <span className="text-muted-foreground">→</span>
                          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-muted text-[11px] font-bold text-foreground">{i + 2}</span>
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs text-muted-foreground">
                            <span className="font-medium text-foreground">{leg.from}</span>
                            {" → "}
                            <span className="font-medium text-foreground">{leg.to}</span>
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-2 text-xs font-semibold text-foreground">
                          <span className="rounded-md bg-muted px-2 py-0.5">{leg.distance}</span>
                          <span className="rounded-md bg-primary/10 px-2 py-0.5 text-primary">{leg.duration}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          <div className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Visit detail</CardTitle>
                <CardDescription>
                  Stop {selectedVisitIndex + 1} of {visits.length}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <div>
                  <p className="text-xs text-muted-foreground uppercase tracking-wide mb-0.5">Project</p>
                  <p className="font-semibold text-foreground">{activeVisit?.projectName}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground uppercase tracking-wide mb-0.5">Location</p>
                  <p className="text-sm text-foreground">{activeVisit?.location}</p>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-xl border p-3">
                    <p className="text-xs uppercase tracking-wide text-muted-foreground">Date</p>
                    <p className="mt-1 font-semibold text-foreground">
                      {activeVisit?.date ? format(parseISO(visitDateKey(activeVisit.date)), "dd MMM") : "-"}
                    </p>
                  </div>
                  <div className="rounded-xl border p-3">
                    <p className="text-xs uppercase tracking-wide text-muted-foreground">Time</p>
                    <p className="mt-1 font-semibold text-foreground">{formatVisitTimeDisplay(activeVisit?.time)}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {mapUrl && (
              <Card>
                <CardHeader>
                  <CardTitle>Open in Google Maps</CardTitle>
                  <CardDescription>
                    {visits.length > 1 ? "Launch the full multi-stop route in Google Maps." : "Open this stop in Google Maps."}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <Button asChild className="w-full">
                    <a href={mapUrl} target="_blank" rel="noopener noreferrer">
                      <ExternalLink className="mr-2 h-4 w-4" />
                      {visits.length > 1 ? "Open Full Route" : "Open Map"}
                    </a>
                  </Button>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
        </div>
      ) : (
        <Card className="text-center py-14">
          <MapPin className="h-12 w-12 text-muted-foreground mx-auto mb-4 opacity-50" />
          <h3 className="text-lg font-semibold text-foreground mb-2">No Site Visits Yet</h3>
          <p className="text-sm text-muted-foreground mb-6 font-body max-w-md mx-auto">
            Book visits from any project page. Your complete schedule will appear here automatically with date filter and route view.
          </p>
          <Button asChild>
            <Link to="/projects">Explore Projects</Link>
          </Button>
        </Card>
      )}
    </div>
  );
};

export default SiteVisitsMap;
