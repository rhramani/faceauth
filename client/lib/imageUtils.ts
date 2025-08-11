// Utility functions for handling Base64 image conversion and validation

export interface ImageData {
  base64: string;
  mimeType: string;
  size: number;
  width: number;
  height: number;
}

/**
 * Converts a video frame to Base64 format
 */
export const captureVideoFrameAsBase64 = (video: HTMLVideoElement, quality: number = 0.8): ImageData => {
  const canvas = document.createElement('canvas');
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not get canvas context');
  }
  
  // Draw the video frame to canvas
  ctx.drawImage(video, 0, 0);
  
  // Convert to Base64
  const base64 = canvas.toDataURL('image/jpeg', quality);
  
  return {
    base64,
    mimeType: 'image/jpeg',
    size: Math.ceil((base64.length * 3) / 4), // Approximate size in bytes
    width: canvas.width,
    height: canvas.height
  };
};

/**
 * Converts a canvas element to Base64 format
 */
export const canvasToBase64 = (canvas: HTMLCanvasElement, mimeType: string = 'image/jpeg', quality: number = 0.8): ImageData => {
  const base64 = canvas.toDataURL(mimeType, quality);
  
  return {
    base64,
    mimeType,
    size: Math.ceil((base64.length * 3) / 4),
    width: canvas.width,
    height: canvas.height
  };
};

/**
 * Converts a file to Base64 format
 */
export const fileToBase64 = (file: File): Promise<ImageData> => {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('File must be an image'));
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const base64 = reader.result as string;
      resolve({
        base64,
        mimeType: file.type,
        size: file.size,
        width: 0, // Will be set when image loads
        height: 0
      });
    };
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });
};

/**
 * Validates a Base64 image string
 */
export const validateBase64Image = (base64String: string): { isValid: boolean; error?: string } => {
  if (!base64String || typeof base64String !== 'string') {
    return { isValid: false, error: 'Base64 string is required' };
  }

  // Check if it's a valid data URL format
  if (!base64String.startsWith('data:image/')) {
    return { isValid: false, error: 'Invalid Base64 image format. Must start with data:image/' };
  }

  // Extract the base64 part
  const parts = base64String.split(',');
  if (parts.length !== 2) {
    return { isValid: false, error: 'Invalid Base64 format' };
  }

  const base64Part = parts[1];
  if (!base64Part) {
    return { isValid: false, error: 'Missing Base64 data' };
  }

  // Check if it contains valid Base64 characters
  const validBase64Regex = /^[A-Za-z0-9+/]*={0,2}$/;
  if (!validBase64Regex.test(base64Part)) {
    return { isValid: false, error: 'Invalid Base64 characters' };
  }

  // Check size (max 5MB)
  const sizeInBytes = Math.ceil((base64Part.length * 3) / 4);
  const maxSize = 5 * 1024 * 1024; // 5MB
  if (sizeInBytes > maxSize) {
    return { isValid: false, error: `Image too large. Maximum size is ${maxSize / (1024 * 1024)}MB` };
  }

  return { isValid: true };
};

/**
 * Compresses a Base64 image to reduce size
 */
export const compressBase64Image = async (
  base64String: string, 
  maxWidth: number = 800, 
  maxHeight: number = 600, 
  quality: number = 0.8
): Promise<string> => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      
      if (!ctx) {
        reject(new Error('Could not get canvas context'));
        return;
      }

      // Calculate new dimensions while maintaining aspect ratio
      let { width, height } = img;
      if (width > maxWidth || height > maxHeight) {
        const ratio = Math.min(maxWidth / width, maxHeight / height);
        width *= ratio;
        height *= ratio;
      }

      canvas.width = width;
      canvas.height = height;

      // Draw and compress
      ctx.drawImage(img, 0, 0, width, height);
      const compressedBase64 = canvas.toDataURL('image/jpeg', quality);
      
      resolve(compressedBase64);
    };
    
    img.onerror = () => reject(new Error('Failed to load image'));
    img.src = base64String;
  });
};

/**
 * Gets image dimensions from Base64 string
 */
export const getBase64ImageDimensions = (base64String: string): Promise<{ width: number; height: number }> => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      resolve({ width: img.width, height: img.height });
    };
    img.onerror = () => reject(new Error('Failed to load image'));
    img.src = base64String;
  });
};
