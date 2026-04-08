// ============================================================
// Patient Card — MD3
// surfaceContainer card, tonal adherence display, Pressable
// ============================================================

import React from 'react';
import { View, StyleSheet, Pressable, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Patient } from '../../types';
import { Colors } from '../../constants/colors';
import { TypeScale } from '../../constants/typography';
import AdherenceCircle from '../dashboard/AdherenceCircle';
import { format } from 'date-fns';
import AppText from '../common/AppText';

interface PatientCardProps {
  patient: Patient;
  onPress: () => void;
}

const PatientCard: React.FC<PatientCardProps> = ({ patient, onPress }) => (
  <Pressable
    style={({ pressed }) => [styles.card, pressed && { opacity: 0.85 }]}
    onPress={onPress}
    android_ripple={{ color: `${Colors.primary}14` }}
  >
    {/* Header */}
    <View style={styles.header}>
      {/* Avatar */}
      <View style={styles.avatar}>
        <Ionicons name="person" size={28} color={Colors.primary} />
      </View>

      {/* Patient Info */}
      <View style={styles.patientInfo}>
        <AppText style={styles.patientName}>{patient.name}</AppText>
        <AppText style={styles.patientMeta}>
          {patient.age} yrs • {patient.gender === 'male' ? 'M' : 'F'} • Room {patient.roomNumber}
        </AppText>
        <AppText style={styles.condition} numberOfLines={1}>
          {patient.condition}
        </AppText>
      </View>

      {/* Adherence ring */}
      <AdherenceCircle
        percentage={patient.adherenceScore}
        size={60}
        strokeWidth={6}
        showPercentage
      />
    </View>

    {/* Divider */}
    <View style={styles.divider} />

    {/* Footer */}
    <View style={styles.footer}>
      <View style={styles.footerItem}>
        <Ionicons name="medical-outline" size={14} color={Colors.onSurfaceVariant} />
        <AppText style={styles.footerText}>{patient.medicines?.length ?? 0} medicines</AppText>
      </View>

      {patient.allergies.length > 0 && (
        <View style={[styles.footerItem, styles.allergyTag]}>
          <Ionicons name="warning-outline" size={13} color={Colors.warning} />
          <AppText style={[styles.footerText, { color: Colors.warning }]}>
            Allergies: {patient.allergies.slice(0, 2).join(', ')}
            {patient.allergies.length > 2 ? '…' : ''}
          </AppText>
        </View>
      )}

      <View style={styles.footerItem}>
        <Ionicons name="time-outline" size={14} color={Colors.onSurfaceVariant} />
        <AppText style={styles.footerText}>
          Admitted {format(patient.admissionDate, 'MMM d')}
        </AppText>
      </View>
    </View>
  </Pressable>
);

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.surfaceContainer,
    borderRadius: 16,
    marginBottom: 12,
    overflow: 'hidden',
    ...Platform.select({
      android: { elevation: 2 },
      ios: {
        shadowColor: Colors.shadow,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.7,
        shadowRadius: 6,
      },
    }),
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    gap: 12,
  },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: Colors.primaryContainer,
    alignItems: 'center',
    justifyContent: 'center',
  },
  patientInfo: { flex: 1, gap: 2 },
  patientName: { ...TypeScale.titleSmall, color: Colors.onSurface },
  patientMeta: { ...TypeScale.labelSmall, color: Colors.onSurfaceVariant },
  condition: { ...TypeScale.bodySmall, color: Colors.onSurfaceVariant, fontStyle: 'italic' },
  divider: { height: 1, backgroundColor: Colors.outlineVariant, marginHorizontal: 14 },
  footer: {
    flexDirection: 'row',
    padding: 12,
    gap: 14,
    flexWrap: 'wrap',
    alignItems: 'center',
  },
  footerItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  footerText: { ...TypeScale.labelSmall, color: Colors.onSurfaceVariant },
  allergyTag: {
    backgroundColor: Colors.warningContainer,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
});

export default PatientCard;
