export interface RegisterData {
  name: string;
  email: string;
  password: string;
  faceDescriptor: number[];
  faceImage?: string;
}

export interface LoginData {
  faceDescriptor: number[];
}

export interface LocationData {
  latitude: number;
  longitude: number;
  address?: string;
  city?: string;
  country?: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  location?: LocationData & {
    lastUpdated: string;
  };
  createdAt?: string;
}

export interface AuthResponse {
  message: string;
  token: string;
  user: User;
}

export interface UserResponse {
  user: User;
}

export interface LocationResponse {
  message: string;
  location: LocationData & {
    lastUpdated: string;
  };
}

export interface UpdateUserData {
  name?: string;
  email?: string;
  password?: string;
  faceDescriptor?: number[];
  faceImage?: string;
}

export interface UpdateUserResponse {
  message: string;
  user: User;
}

const API_BASE = '/api';

export const api = {
  async register(data: RegisterData): Promise<AuthResponse> {
    const response = await fetch(`${API_BASE}/auth/register`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      try {
        const error = await response.json();
        throw new Error(error.error || `Registration failed (${response.status})`);
      } catch (jsonError) {
        throw new Error(`Registration failed (${response.status}): ${response.statusText || 'Unknown error'}`);
      }
    }

    return response.json();
  },

  async faceLogin(data: LoginData): Promise<AuthResponse> {
    const response = await fetch(`${API_BASE}/auth/face-login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      try {
        const error = await response.json();
        throw new Error(error.error || `Login failed (${response.status})`);
      } catch (jsonError) {
        throw new Error(`Login failed (${response.status}): ${response.statusText || 'Unknown error'}`);
      }
    }

    return response.json();
  },

  async getUser(): Promise<UserResponse> {
    const token = localStorage.getItem('token');
    const response = await fetch(`${API_BASE}/auth/user`, {
      headers: {
        'Authorization': `Bearer ${token}`,
      },
    });

    if (!response.ok) {
      try {
        const error = await response.json();
        throw new Error(error.error || `Failed to fetch user (${response.status})`);
      } catch (jsonError) {
        throw new Error(`Failed to fetch user (${response.status}): ${response.statusText || 'Unknown error'}`);
      }
    }

    return response.json();
  },

  async updateLocation(data: LocationData): Promise<LocationResponse> {
    const token = localStorage.getItem('token');
    console.log('API: updateLocation called with token:', token ? 'present' : 'missing');
    console.log('API: updateLocation data:', data);

    const response = await fetch(`${API_BASE}/auth/location`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
      body: JSON.stringify(data),
    });

    console.log('API: updateLocation response status:', response.status);
    console.log('API: updateLocation response headers:', Object.fromEntries(response.headers.entries()));

    if (!response.ok) {
      try {
        const error = await response.json();
        console.error('API: updateLocation error response:', error);
        throw new Error(error.error || `Failed to update location (${response.status})`);
      } catch (jsonError) {
        console.error('API: updateLocation json error:', jsonError);
        throw new Error(`Failed to update location (${response.status}): ${response.statusText || 'Unknown error'}`);
      }
    }

    const result = await response.json();
    console.log('API: updateLocation success response:', result);
    return result;
  },

  async updateUser(data: UpdateUserData): Promise<UpdateUserResponse> {
    const token = localStorage.getItem('token');
    console.log('API: updateUser called with token:', token ? 'present' : 'missing');
    console.log('API: updateUser data:', data);

    const response = await fetch(`${API_BASE}/auth/user`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
      body: JSON.stringify(data),
    });

    console.log('API: updateUser response status:', response.status);

    if (!response.ok) {
      try {
        const error = await response.json();
        console.error('API: updateUser error response:', error);
        throw new Error(error.error || `Failed to update user (${response.status})`);
      } catch (jsonError) {
        console.error('API: updateUser json error:', jsonError);
        throw new Error(`Failed to update user (${response.status}): ${response.statusText || 'Unknown error'}`);
      }
    }

    const result = await response.json();
    console.log('API: updateUser success response:', result);
    return result;
  },

  async logout(): Promise<void> {
    const token = localStorage.getItem('token');
    await fetch(`${API_BASE}/auth/logout`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
      },
    });

    localStorage.removeItem('token');
  },
};

export const auth = {
  getToken: () => localStorage.getItem('token'),
  setToken: (token: string) => localStorage.setItem('token', token),
  removeToken: () => localStorage.removeItem('token'),
  isAuthenticated: () => !!localStorage.getItem('token'),
};
