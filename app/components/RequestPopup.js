import React from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, Animated } from 'react-native';
import { COLORS, FONTS, SIZES, SHADOWS } from '../utils/theme';
import Button from './Button';

const RequestPopup = ({
  visible,
  request,
  onAccept,
  onReject,
  loading = false,
}) => {
  if (!request) return null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      statusBarTranslucent
    >
      <View style={styles.overlay}>
        <View style={styles.container}>
          {/* Header pulse indicator */}
          <View style={styles.pulseContainer}>
            <View style={styles.pulseOuter}>
              <View style={styles.pulseInner}>
                <Text style={styles.pulseIcon}>🔔</Text>
              </View>
            </View>
          </View>

          <Text style={styles.title}>New Service Request!</Text>
          <Text style={styles.subtitle}>A customer needs your help</Text>

          {/* Request details */}
          <View style={styles.detailsCard}>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Customer</Text>
              <Text style={styles.detailValue}>{request.customerName || 'Customer'}</Text>
            </View>
            <View style={styles.divider} />
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Vehicle</Text>
              <Text style={styles.detailValue}>
                {request.vehicleType ? request.vehicleType.charAt(0).toUpperCase() + request.vehicleType.slice(1) : 'N/A'}
              </Text>
            </View>
            <View style={styles.divider} />
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Issue</Text>
              <Text style={[styles.detailValue, { color: COLORS.primary }]}>
                {request.issueType || 'N/A'}
              </Text>
            </View>
            {request.description ? (
              <>
                <View style={styles.divider} />
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Note</Text>
                  <Text style={styles.detailValue} numberOfLines={2}>
                    {request.description}
                  </Text>
                </View>
              </>
            ) : null}
            <View style={styles.divider} />
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Estimate</Text>
              <Text style={styles.detailValue}>{request.amount ? `₹${request.amount}` : 'Price pending'}</Text>
            </View>
            {request.distanceKm !== null && request.distanceKm !== undefined && (
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Distance</Text>
                <Text style={styles.detailValue}>{request.distanceKm} km</Text>
              </View>
            )}
          </View>

          {/* Action buttons */}
          <View style={styles.actions}>
            <TouchableOpacity
              style={styles.rejectButton}
              onPress={onReject}
              disabled={loading}
            >
              <Text style={styles.rejectText}>Decline</Text>
            </TouchableOpacity>

            <View style={{ flex: 1, marginLeft: 12 }}>
              <Button
                title="Accept Request"
                onPress={onAccept}
                loading={loading}
                variant="primary"
                size="large"
              />
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: COLORS.overlay,
    justifyContent: 'flex-end',
  },
  container: {
    backgroundColor: COLORS.background,
    borderTopLeftRadius: SIZES.radius_xxl,
    borderTopRightRadius: SIZES.radius_xxl,
    padding: SIZES.spacing_xl,
    paddingTop: SIZES.spacing_xxl,
    paddingBottom: SIZES.spacing_xxxl,
    ...SHADOWS.large,
  },
  pulseContainer: {
    alignItems: 'center',
    marginBottom: SIZES.spacing_lg,
  },
  pulseOuter: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: COLORS.primaryGlow,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pulseInner: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pulseIcon: {
    fontSize: 24,
  },
  title: {
    ...FONTS.bold,
    fontSize: SIZES.xxl,
    color: COLORS.text,
    textAlign: 'center',
  },
  subtitle: {
    ...FONTS.regular,
    fontSize: SIZES.md,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: 4,
    marginBottom: SIZES.spacing_lg,
  },
  detailsCard: {
    backgroundColor: COLORS.backgroundDark,
    borderRadius: SIZES.radius_lg,
    padding: SIZES.spacing_base,
    marginBottom: SIZES.spacing_xl,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: SIZES.spacing_sm,
  },
  detailLabel: {
    ...FONTS.medium,
    fontSize: SIZES.md,
    color: COLORS.textSecondary,
  },
  detailValue: {
    ...FONTS.semiBold,
    fontSize: SIZES.md,
    color: COLORS.text,
    maxWidth: '60%',
    textAlign: 'right',
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.border,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  rejectButton: {
    height: SIZES.buttonHeight,
    paddingHorizontal: SIZES.spacing_lg,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: SIZES.radius_md,
    backgroundColor: COLORS.dangerLight,
  },
  rejectText: {
    ...FONTS.semiBold,
    fontSize: SIZES.base,
    color: COLORS.danger,
  },
});

export default RequestPopup;
