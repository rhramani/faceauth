import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { api, auth as authUtils, User, LocationData, UpdateUserData } from '@/lib/api';

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (faceDescriptor: number[]) => Promise<void>;
  register: (userData: {
    name: string;
    email: string;
    password: string;
    faceDescriptor: number[];
    faceImage: string;
  }) => Promise<void>;
  logout: () => void;
  updateLocation: (locationData: LocationData) => Promise<void>;
  updateUser: (userData: UpdateUserData) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const isAuthenticated = !!user;

  const refreshUser = async () => {
    try {
      if (authUtils.isAuthenticated()) {
        const response = await api.getUser();
        setUser(response.user);
      } else {
        setUser(null);
      }
    } catch (error) {
      console.error('Failed to refresh user:', error);
      setUser(null);
      authUtils.removeToken();
    } finally {
      setIsLoading(false);
    }
  };

  const login = async (faceDescriptor: number[]) => {
    setIsLoading(true);
    try {
      const response = await api.faceLogin({ faceDescriptor });
      authUtils.setToken(response.token);
      setUser(response.user);
    } finally {
      setIsLoading(false);
    }
  };

  const register = async (data: {
    name: string;
    email: string;
    password: string;
    faceDescriptor: number[];
    faceImage?: string;
  }) => {
    setIsLoading(true);
    try {
      const response = await api.register(data);
      authUtils.setToken(response.token);
      setUser(response.user);
    } finally {
      setIsLoading(false);
    }
  };

  const updateLocation = async (locationData: LocationData) => {
    try {
      console.log('useAuth: updateLocation called with:', locationData);
      console.log('useAuth: Current token:', authUtils.getToken());
      
      const response = await api.updateLocation(locationData);
      console.log('useAuth: Location update response:', response);
      
      // Update the user's location in the state
      if (user) {
        setUser({
          ...user,
          location: response.location
        });
      }
    } catch (error) {
      console.error('useAuth: Failed to update location:', error);
      throw error;
    }
  };

  const updateUser = async (userData: UpdateUserData) => {
    try {
      console.log('useAuth: updateUser called with:', userData);
      console.log('useAuth: Current token:', authUtils.getToken());

      const response = await api.updateUser(userData);
      console.log('useAuth: User update response:', response);

      // Update the user state with the new data
      setUser(response.user);
    } catch (error) {
      console.error('useAuth: Failed to update user:', error);
      throw error;
    }
  };

  const logout = async () => {
    setIsLoading(true);
    try {
      await api.logout();
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      setUser(null);
      authUtils.removeToken();
      setIsLoading(false);
    }
  };

  useEffect(() => {
    refreshUser();
  }, []);

  const value: AuthContextType = {
    user,
    isLoading,
    isAuthenticated: !!user,
    login,
    register,
    logout,
    updateLocation,
    updateUser,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};
