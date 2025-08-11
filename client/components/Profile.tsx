import React, { useState, useRef, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Loader2, Camera, CheckCircle, User, Mail, Lock, Eye, EyeOff } from 'lucide-react';
import Webcam from 'react-webcam';
import { loadFaceApiModels, detectFaceAndGetDescriptor, captureImageFromVideo } from '@/lib/faceDetection';
import { validateBase64Image, compressBase64Image } from '@/lib/imageUtils';
import { useAuth } from '@/hooks/useAuth';

interface ProfileFormData {
  name: string;
  email: string;
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

const Profile: React.FC = () => {
  const { user, updateUser } = useAuth();
  const [activeTab, setActiveTab] = useState('profile');
  const [formData, setFormData] = useState<ProfileFormData>({
    name: user?.name || '',
    email: user?.email || '',
    currentPassword: '',
    newPassword: '',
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
  const [showPasswords, setShowPasswords] = useState({
    current: false,
    new: false,
    confirm: false
  });
  
  const webcamRef = useRef<Webcam>(null);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    setError(null);
  };

  const togglePasswordVisibility = (field: 'current' | 'new' | 'confirm') => {
    setShowPasswords(prev => ({ ...prev, [field]: !prev[field] }));
  };

  const validateProfileForm = (): string | null => {
    if (!formData.name.trim()) return 'Name is required';
    if (!formData.email.trim()) return 'Email is required';
    if (!formData.email.includes('@')) return 'Please enter a valid email';
    return null;
  };

  const validatePasswordForm = (): string | null => {
    if (!formData.currentPassword) return 'Current password is required';
    if (formData.newPassword && formData.newPassword.length < 6) {
      return 'New password must be at least 6 characters';
    }
    if (formData.newPassword && formData.newPassword !== formData.confirmPassword) {
      return 'New passwords do not match';
    }
    return null;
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
      if (sizeInMB > 2) {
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

  const handleProfileUpdate = async () => {
    const error = validateProfileForm();
    if (error) {
      setError(error);
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const updateData: any = {};
      
      if (formData.name !== user?.name) {
        updateData.name = formData.name;
      }
      
      if (formData.email !== user?.email) {
        updateData.email = formData.email;
      }

      if (Object.keys(updateData).length === 0) {
        setError('No changes to update');
        return;
      }

      await updateUser(updateData);
      setSuccess('Profile updated successfully!');
      
      // Clear form
      setFormData(prev => ({
        ...prev,
        name: user?.name || '',
        email: user?.email || ''
      }));
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Failed to update profile');
    } finally {
      setIsLoading(false);
    }
  };

  const handlePasswordUpdate = async () => {
    const error = validatePasswordForm();
    if (error) {
      setError(error);
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      await updateUser({ password: formData.newPassword });
      setSuccess('Password updated successfully!');
      
      // Clear password fields
      setFormData(prev => ({
        ...prev,
        currentPassword: '',
        newPassword: '',
        confirmPassword: ''
      }));
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Failed to update password');
    } finally {
      setIsLoading(false);
    }
  };

  const handleFaceUpdate = async () => {
    if (!faceData) {
      setError('Please capture your face first');
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      await updateUser({
        faceDescriptor: faceData.descriptor,
        faceImage: faceData.image
      });

      setSuccess('Face data updated successfully!');
      setFaceData(null);
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Failed to update face data');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 p-4">
      <div className="max-w-4xl mx-auto">
        <Card>
          <CardHeader>
            <CardTitle className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
              Profile Settings
            </CardTitle>
            <CardDescription>
              Update your profile information, password, or face data
            </CardDescription>
          </CardHeader>

          <CardContent>
            {error && (
              <Alert variant="destructive" className="mb-4">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            {success && (
              <Alert className="border-green-200 bg-green-50 mb-4">
                <CheckCircle className="h-4 w-4 text-green-600" />
                <AlertDescription className="text-green-800">{success}</AlertDescription>
              </Alert>
            )}

            <Tabs value={activeTab} onValueChange={setActiveTab}>
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="profile">Profile Info</TabsTrigger>
                <TabsTrigger value="password">Password</TabsTrigger>
                <TabsTrigger value="face">Face Data</TabsTrigger>
              </TabsList>

              <TabsContent value="profile" className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="name" className="flex items-center gap-2">
                      <User className="h-4 w-4" />
                      Name
                    </Label>
                    <Input
                      id="name"
                      name="name"
                      type="text"
                      value={formData.name}
                      onChange={handleInputChange}
                      placeholder="Enter your name"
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
                    />
                  </div>
                </div>

                <Button 
                  onClick={handleProfileUpdate} 
                  disabled={isLoading}
                  className="w-full"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Updating...
                    </>
                  ) : (
                    'Update Profile'
                  )}
                </Button>
              </TabsContent>

              <TabsContent value="password" className="space-y-4">
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="currentPassword" className="flex items-center gap-2">
                      <Lock className="h-4 w-4" />
                      Current Password
                    </Label>
                    <div className="relative">
                      <Input
                        id="currentPassword"
                        name="currentPassword"
                        type={showPasswords.current ? 'text' : 'password'}
                        value={formData.currentPassword}
                        onChange={handleInputChange}
                        placeholder="Enter current password"
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                        onClick={() => togglePasswordVisibility('current')}
                      >
                        {showPasswords.current ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </Button>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="newPassword" className="flex items-center gap-2">
                      <Lock className="h-4 w-4" />
                      New Password
                    </Label>
                    <div className="relative">
                      <Input
                        id="newPassword"
                        name="newPassword"
                        type={showPasswords.new ? 'text' : 'password'}
                        value={formData.newPassword}
                        onChange={handleInputChange}
                        placeholder="Enter new password"
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                        onClick={() => togglePasswordVisibility('new')}
                      >
                        {showPasswords.new ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </Button>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="confirmPassword" className="flex items-center gap-2">
                      <Lock className="h-4 w-4" />
                      Confirm New Password
                    </Label>
                    <div className="relative">
                      <Input
                        id="confirmPassword"
                        name="confirmPassword"
                        type={showPasswords.confirm ? 'text' : 'password'}
                        value={formData.confirmPassword}
                        onChange={handleInputChange}
                        placeholder="Confirm new password"
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                        onClick={() => togglePasswordVisibility('confirm')}
                      >
                        {showPasswords.confirm ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </Button>
                    </div>
                  </div>
                </div>

                <Button 
                  onClick={handlePasswordUpdate} 
                  disabled={isLoading}
                  className="w-full"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Updating...
                    </>
                  ) : (
                    'Update Password'
                  )}
                </Button>
              </TabsContent>

              <TabsContent value="face" className="space-y-4">
                <div className="space-y-4">
                  <div className="text-center">
                    <p className="text-sm text-gray-600 mb-4">
                      Capture a new face image to update your face recognition data
                    </p>
                    
                    <div className="relative mx-auto w-full max-w-md">
                      <Webcam
                        ref={webcamRef}
                        audio={false}
                        screenshotFormat="image/jpeg"
                        className="w-full rounded-lg border"
                        onUserMedia={() => setIsCameraReady(true)}
                      />
                      
                      {isLoading && (
                        <div className="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center rounded-lg">
                          <Loader2 className="h-8 w-8 animate-spin text-white" />
                        </div>
                      )}
                    </div>

                    <div className="flex gap-2 justify-center mt-4">
                      <Button
                        onClick={capturePhoto}
                        disabled={!isCameraReady || isLoading}
                        className="flex items-center gap-2"
                      >
                        <Camera className="h-4 w-4" />
                        Capture Face
                      </Button>

                      {faceData && (
                        <Button
                          onClick={handleFaceUpdate}
                          disabled={isLoading}
                          className="flex items-center gap-2"
                        >
                          {isLoading ? (
                            <>
                              <Loader2 className="h-4 w-4 animate-spin" />
                              Updating...
                            </>
                          ) : (
                            <>
                              <CheckCircle className="h-4 w-4" />
                              Update Face Data
                            </>
                          )}
                        </Button>
                      )}
                    </div>

                    {faceData && (
                      <div className="mt-4 p-3 bg-green-50 border border-green-200 rounded-lg">
                        <p className="text-sm text-green-800">
                          Face captured: {faceData.imageInfo?.width}x{faceData.imageInfo?.height} 
                          ({faceData.imageInfo ? (faceData.imageInfo.size / 1024).toFixed(1) : 0}KB)
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Profile;
