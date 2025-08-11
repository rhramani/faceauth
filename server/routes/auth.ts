import { RequestHandler } from 'express';
import { User } from '../database';
import { generateToken } from '../auth';

// Helper function to calculate Euclidean distance between face descriptors
const calculateDistance = (desc1: number[], desc2: number[]): number => {
  if (desc1.length !== desc2.length) return Infinity;
  
  let sum = 0;
  for (let i = 0; i < desc1.length; i++) {
    sum += Math.pow(desc1[i] - desc2[i], 2);
  }
  return Math.sqrt(sum);
};

// Helper function to validate Base64 image
const validateBase64Image = (base64String: string): { isValid: boolean; error?: string } => {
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

// Register new user with face data
export const register: RequestHandler = async (req, res) => {
  try {
    const { name, email, password, faceDescriptor, faceImage } = req.body;

    // Validate required fields
    if (!name || !email || !password || !faceDescriptor) {
      return res.status(400).json({ error: 'All fields are required' });
    }

    // Validate face image if provided
    if (faceImage) {
      const validation = validateBase64Image(faceImage);
      if (!validation.isValid) {
        return res.status(400).json({ error: validation.error || 'Invalid face image format' });
      }
    }

    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ error: 'User already exists with this email' });
    }

    console.log('Registering user with Base64 image:', {
      email,
      imageLength: faceImage ? faceImage.length : 0,
      descriptorLength: faceDescriptor.length
    });

    // Create new user
    const user = new User({
      name,
      email,
      password,
      faceDescriptor,
      faceImage // Store the validated Base64 image
    });

    await user.save();

    // Generate token
    const token = generateToken(user._id.toString());

    res.status(201).json({
      message: 'User registered successfully',
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email
      }
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Face-based login
export const faceLogin: RequestHandler = async (req, res) => {
  try {
    const { faceDescriptor } = req.body;

    if (!faceDescriptor || !Array.isArray(faceDescriptor)) {
      return res.status(400).json({ error: 'Valid face descriptor required' });
    }

    // Get all users to compare faces
    const users = await User.find({});
    
    let matchedUser = null;
    let minDistance = Infinity;
    const THRESHOLD = 0.6; // Adjust this threshold as needed for face matching sensitivity

    // Compare face descriptor with all stored faces
    for (const user of users) {
      const distance = calculateDistance(faceDescriptor, user.faceDescriptor);
      if (distance < THRESHOLD && distance < minDistance) {
        minDistance = distance;
        matchedUser = user;
      }
    }

    if (!matchedUser) {
      return res.status(401).json({ error: 'Face not recognized. Please try again or register first.' });
    }

    // Generate token for matched user
    const token = generateToken(matchedUser._id.toString());

    res.json({
      message: 'Login successful',
      token,
      user: {
        id: matchedUser._id,
        name: matchedUser.name,
        email: matchedUser.email
      }
    });
  } catch (error) {
    console.error('Face login error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Get current user data (protected route)
export const getUser: RequestHandler = async (req, res) => {
  try {
    const userId = (req as any).userId;
    const user = await User.findById(userId).select('-password -faceDescriptor');
    
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        location: user.location,
        createdAt: user.createdAt?.toISOString() || new Date().toISOString()
      }
    });
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Update user location (protected route)
export const updateLocation: RequestHandler = async (req, res) => {
  try {
    console.log('Server: updateLocation called');
    console.log('Server: Request body:', req.body);
    console.log('Server: User ID from token:', (req as any).userId);
    
    const userId = (req as any).userId;
    const { latitude, longitude, address, city, country } = req.body;

    // Validate required location data
    if (typeof latitude !== 'number' || typeof longitude !== 'number') {
      console.log('Server: Invalid location data - latitude:', typeof latitude, 'longitude:', typeof longitude);
      return res.status(400).json({ error: 'Valid latitude and longitude are required' });
    }

    const user = await User.findById(userId);
    if (!user) {
      console.log('Server: User not found for ID:', userId);
      return res.status(404).json({ error: 'User not found' });
    }

    console.log('Server: Found user:', user.email);

    // Update location data
    user.location = {
      latitude,
      longitude,
      address: address || user.location?.address,
      city: city || user.location?.city,
      country: country || user.location?.country,
      lastUpdated: new Date()
    };

    await user.save();
    console.log('Server: Location updated successfully');

    res.json({
      message: 'Location updated successfully',
      location: user.location
    });
  } catch (error) {
    console.error('Server: Update location error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Update user profile
export const updateUser: RequestHandler = async (req, res) => {
  try {
    console.log('Server: updateUser called');
    console.log('Server: Request body:', req.body);
    console.log('Server: User ID from token:', (req as any).userId);

    const userId = (req as any).userId;
    const { name, email, password, faceDescriptor, faceImage } = req.body;

    // Find user
    const user = await User.findById(userId);
    if (!user) {
      console.log('Server: User not found for ID:', userId);
      return res.status(404).json({ error: 'User not found' });
    }

    console.log('Server: Found user:', user.email);

    // Validate email if provided
    if (email && email !== user.email) {
      // Check if new email already exists
      const existingUser = await User.findOne({ email });
      if (existingUser) {
        return res.status(400).json({ error: 'Email already exists' });
      }
      user.email = email;
    }

    // Update name if provided
    if (name) {
      user.name = name;
    }

    // Update password if provided
    if (password) {
      if (password.length < 6) {
        return res.status(400).json({ error: 'Password must be at least 6 characters' });
      }
      user.password = password; // Will be hashed by the pre-save middleware
    }

    // Update face data if provided
    if (faceDescriptor && faceImage) {
      // Validate face image
      const validation = validateBase64Image(faceImage);
      if (!validation.isValid) {
        return res.status(400).json({ error: validation.error || 'Invalid face image format' });
      }

      user.faceDescriptor = faceDescriptor;
      user.faceImage = faceImage;

      console.log('Server: Updated face data:', {
        descriptorLength: faceDescriptor.length,
        imageLength: faceImage.length
      });
    }

    // Save updated user
    await user.save();
    console.log('Server: User updated successfully');

    res.json({
      message: 'User updated successfully',
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        location: user.location,
        createdAt: user.createdAt?.toISOString() || new Date().toISOString(),
        updatedAt: user.updatedAt?.toISOString() || new Date().toISOString()
      }
    });
  } catch (error) {
    console.error('Server: Update user error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Logout (client-side token removal, server doesn't need to do anything)
export const logout: RequestHandler = async (req, res) => {
  res.json({ message: 'Logout successful' });
};
