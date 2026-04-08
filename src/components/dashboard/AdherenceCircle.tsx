// ============================================================
// Adherence Circle Component — MD3
// Animated SVG ring using MD3 semantic color tokens
// ============================================================

import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, Animated } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { Colors } from '../../constants/colors';
import { TypeScale } from '../../constants/typography';
import AppText from '../common/AppText';

interface AdherenceCircleProps {
  percentage: number;
  size?: number;
  strokeWidth?: number;
  label?: string;
  sublabel?: string;
  showPercentage?: boolean;
  /** When true, renders text in onPrimary (white) for use on primary surfaces */
  onPrimary?: boolean;
}

const AdherenceCircle: React.FC<AdherenceCircleProps> = ({
  percentage,
  size = 140,
  strokeWidth = 12,
  label,
  sublabel,
  showPercentage = true,
  onPrimary = false,
}) => {
  const animatedValue = useRef(new Animated.Value(0)).current;

  const radius = (size - strokeWidth) / 2;
  const circumference = radius * 2 * Math.PI;
  const clampedPercentage = Math.min(100, Math.max(0, percentage));

  const getColor = () => {
    if (clampedPercentage >= 80) return Colors.tertiary;   // MD3 green
    if (clampedPercentage >= 60) return Colors.warning;
    return Colors.error;
  };

  const getLabel = () => {
    if (clampedPercentage >= 80) return 'Excellent';
    if (clampedPercentage >= 60) return 'Good';
    if (clampedPercentage >= 40) return 'Fair';
    return 'Poor';
  };

  useEffect(() => {
    Animated.timing(animatedValue, {
      toValue: clampedPercentage,
      duration: 1000,
      useNativeDriver: false,
    }).start();
  }, [percentage]);

  const strokeDashoffset = circumference - (clampedPercentage / 100) * circumference;
  const color = getColor();

  // Track background — very light on primary surface, tonal on white surface
  const trackColor = onPrimary ? 'rgba(255,255,255,0.2)' : Colors.surfaceContainerHigh;

  const textColor = onPrimary ? Colors.onPrimary : color;
  const sublabelColor = onPrimary ? 'rgba(255,255,255,0.75)' : Colors.onSurfaceVariant;

  return (
    <View style={[styles.container, { width: size, height: size }]}>
      <Svg width={size} height={size} style={styles.svg}>
        {/* Track */}
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={trackColor}
          strokeWidth={strokeWidth}
          fill="transparent"
        />
        {/* Progress */}
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={onPrimary ? Colors.onPrimary : color}
          strokeWidth={strokeWidth}
          fill="transparent"
          strokeDasharray={`${circumference} ${circumference}`}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </Svg>

      <View style={styles.centerContent}>
        {showPercentage && (
          <AppText style={[styles.percentage, { color: textColor }]}>
            {Math.round(clampedPercentage)}%
          </AppText>
        )}
        {(label || !showPercentage) && (
          <AppText style={[styles.label, { color: textColor }]}>
            {label || getLabel()}
          </AppText>
        )}
        {sublabel && (
          <AppText style={[styles.sublabel, { color: sublabelColor }]}>{sublabel}</AppText>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  svg: { position: 'absolute' },
  centerContent: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  percentage: {
    ...TypeScale.headlineSmall,
    lineHeight: undefined,
  },
  label: {
    ...TypeScale.labelSmall,
    marginTop: 2,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  sublabel: {
    ...TypeScale.labelSmall,
    marginTop: 2,
  },
});

export default AdherenceCircle;
