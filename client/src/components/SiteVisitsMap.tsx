import { useState, useEffect } from "react";
import { Calendar, Clock, MapPin, ExternalLink, Route } from "lucide-react";
import { getUserSiteVisitsByDate, SiteVisit } from "@/services/siteVisitService";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Link } from "react-router-dom";

interface SiteVisitsByDate {
  [date: string]: SiteVisit[];
}

const SiteVisitsMap = () => {
  const [visitsByDate, setVisitsByDate] = useState<SiteVisitsByDate>({});
  const [selectedDate, setSelectedDate] = useState(format(new Date(), "yyyy-MM-dd"));
  const [selectedVisitIndex, setSelectedVisitIndex] = useState(0);
  const [loading, setLoading] = useState(false);

  const fetchVisitsForDate = async (date: string) => {
    setLoading(true);
    try {
      const visits = await getUserSiteVisitsByDate(date);
      setVisitsByDate(prev => ({ ...prev, [date]: visits }));
    } catch (error) {
      console.error("Failed to fetch visits:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchVisitsForDate(selectedDate);
  }, [selectedDate]);

  const visits = visitsByDate[selectedDate] || [];

  useEffect(() => {
    setSelectedVisitIndex(0);
  }, [selectedDate, visits.length]);

  const activeVisit = visits[selectedVisitIndex] || visits[0];

  const tripLocations = visits.map((visit) => visit.location).filter(Boolean);
  const mapEmbedUrl = activeVisit
    ? `https://www.google.com/maps?q=${encodeURIComponent(activeVisit.location)}&z=15&output=embed`
    : "";

  const mapUrl = tripLocations.length <= 1
    ? activeVisit
      ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(activeVisit.location)}`
      : ""
    : `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(tripLocations[0])}&destination=${encodeURIComponent(tripLocations[tripLocations.length - 1])}&waypoints=${tripLocations.slice(1, -1).map((location) => encodeURIComponent(location)).join("|")}&travelmode=driving`;

  const todayDate = format(new Date(), "yyyy-MM-dd");
  const maxDate = format(new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), "yyyy-MM-dd");

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-foreground font-display">My Site Visits</h2>
          <p className="text-muted-foreground font-body">
            Track your visit schedule and map route for each day.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="flex items-center gap-2">
            <Badge variant={selectedDate === todayDate ? "default" : "secondary"}>
              {visits.length} visit{visits.length !== 1 ? 's' : ''} today
            </Badge>
          </div>
        </div>
      </div>

      {/* Date Picker */}
      <Card>
        <CardHeader className="pb-4">
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5" />
            Select Date
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col sm:flex-row gap-3 items-stretch">
            <Input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              min={todayDate}
              max={maxDate}
              className="flex-1"
            />
            <Button 
              onClick={() => fetchVisitsForDate(selectedDate)}
              disabled={loading}
              variant="outline"
              className="shrink-0"
            >
              {loading ? "Loading..." : "Refresh"}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Visits List */}
      {visits.length > 0 ? (
        <div className="grid gap-4 xl:grid-cols-[1.2fr_0.8fr] items-start">
          <Card className="overflow-hidden">
            <CardHeader className="pb-4">
              <CardTitle className="flex items-center gap-2">
                <Route className="h-5 w-5" />
                Map route for {format(new Date(selectedDate), 'MMM dd, yyyy')}
              </CardTitle>
              <CardDescription>
                Select a stop to focus the map. The timeline follows your visit order and timing.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="overflow-hidden rounded-2xl border bg-muted/30">
                {mapEmbedUrl ? (
                  <iframe
                    title="Site visit map"
                    src={mapEmbedUrl}
                    className="h-[420px] w-full border-0"
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                  />
                ) : (
                  <div className="flex h-[420px] items-center justify-center text-muted-foreground">
                    No mappable address available for this stop.
                  </div>
                )}
              </div>

              <div className="rounded-2xl border bg-background p-4">
                <div className="flex items-center justify-between gap-3 mb-4">
                  <div>
                    <h3 className="text-sm font-semibold text-foreground">Route Levels</h3>
                    <p className="text-xs text-muted-foreground">Ordered stops for the selected day</p>
                  </div>
                  <Badge variant="secondary">{visits.length} stops</Badge>
                </div>

                <div className="space-y-3">
                  {visits.map((visit, index) => {
                    const isActive = index === selectedVisitIndex;
                    const isLast = index === visits.length - 1;

                    return (
                      <div key={visit.id} className="space-y-3">
                        <button
                          type="button"
                          onClick={() => setSelectedVisitIndex(index)}
                          className={`w-full flex items-start gap-4 rounded-2xl border p-4 text-left transition-all ${isActive ? "border-primary bg-primary/5 shadow-sm" : "hover:bg-muted/40"}`}
                        >
                          <div className="flex flex-col items-center shrink-0">
                            <div className={`flex h-10 w-10 items-center justify-center rounded-full text-sm font-bold ${isActive ? "bg-primary text-primary-foreground" : "bg-muted text-foreground"}`}>
                              {index + 1}
                            </div>
                              <span className="mt-2 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                              Site {index + 1}
                            </span>
                          </div>

                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-3">
                              <h4 className="truncate font-semibold text-foreground">{visit.projectName}</h4>
                              <Badge variant={isActive ? "default" : "secondary"}>{visit.time}</Badge>
                            </div>
                            <div className="mt-2 flex items-start gap-2 text-sm text-muted-foreground">
                              <MapPin className="mt-0.5 h-4 w-4 shrink-0" />
                              <span>{visit.location}</span>
                            </div>
                          </div>
                        </button>

                        {!isLast && (
                          <div className="flex items-center gap-3 px-4">
                            <div className="w-10 flex justify-center">
                              <div className="h-6 w-px bg-border" />
                            </div>
                            <div className="rounded-full border bg-muted/40 px-3 py-1 text-xs text-muted-foreground">
                              Next stop
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

            </CardContent>
          </Card>

          <div className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Visit details</CardTitle>
                <CardDescription>
                  Stop {selectedVisitIndex + 1} of {visits.length}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <div>
                  <p className="text-sm text-muted-foreground">Project</p>
                  <p className="font-semibold text-foreground">{activeVisit?.projectName}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Location</p>
                  <p className="text-foreground">{activeVisit?.location}</p>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-xl border p-3">
                    <p className="text-xs uppercase tracking-wide text-muted-foreground">Date</p>
                    <p className="mt-1 font-semibold text-foreground">{format(new Date(selectedDate), 'dd MMM')}</p>
                  </div>
                  <div className="rounded-xl border p-3">
                    <p className="text-xs uppercase tracking-wide text-muted-foreground">Time</p>
                    <p className="mt-1 font-semibold text-foreground">{activeVisit?.time}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {mapUrl && (
              <Card>
                <CardHeader>
                  <CardTitle>Open in Google Maps</CardTitle>
                  <CardDescription>
                    {visits.length > 1 ? "Launch the full visit route in Google Maps directions." : "Open the selected stop directly in Google Maps."}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  <Input value={mapUrl} readOnly className="font-mono text-xs" />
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
      ) : (
        <Card className="text-center py-12">
          <MapPin className="h-12 w-12 text-muted-foreground mx-auto mb-4 opacity-50" />
          <h3 className="text-lg font-semibold text-muted-foreground mb-2">No visits booked</h3>
          <p className="text-sm text-muted-foreground mb-6 font-body">
            Book site visits from project pages. Multiple visits same day will show as ordered pins 1-4 on map.
          </p>
          <Button asChild variant="outline">
            <Link to="/projects">Browse Projects</Link>
          </Button>
        </Card>
      )}
    </div>
  );
};

export default SiteVisitsMap;

