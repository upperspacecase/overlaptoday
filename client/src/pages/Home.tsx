import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { FriendWithUser, TravelUpdateWithUser } from "@shared/schema";
import { TravelUpdateForm } from "@/components/TravelUpdateForm";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { 
  Plus, 
  Users, 
  MapPin, 
  LogOut, 
  UserPlus,
  Mail,
  Calendar,
  Check,
  X,
  ChevronRight,
  Settings as SettingsIcon,
  Pencil,
  Trash2,
} from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { isUnauthorizedError } from "@/lib/authUtils";
import { Link } from "wouter";
import cityBg from "@assets/IMG_0188_1762462359398.jpeg";

type FilterType = "all" | "overlapping";

// Helper to check if a travel update is current
function isCurrent(update: TravelUpdateWithUser): boolean {
  const today = new Date().toISOString().split('T')[0];
  return update.startDate <= today && update.endDate >= today;
}

export default function Home() {
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isAddFriendOpen, setIsAddFriendOpen] = useState(false);
  const [editingTrip, setEditingTrip] = useState<TravelUpdateWithUser | null>(null);
  const [filter, setFilter] = useState<FilterType>("all");
  const [friendEmail, setFriendEmail] = useState("");
  const { toast } = useToast();
  const { user, isLoading: authLoading} = useAuth();

  // Redirect to landing if not authenticated
  useEffect(() => {
    if (!authLoading && !user) {
      window.location.href = "/landing";
    }
  }, [user, authLoading]);

  const { data: friends = [], isLoading: friendsLoading } = useQuery<FriendWithUser[]>({
    queryKey: ["/api/friends"],
    retry: false,
  });

  const { data: friendRequests = [], isLoading: requestsLoading } = useQuery<FriendWithUser[]>({
    queryKey: ["/api/friend-requests"],
    retry: false,
  });

  const { data: travelUpdates = [], isLoading: updatesLoading } = useQuery<TravelUpdateWithUser[]>({
    queryKey: ["/api/travel-updates"],
    retry: false,
  });

  const addFriendMutation = useMutation({
    mutationFn: async (email: string) => {
      return await apiRequest("POST", "/api/friends", { email });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/friends"] });
      setFriendEmail("");
      setIsAddFriendOpen(false);
      toast({
        title: "Friend request sent!",
        description: "Your friend will need to accept your request.",
      });
    },
    onError: (error) => {
      if (isUnauthorizedError(error as Error)) {
        window.location.href = "/landing";
        return;
      }
      toast({
        title: "Error",
        description: "Failed to send friend request. User may not exist or is already your friend.",
        variant: "destructive",
      });
    },
  });

  const acceptFriendMutation = useMutation({
    mutationFn: async (friendshipId: string) => {
      return await apiRequest("POST", `/api/friend-requests/${friendshipId}/accept`, {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/friends"] });
      queryClient.invalidateQueries({ queryKey: ["/api/friend-requests"] });
      queryClient.invalidateQueries({ queryKey: ["/api/travel-updates"] });
      toast({
        title: "Friend request accepted!",
        description: "You are now friends.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to accept friend request.",
        variant: "destructive",
      });
    },
  });

  const rejectFriendMutation = useMutation({
    mutationFn: async (friendshipId: string) => {
      return await apiRequest("POST", `/api/friend-requests/${friendshipId}/reject`, {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/friend-requests"] });
      toast({
        title: "Friend request rejected",
      });
    },
  });

  const addUpdateMutation = useMutation({
    mutationFn: async (data: any) => {
      return await apiRequest("POST", "/api/travel-updates", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/travel-updates"] });
      setIsFormOpen(false);
      toast({
        title: "Travel update added!",
        description: "Your travel plans have been shared with friends.",
      });
    },
    onError: (error) => {
      if (isUnauthorizedError(error as Error)) {
        window.location.href = "/landing";
        return;
      }
      toast({
        title: "Error",
        description: "Failed to add travel update. Please try again.",
        variant: "destructive",
      });
    },
  });

  const updateTripMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: any }) => {
      return await apiRequest("PATCH", `/api/travel-updates/${id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/travel-updates"] });
      setEditingTrip(null);
      toast({
        title: "Trip updated!",
        description: "Your trip has been updated successfully.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update trip. Please try again.",
        variant: "destructive",
      });
    },
  });

  const deleteTripMutation = useMutation({
    mutationFn: async (id: string) => {
      return await apiRequest("DELETE", `/api/travel-updates/${id}`, {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/travel-updates"] });
      toast({
        title: "Trip deleted",
        description: "Your trip has been deleted successfully.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to delete trip. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Calculate distance between two points using Haversine formula (in km)
  const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number): number => {
    const R = 6371; // Earth's radius in kilometers
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = 
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  };

  // Detect overlaps - check if any friends are in the same location at the same time
  const detectOverlaps = () => {
    const userIdsWithOverlaps = new Set<string>();
    const OVERLAP_DISTANCE_KM = 50; // Consider within 50km as same location
    
    travelUpdates.forEach((update1) => {
      travelUpdates.forEach((update2) => {
        if (update1.id !== update2.id && update1.userId !== update2.userId) {
          // Check if close enough geographically (within 50km)
          const distance = calculateDistance(
            update1.lat, 
            update1.lng, 
            update2.lat, 
            update2.lng
          );
          
          // Check if dates overlap
          const dates1Start = new Date(update1.startDate);
          const dates1End = new Date(update1.endDate);
          const dates2Start = new Date(update2.startDate);
          const dates2End = new Date(update2.endDate);
          
          const datesOverlap = dates1Start <= dates2End && dates2Start <= dates1End;
          
          if (distance <= OVERLAP_DISTANCE_KM && datesOverlap) {
            userIdsWithOverlaps.add(update1.userId);
            userIdsWithOverlaps.add(update2.userId);
          }
        }
      });
    });
    
    return userIdsWithOverlaps;
  };

  const overlappingUserIds = detectOverlaps();

  // Get current travel updates (friends who are traveling now)
  const currentTravelUpdates = travelUpdates.filter(isCurrent);
  const currentlyTravelingUserIds = new Set(currentTravelUpdates.map(u => u.userId));

  // Filter friends
  const filteredFriends = friends.filter((friend) => {
    if (filter === "all") return true;
    if (filter === "overlapping") return overlappingUserIds.has(friend.user.id);
    return true;
  });

  const isLoading = friendsLoading || updatesLoading;

  // Group travel updates by user with filtering
  const userTravelGroups = () => {
    const groups: Array<{ user: any; updates: TravelUpdateWithUser[]; hasOverlap: boolean }> = [];
    
    // Always add current user's trips first (regardless of filter)
    if (user) {
      const myUpdates = travelUpdates.filter(u => u.userId === user.id).sort((a, b) => {
        const startCompare = new Date(a.startDate).getTime() - new Date(b.startDate).getTime();
        if (startCompare !== 0) return startCompare;
        const endCompare = new Date(a.endDate).getTime() - new Date(b.endDate).getTime();
        if (endCompare !== 0) return endCompare;
        const aCreated = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const bCreated = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        return aCreated - bCreated;
      });
      const shouldShowMyTrips = filter === "all" || 
                                (filter === "overlapping" && overlappingUserIds.has(user.id));
      
      if (shouldShowMyTrips || myUpdates.length > 0) {
        groups.push({
          user: user,
          updates: myUpdates,
          hasOverlap: overlappingUserIds.has(user.id),
        });
      }
    }
    
    // Add filtered friends' trips
    filteredFriends.forEach(friend => {
      const friendUpdates = travelUpdates.filter(u => u.user.id === friend.user.id).sort((a, b) => {
        const startCompare = new Date(a.startDate).getTime() - new Date(b.startDate).getTime();
        if (startCompare !== 0) return startCompare;
        const endCompare = new Date(a.endDate).getTime() - new Date(b.endDate).getTime();
        if (endCompare !== 0) return endCompare;
        const aCreated = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const bCreated = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        return aCreated - bCreated;
      });
      groups.push({
        user: friend.user,
        updates: friendUpdates,
        hasOverlap: overlappingUserIds.has(friend.user.id),
      });
    });
    
    return groups;
  };

  // Expandable friend card component
  function UserTravelCard({ 
    user: travelUser, 
    updates, 
    hasOverlap,
    isCurrentUser = false 
  }: { 
    user: any; 
    updates: TravelUpdateWithUser[]; 
    hasOverlap: boolean;
    isCurrentUser?: boolean;
  }) {
    const [isOpen, setIsOpen] = useState(isCurrentUser || hasOverlap);
    const currentUpdates = updates.filter(isCurrent);
    const futureUpdates = updates.filter(u => new Date(u.startDate) > new Date());

    return (
      <Collapsible open={isOpen} onOpenChange={setIsOpen}>
        <Card className={`bg-white/5 border-white/10 ${hasOverlap ? "border-primary" : ""}`}>
          <CollapsibleTrigger className="w-full" data-testid={`button-expand-${travelUser.id}`}>
            <CardHeader className="pb-3">
              <div className="flex items-center gap-3">
                <Avatar className="w-12 h-12">
                  <AvatarFallback className="bg-primary text-primary-foreground font-semibold">
                    {travelUser.firstName?.[0] || travelUser.email?.[0] || "U"}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0 text-left">
                  <CardTitle className="text-base text-white flex items-center gap-2">
                    {isCurrentUser ? (
                      <>
                        Your Trips
                        {travelUser.homeLocation && (
                          <span className="text-xs text-muted-foreground font-normal">({travelUser.homeLocation})</span>
                        )}
                      </>
                    ) : (
                      <>
                        {travelUser.firstName && travelUser.lastName
                          ? `${travelUser.firstName} ${travelUser.lastName}`
                          : travelUser.email}
                        {travelUser.homeLocation && (
                          <span className="text-xs text-muted-foreground font-normal">({travelUser.homeLocation})</span>
                        )}
                      </>
                    )}
                    {hasOverlap && (
                      <span className="text-xs text-primary font-medium">• Overlap</span>
                    )}
                  </CardTitle>
                  <p className="text-xs text-gray-400">
                    {updates.length === 0 ? "No trips" : `${updates.length} trip${updates.length !== 1 ? 's' : ''}`}
                  </p>
                </div>
                <ChevronRight className={`w-5 h-5 text-gray-400 transition-transform ${isOpen ? "rotate-90" : ""}`} />
              </div>
            </CardHeader>
          </CollapsibleTrigger>
          <CollapsibleContent>
            <CardContent className="space-y-3 pt-0">
              {currentUpdates.map((update) => (
                <div key={update.id} className="flex items-start gap-2 text-sm p-3 rounded-md bg-white/5" data-testid={`trip-${update.id}`}>
                  <MapPin className="w-4 h-4 mt-0.5 text-primary flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-white">{update.location}</p>
                    <p className="text-xs text-gray-400">
                      {new Date(update.startDate).toLocaleDateString('en-GB')} - {new Date(update.endDate).toLocaleDateString('en-GB')}
                    </p>
                    <p className="text-xs text-green-400 font-medium mt-1">Current location</p>
                    {update.notes && (
                      <p className="text-xs text-gray-400 mt-1">{update.notes}</p>
                    )}
                  </div>
                  {isCurrentUser && (
                    <div className="flex gap-1">
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => setEditingTrip(update)}
                        data-testid={`button-edit-${update.id}`}
                      >
                        <Pencil className="w-3 h-3" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => deleteTripMutation.mutate(update.id)}
                        data-testid={`button-delete-${update.id}`}
                      >
                        <Trash2 className="w-3 h-3" />
                      </Button>
                    </div>
                  )}
                </div>
              ))}
              {futureUpdates.map((update) => (
                <div key={update.id} className="flex items-start gap-2 text-sm p-3 rounded-md bg-white/5" data-testid={`trip-${update.id}`}>
                  <Calendar className="w-4 h-4 mt-0.5 text-gray-400 flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-white">{update.location}</p>
                    <p className="text-xs text-gray-400">
                      {new Date(update.startDate).toLocaleDateString('en-GB')} - {new Date(update.endDate).toLocaleDateString('en-GB')}
                    </p>
                    {update.notes && (
                      <p className="text-xs text-gray-400 mt-1">{update.notes}</p>
                    )}
                  </div>
                  {isCurrentUser && (
                    <div className="flex gap-1">
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => setEditingTrip(update)}
                        data-testid={`button-edit-${update.id}`}
                      >
                        <Pencil className="w-3 h-3" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => deleteTripMutation.mutate(update.id)}
                        data-testid={`button-delete-${update.id}`}
                      >
                        <Trash2 className="w-3 h-3" />
                      </Button>
                    </div>
                  )}
                </div>
              ))}
              {updates.length === 0 && (
                <p className="text-sm text-gray-400 text-center py-2">No travel plans yet</p>
              )}
            </CardContent>
          </CollapsibleContent>
        </Card>
      </Collapsible>
    );
  }

  return (
    <div className="relative min-h-screen bg-black text-white overflow-hidden">
      {/* Background Image with Dark Overlay */}
      <div 
        className="fixed inset-0 bg-cover bg-center z-0"
        style={{
          backgroundImage: `url(${cityBg})`,
          filter: "brightness(0.3)",
        }}
      />
      
      {/* Dark gradient overlay */}
      <div className="fixed inset-0 bg-gradient-to-b from-black/50 via-black/70 to-black/90 z-0" />

      {/* Content */}
      <div className="relative z-10 flex flex-col min-h-screen">
        {/* Header */}
        <header className="p-6 border-b border-white/10 backdrop-blur-sm bg-black/30">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
            <div className="flex-1 min-w-[200px]">
              <h1 className="text-2xl md:text-3xl font-bold mb-1" data-testid="text-app-title">
                overlap.today
              </h1>
              <p className="text-sm text-gray-400">
                See where your friends are
              </p>
            </div>
            
            {/* Action Buttons */}
            <div className="flex flex-wrap items-center gap-2">
              <Button 
                onClick={() => setIsFormOpen(true)}
                size="sm"
                data-testid="button-add-update"
              >
                <Plus className="w-4 h-4 mr-2" />
                Add Travel Update
              </Button>
              <Button 
                onClick={() => setIsAddFriendOpen(true)}
                variant="outline"
                size="sm"
                className="border-white/20"
                data-testid="button-add-friend"
              >
                <UserPlus className="w-4 h-4 mr-2" />
                Add Friend
              </Button>
              
              {user && (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon" data-testid="button-user-menu" aria-label="Open user menu">
                      <Avatar className="w-9 h-9">
                        <AvatarFallback className="bg-primary text-primary-foreground font-semibold">
                          {user.firstName?.[0] || user.email?.[0] || "U"}
                        </AvatarFallback>
                      </Avatar>
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-56">
                    <DropdownMenuLabel>
                      <div className="flex flex-col space-y-1">
                        <p className="text-sm font-medium">
                          {user.firstName && user.lastName 
                            ? `${user.firstName} ${user.lastName}` 
                            : user.email || "User"}
                        </p>
                        {user.email && (
                          <p className="text-xs text-muted-foreground">{user.email}</p>
                        )}
                      </div>
                    </DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem asChild>
                      <Link href="/settings">
                        <a className="flex items-center cursor-pointer" data-testid="button-settings">
                          <SettingsIcon className="w-4 h-4 mr-2" />
                          Settings
                        </a>
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <a href="/api/logout" data-testid="button-logout">
                        <LogOut className="w-4 h-4 mr-2" />
                        Log out
                      </a>
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              )}
            </div>
          </div>

          {/* Stats */}
          <div className="flex flex-wrap items-center gap-4 mb-6">
            <div className="flex items-center gap-2 text-sm text-gray-400">
              <Users className="w-4 h-4" />
              <span>{friends.length} friends</span>
            </div>
            <div className="flex items-center gap-2 text-sm text-gray-400">
              <MapPin className="w-4 h-4" />
              <span>{currentlyTravelingUserIds.size} traveling</span>
            </div>
            {friendRequests.length > 0 && (
              <div className="flex items-center gap-2 text-sm text-primary font-medium">
                <Mail className="w-4 h-4" />
                <span>{friendRequests.length} pending requests</span>
              </div>
            )}
          </div>

          {/* Filters */}
          <div className="flex flex-wrap gap-3" data-testid="filter-chips">
            <Button
              variant={filter === "all" ? "default" : "outline"}
              onClick={() => setFilter("all")}
              size="sm"
              className={filter === "all" ? "" : "border-white/20"}
              data-testid="filter-all"
            >
              All Friends
            </Button>
            <Button
              variant={filter === "overlapping" ? "default" : "outline"}
              onClick={() => setFilter("overlapping")}
              size="sm"
              className={filter === "overlapping" ? "" : "border-white/20"}
              data-testid="filter-overlapping"
            >
              Overlapping
            </Button>
          </div>
        </header>

        {/* Main Content - Full Width List */}
        <div className="flex-1 overflow-hidden">
          <div className="max-w-4xl mx-auto">
            <ScrollArea className="h-full">
              <div className="p-6 space-y-4">
                {/* Friend Requests */}
                {friendRequests.length > 0 && (
                  <div className="mb-6">
                    <h3 className="text-sm font-medium mb-3 text-white">Friend Requests</h3>
                    <div className="space-y-2">
                      {friendRequests.map((request) => (
                        <Card key={request.friendshipId} className="bg-white/5 border-white/10">
                          <CardContent className="p-3">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-2">
                                <Avatar className="w-8 h-8">
                                  <AvatarFallback className="bg-primary text-primary-foreground text-xs">
                                    {request.user.firstName?.[0] || request.user.email?.[0]}
                                  </AvatarFallback>
                                </Avatar>
                                <div>
                                  <p className="text-sm font-medium text-white">
                                    {request.user.firstName && request.user.lastName
                                      ? `${request.user.firstName} ${request.user.lastName}`
                                      : request.user.email}
                                  </p>
                                </div>
                              </div>
                              <div className="flex gap-1">
                                <Button
                                  size="icon"
                                  variant="ghost"
                                  onClick={() => acceptFriendMutation.mutate(request.friendshipId)}
                                  data-testid={`button-accept-${request.friendshipId}`}
                                >
                                  <Check className="w-4 h-4 text-green-400" />
                                </Button>
                                <Button
                                  size="icon"
                                  variant="ghost"
                                  onClick={() => rejectFriendMutation.mutate(request.friendshipId)}
                                  data-testid={`button-reject-${request.friendshipId}`}
                                >
                                  <X className="w-4 h-4 text-red-400" />
                                </Button>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  </div>
                )}

                {/* Loading State */}
                {isLoading && (
                  <p className="text-center text-gray-400 py-8">Loading...</p>
                )}
                
                {/* Empty State */}
                {!isLoading && travelUpdates.length === 0 && friends.length === 0 && (
                  <div className="text-center py-12">
                    <p className="text-gray-400 mb-4">No trips yet!</p>
                    <p className="text-sm text-gray-500">Add your first trip or invite friends to get started.</p>
                  </div>
                )}

                {/* Travel Groups */}
                {!isLoading && userTravelGroups().map((group, index) => (
                  <UserTravelCard 
                    key={group.user?.id || index} 
                    user={group.user} 
                    updates={group.updates}
                    hasOverlap={group.hasOverlap}
                    isCurrentUser={group.user?.id === user?.id}
                  />
                ))}
              </div>
            </ScrollArea>
          </div>
        </div>
      </div>

      {/* Add Friend Dialog */}
      <Sheet open={isAddFriendOpen} onOpenChange={setIsAddFriendOpen}>
        <SheetContent side="bottom" className="h-auto">
          <SheetHeader>
            <SheetTitle>Add Friend</SheetTitle>
          </SheetHeader>
          <div className="mt-6 space-y-4">
            <div>
              <label className="text-sm font-medium mb-2 block">Friend's Email</label>
              <Input
                type="email"
                placeholder="friend@example.com"
                value={friendEmail}
                onChange={(e) => setFriendEmail(e.target.value)}
                data-testid="input-friend-email"
              />
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                onClick={() => setIsAddFriendOpen(false)}
                className="flex-1"
              >
                Cancel
              </Button>
              <Button
                onClick={() => addFriendMutation.mutate(friendEmail)}
                disabled={!friendEmail || addFriendMutation.isPending}
                className="flex-1"
                data-testid="button-send-request"
              >
                {addFriendMutation.isPending ? "Sending..." : "Send Request"}
              </Button>
            </div>
          </div>
        </SheetContent>
      </Sheet>

      <TravelUpdateForm
        open={isFormOpen || editingTrip !== null}
        onOpenChange={(open) => {
          if (!open) {
            setIsFormOpen(false);
            setEditingTrip(null);
          }
        }}
        onSubmit={(data) => {
          if (editingTrip) {
            const cleanData = {
              location: data.location,
              lat: data.lat,
              lng: data.lng,
              startDate: data.startDate,
              endDate: data.endDate,
              notes: data.notes,
            };
            updateTripMutation.mutate({ id: editingTrip.id, data: cleanData });
          } else {
            addUpdateMutation.mutate(data);
          }
        }}
        isLoading={addUpdateMutation.isPending || updateTripMutation.isPending}
        defaultValues={editingTrip ? {
          location: editingTrip.location,
          lat: editingTrip.lat,
          lng: editingTrip.lng,
          startDate: editingTrip.startDate,
          endDate: editingTrip.endDate,
          notes: editingTrip.notes || "",
        } : undefined}
      />
    </div>
  );
}
