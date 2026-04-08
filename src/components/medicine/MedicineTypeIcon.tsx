// ============================================================
// Medicine Type Icon Component
// Visual icon for each medicine type (tablet, capsule, etc.)
// ============================================================

import React from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { MedicineType } from '../../types';
import { Colors } from '../../constants/colors';
import { FontSize } from '../../constants/typography';
import AppText from '../common/AppText';

interface MedicineTypeIconProps {
  type: MedicineType;
  color?: string;
  size?: number;
  showLabel?: boolean;
  style?: ViewStyle;
}

// Icon mapping for each medicine type
const TYPE_ICONS: Record<MedicineType, keyof typeof Ionicons.glyphMap> = {
  tablet: 'medical',
  capsule: 'ellipse',
  syrup: 'flask',
  injection: 'fitness',
  drops: 'water',
  inhaler: 'cloud',
};

const TYPE_LABELS: Record<MedicineType, string> = {
  tablet: 'Tablet',
  capsule: 'Capsule',
  syrup: 'Syrup',
  injection: 'Injection',
  drops: 'Drops',
  inhaler: 'Inhaler',
};

const MedicineTypeIcon: React.FC<MedicineTypeIconProps> = ({
  type,
  color = Colors.primary,
  size = 24,
  showLabel = false,
  style,
}) => {
  const icon = TYPE_ICONS[type] ?? 'medical';
  const label = TYPE_LABELS[type] ?? type;

  return (
    <View style={[styles.container, style]}>
      <View
        style={[
          styles.iconBg,
          { backgroundColor: `${color}18`, width: size + 16, height: size + 16, borderRadius: (size + 16) / 2 },
        ]}
      >
        <Ionicons name={icon} size={size} color={color} />
      </View>
      {showLabel && (
        <AppText style={[styles.label, { color }]}>{label}</AppText>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
  },
  iconBg: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontSize: FontSize.xs,
    marginTop: 4,
    textAlign: 'center',
  },
});

export default MedicineTypeIcon;
