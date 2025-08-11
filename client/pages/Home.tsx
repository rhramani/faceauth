import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Loader2, LogOut, User, Mail, MapPin, Calendar, Settings } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import LocationTracker from '@/components/LocationTracker';
import LocationHistory from '@/components/LocationHistory';

const Home: React.FC = () => {
  const { user, isLoading, logout, updateLocation } = useAuth();
  const navigate = useNavigate();

  // Auto-update location when user first visits home page
  useEffect(() => {
    const updateLocationOnVisit = async () => {
      if (user && !user.location) {
        try {
          console.log('Auto-updating location on home page visit...');
          
          // Get current location
          const position = await new Promise<GeolocationPosition>((resolve, reject) => {
            if (!navigator.geolocation) {
              reject(new Error('Geolocation not supported'));
              return;
            }

            navigator.geolocation.getCurrentPosition(
              resolve,
              reject,
              {
                enableHighAccuracy: true,
                timeout: 10000,
                maximumAge: 300000
              }
            );
          });

          const { latitude, longitude } = position.coords;

          // Reverse geocode
          const response = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&zoom=10`
          );
          const data = await response.json();
          
          const addressInfo = {
            address: data.display_name,
            city: data.address?.city || data.address?.town || data.address?.village,
            country: data.address?.country
          };

          // Update location
          await updateLocation({
            latitude,
            longitude,
            ...addressInfo
          });

          console.log('Location auto-updated successfully');
        } catch (error) {
          console.error('Failed to auto-update location:', error);
          // Don't show error to user as this is optional
        }
      }
    };

    updateLocationOnVisit();
  }, [user, updateLocation]);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4" />
          <p>Loading...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 flex items-center justify-center">
        <div className="text-center">
          <p>No user data found. Please log in again.</p>
          <Button onClick={() => navigate('/login')} className="mt-4">
            Go to Login
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 p-4">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
            Welcome, {user.name}!
          </h1>
          <div className="flex gap-2">
            <Button
              onClick={() => navigate('/profile')}
              variant="outline"
              className="flex items-center gap-2"
            >
              <Settings className="h-4 w-4" />
              Profile
            </Button>
            <Button
              onClick={handleLogout}
              variant="outline"
              className="flex items-center gap-2"
            >
              <LogOut className="h-4 w-4" />
              Logout
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* User Profile Card */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <User className="h-5 w-5" />
                Profile Information
              </CardTitle>
              <CardDescription>
                Your account details and information
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-3">
                <Mail className="h-4 w-4 text-gray-500" />
                <div>
                  <p className="text-sm font-medium">Email</p>
                  <p className="text-sm text-gray-600">{user.email}</p>
                </div>
              </div>
              
              <div className="flex items-center gap-3">
                <Calendar className="h-4 w-4 text-gray-500" />
                <div>
                  <p className="text-sm font-medium">Member Since</p>
                  <p className="text-sm text-gray-600">
                    {user.createdAt ? new Date(user.createdAt).toLocaleDateString() : 'Unknown'}
                  </p>
                </div>
              </div>

              {user.location && (
                <div className="flex items-center gap-3">
                  <MapPin className="h-4 w-4 text-gray-500" />
                  <div>
                    <p className="text-sm font-medium">Last Known Location</p>
                    <p className="text-sm text-gray-600">
                      {user.location.city && user.location.country 
                        ? `${user.location.city}, ${user.location.country}`
                        : 'Location available'
                      }
                    </p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Location Management */}
          <div className="space-y-6">
            <LocationTracker />
            <LocationHistory />
          </div>
        </div>
      </div>
    </div>
  );
};

export default Home;
