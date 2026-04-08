// ============================================================
// Medicine Detail Screen
// Full details, adherence history, edit/delete actions
// ============================================================

import React, { useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Pressable,
  Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';

import { useAuth } from '../../contexts/AuthContext';
import { getMedicine, deleteMedicine } from '../../services/medicineService';
import { getMedicineAdherence, deleteAdherenceForDeletedMedicine } from '../../services/adherenceService';
import { cancelMedicineNotifications } from '../../services/notificationService';
import { Medicine, AdherenceRecord, MedicineStackParamList } from '../../types';
import { Colors } from '../../constants/colors';
import { TypeScale } from '../../constants/typography';
import { FREQUENCY_LABELS, MEDICINE_TYPE_LABELS } from '../../constants/sampleData';
import { formatDate, formatTimeString } from '../../utils/dateUtils';

import MedicineTypeIcon from '../../components/medicine/MedicineTypeIcon';
import Card from '../../components/common/Card';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import AdherenceCircle from '../../components/dashboard/AdherenceCircle';
import AppText from '../../components/common/AppText';

type DetailRoute = RouteProp<MedicineStackParamList, 'MedicineDetail'>;

const MedicineDetailScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<DetailRoute>();
  const { medicineId } = route.params;
  const { user } = useAuth();

  const [medicine, setMedicine] = useState<Medicine | null>(null);
  const [history, setHistory] = useState<AdherenceRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const isPatient = user?.role === 'patient'; // read-only: no edit/delete

  useEffect(() => {
    loadData();
  }, [medicineId]);

  const loadData = async () => {
    try {
      const [med, hist] = await Promise.all([
        getMedicine(medicineId),
        getMedicineAdherence(user?.uid ?? '', medicineId, 14),
      ]);
      setMedicine(med);
      setHistory(hist);
    } catch (error) {
      Alert.alert('Error', 'Failed to load medicine details.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = () => {
    if (!medicine) return;
    Alert.alert(
      'Remove Medicine',
      `Remove ${medicine.name}? All associated reminders and records will be kept for history.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: async () => {
            try {
              await cancelMedicineNotifications(medicine);
              await deleteMedicine(medicine.id);
              await deleteAdherenceForDeletedMedicine(medicine.userId, medicine.id);
              navigation.goBack();
            } catch {
              Alert.alert('Error', 'Could not remove medicine.');
            }
          },
        },
      ]
    );
  };

  const adherencePercentage = (() => {
    if (history.length === 0) return 0;
    const taken = history.filter((r) => r.status === 'taken').length;
    return Math.round((taken / history.length) * 100);
  })();

  if (isLoading) return <LoadingSpinner fullScreen />;
  if (!medicine) return null;

  const color = medicine.color || Colors.primary;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Header — solid tonal surface using medicine color */}
        <View style={[styles.header, { backgroundColor: color }]}>
          <View style={styles.headerNav}>
            <Pressable onPress={() => navigation.goBack()} style={styles.navBtn} android_ripple={{ color: 'rgba(255,255,255,0.3)', borderless: true }}>
              <Ionicons name="arrow-back" size={24} color={Colors.onPrimary} />
            </Pressable>
            {!isPatient && (
              <View style={styles.headerNavRight}>
                <Pressable onPress={() => navigation.navigate('AddMedicine', { medicineId })} style={styles.navBtn} android_ripple={{ color: 'rgba(255,255,255,0.3)', borderless: true }}>
                  <Ionicons name="pencil-outline" size={22} color={Colors.onPrimary} />
                </Pressable>
                <Pressable onPress={handleDelete} style={styles.navBtn} android_ripple={{ color: 'rgba(255,255,255,0.3)', borderless: true }}>
                  <Ionicons name="trash-outline" size={22} color={Colors.onPrimary} />
                </Pressable>
              </View>
            )}
          </View>

          <View style={styles.headerContent}>
            <MedicineTypeIcon type={medicine.type} color={Colors.onPrimary} size={36} />
            <AppText style={styles.medicineName}>{medicine.name}</AppText>
            <AppText style={styles.medicineDosage}>{medicine.dosage}</AppText>
            <View style={styles.typeBadge}>
              <AppText style={styles.typeBadgeText}>{MEDICINE_TYPE_LABELS[medicine.type]}</AppText>
            </View>
            {(medicine as any).addedByNurse && (
              <View style={[styles.typeBadge, { backgroundColor: 'rgba(255,255,255,0.15)', marginTop: 4 }]}>
                <Ionicons name="shield-checkmark-outline" size={13} color={Colors.onPrimary} />
                <AppText style={[styles.typeBadgeText, { marginLeft: 4 }]}>Prescribed by nurse</AppText>
              </View>
            )}
          </View>
        </View>

        {/* Adherence Summary */}
        <View style={styles.adherenceSection}>
          <Card style={styles.adherenceCard}>
            <View style={styles.adherenceRow}>
              <AdherenceCircle
                percentage={adherencePercentage}
                size={90}
                strokeWidth={8}
                showPercentage
              />
              <View style={styles.adherenceStats}>
                <AppText style={styles.adherenceTitle}>14-Day Adherence</AppText>
                <View style={styles.statRow}>
                  <View style={styles.statItem}>
                    <AppText style={[styles.statNum, { color: Colors.taken }]}>
                      {history.filter((r) => r.status === 'taken').length}
                    </AppText>
                    <AppText style={styles.statLabel}>Taken</AppText>
                  </View>
                  <View style={styles.statItem}>
                    <AppText style={[styles.statNum, { color: Colors.missed }]}>
                      {history.filter((r) => r.status === 'missed').length}
                    </AppText>
                    <AppText style={styles.statLabel}>Missed</AppText>
                  </View>
                  <View style={styles.statItem}>
                    <AppText style={[styles.statNum, { color: Colors.skipped }]}>
                      {history.filter((r) => r.status === 'skipped').length}
                    </AppText>
                    <AppText style={styles.statLabel}>Skipped</AppText>
                  </View>
                </View>
              </View>
            </View>
          </Card>
        </View>

        <View style={styles.content}>
          {/* Details Card */}
          <Card style={styles.detailCard}>
            <AppText style={styles.cardTitle}>Medicine Details</AppText>

            {[
              { icon: 'time-outline', label: 'Frequency', value: FREQUENCY_LABELS[medicine.frequency] },
              { icon: 'alarm-outline', label: 'Times', value: medicine.times.map(formatTimeString).join(', ') || 'As needed' },
              { icon: 'calendar-outline', label: 'Start Date', value: formatDate(medicine.startDate) },
              { icon: 'calendar-outline', label: 'End Date', value: formatDate(medicine.endDate) },
              { icon: 'notifications-outline', label: 'Reminders', value: `${medicine.notificationIds.length} active` },
            ].map((item, i) => (
              <View key={i} style={styles.detailRow}>
                <View style={styles.detailIconBg}>
                  <Ionicons name={item.icon as any} size={18} color={color} />
                </View>
                <View style={styles.detailText}>
                  <AppText style={styles.detailLabel}>{item.label}</AppText>
                  <AppText style={styles.detailValue}>{item.value}</AppText>
                </View>
              </View>
            ))}

            {medicine.notes ? (
              <View style={[styles.detailRow, styles.notesRow]}>
                <Ionicons name="document-text-outline" size={18} color={color} />
                <View style={{ flex: 1 }}>
                  <AppText style={styles.detailLabel}>Notes</AppText>
                  <AppText style={styles.notesText}>{medicine.notes}</AppText>
                </View>
              </View>
            ) : null}
          </Card>

          {/* Drug Interactions Warning */}
          {medicine.interactions && medicine.interactions.length > 0 && (
            <Card style={[styles.detailCard, styles.warningCard]}>
              <View style={styles.warningHeader}>
                <Ionicons name="warning" size={20} color={Colors.warning} />
                <AppText style={styles.warningTitle}>Drug Interaction Warnings</AppText>
              </View>
              {medicine.interactions.map((interaction, i) => (
                <AppText key={i} style={styles.warningText}>• {interaction}</AppText>
              ))}
            </Card>
          )}

          {/* Dose History */}
          <AppText style={styles.sectionTitle}>Recent Dose History</AppText>
          {history.length === 0 ? (
            <Card>
              <AppText style={styles.noHistoryText}>No dose history recorded yet</AppText>
            </Card>
          ) : (
            history.slice(0, 10).map((record) => {
              const statusColors: Record<string, string> = {
                taken: Colors.taken,
                missed: Colors.missed,
                skipped: Colors.skipped,
                pending: Colors.pending,
              };
              const statusIcons: Record<string, string> = {
                taken: 'checkmark-circle',
                missed: 'close-circle',
                skipped: 'arrow-forward-circle',
                pending: 'time',
              };

              return (
                <View key={record.id} style={styles.historyItem}>
                  <Ionicons
                    name={statusIcons[record.status] as any}
                    size={22}
                    color={statusColors[record.status]}
                  />
                  <View style={{ flex: 1 }}>
                    <AppText style={styles.historyDate}>
                      {formatDate(record.scheduledDate, 'EEE, MMM d')}
                    </AppText>
                    <AppText style={styles.historyTime}>
                      {record.scheduledTime ? formatDate(record.scheduledTime, 'h:mm a') : '—'}
                    </AppText>
                  </View>
                  <View style={[styles.historyBadge, { backgroundColor: `${statusColors[record.status]}15` }]}>
                    <AppText style={[styles.historyStatus, { color: statusColors[record.status] }]}>
                      {record.status.charAt(0).toUpperCase() + record.status.slice(1)}
                    </AppText>
                  </View>
                </View>
              );
            })
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: { paddingBottom: 32, paddingTop: 8, overflow: 'hidden' },
  headerNav: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    marginBottom: 8,
  },
  headerNavRight: { flexDirection: 'row', gap: 8 },
  navBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerContent: { alignItems: 'center', gap: 6, paddingHorizontal: 20 },
  medicineName: { ...TypeScale.headlineMedium, color: Colors.onPrimary, textAlign: 'center' },
  medicineDosage: { ...TypeScale.titleMedium, color: 'rgba(255,255,255,0.85)' },
  typeBadge: {
    backgroundColor: 'rgba(255,255,255,0.25)',
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 4,
  },
  typeBadgeText: { ...TypeScale.labelMedium, color: Colors.onPrimary },
  adherenceSection: { marginTop: -16, paddingHorizontal: 20 },
  adherenceCard: { padding: 16 },
  adherenceRow: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  adherenceStats: { flex: 1 },
  adherenceTitle: { ...TypeScale.labelLarge, color: Colors.onSurface, marginBottom: 10 },
  statRow: { flexDirection: 'row', gap: 16 },
  statItem: { alignItems: 'center', gap: 2 },
  statNum: { ...TypeScale.titleLarge },
  statLabel: { ...TypeScale.labelSmall, color: Colors.onSurfaceVariant },
  content: { padding: 20, gap: 16 },
  detailCard: { padding: 16 },
  cardTitle: { ...TypeScale.titleMedium, color: Colors.onSurface, marginBottom: 14 },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: Colors.outlineVariant,
  },
  notesRow: { alignItems: 'flex-start', paddingTop: 10 },
  detailIconBg: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.primaryContainer,
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailText: { flex: 1 },
  detailLabel: { ...TypeScale.labelSmall, color: Colors.onSurfaceVariant },
  detailValue: { ...TypeScale.bodyMedium, color: Colors.onSurface },
  notesText: { ...TypeScale.bodySmall, color: Colors.onSurfaceVariant, lineHeight: 18 },
  warningCard: { backgroundColor: Colors.warningContainer },
  warningHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 },
  warningTitle: { ...TypeScale.titleSmall, color: Colors.warning },
  warningText: { ...TypeScale.bodySmall, color: Colors.onSurface, lineHeight: 18 },
  sectionTitle: { ...TypeScale.titleMedium, color: Colors.onSurface, marginTop: 4, marginBottom: 8 },
  noHistoryText: { ...TypeScale.bodySmall, color: Colors.onSurfaceVariant, textAlign: 'center', padding: 8 },
  historyItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surfaceContainer,
    borderRadius: 12,
    padding: 12,
    marginBottom: 8,
    gap: 12,
    elevation: 1,
  },
  historyDate: { ...TypeScale.labelLarge, color: Colors.onSurface },
  historyTime: { ...TypeScale.labelSmall, color: Colors.onSurfaceVariant },
  historyBadge: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  historyStatus: { ...TypeScale.labelSmall },
});

export default MedicineDetailScreen;
