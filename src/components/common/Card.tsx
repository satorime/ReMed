// ============================================================
// MD3 Card Component
// Three variants per MD3 spec:
//   elevated  — shadow on surface background
//   filled    — tonal surface container (default)
//   outlined  — thin border, no shadow
// Generous 24px radius (MD3 "large" shape token).
// ============================================================

import React from 'react';
import { View, StyleSheet, ViewStyle, Pressable, Platform } from 'react-native';
import { Colors } from '../../constants/colors';
import { useTheme } from '../../contexts/ThemeContext';

type CardVariant = 'elevated' | 'filled' | 'outlined';

interface CardProps {
  children: React.ReactNode;
  style?: ViewStyle;
  onPress?: () => void;
  padding?: number;
  variant?: CardVariant;
  borderRadius?: number;
  backgroundColor?: string;
  // legacy props
  elevated?: boolean;
  borderColor?: string;
  borderWidth?: number;
}

const Card: React.FC<CardProps> = ({
  children,
  style,
  onPress,
  padding = 16,
  variant = 'elevated',
  borderRadius = 24,          // MD3 "Large" shape token
  backgroundColor,
  elevated,                   // legacy: if true → elevated variant
  borderColor,
  borderWidth,
}) => {
  const { isHighContrast } = useTheme();

  // Resolve legacy elevated prop
  const resolvedVariant: CardVariant =
    elevated === true ? 'elevated' :
    elevated === false ? 'filled' :
    variant;

  const bgColor = backgroundColor ?? (
    resolvedVariant === 'outlined' ? Colors.surface : Colors.surfaceContainer
  );

  const cardStyle: ViewStyle = {
    borderRadius,
    padding,
    backgroundColor: isHighContrast ? Colors.highContrast.background : bgColor,
    // Border — always visible in high contrast mode
    ...(isHighContrast
      ? { borderWidth: 1.5, borderColor: Colors.highContrast.border }
      : resolvedVariant === 'outlined' || borderColor
      ? { borderWidth: borderWidth ?? 1, borderColor: borderColor ?? Colors.outlineVariant }
      : {}),
    // Elevation (MD3 uses tonal surfaces + subtle shadow)
    ...(resolvedVariant === 'elevated'
      ? Platform.select({
          android: { elevation: 2 },
          ios: {
            shadowColor: Colors.shadow,
            shadowOffset: { width: 0, height: 1 },
            shadowOpacity: 1,
            shadowRadius: 6,
          },
        })
      : {}),
    overflow: 'hidden',
  };

  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        android_ripple={{
          color: `${Colors.primary}18`,
          borderless: false,
        }}
        style={({ pressed }) => [
          cardStyle,
          pressed && Platform.OS === 'ios' && styles.pressedIOS,
          style,
        ]}
      >
        {children}
      </Pressable>
    );
  }

  return <View style={[cardStyle, style]}>{children}</View>;
};

const styles = StyleSheet.create({
  pressedIOS: {
    opacity: 0.94,
    transform: [{ scale: 0.99 }],
  },
});

export default Card;
