// ============================================================
// Medicine Card — MD3
// surfaceContainer background, 16px radius, tonal status badges,
// Pressable with android_ripple
// ============================================================

import React from 'react';
import { View, StyleSheet, Pressable, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Medicine } from '../../types';
import { Colors } from '../../constants/colors';
import { TypeScale } from '../../constants/typography';
import { FREQUENCY_LABELS } from '../../constants/sampleData';
import MedicineTypeIcon from './MedicineTypeIcon';
import { format } from 'date-fns';
import AppText from '../common/AppText';

interface MedicineCardProps {
  medicine: Medicine;
  onPress: () => void;
  onDelete?: () => void;
  showActions?: boolean;
}

const MedicineCard: React.FC<MedicineCardProps> = ({
  medicine,
  onPress,
  onDelete,
  showActions = false,
}) => {
  const isExpired = medicine.endDate < new Date();
  const color = medicine.color || Colors.primary;
  const frequencyLabel = FREQUENCY_LABELS[medicine.frequency] ?? medicine.frequency;

  return (
    <Pressable
      style={({ pressed }) => [
        styles.card,
        isExpired && styles.cardExpired,
        pressed && { opacity: 0.85 },
      ]}
      onPress={onPress}
      android_ripple={{ color: `${Colors.primary}14` }}
    >
      {/* Left accent bar — medicine's own color */}
      <View style={[styles.colorBar, { backgroundColor: color }]} />

      <View style={styles.content}>
        {/* Header row */}
        <View style={styles.headerRow}>
          <MedicineTypeIcon type={medicine.type} color={color} size={18} />
          <View style={styles.titleBlock}>
            <AppText style={styles.medicineName} numberOfLines={1}>
              {medicine.name}
            </AppText>
            <AppText style={styles.dosage}>{medicine.dosage}</AppText>
          </View>
          {isExpired && (
            <View style={styles.expiredBadge}>
              <AppText style={styles.expiredText}>Expired</AppText>
            </View>
          )}
        </View>

        {/* Info row */}
        <View style={styles.infoRow}>
          <View style={styles.infoItem}>
            <Ionicons name="time-outline" size={13} color={Colors.onSurfaceVariant} />
            <AppText style={styles.infoText}>{frequencyLabel}</AppText>
          </View>
          {medicine.times.length > 0 && (
            <View style={styles.infoItem}>
              <Ionicons name="alarm-outline" size={13} color={Colors.onSurfaceVariant} />
              <AppText style={styles.infoText}>{medicine.times.join(', ')}</AppText>
            </View>
          )}
        </View>

        {/* Date range */}
        <View style={styles.dateRow}>
          <Ionicons name="calendar-outline" size={12} color={Colors.onSurfaceVariant} />
          <AppText style={styles.dateText} numberOfLines={1}>
            {format(medicine.startDate, 'MMM d')} – {format(medicine.endDate, 'MMM d, yyyy')}
          </AppText>
        </View>

        {/* Interactions warning */}
        {medicine.interactions && medicine.interactions.length > 0 && (
          <View style={styles.warningRow}>
            <Ionicons name="warning-outline" size={13} color={Colors.warning} />
            <AppText style={styles.warningText}>Drug interaction warning</AppText>
          </View>
        )}
      </View>

      <View style={styles.rightSection}>
        <Ionicons name="chevron-forward" size={18} color={Colors.onSurfaceVariant} />
      </View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.surfaceContainer,
    borderRadius: 16,
    flexDirection: 'row',
    marginBottom: 12,
    overflow: 'hidden',
    ...Platform.select({
      android: { elevation: 1 },
      ios: {
        shadowColor: Colors.shadow,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.6,
        shadowRadius: 6,
      },
    }),
  },
  cardExpired: { opacity: 0.55 },
  colorBar: { width: 4 },
  content: { flex: 1, padding: 14, gap: 6 },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  titleBlock: { flex: 1 },
  medicineName: { ...TypeScale.titleSmall, color: Colors.onSurface },
  dosage: { ...TypeScale.bodySmall, color: Colors.onSurfaceVariant, marginTop: 1 },
  expiredBadge: {
    backgroundColor: Colors.errorContainer,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  expiredText: { ...TypeScale.labelSmall, color: Colors.error },
  infoRow: { flexDirection: 'row', gap: 14, flexWrap: 'wrap' },
  infoItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  infoText: { ...TypeScale.labelSmall, color: Colors.onSurfaceVariant },
  dateRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  dateText: { ...TypeScale.labelSmall, color: Colors.onSurfaceVariant },
  warningRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.warningContainer,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 3,
    alignSelf: 'flex-start',
  },
  warningText: { ...TypeScale.labelSmall, color: Colors.warning },
  rightSection: { justifyContent: 'center', paddingRight: 12 },
});

export default React.memo(MedicineCard);
