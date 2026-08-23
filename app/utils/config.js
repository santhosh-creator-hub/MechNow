import { Platform } from 'react-native';

const getBaseUrl = () => {
  if (Platform.OS === 'android') return 'http://10.0.2.2:5000'; // Android emulator localhost
  // If using physical device, replace with your PC's IP address e.g., 'http://192.168.1.5:5000'
  return 'http://localhost:5000'; // Web and iOS simulator
};

const BASE_URL = getBaseUrl();

// MechNow API Configuration
const CONFIG = {
  API_BASE_URL: BASE_URL,
  SOCKET_URL: BASE_URL,
  
  // Maps
  GOOGLE_MAPS_API_KEY: 'YOUR_GOOGLE_MAPS_API_KEY',
  MAPBOX_TOKEN: 'enter map box token here',
  
  // Default map region (India - Hyderabad)
  DEFAULT_REGION: {
    latitude: 17.385044,
    longitude: 78.486671,
    latitudeDelta: 0.0922,
    longitudeDelta: 0.0421,
  },

  // Nearby mechanic search radius in meters
  SEARCH_RADIUS: 10000,

  // Request timeout in ms
  REQUEST_TIMEOUT: 15000,
};

export default CONFIG;
