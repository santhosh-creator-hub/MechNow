import React from 'react';
import {
  TouchableOpacity,
  Text,
  StyleSheet,
  ActivityIndicator,
  View,
} from 'react-native';
import { COLORS, FONTS, SIZES, SHADOWS } from '../utils/theme';

const Button = ({
  title,
  onPress,
  variant = 'primary', // 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger'
  size = 'large', // 'small' | 'medium' | 'large'
  loading = false,
  disabled = false,
  icon = null,
  style,
  textStyle,
}) => {
  const getButtonStyle = () => {
    const base = [styles.button, styles[`button_${size}`]];

    switch (variant) {
      case 'primary':
        base.push(styles.buttonPrimary);
        break;
      case 'secondary':
        base.push(styles.buttonSecondary);
        break;
      case 'outline':
        base.push(styles.buttonOutline);
        break;
      case 'ghost':
        base.push(styles.buttonGhost);
        break;
      case 'danger':
        base.push(styles.buttonDanger);
        break;
    }

    if (disabled || loading) {
      base.push(styles.buttonDisabled);
    }

    return base;
  };

  const getTextStyle = () => {
    const base = [styles.buttonText, styles[`text_${size}`]];

    switch (variant) {
      case 'outline':
      case 'ghost':
        base.push({ color: COLORS.primary });
        break;
      case 'secondary':
        base.push({ color: COLORS.textWhite });
        break;
      default:
        base.push({ color: COLORS.textWhite });
    }

    return base;
  };

  return (
    <TouchableOpacity
      style={[...getButtonStyle(), style]}
      onPress={onPress}
      disabled={disabled || loading}
      activeOpacity={0.8}
    >
      {loading ? (
        <ActivityIndicator
          color={variant === 'outline' || variant === 'ghost' ? COLORS.primary : '#fff'}
          size="small"
        />
      ) : (
        <View style={styles.content}>
          {icon && <View style={styles.iconContainer}>{icon}</View>}
          <Text style={[...getTextStyle(), textStyle]}>{title}</Text>
        </View>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  button: {
    borderRadius: SIZES.radius_md,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
  },
  button_small: {
    height: 36,
    paddingHorizontal: SIZES.spacing_base,
  },
  button_medium: {
    height: 44,
    paddingHorizontal: SIZES.spacing_lg,
  },
  button_large: {
    height: SIZES.buttonHeight,
    paddingHorizontal: SIZES.spacing_xl,
  },
  buttonPrimary: {
    backgroundColor: COLORS.primary,
    ...SHADOWS.orange,
  },
  buttonSecondary: {
    backgroundColor: COLORS.secondary,
    ...SHADOWS.medium,
  },
  buttonOutline: {
    backgroundColor: 'transparent',
    borderWidth: 2,
    borderColor: COLORS.primary,
  },
  buttonGhost: {
    backgroundColor: COLORS.primaryGlow,
  },
  buttonDanger: {
    backgroundColor: COLORS.danger,
    ...SHADOWS.medium,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconContainer: {
    marginRight: 8,
  },
  buttonText: {
    ...FONTS.semiBold,
    letterSpacing: 0.5,
  },
  text_small: {
    fontSize: SIZES.sm,
  },
  text_medium: {
    fontSize: SIZES.md,
  },
  text_large: {
    fontSize: SIZES.base,
  },
});

export default Button;
