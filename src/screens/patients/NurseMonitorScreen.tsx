// ============================================================
// Nurse Monitor Screen
// Overview dashboard for all patients - adherence monitoring
// ============================================================

import React, { useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { BarChart } from 'react-native-chart-kit';
import { Dimensions } from 'react-native';
import { format } from 'date-fns';

import { useAuth } from '../../contexts/AuthContext';
import { getPatients } from '../../services/patientService';
import { Patient } from '../../types';
import { Colors } from '../../constants/colors';
import { TypeScale } from '../../constants/typography';

import Card from '../../components/common/Card';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import AppText from '../../components/common/AppText';

const { width } = Dimensions.get('window');

const NurseMonitorScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const { user } = useAuth();

  const [patients, setPatients] = useState<Patient[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadPatients();
  }, []);

  const loadPatients = async () => {
    if (!user?.uid) return;
    try {
      const patientList = await getPatients(user.uid);
      setPatients(patientList);
    } finally {
      setIsLoading(false);
    }
  };

  const avgAdherence =
    patients.length > 0
      ? Math.round(patients.reduce((sum, p) => sum + p.adherenceScore, 0) / patients.length)
      : 0;

  const criticalPatients = patients.filter((p) => p.adherenceScore < 60);
  const goodPatients = patients.filter((p) => p.adherenceScore >= 80);

  const chartData = {
    labels: patients.slice(0, 5).map((p) => p.name.split(' ')[0]),
    datasets: [{ data: patients.slice(0, 5).map((p) => p.adherenceScore) }],
  };

  if (isLoading) return <LoadingSpinner fullScreen />;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Pressable onPress={() => navigation.goBack()} style={styles.backBtn} android_ripple={{ color: 'rgba(255,255,255,0.3)', borderless: true }}>
          <Ionicons name="arrow-back" size={24} color={Colors.onPrimary} />
        </Pressable>
        <AppText style={styles.headerTitle}>Nurse Monitor</AppText>
        <AppText style={styles.headerSub}>Ward Overview — {format(new Date(), 'MMMM d, yyyy')}</AppText>
        <AppText style={styles.nurseInfo}>
          Nurse on duty: {user?.name ?? 'N/A'}
        </AppText>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Summary Cards */}
        <View style={styles.summaryGrid}>
          {[
            { label: 'Total Patients', value: patients.length, icon: 'people', color: Colors.primary },
            { label: 'Avg Adherence', value: `${avgAdherence}%`, icon: 'stats-chart', color: Colors.secondary },
            { label: 'Critical (<60%)', value: criticalPatients.length, icon: 'alert-circle', color: Colors.error },
            { label: 'Excellent (≥80%)', value: goodPatients.length, icon: 'checkmark-circle', color: Colors.success },
          ].map((stat, i) => (
            <Card key={i} style={styles.statCard}>
              <View style={[styles.statIconBg, { backgroundColor: `${stat.color}15` }]}>
                <Ionicons name={stat.icon as any} size={24} color={stat.color} />
              </View>
              <AppText style={[styles.statValue, { color: stat.color }]}>{stat.value}</AppText>
              <AppText style={styles.statLabel}>{stat.label}</AppText>
            </Card>
          ))}
        </View>

        {/* Ward Adherence Chart */}
        {patients.length > 0 && (
          <Card style={styles.chartCard}>
            <AppText style={styles.sectionTitle}>Patient Adherence Comparison</AppText>
            <BarChart
              data={chartData}
              width={width - 72}
              height={180}
              yAxisLabel=""
              yAxisSuffix="%"
              chartConfig={{
                backgroundColor: Colors.surfaceContainer,
                backgroundGradientFrom: Colors.surfaceContainer,
                backgroundGradientTo: Colors.surfaceContainer,
                decimalPlaces: 0,
                color: (opacity = 1, index = 0) => {
                  const pct = chartData.datasets[0].data[index] ?? 80;
                  if (pct >= 80) return `rgba(46, 125, 50, ${opacity})`;
                  if (pct >= 60) return `rgba(245, 124, 0, ${opacity})`;
                  return `rgba(211, 47, 47, ${opacity})`;
                },
                labelColor: () => Colors.onSurfaceVariant,
                barPercentage: 0.7,
              }}
              style={{ borderRadius: 8 }}
              fromZero
              showValuesOnTopOfBars
            />
          </Card>
        )}

        {/* Critical Patients */}
        {criticalPatients.length > 0 && (
          <>
            <View style={styles.sectionHeader}>
              <Ionicons name="alert-circle" size={20} color={Colors.error} />
              <AppText style={[styles.sectionTitle, { color: Colors.error }]}>
                Needs Immediate Attention
              </AppText>
            </View>
            {criticalPatients.map((patient) => (
              <Pressable
                key={patient.id}
                style={({ pressed }) => [styles.criticalCard, pressed && { opacity: 0.85 }]}
                onPress={() => navigation.navigate('PatientDetail', { patientId: patient.id })}
                android_ripple={{ color: `${Colors.error}20` }}
              >
                <View style={styles.criticalLeft}>
                  <AppText style={styles.criticalName}>{patient.name}</AppText>
                  <AppText style={styles.criticalRoom}>Room {patient.roomNumber}</AppText>
                  <AppText style={styles.criticalCondition} numberOfLines={1}>{patient.condition}</AppText>
                </View>
                <View style={styles.criticalRight}>
                  <AppText style={[styles.criticalScore, { color: Colors.error }]}>
                    {patient.adherenceScore}%
                  </AppText>
                  <AppText style={styles.criticalLabel}>adherence</AppText>
                  <View style={styles.viewBtn}>
                    <AppText style={styles.viewBtnText}>View →</AppText>
                  </View>
                </View>
              </Pressable>
            ))}
          </>
        )}

        {/* All Patients Quick View */}
        <AppText style={styles.sectionTitle}>All Patients Status</AppText>
        {patients.length === 0 && (
          <Card style={styles.emptyCard}>
            <Ionicons name="people-outline" size={48} color={Colors.onSurfaceVariant} style={{ marginBottom: 12 }} />
            <AppText style={styles.emptyTitle}>No Patients Yet</AppText>
            <AppText style={styles.emptyDesc}>
              Patients who link their account to your nurse ID will appear here for monitoring.
            </AppText>
          </Card>
        )}
        {patients.map((patient) => {
          const statusColor =
            patient.adherenceScore >= 80
              ? Colors.success
              : patient.adherenceScore >= 60
              ? Colors.warning
              : Colors.error;

          return (
            <Pressable
              key={patient.id}
              style={({ pressed }) => [styles.patientRow, pressed && { opacity: 0.85 }]}
              onPress={() => navigation.navigate('PatientDetail', { patientId: patient.id })}
              android_ripple={{ color: `${Colors.primary}14` }}
            >
              <View style={styles.patientRowLeft}>
                <View style={[styles.patientDot, { backgroundColor: statusColor }]} />
                <View>
                  <AppText style={styles.patientRowName}>{patient.name}</AppText>
                  <AppText style={styles.patientRowMeta}>
                    Room {patient.roomNumber} • {patient.medicines?.length ?? 0} meds
                  </AppText>
                </View>
              </View>
              <View style={styles.patientRowRight}>
                <AppText style={[styles.patientRowScore, { color: statusColor }]}>
                  {patient.adherenceScore}%
                </AppText>
                <Ionicons name="chevron-forward" size={16} color={Colors.textMuted} />
              </View>
            </Pressable>
          );
        })}

        {/* Shift Notes */}
        <Card style={styles.shiftCard}>
          <View style={styles.shiftHeader}>
            <Ionicons name="clipboard-outline" size={20} color={Colors.primary} />
            <AppText style={styles.shiftTitle}>Shift Summary</AppText>
          </View>
          <AppText style={styles.shiftTime}>
            {format(new Date(), 'h:mm a')} — Auto-generated
          </AppText>
          <View style={styles.shiftStats}>
            <AppText style={styles.shiftItem}>• {patients.length} patients under observation</AppText>
            <AppText style={styles.shiftItem}>• Average ward adherence: {avgAdherence}%</AppText>
            <AppText style={styles.shiftItem}>• {criticalPatients.length} patient(s) need follow-up</AppText>
            <AppText style={styles.shiftItem}>• {goodPatients.length} patient(s) with excellent adherence</AppText>
          </View>
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: {
    backgroundColor: Colors.primary,
    paddingTop: 16,
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  headerTitle: { ...TypeScale.headlineMedium, color: Colors.onPrimary },
  headerSub: { ...TypeScale.bodySmall, color: 'rgba(255,255,255,0.8)', marginTop: 2 },
  nurseInfo: { ...TypeScale.labelSmall, color: 'rgba(255,255,255,0.65)', marginTop: 4 },
  content: { flex: 1, padding: 16 },
  summaryGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 16 },
  statCard: { width: '47%', padding: 14, alignItems: 'center', gap: 6 },
  statIconBg: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  statValue: { ...TypeScale.headlineSmall },
  statLabel: { ...TypeScale.labelSmall, color: Colors.onSurfaceVariant, textAlign: 'center' },
  chartCard: { padding: 16, marginBottom: 16 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12, marginTop: 8 },
  sectionTitle: { ...TypeScale.titleMedium, color: Colors.onSurface, marginBottom: 12 },
  criticalCard: {
    backgroundColor: Colors.errorContainer,
    borderRadius: 16,
    padding: 14,
    marginBottom: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderLeftWidth: 4,
    borderLeftColor: Colors.error,
  },
  criticalLeft: { flex: 1 },
  criticalName: { ...TypeScale.titleSmall, color: Colors.onSurface },
  criticalRoom: { ...TypeScale.labelSmall, color: Colors.onSurfaceVariant },
  criticalCondition: { ...TypeScale.labelSmall, color: Colors.onSurfaceVariant, marginTop: 2 },
  criticalRight: { alignItems: 'flex-end', gap: 4 },
  criticalScore: { ...TypeScale.headlineSmall },
  criticalLabel: { ...TypeScale.labelSmall, color: Colors.onSurfaceVariant },
  viewBtn: { backgroundColor: Colors.error, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 5 },
  viewBtnText: { ...TypeScale.labelSmall, color: Colors.onPrimary },
  patientRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: Colors.surfaceContainer,
    borderRadius: 12,
    padding: 12,
    marginBottom: 8,
    elevation: 1,
  },
  patientRowLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  patientDot: { width: 12, height: 12, borderRadius: 6 },
  patientRowName: { ...TypeScale.labelLarge, color: Colors.onSurface },
  patientRowMeta: { ...TypeScale.labelSmall, color: Colors.onSurfaceVariant },
  patientRowRight: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  patientRowScore: { ...TypeScale.titleMedium },
  shiftCard: { padding: 16, marginTop: 8, marginBottom: 32 },
  shiftHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 },
  shiftTitle: { ...TypeScale.titleSmall, color: Colors.primary },
  shiftTime: { ...TypeScale.labelSmall, color: Colors.onSurfaceVariant, marginBottom: 12 },
  shiftStats: { gap: 6 },
  shiftItem: { ...TypeScale.bodySmall, color: Colors.onSurfaceVariant, lineHeight: 18 },
  emptyCard: { padding: 24, alignItems: 'center', marginBottom: 16 },
  emptyTitle: { ...TypeScale.titleMedium, color: Colors.onSurface, marginBottom: 8 },
  emptyDesc: { ...TypeScale.bodySmall, color: Colors.onSurfaceVariant, textAlign: 'center', lineHeight: 18 },
});

export default NurseMonitorScreen;
