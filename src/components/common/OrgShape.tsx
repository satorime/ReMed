// ============================================================
// Organic Shape Component — MD3 Background Decoration
// Simulates the "blurred organic shape" signature of Material You.
//
// In CSS these are blur-3xl circles at 10-20% opacity.
// In React Native: large rounded views at low opacity.
// They create ambient color fields that make surfaces feel alive.
// ============================================================

import React from 'react';
import { View, ViewStyle } from 'react-native';

interface OrgShapeProps {
  color: string;
  size?: number;
  opacity?: number;
  style?: ViewStyle;
  borderRadius?: number;
}

/** A single ambient color blob — use 2-3 per hero section */
export const OrgShape: React.FC<OrgShapeProps> = ({
  color,
  size = 280,
  opacity = 0.12,
  style,
  borderRadius,
}) => (
  <View
    style={[
      {
        position: 'absolute',
        width: size,
        height: size,
        borderRadius: borderRadius ?? size / 2,
        backgroundColor: color,
        opacity,
      },
      style,
    ]}
    pointerEvents="none"
    aria-hidden
  />
);

// ─── Preset Compositions ─────────────────────────────────────

import { Colors } from '../../constants/colors';

/** Standard 3-blob hero background for primary-colored headers */
export const PrimaryHeroShapes: React.FC = () => (
  <>
    {/* Top-right warm blob */}
    <OrgShape
      color={Colors.primaryContainer}
      size={300}
      opacity={0.25}
      style={{ top: -80, right: -80 }}
    />
    {/* Bottom-left cooler blob */}
    <OrgShape
      color={Colors.onPrimary}
      size={220}
      opacity={0.08}
      style={{ bottom: -40, left: -60 }}
    />
    {/* Center ambient */}
    <OrgShape
      color={Colors.primaryContainer}
      size={160}
      opacity={0.15}
      borderRadius={60}
      style={{ top: '30%', right: -30, transform: [{ rotate: '20deg' }] }}
    />
  </>
);

/** Ambient shapes for surface/white background screens */
export const SurfaceHeroShapes: React.FC = () => (
  <>
    <OrgShape
      color={Colors.primary}
      size={320}
      opacity={0.07}
      style={{ top: -100, right: -80 }}
    />
    <OrgShape
      color={Colors.tertiary}
      size={200}
      opacity={0.06}
      style={{ top: 40, left: -80 }}
    />
    <OrgShape
      color={Colors.secondaryContainer}
      size={180}
      opacity={0.14}
      borderRadius={70}
      style={{ bottom: -40, right: -20, transform: [{ rotate: '-15deg' }] }}
    />
  </>
);

/** Subtle shapes for section backgrounds (not full hero) */
export const SectionShapes: React.FC<{ tint?: string }> = ({ tint }) => (
  <>
    <OrgShape
      color={tint ?? Colors.primary}
      size={200}
      opacity={0.08}
      style={{ top: -60, right: -60 }}
    />
    <OrgShape
      color={tint ?? Colors.tertiary}
      size={140}
      opacity={0.06}
      style={{ bottom: -40, left: -40 }}
    />
  </>
);
