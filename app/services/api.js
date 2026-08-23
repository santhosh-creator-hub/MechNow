import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import CONFIG from '../utils/config';

// Create Axios instance
const api = axios.create({
  baseURL: `${CONFIG.API_BASE_URL}/api`,
  timeout: CONFIG.REQUEST_TIMEOUT,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor — attach JWT token
api.interceptors.request.use(
  async (config) => {
    try {
      const token = await AsyncStorage.getItem('token');
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    } catch (error) {
      console.error('Error getting token:', error);
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor — handle errors
api.interceptors.response.use(
  (response) => response.data,
  (error) => {
    if (error.response) {
      // Server responded with error
      const message = error.response.data?.message || 'Something went wrong';
      console.error(`API Error [${error.response.status}]:`, message);
      return Promise.reject({ status: error.response.status, message });
    } else if (error.request) {
      // No response received
      console.error('Network Error: No response from server');
      return Promise.reject({ status: 0, message: 'Network error. Please check your connection.' });
    } else {
      console.error('Request Error:', error.message);
      return Promise.reject({ status: 0, message: error.message });
    }
  }
);

// ============ AUTH APIs ============
export const authAPI = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  getMe: () => api.get('/auth/me'),
  updateProfile: (data) => api.put('/auth/profile', data),
};

// ============ MECHANIC APIs ============
export const mechanicAPI = {
  updateLocation: (data) => api.put('/mechanic/location', data),
  toggleAvailability: (data) => api.put('/mechanic/availability', data),
  getNearby: (params) => api.get('/mechanic/nearby', { params }),
  getProfile: () => api.get('/mechanic/profile'),
  getDashboard: () => api.get('/mechanic/dashboard'),
  getJobs: (status) => api.get('/mechanic/jobs', { params: { status } }),
  getEarnings: () => api.get('/mechanic/earnings'),
  updateProfile: (data) => api.put('/mechanic/profile', data),
  getCustomerProfile: (id, params) => api.get(`/mechanic/${id}`, { params }),
  createReview: (id, data) => api.post(`/mechanic/${id}/reviews`, data),
};

// ============ REQUEST APIs ============
export const requestAPI = {
  create: (data) => api.post('/request/create', data),
  calculatePricing: (data) => api.post('/request/pricing/calculate', data),
  accept: (id) => api.put(`/request/accept/${id}`),
  updateStatus: (id, data) => api.put(`/request/status/${id}`, data),
  confirmCashPayment: (id) => api.post(`/request/payment/cash/${id}`),
  getById: (id) => api.get(`/request/${id}`),
  getActive: () => api.get('/request/active/me'),
};

export default api;
