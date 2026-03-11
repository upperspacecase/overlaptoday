import { Friend } from "@shared/schema";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { MapPin, Calendar } from "lucide-react";
import { format, parseISO } from "date-fns";

interface FriendCardProps {
  friend: Friend;
  onClick?: () => void;
  hasOverlap?: boolean;
}

export function FriendCard({ friend, onClick, hasOverlap }: FriendCardProps) {
  return (
    <Card 
      className="hover-elevate active-elevate-2 cursor-pointer transition-all rounded-3xl overflow-hidden" 
      onClick={onClick}
      data-testid={`card-friend-${friend.id}`}
    >
      <CardContent className="p-6">
        <div className="flex items-start gap-5">
          {/* Avatar */}
          <div className="relative flex-shrink-0">
            <Avatar className="w-16 h-16 border-2 border-primary/20 ring-2 ring-background">
              <AvatarImage src={friend.avatarUrl || undefined} alt={friend.name} />
              <AvatarFallback className="gradient-primary text-white font-semibold text-xl">
                {friend.name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            {hasOverlap && (
              <div className="absolute -top-1 -right-1 w-5 h-5 bg-primary rounded-full border-2 border-background animate-pulse" />
            )}
          </div>

          {/* Info */}
          <div className="flex-1 min-w-0">
            <h3 className="font-semibold text-xl font-accent leading-tight mb-2" data-testid={`text-name-${friend.id}`}>
              {friend.name}
            </h3>
            
            {friend.currentLocation && (
              <div className="flex items-center gap-2 mt-2 text-base text-muted-foreground">
                <MapPin className="w-4 h-4 flex-shrink-0" />
                <span className="truncate" data-testid={`text-location-${friend.id}`}>
                  {friend.currentLocation}
                </span>
              </div>
            )}

            {friend.nextDestination && friend.nextDestinationDate && (
              <div className="mt-4 pt-4 border-t border-border/50">
                <div className="flex items-center gap-2 text-sm text-muted-foreground mb-2">
                  <Calendar className="w-4 h-4" />
                  <span>Next Trip</span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <p className="text-base font-medium truncate" data-testid={`text-next-destination-${friend.id}`}>
                    {friend.nextDestination}
                  </p>
                  <Badge variant="secondary" className="text-sm flex-shrink-0 px-3 py-1">
                    {format(parseISO(friend.nextDestinationDate), 'MMM d')}
                  </Badge>
                </div>
              </div>
            )}

            {hasOverlap && (
              <Badge className="mt-4 bg-primary/10 text-primary border-primary/20 hover:bg-primary/20 px-3 py-1 text-sm">
                Overlap detected
              </Badge>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
