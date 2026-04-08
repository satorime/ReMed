// ============================================================
// Health Tip Card — MD3
// Uses tertiaryContainer tonal surface instead of gradient
// ============================================================

import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../constants/colors';
import { TypeScale } from '../../constants/typography';
import AppText from '../common/AppText';

interface HealthTipProps {
  tip: string;
  icon?: keyof typeof Ionicons.glyphMap;
  category?: string;
}

const HealthTip: React.FC<HealthTipProps> = ({
  tip,
  icon = 'bulb-outline',
  category = 'Health Tip',
}) => (
  <View style={styles.container}>
    <View style={styles.header}>
      <View style={styles.iconBg}>
        <Ionicons name={icon} size={18} color={Colors.tertiary} />
      </View>
      <AppText style={styles.category}>{category}</AppText>
    </View>
    <AppText style={styles.tipText}>{tip}</AppText>
  </View>
);

const styles = StyleSheet.create({
  container: {
    borderRadius: 16,
    padding: 16,
    gap: 10,
    backgroundColor: Colors.tertiaryContainer,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconBg: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: `${Colors.tertiary}20`,
    alignItems: 'center',
    justifyContent: 'center',
  },
  category: {
    ...TypeScale.labelMedium,
    color: Colors.tertiary,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  tipText: {
    ...TypeScale.bodyMedium,
    color: Colors.onSurface,
    lineHeight: 22,
  },
});

export default HealthTip;
