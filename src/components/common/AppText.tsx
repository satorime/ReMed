// ============================================================
// AppText — Accessibility-aware Text wrapper
// Replaces React Native's Text throughout the app so that
// High Contrast Mode and Large Text Mode actually take effect.
//
// • Large Text:   multiplies every fontSize in the resolved
//                 style by LARGE_SCALE (1.3×)
// • High Contrast: overrides muted/secondary text colors to
//                 pure black so they pass WCAG AAA
// ============================================================

import React from 'react';
import { Text, StyleSheet, TextProps, TextStyle } from 'react-native';
import { useTheme } from '../../contexts/ThemeContext';
import { Colors } from '../../constants/colors';

// ── scale factor applied to every fontSize when Large Text is on ──
const LARGE_SCALE = 1.3;

// Colors considered "low contrast" that should be bumped to black
// in High Contrast mode. We compare as lowercase hex strings.
const MUTED_COLORS = new Set([
  Colors.onSurfaceVariant?.toLowerCase(),
  Colors.textMuted?.toLowerCase(),
  Colors.textSecondary?.toLowerCase(),
  'rgba(255,255,255,0.75)',
  'rgba(255,255,255,0.80)',
  'rgba(255,255,255,0.65)',
]);

const AppText: React.FC<TextProps> = ({ style, children, ...rest }) => {
  const { isLargeText, isHighContrast } = useTheme();

  // Resolve StyleSheet IDs → plain object so we can read fontSize/color
  const flat: TextStyle = StyleSheet.flatten(style) ?? {};

  const overrides: TextStyle = {};

  if (isLargeText) {
    if (typeof flat.fontSize === 'number') {
      overrides.fontSize = Math.round(flat.fontSize * LARGE_SCALE);
    }
    if (typeof flat.lineHeight === 'number') {
      overrides.lineHeight = Math.round(flat.lineHeight * LARGE_SCALE);
    }
  }

  if (isHighContrast) {
    const c = typeof flat.color === 'string' ? flat.color.toLowerCase() : null;
    if (c && MUTED_COLORS.has(c)) {
      overrides.color = Colors.highContrast.text; // pure black
    }
  }

  const hasOverrides = Object.keys(overrides).length > 0;

  return (
    <Text
      style={hasOverrides ? [style, overrides] : style}
      allowFontScaling={false}   // we handle scaling ourselves
      {...rest}
    >
      {children}
    </Text>
  );
};

export default AppText;
