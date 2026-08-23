import { io } from 'socket.io-client';
import AsyncStorage from '@react-native-async-storage/async-storage';
import CONFIG from '../utils/config';

class SocketService {
  constructor() {
    this.socket = null;
    this.isConnected = false;
  }

  async connect() {
    try {
      const token = await AsyncStorage.getItem('token');
      if (!token) {
        console.log('⚠️ No token found, cannot connect socket');
        return;
      }

      this.socket = io(CONFIG.SOCKET_URL, {
        auth: { token },
        transports: ['websocket'],
        reconnection: true,
        reconnectionAttempts: 5,
        reconnectionDelay: 3000,
      });

      this.socket.on('connect', () => {
        console.log('🔌 Socket connected:', this.socket.id);
        this.isConnected = true;
      });

      this.socket.on('disconnect', (reason) => {
        console.log('❌ Socket disconnected:', reason);
        this.isConnected = false;
      });

      // Handle reconnection and restore state
      this.socket.on('reconnect', async () => {
        console.log('🔄 Socket reconnected, restoring state...');
        try {
          const user = await AsyncStorage.getItem('user');
          if (user) {
            const userData = JSON.parse(user);
            // If mechanic was online before disconnect, re-register
            if (userData.role === 'mechanic') {
              this.goOnline();
              console.log('🔧 Mechanic re-registered as online');
            }
          }
        } catch (error) {
          console.error('Error restoring mechanic state:', error);
        }
      });

      this.socket.on('connect_error', (error) => {
        console.error('🔴 Socket connection error:', error.message);
        this.isConnected = false;
      });

      return this.socket;
    } catch (error) {
      console.error('Socket connect error:', error);
    }
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
      this.isConnected = false;
    }
  }

  // Emit event
  emit(event, data) {
    if (this.socket && this.isConnected) {
      this.socket.emit(event, data);
    } else {
      console.warn(`Cannot emit '${event}': socket not connected`);
    }
  }

  // Listen for event
  on(event, callback) {
    if (this.socket) {
      this.socket.on(event, callback);
    }
  }

  // Remove listener
  off(event, callback) {
    if (this.socket) {
      this.socket.off(event, callback);
    }
  }

  // Mechanic: go online
  goOnline() {
    this.emit('mechanic-online', {});
  }

  // Mechanic: update location
  updateLocation(latitude, longitude, requestId = null) {
    this.emit('update-location', { latitude, longitude, requestId });
  }

  // Customer: request mechanic
  requestMechanic(requestId, customerLocation, vehicleType, issueType) {
    this.emit('request-mechanic', {
      requestId,
      customerLocation,
      vehicleType,
      issueType,
    });
  }

  // Mechanic: accept request
  acceptRequest(requestId, customerId) {
    this.emit('accept-request', { requestId, customerId });
  }

  // Mechanic: mark service completed
  serviceCompleted(requestId, customerId) {
    this.emit('service-completed', { requestId, customerId });
  }
}

// Singleton
const socketService = new SocketService();
export default socketService;
