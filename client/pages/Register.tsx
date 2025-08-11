import React, { useState, useRef, useCallback, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Webcam from 'react-webcam';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Loader2, Camera, CheckCircle, User, Mail, Lock } from 'lucide-react';
import { loadFaceApiModels, detectFaceAndGetDescriptor, captureImageFromVideo } from '@/lib/faceDetection';
import { validateBase64Image, compressBase64Image } from '@/lib/imageUtils';
import { useAuth } from '@/hooks/useAuth';

interface FormData {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
}

const Register: React.FC = () => {
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState<FormData>({
    name: '',
    email: '',
    password: '',
    confirmPassword: ''
  });
  const [faceData, setFaceData] = useState<{
    descriptor: number[];
    image: string;
    imageInfo?: {
      width: number;
      height: number;
      size: number;
    };
  } | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [isCameraReady, setIsCameraReady] = useState(false);
  
  const webcamRef = useRef<Webcam>(null);
  const navigate = useNavigate();
  const { register } = useAuth();

  useEffect(() => {
    if (step === 2) {
      loadFaceApiModels().catch(console.error);
    }
  }, [step]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    setError(null);
  };

  const validateStep1 = (): string | null => {
    if (!formData.name.trim()) return 'Name is required';
    if (!formData.email.trim()) return 'Email is required';
    if (!formData.email.includes('@')) return 'Please enter a valid email';
    if (formData.password.length < 6) return 'Password must be at least 6 characters';
    if (formData.password !== formData.confirmPassword) return 'Passwords do not match';
    return null;
  };

  const handleStep1Submit = (e: React.FormEvent) => {
    e.preventDefault();
    const error = validateStep1();
    if (error) {
      setError(error);
      return;
    }
    setError(null);
    setStep(2);
  };

  const capturePhoto = useCallback(async () => {
    if (!webcamRef.current || !isCameraReady) return;

    setIsLoading(true);
    setError(null);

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

      // Compress image if it's too large
      let finalImage = imageDataUrl;
      const sizeInMB = (imageDataUrl.length * 3) / 4 / (1024 * 1024);
      if (sizeInMB > 2) { // Compress if larger than 2MB
        console.log(`Compressing image from ${sizeInMB.toFixed(2)}MB`);
        finalImage = await compressBase64Image(imageDataUrl, 800, 600, 0.7);
      }
      
      // Create image element for face detection
      const img = new Image();
      img.crossOrigin = 'anonymous';
      
      await new Promise((resolve, reject) => {
        img.onload = resolve;
        img.onerror = reject;
        img.src = finalImage;
      });

      // Detect face and get descriptor
      const faceResult = await detectFaceAndGetDescriptor(img);
      
      if (!faceResult) {
        throw new Error('No face detected. Please ensure your face is clearly visible and try again.');
      }

      if (faceResult.confidence < 0.5) {
        throw new Error('Face detection confidence too low. Please ensure good lighting and try again.');
      }

      // Get image information
      const imageInfo = {
        width: img.width,
        height: img.height,
        size: Math.ceil((finalImage.length * 3) / 4)
      };

      setFaceData({
        descriptor: Array.from(faceResult.descriptor),
        image: finalImage,
        imageInfo
      });

      setSuccess(`Face captured successfully! (${imageInfo.width}x${imageInfo.height}, ${(imageInfo.size / 1024).toFixed(1)}KB)`);
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Failed to capture face');
    } finally {
      setIsLoading(false);
    }
  }, [isCameraReady]);

  const handleRegister = async () => {
    if (!faceData) {
      setError('Please capture your face first');
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      // Final validation of the Base64 image before sending
      const validation = validateBase64Image(faceData.image);
      if (!validation.isValid) {
        throw new Error(validation.error || 'Invalid image format');
      }

      console.log('Registering user with Base64 image:', {
        email: formData.email,
        imageSize: faceData.imageInfo?.size || 'unknown',
        imageDimensions: faceData.imageInfo ? `${faceData.imageInfo.width}x${faceData.imageInfo.height}` : 'unknown'
      });

      await register({
        name: formData.name,
        email: formData.email,
        password: formData.password,
        faceDescriptor: faceData.descriptor,
        faceImage: faceData.image
      });

      setSuccess('Registration successful! Redirecting...');
      
      setTimeout(() => {
        navigate('/home');
      }, 1500);
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Registration failed');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
            Create Account
          </CardTitle>
          <CardDescription>
            {step === 1 ? 'Enter your details' : 'Capture your face for secure login'}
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

          {step === 1 && (
            <form onSubmit={handleStep1Submit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name" className="flex items-center gap-2">
                  <User className="h-4 w-4" />
                  Full Name
                </Label>
                <Input
                  id="name"
                  name="name"
                  type="text"
                  value={formData.name}
                  onChange={handleInputChange}
                  placeholder="Enter your full name"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="email" className="flex items-center gap-2">
                  <Mail className="h-4 w-4" />
                  Email
                </Label>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  value={formData.email}
                  onChange={handleInputChange}
                  placeholder="Enter your email"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="password" className="flex items-center gap-2">
                  <Lock className="h-4 w-4" />
                  Password
                </Label>
                <Input
                  id="password"
                  name="password"
                  type="password"
                  value={formData.password}
                  onChange={handleInputChange}
                  placeholder="Create a password"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="confirmPassword" className="flex items-center gap-2">
                  <Lock className="h-4 w-4" />
                  Confirm Password
                </Label>
                <Input
                  id="confirmPassword"
                  name="confirmPassword"
                  type="password"
                  value={formData.confirmPassword}
                  onChange={handleInputChange}
                  placeholder="Confirm your password"
                  required
                />
              </div>

              <Button type="submit" className="w-full">
                Next: Capture Face
              </Button>
            </form>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <div className="text-center">
                <h3 className="font-semibold mb-2">Face Capture</h3>
                <p className="text-sm text-muted-foreground mb-4">
                  Position your face in the camera and click capture when ready
                </p>
              </div>

              <div className="relative mx-auto w-64 h-48 bg-gray-100 rounded-lg overflow-hidden">
                {!faceData ? (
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
                ) : (
                  <img 
                    src={faceData.image} 
                    alt="Captured face" 
                    className="w-full h-full object-cover"
                  />
                )}
              </div>

              <div className="flex gap-2">
                <Button 
                  onClick={() => setStep(1)} 
                  variant="outline" 
                  className="flex-1"
                >
                  Back
                </Button>
                
                {!faceData ? (
                  <Button 
                    onClick={capturePhoto} 
                    disabled={isLoading || !isCameraReady}
                    className="flex-1"
                  >
                    {isLoading ? (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                      <Camera className="mr-2 h-4 w-4" />
                    )}
                    Capture
                  </Button>
                ) : (
                  <Button 
                    onClick={() => setFaceData(null)} 
                    variant="outline"
                    className="flex-1"
                  >
                    Retake
                  </Button>
                )}
              </div>

              {faceData && (
                <Button 
                  onClick={handleRegister} 
                  disabled={isLoading}
                  className="w-full"
                >
                  {isLoading ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : null}
                  Complete Registration
                </Button>
              )}
            </div>
          )}
        </CardContent>

        <CardFooter className="text-center">
          <p className="text-sm text-muted-foreground w-full">
            Already have an account?{' '}
            <Link to="/login" className="text-blue-600 hover:underline font-medium">
              Sign in
            </Link>
          </p>
        </CardFooter>
      </Card>
    </div>
  );
};

export default Register;
