// ============================================================
// Nurse Adherence Screen — Material You
// Shows all assigned patients' adherence scores
// Filterable by patient name
// ============================================================

import React, { useEffect, useState, useCallback } from 'react';
import {
  View, StyleSheet, FlatList, TextInput,
  Pressable, RefreshControl, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';

import { useAuth } from '../../contexts/AuthContext';
import { getPatients } from '../../services/patientService';
import { Patient } from '../../types';
import { Colors } from '../../constants/colors';
import { TypeScale } from '../../constants/typography';
import AppText from '../../components/common/AppText';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import Card from '../../components/common/Card';

// ─── Adherence bar ────────────────────────────────────────────

const AdherenceBar: React.FC<{ score: number }> = ({ score }) => {
  const color =
    score >= 80 ? Colors.success :
    score >= 60 ? Colors.warning :
    Colors.error;
  return (
    <View style={barStyles.track}>
      <View style={[barStyles.fill, { width: `${score}%` as any, backgroundColor: color }]} />
    </View>
  );
};

const barStyles = StyleSheet.create({
  track: { height: 6, backgroundColor: Colors.outlineVariant, borderRadius: 3, overflow: 'hidden', flex: 1 },
  fill: { height: '100%', borderRadius: 3 },
});

// ─── Score badge ──────────────────────────────────────────────

const ScoreBadge: React.FC<{ score: number }> = ({ score }) => {
  const color =
    score >= 80 ? Colors.success :
    score >= 60 ? Colors.warning :
    Colors.error;
  const bg =
    score >= 80 ? Colors.tertiaryContainer :
    score >= 60 ? Colors.warningContainer :
    Colors.errorContainer;
  return (
    <View style={[badgeStyles.badge, { backgroundColor: bg }]}>
      <AppText style={[badgeStyles.text, { color }]}>{score}%</AppText>
    </View>
  );
};

const badgeStyles = StyleSheet.create({
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  text: { ...TypeScale.labelMedium, fontWeight: '700' },
});

// ─── Main ─────────────────────────────────────────────────────

const NurseAdherenceScreen: React.FC = () => {
  const { user } = useAuth();
  const navigation = useNavigation<any>();
  const [patients, setPatients] = useState<Patient[]>([]);
  const [search, setSearch] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const load = useCallback(async () => {
    if (!user?.uid) return;
    try {
      const list = await getPatients(user.uid);
      setPatients(list);
    } catch {
      Alert.alert('Error', 'Failed to load patient adherence.');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [user?.uid]);

  useEffect(() => { load(); }, [load]);

  const filtered = patients.filter((p) =>
    p.name.toLowerCase().includes(search.toLowerCase())
  );

  // ─── Summary stats ──────────────────────────────────────────
  const avgScore = patients.length > 0
    ? Math.round(patients.reduce((sum, p) => sum + p.adherenceScore, 0) / patients.length)
    : 0;
  const goodCount = patients.filter((p) => p.adherenceScore >= 80).length;
  const poorCount = patients.filter((p) => p.adherenceScore < 60).length;

  if (isLoading) return <LoadingSpinner fullScreen message="Loading patient adherence..." />;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <AppText style={styles.headerTitle}>Patient Adherence</AppText>
        <AppText style={styles.headerSub}>{patients.length} patients monitored</AppText>
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(p) => p.id}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={() => { setIsRefreshing(true); load(); }}
            colors={[Colors.primary]}
          />
        }
        contentContainerStyle={styles.list}
        ListHeaderComponent={
          <>
            {/* Summary cards */}
            {patients.length > 0 && (
              <View style={styles.summaryRow}>
                <Card style={styles.summaryCard}>
                  <AppText style={styles.summaryValue}>{avgScore}%</AppText>
                  <AppText style={styles.summaryLabel}>Avg Score</AppText>
                </Card>
                <Card style={styles.summaryCard}>
                  <AppText style={[styles.summaryValue, { color: Colors.success }]}>{goodCount}</AppText>
                  <AppText style={styles.summaryLabel}>Good (≥80%)</AppText>
                </Card>
                <Card style={styles.summaryCard}>
                  <AppText style={[styles.summaryValue, { color: Colors.error }]}>{poorCount}</AppText>
                  <AppText style={styles.summaryLabel}>Poor (&lt;60%)</AppText>
                </Card>
              </View>
            )}

            {/* Search */}
            <View style={styles.searchBar}>
              <Ionicons name="search-outline" size={18} color={Colors.onSurfaceVariant} />
              <TextInput
                style={styles.searchInput}
                placeholder="Filter by patient name..."
                placeholderTextColor={Colors.onSurfaceVariant}
                value={search}
                onChangeText={setSearch}
              />
              {search.length > 0 && (
                <Pressable onPress={() => setSearch('')}>
                  <Ionicons name="close-circle" size={18} color={Colors.onSurfaceVariant} />
                </Pressable>
              )}
            </View>
          </>
        }
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons name="stats-chart-outline" size={48} color={Colors.onSurfaceVariant} />
            <AppText style={styles.emptyTitle}>
              {patients.length === 0 ? 'No patients assigned' : `No results for "${search}"`}
            </AppText>
            <AppText style={styles.emptyDesc}>
              {patients.length === 0
                ? 'Patients assigned by the admin will appear here.'
                : 'Try a different name.'}
            </AppText>
          </View>
        }
        renderItem={({ item: patient }) => {
          const statusColor =
            patient.adherenceScore >= 80 ? Colors.success :
            patient.adherenceScore >= 60 ? Colors.warning :
            Colors.error;
          const statusLabel =
            patient.adherenceScore >= 80 ? 'Good' :
            patient.adherenceScore >= 60 ? 'Fair' : 'Poor';

          return (
            <Pressable
              onPress={() => navigation.navigate('Patients', {
                screen: 'PatientDetail',
                params: { patientId: patient.id },
              })}
              android_ripple={{ color: `${Colors.primary}15` }}
            >
              <Card style={styles.patientCard}>
                {/* Top row */}
                <View style={styles.cardTop}>
                  <View style={styles.avatar}>
                    <Ionicons name="person-outline" size={22} color={Colors.primary} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <AppText style={styles.patientName}>{patient.name}</AppText>
                    <AppText style={styles.patientSub}>
                      {patient.condition || patient.diagnosis || 'No condition noted'}
                    </AppText>
                  </View>
                  <ScoreBadge score={patient.adherenceScore} />
                </View>

                {/* Progress bar */}
                <View style={styles.barRow}>
                  <AdherenceBar score={patient.adherenceScore} />
                  <AppText style={[styles.statusLabel, { color: statusColor }]}>{statusLabel}</AppText>
                </View>

                {/* Medicine count */}
                <View style={styles.metaRow}>
                  <View style={styles.metaItem}>
                    <Ionicons name="medical-outline" size={13} color={Colors.onSurfaceVariant} />
                    <AppText style={styles.metaText}>
                      {patient.medicines?.length ?? 0} medicine{(patient.medicines?.length ?? 0) !== 1 ? 's' : ''}
                    </AppText>
                  </View>
                  <View style={styles.metaItem}>
                    <Ionicons name="bed-outline" size={13} color={Colors.onSurfaceVariant} />
                    <AppText style={styles.metaText}>Room {patient.roomNumber || 'TBD'}</AppText>
                  </View>
                  <Ionicons name="chevron-forward" size={16} color={Colors.onSurfaceVariant} />
                </View>
              </Card>
            </Pressable>
          );
        }}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  header: { backgroundColor: Colors.primary, paddingHorizontal: 20, paddingVertical: 16 },
  headerTitle: { ...TypeScale.titleLarge, color: Colors.onPrimary },
  headerSub: { ...TypeScale.bodySmall, color: 'rgba(255,255,255,0.75)', marginTop: 2 },
  list: { padding: 16, gap: 10, paddingBottom: 32 },
  summaryRow: { flexDirection: 'row', gap: 10, marginBottom: 6 },
  summaryCard: { flex: 1, alignItems: 'center', padding: 12 },
  summaryValue: { ...TypeScale.headlineSmall, color: Colors.onSurface, fontWeight: '700' },
  summaryLabel: { ...TypeScale.labelSmall, color: Colors.onSurfaceVariant, marginTop: 2 },
  searchBar: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    backgroundColor: Colors.surfaceContainer,
    borderRadius: 999, paddingHorizontal: 16, paddingVertical: 10,
    borderWidth: 1, borderColor: Colors.outlineVariant,
    marginBottom: 6,
  },
  searchInput: { flex: 1, ...TypeScale.bodyMedium, color: Colors.onSurface, padding: 0 },
  empty: { alignItems: 'center', paddingVertical: 48, gap: 8 },
  emptyTitle: { ...TypeScale.titleMedium, color: Colors.onSurface },
  emptyDesc: { ...TypeScale.bodySmall, color: Colors.onSurfaceVariant, textAlign: 'center' },
  patientCard: { padding: 14 },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 10 },
  avatar: {
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: Colors.primaryContainer, alignItems: 'center', justifyContent: 'center',
  },
  patientName: { ...TypeScale.titleSmall, color: Colors.onSurface },
  patientSub: { ...TypeScale.labelSmall, color: Colors.onSurfaceVariant, marginTop: 2 },
  barRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 8 },
  statusLabel: { ...TypeScale.labelSmall, fontWeight: '600', width: 30 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  metaText: { ...TypeScale.labelSmall, color: Colors.onSurfaceVariant },
});

export default NurseAdherenceScreen;
