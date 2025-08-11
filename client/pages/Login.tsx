import React, { useState, useRef, useCallback, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Webcam from 'react-webcam';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Loader2, Camera, CheckCircle, Scan } from 'lucide-react';
import { loadFaceApiModels, detectFaceAndGetDescriptor, captureImageFromVideo } from '@/lib/faceDetection';
import { validateBase64Image } from '@/lib/imageUtils';
import { useAuth } from '@/hooks/useAuth';

const Login: React.FC = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [isCameraReady, setIsCameraReady] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  
  const webcamRef = useRef<Webcam>(null);
  const navigate = useNavigate();
  const { login, updateLocation } = useAuth();

  useEffect(() => {
    loadFaceApiModels().catch(console.error);
  }, []);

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
              reject(new Error('Location permission denied'));
              break;
            case error.POSITION_UNAVAILABLE:
              reject(new Error('Location information is unavailable'));
              break;
            case error.TIMEOUT:
              reject(new Error('Location request timed out'));
              break;
            default:
              reject(new Error('An unknown error occurred while getting location'));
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
    try {
      console.log('Attempting to update location...');
      const position = await getCurrentLocation();
      const { latitude, longitude } = position.coords;

      console.log('Got location:', { latitude, longitude });

      // Get address information
      const addressInfo = await reverseGeocode(latitude, longitude);
      console.log('Address info:', addressInfo);

      // Update location in database
      await updateLocation({
        latitude,
        longitude,
        ...addressInfo
      });

      console.log('Location updated successfully');
    } catch (error) {
      console.error('Failed to update location after login:', error);
      // Don't show error to user as this is optional
    }
  };

  const handleFaceLogin = useCallback(async () => {
    if (!webcamRef.current || !isCameraReady) return;

    setIsLoading(true);
    setIsScanning(true);
    setError(null);
    setSuccess(null);

    try {
      const video = webcamRef.current.video;
      if (!video) throw new Error('No video element found');

      // Capture image with enhanced Base64 conversion
      const imageDataUrl = captureImageFromVideo(video);
      
      // Validate the Base64 image
      const validation = validateBase64Image(imageDataUrl);
      if (!validation.isValid) {
        throw new Error(validation.error || 'Invalid image format');
      }
      
      // Create image element for face detection
      const img = new Image();
      img.crossOrigin = 'anonymous';
      
      await new Promise((resolve, reject) => {
        img.onload = resolve;
        img.onerror = reject;
        img.src = imageDataUrl;
      });

      // Detect face and get descriptor
      const faceResult = await detectFaceAndGetDescriptor(img);
      
      if (!faceResult) {
        throw new Error('No face detected. Please ensure your face is clearly visible and try again.');
      }

      if (faceResult.confidence < 0.5) {
        throw new Error('Face detection confidence too low. Please ensure good lighting and try again.');
      }

      // Use the auth hook to login
      await login(Array.from(faceResult.descriptor));
      
      setSuccess('Login successful! Redirecting...');
      
      // Navigate immediately, location will be updated on the home page
      setTimeout(() => {
        navigate('/home');
      }, 1500);

    } catch (error) {
      setError(error instanceof Error ? error.message : 'Login failed');
    } finally {
      setIsLoading(false);
      setIsScanning(false);
    }
  }, [isCameraReady, navigate, login]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-white to-blue-50 flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl font-bold bg-gradient-to-r from-purple-600 to-blue-600 bg-clip-text text-transparent">
            Face Login
          </CardTitle>
          <CardDescription>
            Look at the camera to sign in securely
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {success && (
            <Alert className="border-green-200 bg-green-50">
              <CheckCircle className="h-4 w-4 text-green-600" />
              <AlertDescription className="text-green-800">{success}</AlertDescription>
            </Alert>
          )}

          <div className="space-y-4">
            <div className="text-center">
              <h3 className="font-semibold mb-2">Position Your Face</h3>
              <p className="text-sm text-muted-foreground mb-4">
                Make sure your face is well-lit and clearly visible
              </p>
            </div>

            <div className={`relative mx-auto w-64 h-48 bg-gray-100 rounded-lg overflow-hidden border-2 transition-colors ${
              isScanning ? 'border-blue-500 animate-pulse' : 'border-gray-200'
            }`}>
              <Webcam
                ref={webcamRef}
                audio={false}
                width={256}
                height={192}
                screenshotFormat="image/jpeg"
                videoConstraints={{
                  width: 256,
                  height: 192,
                  facingMode: "user"
                }}
                onUserMedia={() => setIsCameraReady(true)}
                className="w-full h-full object-cover"
              />
              
              {isScanning && (
                <div className="absolute inset-0 bg-blue-500 bg-opacity-20 flex items-center justify-center">
                  <div className="bg-white rounded-full p-2">
                    <Scan className="h-6 w-6 text-blue-600 animate-spin" />
                  </div>
                </div>
              )}
              
              {!isCameraReady && (
                <div className="absolute inset-0 flex items-center justify-center bg-gray-100">
                  <div className="text-center">
                    <Camera className="h-8 w-8 text-gray-400 mx-auto mb-2" />
                    <p className="text-sm text-gray-500">Loading camera...</p>
                  </div>
                </div>
              )}
            </div>

            <Button 
              onClick={handleFaceLogin} 
              disabled={isLoading || !isCameraReady}
              className="w-full"
              size="lg"
            >
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                  {isScanning ? 'Scanning Face...' : 'Processing...'}
                </>
              ) : (
                <>
                  <Scan className="mr-2 h-5 w-5" />
                  Login with Face
                </>
              )}
            </Button>
          </div>
        </CardContent>

        <CardFooter className="text-center space-y-2">
          <p className="text-sm text-muted-foreground w-full">
            Don't have an account?{' '}
            <Link to="/register" className="text-purple-600 hover:underline font-medium">
              Create one
            </Link>
          </p>
          <p className="text-xs text-muted-foreground w-full">
            Your face data is encrypted and stored securely
          </p>
        </CardFooter>
      </Card>
    </div>
  );
};

export default Login;
