import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { COLORS, FONTS, SIZES, SHADOWS } from '../utils/theme';

const StatusCard = ({ status, title, subtitle, icon, onPress, style }) => {
  const getStatusColor = () => {
    switch (status) {
      case 'pending': return COLORS.warning;
      case 'accepted': return COLORS.info;
      case 'arriving': return COLORS.primary;
      case 'in-progress': return COLORS.primary;
      case 'completed': return COLORS.success;
      case 'cancelled': return COLORS.danger;
      default: return COLORS.textSecondary;
    }
  };

  const getStatusLabel = () => {
    switch (status) {
      case 'pending': return 'Searching...';
      case 'accepted': return 'Accepted';
      case 'arriving': return 'On the way';
      case 'in-progress': return 'Working';
      case 'completed': return 'Completed';
      case 'cancelled': return 'Cancelled';
      default: return status;
    }
  };

  const color = getStatusColor();

  const Container = onPress ? TouchableOpacity : View;

  return (
    <Container
      style={[styles.card, style]}
      onPress={onPress}
      activeOpacity={0.9}
    >
      <View style={[styles.statusDot, { backgroundColor: color }]} />
      
      <View style={styles.content}>
        <View style={styles.header}>
          <Text style={styles.title}>{title}</Text>
          <View style={[styles.badge, { backgroundColor: color + '20' }]}>
            <Text style={[styles.badgeText, { color }]}>{getStatusLabel()}</Text>
          </View>
        </View>
        {subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
      </View>

      {icon && <View style={styles.iconContainer}>{icon}</View>}
    </Container>
  );
};

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.background,
    borderRadius: SIZES.radius_lg,
    padding: SIZES.spacing_base,
    ...SHADOWS.medium,
    marginBottom: SIZES.spacing_md,
    overflow: 'hidden',
  },
  statusDot: {
    width: 4,
    height: '100%',
    borderRadius: 2,
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
  },
  content: {
    flex: 1,
    marginLeft: SIZES.spacing_sm,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    ...FONTS.semiBold,
    fontSize: SIZES.base,
    color: COLORS.text,
    flex: 1,
  },
  subtitle: {
    ...FONTS.regular,
    fontSize: SIZES.sm,
    color: COLORS.textSecondary,
    marginTop: 4,
  },
  badge: {
    paddingHorizontal: SIZES.spacing_sm,
    paddingVertical: 4,
    borderRadius: SIZES.radius_full,
    marginLeft: SIZES.spacing_sm,
  },
  badgeText: {
    ...FONTS.semiBold,
    fontSize: SIZES.xs,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  iconContainer: {
    marginLeft: SIZES.spacing_sm,
  },
});

export default StatusCard;
