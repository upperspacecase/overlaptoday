import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { MapPin, Plane, Users } from "lucide-react";
import cityBg from "@assets/IMG_0188_1762462359398.jpeg";

export default function Waitlist() {
  const [, setLocation] = useLocation();

  return (
    <div className="relative min-h-screen bg-black text-white overflow-hidden">
      {/* Background Image with Dark Overlay */}
      <div 
        className="absolute inset-0 bg-cover bg-center"
        style={{
          backgroundImage: `url(${cityBg})`,
          filter: "brightness(0.3)",
        }}
      />
      
      {/* Dark gradient overlay */}
      <div className="absolute inset-0 bg-gradient-to-b from-black/50 via-black/70 to-black/90" />

      {/* Header */}
      <header className="relative z-10 flex items-center justify-between px-6 py-6">
        <h1 className="text-2xl font-bold tracking-tight" data-testid="text-app-title">overlap.today</h1>
        
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setLocation("/landing")}
            className="text-white"
            data-testid="button-login"
          >
            Log In
          </Button>
          <Button
            size="sm"
            onClick={() => setLocation("/landing")}
            data-testid="button-signup"
          >
            Sign Up
          </Button>
        </div>
      </header>

      {/* Content */}
      <div className="relative z-10 flex flex-col items-center justify-center min-h-[calc(100vh-100px)] px-6">
        {/* Hero Content */}
        <div className="max-w-3xl text-center space-y-6">
          <h2 className="text-5xl md:text-7xl font-bold leading-tight tracking-tight" data-testid="text-hero-heading">
            See where your
            <br />
            friends are traveling
          </h2>
          
          <p className="text-lg md:text-xl text-gray-400 max-w-2xl mx-auto leading-relaxed" data-testid="text-hero-description">
            Track your friends' adventures on an interactive world map. 
            Discover when you'll be in the same city and never miss a chance to meet up.
          </p>

          {/* CTA Button */}
          <div className="mt-8">
            <Button
              size="lg"
              onClick={() => setLocation("/landing")}
              data-testid="button-share-trips"
            >
              Share trips
            </Button>
          </div>

          {/* Feature Highlights */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mt-16 text-sm">
            <div className="space-y-2">
              <div className="w-10 h-10 rounded-full bg-white/10 backdrop-blur-sm flex items-center justify-center mx-auto">
                <MapPin className="w-5 h-5 text-white" />
              </div>
              <h3 className="font-medium">Interactive Map</h3>
              <p className="text-gray-400">
                See all your friends' locations on a beautiful world map
              </p>
            </div>
            <div className="space-y-2">
              <div className="w-10 h-10 rounded-full bg-white/10 backdrop-blur-sm flex items-center justify-center mx-auto">
                <Plane className="w-5 h-5 text-white" />
              </div>
              <h3 className="font-medium">Travel Plans</h3>
              <p className="text-gray-400">
                Share your upcoming trips with your network
              </p>
            </div>
            <div className="space-y-2">
              <div className="w-10 h-10 rounded-full bg-white/10 backdrop-blur-sm flex items-center justify-center mx-auto">
                <Users className="w-5 h-5 text-white" />
              </div>
              <h3 className="font-medium">Auto-Detect Overlaps</h3>
              <p className="text-gray-400">
                Get notified when you're in the same city
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
