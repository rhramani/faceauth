import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { MapPin, Clock, Globe } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';

const LocationHistory: React.FC = () => {
  const { user } = useAuth();

  if (!user?.location) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MapPin className="h-5 w-5" />
            Location History
          </CardTitle>
          <CardDescription>
            Your location tracking history
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-muted-foreground">
            <MapPin className="h-12 w-12 mx-auto mb-4 text-gray-300" />
            <p>No location data available</p>
            <p className="text-sm">Update your location to see history here</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  const { latitude, longitude, city, country, address, lastUpdated } = user.location;
  const lastUpdateDate = new Date(lastUpdated);

  const formatTimeAgo = (date: Date) => {
    const now = new Date();
    const diffInMinutes = Math.floor((now.getTime() - date.getTime()) / (1000 * 60));
    
    if (diffInMinutes < 1) return 'Just now';
    if (diffInMinutes < 60) return `${diffInMinutes} minutes ago`;
    
    const diffInHours = Math.floor(diffInMinutes / 60);
    if (diffInHours < 24) return `${diffInHours} hours ago`;
    
    const diffInDays = Math.floor(diffInHours / 24);
    return `${diffInDays} days ago`;
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <MapPin className="h-5 w-5" />
          Current Location
        </CardTitle>
        <CardDescription>
          Last updated {formatTimeAgo(lastUpdateDate)}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Globe className="h-4 w-4 text-blue-600" />
              <span className="font-medium">Location</span>
            </div>
            <div className="pl-6">
              <p className="text-sm font-medium">{city || 'Unknown City'}, {country || 'Unknown Country'}</p>
              {address && (
                <p className="text-xs text-muted-foreground mt-1">{address}</p>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-green-600" />
              <span className="font-medium">Coordinates</span>
            </div>
            <div className="pl-6">
              <p className="text-sm font-mono">
                {latitude.toFixed(6)}, {longitude.toFixed(6)}
              </p>
              <Badge variant="outline" className="mt-1">
                GPS Location
              </Badge>
            </div>
          </div>
        </div>

        <div className="pt-4 border-t">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Clock className="h-4 w-4" />
            <span>Last updated: {lastUpdateDate.toLocaleString()}</span>
          </div>
        </div>

        <div className="bg-blue-50 p-3 rounded-lg">
          <p className="text-xs text-blue-700">
            <strong>Privacy Note:</strong> Your location data is stored securely and only used for 
            authentication purposes. You can update your location anytime from the location tracker above.
          </p>
        </div>
      </CardContent>
    </Card>
  );
};

export default LocationHistory;
