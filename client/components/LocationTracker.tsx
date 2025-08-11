import React, { useEffect, useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { MapPin, Loader2, CheckCircle, AlertTriangle } from 'lucide-react';

const LocationTracker: React.FC = () => {
  const { user, updateLocation } = useAuth();
  const [isTracking, setIsTracking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const getCurrentLocation = async (): Promise<GeolocationPosition> => {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error('Geolocation is not supported by this browser'));
        return;
      }

      navigator.geolocation.getCurrentPosition(
        (position) => resolve(position),
        (error) => {
          switch (error.code) {
            case error.PERMISSION_DENIED:
              reject(new Error('Location permission denied. Please enable location access.'));
              break;
            case error.POSITION_UNAVAILABLE:
              reject(new Error('Location information is unavailable.'));
              break;
            case error.TIMEOUT:
              reject(new Error('Location request timed out.'));
              break;
            default:
              reject(new Error('An unknown error occurred while getting location.'));
          }
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 300000 // 5 minutes
        }
      );
    });
  };

  const reverseGeocode = async (latitude: number, longitude: number) => {
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&zoom=10`
      );
      const data = await response.json();
      
      return {
        address: data.display_name,
        city: data.address?.city || data.address?.town || data.address?.village,
        country: data.address?.country
      };
    } catch (error) {
      console.error('Reverse geocoding failed:', error);
      return {};
    }
  };

  const updateUserLocation = async () => {
    setIsTracking(true);
    setError(null);
    setSuccess(null);

    try {
      const position = await getCurrentLocation();
      const { latitude, longitude } = position.coords;

      // Get address information
      const addressInfo = await reverseGeocode(latitude, longitude);

      // Update location in database
      await updateLocation({
        latitude,
        longitude,
        ...addressInfo
      });

      setSuccess('Location updated successfully!');
      
      // Clear success message after 3 seconds
      setTimeout(() => setSuccess(null), 3000);
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Failed to update location');
    } finally {
      setIsTracking(false);
    }
  };

  const formatLocation = () => {
    if (!user?.location) return 'No location data';
    
    const { latitude, longitude, city, country, lastUpdated } = user.location;
    const date = new Date(lastUpdated).toLocaleString();
    
    return `${city || 'Unknown city'}, ${country || 'Unknown country'} (${latitude.toFixed(4)}, ${longitude.toFixed(4)}) - Updated: ${date}`;
  };

  return (
    <div className="space-y-4">
      {error && (
        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {success && (
        <Alert className="border-green-200 bg-green-50">
          <CheckCircle className="h-4 w-4 text-green-600" />
          <AlertDescription className="text-green-800">{success}</AlertDescription>
        </Alert>
      )}

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <MapPin className="h-5 w-5 text-blue-600" />
          <span className="font-medium">Current Location</span>
        </div>
        <Button
          onClick={updateUserLocation}
          disabled={isTracking}
          size="sm"
          variant="outline"
        >
          {isTracking ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Updating...
            </>
          ) : (
            <>
              <MapPin className="mr-2 h-4 w-4" />
              Update Location
            </>
          )}
        </Button>
      </div>

      <div className="p-3 bg-gray-50 rounded-lg">
        <p className="text-sm text-gray-700">{formatLocation()}</p>
      </div>

      <div className="text-xs text-gray-500">
        Location is used to enhance your security and provide location-based features. 
        You can update it anytime by clicking the button above.
      </div>
    </div>
  );
};

export default LocationTracker;
