import * as faceapi from 'face-api.js';
import { captureVideoFrameAsBase64, validateBase64Image } from './imageUtils';

let isModelLoaded = false;

export const loadFaceApiModels = async (): Promise<void> => {
  if (isModelLoaded) return;
  
  try {
    const MODEL_URL = '/models'; // Models will be in public/models folder
    
    await Promise.all([
      faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL),
      faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL),
      faceapi.nets.faceRecognitionNet.loadFromUri(MODEL_URL),
      faceapi.nets.faceExpressionNet.loadFromUri(MODEL_URL)
    ]);
    
    isModelLoaded = true;
    console.log('Face-api models loaded successfully');
  } catch (error) {
    console.error('Error loading face-api models:', error);
    throw error;
  }
};

export const detectFaceAndGetDescriptor = async (
  imageElement: HTMLImageElement | HTMLVideoElement | HTMLCanvasElement
): Promise<{ descriptor: Float32Array; confidence: number } | null> => {
  try {
    if (!isModelLoaded) {
      await loadFaceApiModels();
    }

    const detection = await faceapi
      .detectSingleFace(imageElement, new faceapi.TinyFaceDetectorOptions())
      .withFaceLandmarks()
      .withFaceDescriptor();

    if (!detection) {
      return null;
    }

    return {
      descriptor: detection.descriptor,
      confidence: detection.detection.score
    };
  } catch (error) {
    console.error('Error detecting face:', error);
    return null;
  }
};

/**
 * Captures a video frame and converts it to Base64 format
 * This is the recommended function for capturing face images
 */
export const captureImageFromVideo = (video: HTMLVideoElement): string => {
  try {
    const imageData = captureVideoFrameAsBase64(video, 0.8);
    
    // Validate the Base64 image
    const validation = validateBase64Image(imageData.base64);
    if (!validation.isValid) {
      throw new Error(validation.error || 'Invalid image format');
    }
    
    console.log(`Captured image: ${imageData.width}x${imageData.height}, ${(imageData.size / 1024).toFixed(2)}KB`);
    
    return imageData.base64;
  } catch (error) {
    console.error('Error capturing image from video:', error);
    throw error;
  }
};

/**
 * Legacy function for backward compatibility
 * @deprecated Use captureImageFromVideo instead
 */
export const captureImageFromVideoLegacy = (video: HTMLVideoElement): string => {
  const canvas = document.createElement('canvas');
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not get canvas context');
  
  ctx.drawImage(video, 0, 0);
  return canvas.toDataURL('image/jpeg', 0.8);
};
