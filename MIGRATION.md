# Migration from Local Storage to Database

## Overview

This application has been migrated from using local storage for user data to using a secure MongoDB database. This provides better security, data persistence, and scalability.

## What Changed

### Before (Local Storage)
- User data stored in browser's localStorage
- Face descriptors and user information persisted only in the browser
- No server-side validation or security
- Data lost when browser data is cleared

### After (Database)
- User data stored securely in MongoDB database
- Face descriptors encrypted and stored on the server
- JWT-based authentication with proper token validation
- Data persists across devices and browser sessions

## Migration Process

### For Users
1. **Existing Users**: If you have existing user data in localStorage, you'll see a migration banner
2. **Clear Old Data**: Click "Clear Old Data" to remove the old localStorage data
3. **Re-register**: Create a new account with your face data (passwords cannot be migrated securely)

### For Developers
1. **Database Setup**: Ensure MongoDB is running and accessible
2. **Environment Variables**: Set up your MongoDB connection string
3. **Server**: Start the server to handle API requests
4. **Client**: The client now uses the new authentication system

## Technical Changes

### Client-Side
- Replaced `localAuth.js` with `useAuth` hook
- Updated all components to use database authentication
- Added `AuthProvider` for global state management
- Created migration utilities for data cleanup

### Server-Side
- MongoDB connection with Mongoose
- JWT token generation and validation
- Secure password hashing with bcrypt
- Face descriptor storage and comparison

## Environment Setup

### Required Environment Variables
```env
MONGODB_URI=mongodb://localhost:27017/faceauth
JWT_SECRET=your-secret-key-change-in-production
```

### Database Schema
```typescript
interface User {
  name: string;
  email: string;
  password: string; // Hashed with bcrypt
  faceDescriptor: number[]; // Encrypted face encoding
  faceImage?: string; // Base64 image (optional)
  createdAt: Date;
  updatedAt: Date;
}
```

## Security Improvements

1. **Password Security**: Passwords are now properly hashed using bcrypt
2. **Token Security**: JWT tokens with expiration and proper validation
3. **Data Encryption**: Face descriptors are stored securely
4. **Server Validation**: All authentication happens server-side
5. **Session Management**: Proper token-based session handling

## API Endpoints

- `POST /api/auth/register` - Register new user
- `POST /api/auth/face-login` - Login with face recognition
- `GET /api/auth/user` - Get current user data (protected)
- `POST /api/auth/logout` - Logout user

## Benefits

1. **Security**: Much more secure than localStorage
2. **Persistence**: Data survives browser clearing
3. **Scalability**: Can handle multiple users and devices
4. **Validation**: Server-side validation and error handling
5. **Monitoring**: Can track usage and implement analytics

## Troubleshooting

### Database Connection Issues
- Ensure MongoDB is running
- Check your connection string
- Verify network connectivity

### Migration Issues
- Clear browser localStorage manually if needed
- Check browser console for errors
- Ensure all components are using the new auth system

### Authentication Issues
- Check JWT token expiration
- Verify server is running
- Check network requests in browser dev tools
