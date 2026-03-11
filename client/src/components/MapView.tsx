import { useState, useRef, useLayoutEffect } from "react";
import { TravelUpdateWithUser } from "@shared/schema";
import { MapPin, Users, Calendar } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Card, CardContent } from "@/components/ui/card";

interface MapViewProps {
  travelUpdates: TravelUpdateWithUser[];
}

// Helper to check if a travel update is current
function isCurrent(update: TravelUpdateWithUser): boolean {
  const today = new Date().toISOString().split('T')[0];
  return update.startDate <= today && update.endDate >= today;
}

export function MapView({ travelUpdates }: MapViewProps) {
  const [selectedUpdate, setSelectedUpdate] = useState<TravelUpdateWithUser | null>(null);
  const [dimensions, setDimensions] = useState({ width: 0, height: 0 });
  const mapRef = useRef<HTMLDivElement>(null);

  // Track container dimensions
  useLayoutEffect(() => {
    if (!mapRef.current) return;
    
    const updateDimensions = () => {
      if (mapRef.current) {
        const rect = mapRef.current.getBoundingClientRect();
        setDimensions({ width: rect.width, height: rect.height });
      }
    };

    updateDimensions();
    window.addEventListener('resize', updateDimensions);
    
    return () => window.removeEventListener('resize', updateDimensions);
  }, []);

  // Convert lat/lng to screen position (simplified projection)
  const projectToScreen = (lat: number, lng: number, width: number, height: number) => {
    const x = ((lng + 180) / 360) * width;
    const y = ((90 - lat) / 180) * height;
    return { x, y };
  };

  const handleMarkerClick = (update: TravelUpdateWithUser) => {
    setSelectedUpdate(update);
  };

  // Group updates by location for overlap detection
  const updatesByLocation = travelUpdates.reduce((acc, update) => {
    const key = `${update.lat.toFixed(1)},${update.lng.toFixed(1)}`;
    if (!acc[key]) acc[key] = [];
    acc[key].push(update);
    return acc;
  }, {} as Record<string, TravelUpdateWithUser[]>);

  return (
    <div className="relative w-full h-full overflow-hidden bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50 dark:from-blue-950 dark:via-purple-950 dark:to-pink-950" ref={mapRef}>
      {/* World map background pattern */}
      <div className="absolute inset-0 opacity-10 dark:opacity-5" style={{
        backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%239C92AC' fill-opacity='0.4'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
      }} />

      {/* Travel update markers */}
      {dimensions.width > 0 && travelUpdates.map((update) => {
        const pos = projectToScreen(update.lat, update.lng, dimensions.width, dimensions.height);
        
        const locationKey = `${update.lat.toFixed(1)},${update.lng.toFixed(1)}`;
        const updatesAtLocation = updatesByLocation[locationKey] || [];
        const isOverlap = updatesAtLocation.length > 1;
        const isCurrentTrip = isCurrent(update);

        return (
          <div
            key={update.id}
            className="absolute transform -translate-x-1/2 -translate-y-1/2 cursor-pointer group"
            style={{ left: `${pos.x}px`, top: `${pos.y}px` }}
            onClick={() => handleMarkerClick(update)}
            data-testid={`marker-update-${update.id}`}
          >
            {/* Pulse animation for overlaps */}
            {isOverlap && (
              <div className="absolute inset-0 w-16 h-16 -translate-x-1/2 -translate-y-1/2 left-1/2 top-1/2">
                <div className="absolute inset-0 rounded-full bg-primary/20 animate-ping" />
                <div className="absolute inset-2 rounded-full bg-primary/30 animate-ping" style={{ animationDelay: '0.5s' }} />
              </div>
            )}

            {/* Avatar marker */}
            <div className="relative z-10 hover-elevate active-elevate-2 transition-transform hover:scale-110">
              <div className="relative">
                <Avatar className={`w-12 h-12 border-2 ${
                  isOverlap 
                    ? 'border-primary shadow-lg shadow-primary/50' 
                    : isCurrentTrip 
                      ? 'border-green-500 shadow-lg shadow-green-500/30'
                      : 'border-blue-500 shadow-lg shadow-blue-500/20'
                } ring-2 ring-background`}>
                  <AvatarFallback className={`${
                    isCurrentTrip ? 'bg-primary' : 'bg-secondary'
                  } text-primary-foreground font-semibold`}>
                    {update.user.firstName?.[0] || update.user.email?.[0] || "U"}
                  </AvatarFallback>
                </Avatar>
                
                {/* Location pin tail */}
                <div className={`absolute -bottom-2 left-1/2 -translate-x-1/2 w-0 h-0 border-l-4 border-r-4 border-t-8 border-l-transparent border-r-transparent ${
                  isOverlap
                    ? 'border-t-primary/80'
                    : isCurrentTrip
                      ? 'border-t-green-500/80'
                      : 'border-t-blue-500/80'
                }`} />

                {/* Overlap badge */}
                {isOverlap && (
                  <Badge className="absolute -top-1 -right-1 w-5 h-5 p-0 flex items-center justify-center text-xs bg-primary border-white dark:border-gray-800 shadow-lg">
                    {updatesAtLocation.length}
                  </Badge>
                )}
              </div>

              {/* Hover tooltip */}
              <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap">
                <Card className="shadow-xl border-2">
                  <CardContent className="p-3">
                    <p className="font-semibold text-sm">
                      {update.user.firstName && update.user.lastName
                        ? `${update.user.firstName} ${update.user.lastName}`
                        : update.user.email}
                    </p>
                    <p className="text-xs text-muted-foreground flex items-center gap-1 mt-1">
                      <MapPin className="w-3 h-3" />
                      {update.location}
                    </p>
                    <p className="text-xs text-muted-foreground flex items-center gap-1 mt-1">
                      <Calendar className="w-3 h-3" />
                      {new Date(update.startDate).toLocaleDateString()} - {new Date(update.endDate).toLocaleDateString()}
                    </p>
                    {isCurrentTrip && (
                      <div className="text-xs text-green-600 dark:text-green-400 font-medium mt-1">
                        Current trip
                      </div>
                    )}
                    {isOverlap && (
                      <div className="flex items-center gap-1 mt-2 text-xs text-primary">
                        <Users className="w-3 h-3" />
                        {updatesAtLocation.length} people here
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>
            </div>
          </div>
        );
      })}

      {/* Map controls */}
      <div className="absolute bottom-8 left-8 flex flex-col gap-2" data-testid="map-controls">
        <button className="w-10 h-10 rounded-full bg-card border shadow-lg hover-elevate active-elevate-2 flex items-center justify-center text-lg font-semibold" data-testid="button-zoom-in">
          +
        </button>
        <button className="w-10 h-10 rounded-full bg-card border shadow-lg hover-elevate active-elevate-2 flex items-center justify-center text-lg font-semibold" data-testid="button-zoom-out">
          −
        </button>
      </div>
    </div>
  );
}
