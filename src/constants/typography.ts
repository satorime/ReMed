// ============================================================
// MD3 Type Scale — Material You Typography
// Font: Roboto (system default on Android, matches MD3 spec)
// ============================================================
//
// MD3 type roles (Display → Label) replace the old named-size approach.
// Each role has: size, lineHeight, weight, and letterSpacing.
// ============================================================

import { Platform } from 'react-native';

// Roboto is pre-installed on Android; fallback to System on iOS
export const FontFamily = {
  regular: Platform.select({ android: 'Roboto', default: 'System' }),
  medium: Platform.select({ android: 'Roboto-Medium', default: 'System' }),
  bold: Platform.select({ android: 'Roboto-Bold', default: 'System' }),
};

// ─── MD3 Type Scale ──────────────────────────────────────────
export const TypeScale = {
  // Display — Hero headlines
  displayLarge:  { fontSize: 57, lineHeight: 64, fontWeight: '400' as const, letterSpacing: -0.25 },
  displayMedium: { fontSize: 45, lineHeight: 52, fontWeight: '400' as const, letterSpacing: 0 },
  displaySmall:  { fontSize: 36, lineHeight: 44, fontWeight: '400' as const, letterSpacing: 0 },

  // Headline — Section titles
  headlineLarge:  { fontSize: 32, lineHeight: 40, fontWeight: '400' as const, letterSpacing: 0 },
  headlineMedium: { fontSize: 28, lineHeight: 36, fontWeight: '400' as const, letterSpacing: 0 },
  headlineSmall:  { fontSize: 24, lineHeight: 32, fontWeight: '400' as const, letterSpacing: 0 },

  // Title — Card titles, important UI text
  titleLarge:  { fontSize: 22, lineHeight: 28, fontWeight: '500' as const, letterSpacing: 0 },
  titleMedium: { fontSize: 16, lineHeight: 24, fontWeight: '500' as const, letterSpacing: 0.15 },
  titleSmall:  { fontSize: 14, lineHeight: 20, fontWeight: '500' as const, letterSpacing: 0.1 },

  // Body — Standard reading text
  bodyLarge:  { fontSize: 16, lineHeight: 24, fontWeight: '400' as const, letterSpacing: 0.5 },
  bodyMedium: { fontSize: 14, lineHeight: 20, fontWeight: '400' as const, letterSpacing: 0.25 },
  bodySmall:  { fontSize: 12, lineHeight: 16, fontWeight: '400' as const, letterSpacing: 0.4 },

  // Label — Buttons, chips, captions
  labelLarge:  { fontSize: 14, lineHeight: 20, fontWeight: '500' as const, letterSpacing: 0.1 },
  labelMedium: { fontSize: 12, lineHeight: 16, fontWeight: '500' as const, letterSpacing: 0.5 },
  labelSmall:  { fontSize: 11, lineHeight: 16, fontWeight: '500' as const, letterSpacing: 0.5 },
} as const;

// ─── Backward-Compat Aliases ─────────────────────────────────
// Keeps existing screens compiling while we migrate to TypeScale

export const FontSize = {
  xs: 11,
  sm: 12,
  base: 14,
  md: 16,
  lg: 18,
  xl: 22,
  xxl: 28,
  xxxl: 32,
  display: 36,
  hero: 45,
};

export const FontSizeLarge = {
  xs: 13,
  sm: 14,
  base: 17,
  md: 19,
  lg: 22,
  xl: 26,
  xxl: 33,
  xxxl: 38,
  display: 43,
  hero: 54,
};

export const FontWeight = {
  regular: '400' as const,
  medium: '500' as const,
  semiBold: '500' as const, // MD3 uses 500 where MD2 used 600
  bold: '700' as const,
  extraBold: '700' as const,
};

export const LineHeight = {
  tight: 1.2,
  normal: 1.5,
  relaxed: 1.7,
  loose: 2.0,
};

// ─── MD3 Easing ──────────────────────────────────────────────
// cubic-bezier(0.2, 0, 0, 1) — "Emphasized Decelerate"
// Use in Animated.timing for authentic MD3 motion
export const MD3Easing = {
  standard: [0.2, 0, 0, 1] as [number, number, number, number],
  standardDecelerate: [0, 0, 0, 1] as [number, number, number, number],
  standardAccelerate: [0.3, 0, 1, 1] as [number, number, number, number],
};

export const MD3Duration = {
  short1: 50,
  short2: 100,
  short3: 150,
  short4: 200,
  medium1: 250,
  medium2: 300,  // standard card transitions
  medium3: 350,
  medium4: 400,
  long1: 450,
  long2: 500,    // large surface transitions
};
