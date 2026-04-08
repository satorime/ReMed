// ============================================================
// Today Medicine Item — MD3
// surfaceContainer card, pill action buttons, tonal status badges
// ============================================================

import React, { useState } from 'react';
import { View, StyleSheet, Pressable, Alert, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AdherenceRecord, AdherenceStatus, MedicineType } from '../../types';
import { Colors } from '../../constants/colors';
import { TypeScale } from '../../constants/typography';
import { markAsTaken, markAsSkipped } from '../../services/adherenceService';
import { format } from 'date-fns';
import AppText from '../common/AppText';

interface TodayMedicineItemProps {
  record: AdherenceRecord;
  onStatusChange?: () => void;
}

const TYPE_ICONS: Record<MedicineType, keyof typeof Ionicons.glyphMap> = {
  tablet: 'medical',
  capsule: 'ellipse',
  syrup: 'flask',
  injection: 'fitness',
  drops: 'water',
  inhaler: 'cloud',
};

// MD3 semantic color sets per status
const STATUS_CONFIG: Record<AdherenceStatus, {
  color: string;
  bg: string;
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
}> = {
  taken:   { color: Colors.tertiary,  bg: Colors.tertiaryContainer,  icon: 'checkmark-circle', label: 'Taken'   },
  missed:  { color: Colors.error,     bg: Colors.errorContainer,     icon: 'close-circle',     label: 'Missed'  },
  skipped: { color: Colors.warning,   bg: Colors.warningContainer,   icon: 'arrow-forward-circle', label: 'Skipped' },
  pending: { color: Colors.primary,   bg: Colors.primaryContainer,   icon: 'time',             label: 'Pending' },
};

const TodayMedicineItem: React.FC<TodayMedicineItemProps> = ({ record, onStatusChange }) => {
  const [isLoading, setIsLoading] = useState(false);
  const [currentStatus, setCurrentStatus] = useState<AdherenceStatus>(record.status);

  const statusConfig = STATUS_CONFIG[currentStatus];
  const isPending = currentStatus === 'pending';

  const handleMarkTaken = async () => {
    if (!isPending) return;
    setIsLoading(true);
    try {
      await markAsTaken(record.id);
      setCurrentStatus('taken');
      onStatusChange?.();
    } catch {
      Alert.alert('Error', 'Could not mark as taken. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSkip = async () => {
    if (!isPending) return;
    Alert.alert(
      'Skip Dose',
      `Are you sure you want to skip ${record.medicineName}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Skip',
          style: 'destructive',
          onPress: async () => {
            setIsLoading(true);
            try {
              await markAsSkipped(record.id);
              setCurrentStatus('skipped');
              onStatusChange?.();
            } catch {
              Alert.alert('Error', 'Could not skip dose. Please try again.');
            } finally {
              setIsLoading(false);
            }
          },
        },
      ]
    );
  };

  const scheduledTime = record.scheduledTime
    ? format(new Date(record.scheduledTime), 'h:mm a')
    : '';

  return (
    <View style={styles.container}>
      {/* Status accent bar */}
      <View style={[styles.accentBar, { backgroundColor: statusConfig.color }]} />

      {/* Medicine Icon + Info */}
      <View style={styles.leftSection}>
        <View style={[styles.iconBg, { backgroundColor: statusConfig.bg }]}>
          <Ionicons
            name={TYPE_ICONS[record.medicineType] ?? 'medical'}
            size={20}
            color={statusConfig.color}
          />
        </View>

        <View style={styles.infoBlock}>
          <AppText style={styles.medicineName} numberOfLines={1}>
            {record.medicineName}
          </AppText>
          <View style={styles.metaRow}>
            <Ionicons name="time-outline" size={12} color={Colors.onSurfaceVariant} />
            <AppText style={styles.metaText}>{scheduledTime}</AppText>
          </View>
        </View>
      </View>

      {/* Action / Status area */}
      <View style={styles.rightSection}>
        {isPending ? (
          <View style={styles.actionRow}>
            <Pressable
              style={({ pressed }) => [styles.takeBtn, pressed && { opacity: 0.85 }]}
              onPress={handleMarkTaken}
              disabled={isLoading}
              android_ripple={{ color: `${Colors.tertiary}30` }}
            >
              <Ionicons name="checkmark" size={14} color={Colors.onTertiary} />
              <AppText style={styles.takeBtnText}>Take</AppText>
            </Pressable>
            <Pressable
              style={({ pressed }) => [styles.skipBtn, pressed && { opacity: 0.8 }]}
              onPress={handleSkip}
              disabled={isLoading}
              android_ripple={{ color: `${Colors.outline}25` }}
            >
              <AppText style={styles.skipBtnText}>Skip</AppText>
            </Pressable>
          </View>
        ) : (
          <View style={[styles.statusBadge, { backgroundColor: statusConfig.bg }]}>
            <Ionicons name={statusConfig.icon} size={14} color={statusConfig.color} />
            <AppText style={[styles.statusText, { color: statusConfig.color }]}>
              {statusConfig.label}
            </AppText>
          </View>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surfaceContainer,
    borderRadius: 16,
    marginBottom: 10,
    overflow: 'hidden',
    ...Platform.select({
      android: { elevation: 1 },
      ios: {
        shadowColor: Colors.shadow,
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.6,
        shadowRadius: 4,
      },
    }),
  },
  accentBar: { width: 4, alignSelf: 'stretch' },
  leftSection: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
  },
  iconBg: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoBlock: { flex: 1, gap: 3 },
  medicineName: {
    ...TypeScale.titleSmall,
    color: Colors.onSurface,
  },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  metaText: { ...TypeScale.labelSmall, color: Colors.onSurfaceVariant },
  rightSection: { alignItems: 'flex-end', paddingRight: 12 },
  actionRow: { flexDirection: 'row', gap: 6 },
  takeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: Colors.tertiary,
    gap: 4,
    overflow: 'hidden',
  },
  takeBtnText: { ...TypeScale.labelMedium, color: Colors.onTertiary },
  skipBtn: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: Colors.outline,
    overflow: 'hidden',
  },
  skipBtnText: { ...TypeScale.labelMedium, color: Colors.onSurfaceVariant },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  statusText: { ...TypeScale.labelSmall },
});

export default React.memo(TodayMedicineItem);
