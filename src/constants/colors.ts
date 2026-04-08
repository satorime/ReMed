// ============================================================
// Material You (MD3) Color System
// Seed: Medical Blue #1565C0 — Tonal palette derived via MD3 rules
// ============================================================
//
// Key MD3 principle: tonal surfaces replace pure white.
// NEVER use #FFFFFF as a background — always use surface tokens.
// ============================================================

export const Colors = {
  // ─── Primary (Blue Medical) ──────────────────────────────
  primary: '#1A5EBE',           // P-40 — main interactive color
  onPrimary: '#FFFFFF',
  primaryContainer: '#D6E4FF',  // P-90 — light container (chips, pills, highlights)
  onPrimaryContainer: '#001849', // P-10

  // ─── Secondary (Blue-Gray) ───────────────────────────────
  secondary: '#525E72',
  onSecondary: '#FFFFFF',
  secondaryContainer: '#D6E4F8', // light blue-gray pill backgrounds
  onSecondaryContainer: '#0F1D2B',

  // ─── Tertiary (Medical Green) ────────────────────────────
  tertiary: '#2E7C34',
  onTertiary: '#FFFFFF',
  tertiaryContainer: '#B6F0B2',
  onTertiaryContainer: '#002107',

  // ─── Error ───────────────────────────────────────────────
  error: '#BA1A1A',
  onError: '#FFFFFF',
  errorContainer: '#FFDAD6',
  onErrorContainer: '#410002',

  // ─── Warning (Amber tonal) ───────────────────────────────
  warning: '#7D5700',
  warningContainer: '#FFDEA5',
  onWarningContainer: '#271900',

  // ─── Surface System ──────────────────────────────────────
  // MD3 surface hierarchy: background → surfaceContainer → surfaceContainerHigh
  background: '#F7FAFF',         // slightly blue-tinted off-white — NEVER pure #FFF
  surface: '#F7FAFF',            // = background in MD3 light
  surfaceContainer: '#EAEFF8',   // default card/container background
  surfaceContainerLow: '#DCE4F2',// inputs, recessed surfaces
  surfaceContainerHigh: '#CDD7EB',// elevated cards
  surfaceTint: '#1A5EBE',        // primary color applied as tint overlay

  // ─── On-Surface Text ─────────────────────────────────────
  onSurface: '#191C20',          // near-black with warmth (NOT pure #000)
  onSurfaceVariant: '#43474E',   // secondary/muted text

  // ─── Outline ─────────────────────────────────────────────
  outline: '#73777F',            // borders, dividers
  outlineVariant: '#C3C7D0',     // subtle separators

  // ─── Scrim / Overlay ─────────────────────────────────────
  scrim: 'rgba(0,0,0,0.4)',

  // ─── Shadows ─────────────────────────────────────────────
  shadow: 'rgba(25,28,32,0.08)',
  shadowMd: 'rgba(25,28,32,0.14)',

  // ─── Medicine Status (mapped to MD3 semantic) ────────────
  taken: '#2E7C34',              // = tertiary (success/green)
  takenContainer: '#B6F0B2',
  missed: '#BA1A1A',             // = error
  missedContainer: '#FFDAD6',
  skipped: '#7D5700',            // = warning
  skippedContainer: '#FFDEA5',
  pending: '#1A5EBE',            // = primary

  // ─── Medicine Color Tags ─────────────────────────────────
  medicineColors: [
    '#1A5EBE', // primary blue
    '#2E7C34', // tertiary green
    '#6750A4', // MD3 reference purple
    '#7D5260', // mauve/rose
    '#E65100', // deep orange
    '#00695C', // teal
    '#37474F', // blue-gray
    '#1B5E20', // deep green
  ],

  // ─── Backward-Compat Aliases (so older files still compile) ──
  // These point to MD3 equivalents so screens using old names still work
  primaryMedium: '#2672CE',
  primaryLight: '#AAC7FF',
  primaryLighter: '#D6E4FF',    // = primaryContainer
  primaryLightest: '#EBF1FF',   // lightest tint
  primaryDark: '#003F98',
  offWhite: '#F7FAFF',          // = surface
  white: '#FFFFFF',
  surfaceAlt: '#EAEFF8',        // = surfaceContainer
  textPrimary: '#191C20',       // = onSurface
  textBody: '#191C20',
  textSecondary: '#43474E',     // = onSurfaceVariant
  textMuted: '#73777F',         // = outline
  textOnPrimary: '#FFFFFF',
  border: '#C3C7D0',            // = outlineVariant
  borderLight: '#DCE4F2',       // = surfaceContainerLow
  divider: '#EAEFF8',           // = surfaceContainer
  successLight: '#B6F0B2',      // = tertiaryContainer
  errorLight: '#FFDAD6',        // = errorContainer
  warningLight: '#FFDEA5',      // = warningContainer
  infoLight: '#D6E4FF',         // = primaryContainer
  info: '#1A5EBE',              // = primary
  success: '#2E7C34',           // = tertiary
  secondaryLight: '#5A9E5E',

  // ─── High-Contrast Accessibility Overrides ───────────────
  // Used by ThemeContext when isHighContrast = true
  highContrast: {
    primary: '#003399',       // deeper blue for AAA contrast
    background: '#FFFFFF',    // pure white for max contrast
    text: '#000000',          // pure black body text
    border: '#000000',        // fully opaque borders
  },

  // ─── Gradient Definitions ────────────────────────────────
  gradients: {
    primary: ['#1A5EBE', '#003F98'],
    hero: ['#1A5EBE', '#0D3A8A'],
    tertiary: ['#2E7C34', '#1B5220'],
    container: ['#EAEFF8', '#F7FAFF'],
  },

  // ─── Chart Colors ────────────────────────────────────────
  chart: {
    taken: '#2E7C34',
    missed: '#BA1A1A',
    skipped: '#7D5700',
    grid: '#DCE4F2',
    label: '#43474E',
  },
} as const;

export type ColorKey = keyof typeof Colors;
