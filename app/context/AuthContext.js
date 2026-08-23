import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { authAPI, mechanicAPI } from '../services/api';
import socketService from '../services/socket';

const AuthContext = createContext(null);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [mechanicProfile, setMechanicProfile] = useState(null);
  const [token, setToken] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  // Check for stored auth on mount
  useEffect(() => {
    checkStoredAuth();
  }, []);

  const checkStoredAuth = async () => {
    try {
      const storedToken = await AsyncStorage.getItem('token');
      const storedUser = await AsyncStorage.getItem('user');

      if (storedToken && storedUser) {
        setToken(storedToken);
        setUser(JSON.parse(storedUser));
        setIsAuthenticated(true);

        // Connect socket
        await socketService.connect();

        // Fetch fresh user data
        try {
          const response = await authAPI.getMe();
          if (response.success) {
            setUser(response.data.user);
            setMechanicProfile(response.data.mechanicProfile);
            await AsyncStorage.setItem('user', JSON.stringify(response.data.user));
          }
        } catch (err) {
          // Token might be expired
          console.log('Token refresh failed, clearing auth');
          await logout();
        }
      }
    } catch (error) {
      console.error('Check auth error:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const register = async (name, phone, password, role, shopName = '') => {
    try {
      const response = await authAPI.register({
        name,
        phone,
        password,
        role,
        shopName,
      });

      if (response.success) {
        const { user: userData, token: authToken, mechanicProfile: mechProfile } = response.data;
        
        await AsyncStorage.setItem('token', authToken);
        await AsyncStorage.setItem('user', JSON.stringify(userData));
        
        setToken(authToken);
        setUser(userData);
        setMechanicProfile(mechProfile);
        setIsAuthenticated(true);

        // Connect socket
        await socketService.connect();

        return { success: true, role: userData.role };
      }
    } catch (error) {
      return { success: false, message: error.message || 'Registration failed' };
    }
  };

  const login = async (phone, password) => {
    try {
      const response = await authAPI.login({ phone, password });

      if (response.success) {
        const { user: userData, mechanicProfile: mechProfile, token: authToken } = response.data;
        
        await AsyncStorage.setItem('token', authToken);
        await AsyncStorage.setItem('user', JSON.stringify(userData));
        
        setToken(authToken);
        setUser(userData);
        setMechanicProfile(mechProfile);
        setIsAuthenticated(true);

        // Connect socket
        await socketService.connect();

        return { success: true, role: userData.role };
      }
    } catch (error) {
      return { success: false, message: error.message || 'Login failed' };
    }
  };

  const logout = async () => {
    try {
      await AsyncStorage.removeItem('token');
      await AsyncStorage.removeItem('user');
      socketService.disconnect();
      setToken(null);
      setUser(null);
      setMechanicProfile(null);
      setIsAuthenticated(false);
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  const updateProfile = async (profileData) => {
    try {
      const response = user?.role === 'mechanic'
        ? await mechanicAPI.updateProfile(profileData)
        : await authAPI.updateProfile(profileData);
      const updatedUser = response.data.user || user;
      const updatedMechanic = response.data.mechanic || mechanicProfile;
      setUser(updatedUser);
      setMechanicProfile(updatedMechanic);
      await AsyncStorage.setItem('user', JSON.stringify(updatedUser));
      return { success: true };
    } catch (error) {
      return { success: false, message: error.message || 'Profile update failed' };
    }
  };

  const value = {
    user,
    mechanicProfile,
    token,
    isLoading,
    isAuthenticated,
    register,
    login,
    logout,
    updateProfile,
    setMechanicProfile,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export default AuthContext;
