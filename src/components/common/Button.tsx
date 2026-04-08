// ============================================================
// MD3 Button Component
// All buttons are pill-shaped (borderRadius: 999) — non-negotiable MD3.
// Uses Pressable for Android ripple + pressed state (scale feedback).
// Variants: filled · tonal · outlined · ghost · danger · fab
// ============================================================

import React from 'react';
import {
  Pressable,
  Text,
  StyleSheet,
  ActivityIndicator,
  ViewStyle,
  TextStyle,
  View,
  Platform,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../constants/colors';
import { TypeScale } from '../../constants/typography';

type ButtonVariant = 'filled' | 'tonal' | 'outlined' | 'ghost' | 'danger' | 'success' |
  // legacy aliases so old code still works
  'primary' | 'secondary' | 'outline';
type ButtonSize = 'sm' | 'md' | 'lg' | 'xl';

interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
  disabled?: boolean;
  icon?: keyof typeof Ionicons.glyphMap;
  iconPosition?: 'left' | 'right';
  fullWidth?: boolean;
  style?: ViewStyle;
  textStyle?: TextStyle;
  gradient?: boolean;
}

const Button: React.FC<ButtonProps> = ({
  title,
  onPress,
  variant = 'filled',
  size = 'md',
  isLoading = false,
  disabled = false,
  icon,
  iconPosition = 'left',
  fullWidth = true,
  style,
  textStyle,
  gradient = false,
}) => {
  const isDisabled = disabled || isLoading;

  // Normalize legacy variant names
  const resolvedVariant: ButtonVariant =
    variant === 'primary' ? 'filled' :
    variant === 'secondary' ? 'tonal' :
    variant === 'outline' ? 'outlined' : variant;

  const sizeConfig = SIZE_CONFIG[size];
  const variantConfig = VARIANT_CONFIG[resolvedVariant] ?? VARIANT_CONFIG.filled;

  // Ripple color on Android — primary at ~20% opacity
  const rippleColor =
    resolvedVariant === 'filled' || resolvedVariant === 'danger' || resolvedVariant === 'success'
      ? 'rgba(255,255,255,0.20)'
      : `${Colors.primary}30`;

  const buttonContent = (pressed: boolean) => (
    <View style={[
      styles.contentRow,
      pressed && !isDisabled && styles.pressedScale,
    ]}>
      {isLoading ? (
        <ActivityIndicator
          size="small"
          color={variantConfig.textColor}
        />
      ) : (
        <>
          {icon && iconPosition === 'left' && (
            <Ionicons
              name={icon}
              size={sizeConfig.iconSize}
              color={variantConfig.textColor}
              style={styles.iconLeft}
            />
          )}
          <Text style={[sizeConfig.text, { color: variantConfig.textColor }, textStyle]}>
            {title}
          </Text>
          {icon && iconPosition === 'right' && (
            <Ionicons
              name={icon}
              size={sizeConfig.iconSize}
              color={variantConfig.textColor}
              style={styles.iconRight}
            />
          )}
        </>
      )}
    </View>
  );

  const containerStyle: ViewStyle = {
    ...sizeConfig.container,
    ...variantConfig.container,
    ...(fullWidth ? { width: '100%' } : {}),
    ...(isDisabled ? { opacity: 0.38 } : {}),
    borderRadius: 999, // MD3 pill — ALWAYS
    overflow: 'hidden',
  };

  if (gradient && (resolvedVariant === 'filled' || resolvedVariant === 'primary' as any) && !isDisabled) {
    return (
      <Pressable
        onPress={onPress}
        disabled={isDisabled}
        android_ripple={{ color: rippleColor }}
        style={[containerStyle, style]}
      >
        {({ pressed }) => (
          <LinearGradient
            colors={[Colors.primaryMedium, Colors.primary]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={[styles.gradientFill, sizeConfig.container]}
          >
            {buttonContent(pressed)}
          </LinearGradient>
        )}
      </Pressable>
    );
  }

  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      android_ripple={{ color: rippleColor, borderless: false }}
      style={({ pressed }) => [
        containerStyle,
        // iOS state layer (opacity overlay — MD3 pattern)
        Platform.OS === 'ios' && pressed && !isDisabled && {
          opacity: resolvedVariant === 'filled' || resolvedVariant === 'danger' ? 0.88 : 0.92,
        },
        style,
      ]}
    >
      {({ pressed }) => buttonContent(pressed)}
    </Pressable>
  );
};

// ─── Size Configurations ─────────────────────────────────────

const SIZE_CONFIG = {
  sm: {
    container: { paddingVertical: 8, paddingHorizontal: 16, minHeight: 32 } as ViewStyle,
    text: { ...TypeScale.labelMedium, color: Colors.onPrimary } as TextStyle,
    iconSize: 14,
  },
  md: {
    container: { paddingVertical: 12, paddingHorizontal: 24, minHeight: 40 } as ViewStyle,
    text: { ...TypeScale.labelLarge, color: Colors.onPrimary } as TextStyle,
    iconSize: 18,
  },
  lg: {
    container: { paddingVertical: 15, paddingHorizontal: 28, minHeight: 48 } as ViewStyle,
    text: { ...TypeScale.labelLarge, fontSize: 15, color: Colors.onPrimary } as TextStyle,
    iconSize: 20,
  },
  xl: {
    container: { paddingVertical: 17, paddingHorizontal: 32, minHeight: 56 } as ViewStyle,
    text: { ...TypeScale.titleMedium, color: Colors.onPrimary } as TextStyle,
    iconSize: 22,
  },
};

// ─── Variant Configurations ───────────────────────────────────

const VARIANT_CONFIG: Record<string, { container: ViewStyle; textColor: string }> = {
  filled: {
    container: { backgroundColor: Colors.primary },
    textColor: Colors.onPrimary,
  },
  tonal: {
    container: { backgroundColor: Colors.secondaryContainer },
    textColor: Colors.onSecondaryContainer,
  },
  outlined: {
    container: {
      backgroundColor: 'transparent',
      borderWidth: 1,
      borderColor: Colors.outline,
    },
    textColor: Colors.primary,
  },
  ghost: {
    container: { backgroundColor: Colors.primaryContainer },
    textColor: Colors.primary,
  },
  danger: {
    container: { backgroundColor: Colors.error },
    textColor: Colors.onError,
  },
  success: {
    container: { backgroundColor: Colors.tertiary },
    textColor: Colors.onTertiary,
  },
};

const styles = StyleSheet.create({
  contentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  pressedScale: {
    transform: [{ scale: 0.97 }],
  },
  iconLeft: {},
  iconRight: {},
  gradientFill: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default Button;
