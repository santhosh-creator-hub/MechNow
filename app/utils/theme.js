// MechNow Color Theme
export const COLORS = {
  primary: '#FF6B00',       // Vibrant Orange
  primaryDark: '#E55A00',   // Dark Orange
  primaryLight: '#FF8C3A',  // Light Orange
  primaryGlow: 'rgba(255, 107, 0, 0.15)',
  
  secondary: '#1A1A2E',     // Deep Dark Blue-Black
  secondaryLight: '#2D2D44',
  
  background: '#FFFFFF',
  backgroundDark: '#F5F5F8',
  backgroundCard: '#FAFAFA',
  
  text: '#1A1A2E',
  textSecondary: '#6B7280',
  textLight: '#9CA3AF',
  textWhite: '#FFFFFF',
  
  success: '#10B981',
  successLight: 'rgba(16, 185, 129, 0.1)',
  warning: '#F59E0B',
  warningLight: 'rgba(245, 158, 11, 0.1)',
  danger: '#EF4444',
  dangerLight: 'rgba(239, 68, 68, 0.1)',
  info: '#3B82F6',
  infoLight: 'rgba(59, 130, 246, 0.1)',
  
  border: '#E5E7EB',
  borderLight: '#F3F4F6',
  
  shadow: 'rgba(0, 0, 0, 0.08)',
  overlay: 'rgba(0, 0, 0, 0.5)',
  
  mapMarker: '#FF6B00',
  statusBar: '#FF6B00',
};

export const FONTS = {
  light: { fontWeight: '300' },
  regular: { fontWeight: '400' },
  medium: { fontWeight: '500' },
  semiBold: { fontWeight: '600' },
  bold: { fontWeight: '700' },
  extraBold: { fontWeight: '800' },
};

export const SIZES = {
  // Font sizes
  xs: 10,
  sm: 12,
  md: 14,
  base: 16,
  lg: 18,
  xl: 20,
  xxl: 24,
  xxxl: 32,
  title: 40,
  
  // Spacing
  spacing_xs: 4,
  spacing_sm: 8,
  spacing_md: 12,
  spacing_base: 16,
  spacing_lg: 20,
  spacing_xl: 24,
  spacing_xxl: 32,
  spacing_xxxl: 48,
  
  // Border radius
  radius_sm: 8,
  radius_md: 12,
  radius_lg: 16,
  radius_xl: 20,
  radius_xxl: 24,
  radius_full: 999,
  
  // Component heights
  buttonHeight: 56,
  inputHeight: 52,
  headerHeight: 60,
  tabBarHeight: 70,
  cardHeight: 120,
};

export const SHADOWS = {
  small: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  medium: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  large: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 16,
    elevation: 8,
  },
  orange: {
    shadowColor: '#FF6B00',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
};
