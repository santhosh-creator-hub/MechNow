import React from 'react';
import { Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { COLORS, FONTS, SIZES, SHADOWS } from '../utils/theme';

const ITEMS = [
  { key: 'home', label: 'Home', icon: '⌂' },
  { key: 'jobs', label: 'My Jobs', icon: '▤' },
  { key: 'earnings', label: 'Earnings', icon: '₹' },
  { key: 'profile', label: 'Profile', icon: '●' },
];

const MechanicBottomNav = ({ active = 'home', onSelect }) => {
  const [isOpen, setIsOpen] = React.useState(false);

  const selectItem = key => {
    setIsOpen(false);
    onSelect(key);
  };

  return (
    <View style={styles.container}>
      {isOpen && <View style={styles.menu}>
        {ITEMS.map(item => {
          const isActive = item.key === active;
          return <TouchableOpacity
            key={item.key}
            accessibilityRole="button"
            accessibilityState={{ selected: isActive }}
            style={[styles.menuItem, isActive && styles.menuItemActive]}
            onPress={() => selectItem(item.key)}
            activeOpacity={0.75}
          >
            <Text style={[styles.icon, isActive && styles.activeIcon]}>{item.icon}</Text>
            <Text style={[styles.label, isActive && styles.activeLabel]}>{item.label}</Text>
          </TouchableOpacity>;
        })}
      </View>}
      <TouchableOpacity
        accessibilityRole="button"
        accessibilityLabel={isOpen ? 'Close navigation menu' : 'Open navigation menu'}
        style={styles.trigger}
        onPress={() => setIsOpen(open => !open)}
        activeOpacity={0.8}
      >
        <Text style={styles.triggerText}>⋮</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    left: 12,
    top: Platform.OS === 'web' ? 12 : 10,
    zIndex: 40,
    alignItems: 'flex-start',
  },
  trigger: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.background,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOWS.medium,
  },
  triggerText: { color: COLORS.text, fontSize: 28, lineHeight: 28, marginTop: -5 },
  menu: {
    position: 'absolute',
    top: 48,
    left: 0,
    width: 154,
    backgroundColor: COLORS.background,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 6,
    ...SHADOWS.large,
  },
  menuItem: {
    minHeight: 40,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 8,
    paddingHorizontal: 10,
  },
  menuItemActive: { backgroundColor: COLORS.primaryGlow },
  icon: { width: 25, fontSize: 20, lineHeight: 22, color: COLORS.textSecondary, textAlign: 'center', marginRight: 7 },
  activeIcon: { color: COLORS.primary },
  label: { ...FONTS.medium, fontSize: SIZES.sm, color: COLORS.textSecondary },
  activeLabel: { ...FONTS.semiBold, color: COLORS.primary },
});

export default MechanicBottomNav;