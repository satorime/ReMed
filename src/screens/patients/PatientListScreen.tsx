// ============================================================
// Patient List Screen — Material You
// Primary surface hero, MD3 filter chips, tonal search bar
// ============================================================

import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  StyleSheet,
  FlatList,
  TextInput,
  Pressable,
  Alert,
  RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { Ionicons } from '@expo/vector-icons';

import { useAuth } from '../../contexts/AuthContext';
import { getPatients, seedDemoPatients } from '../../services/patientService';
import { Patient, PatientStackParamList } from '../../types';
import { Colors } from '../../constants/colors';
import { TypeScale } from '../../constants/typography';
import { PrimaryHeroShapes } from '../../components/common/OrgShape';

import PatientCard from '../../components/patient/PatientCard';
import EmptyState from '../../components/common/EmptyState';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import AppText from '../../components/common/AppText';

type PatListNav = StackNavigationProp<PatientStackParamList, 'PatientList'>;

const PatientListScreen: React.FC = () => {
  const navigation = useNavigation<PatListNav>();
  const { user } = useAuth();

  const [patients, setPatients] = useState<Patient[]>([]);
  const [filtered, setFiltered] = useState<Patient[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [filterAdherence, setFilterAdherence] = useState<'all' | 'good' | 'poor'>('all');

  const loadPatients = useCallback(async () => {
    if (!user?.uid) return;
    try {
      await seedDemoPatients(user.uid);
      const patientList = await getPatients(user.uid);
      setPatients(patientList);
    } catch {
      Alert.alert('Error', 'Failed to load patients. Please try again.');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [user?.uid]);

  useEffect(() => { loadPatients(); }, [loadPatients]);

  useEffect(() => {
    let result = patients;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.condition.toLowerCase().includes(q) ||
          p.roomNumber.toLowerCase().includes(q)
      );
    }
    if (filterAdherence === 'good') result = result.filter((p) => p.adherenceScore >= 80);
    else if (filterAdherence === 'poor') result = result.filter((p) => p.adherenceScore < 60);
    setFiltered(result);
  }, [searchQuery, patients, filterAdherence]);

  const avgAdherence =
    patients.length > 0
      ? Math.round(patients.reduce((sum, p) => sum + p.adherenceScore, 0) / patients.length)
      : 0;

  if (isLoading) {
    return <LoadingSpinner fullScreen message="Loading patient data..." />;
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Primary hero header */}
      <View style={styles.hero}>
        <PrimaryHeroShapes />

        <View style={styles.heroTop}>
          <View>
            <AppText style={styles.heroTitle}>Patient Monitor</AppText>
            <AppText style={styles.heroSub}>Nursing Demo Feature</AppText>
          </View>
          <Pressable
            style={({ pressed }) => [styles.nurseBtn, pressed && { opacity: 0.85 }]}
            onPress={() => navigation.navigate('NurseMonitor')}
            android_ripple={{ color: `${Colors.primary}20`, radius: 22 }}
          >
            <Ionicons name="desktop-outline" size={20} color={Colors.primary} />
          </Pressable>
        </View>

        {/* Summary stats — tonal surface */}
        <View style={styles.summaryRow}>
          {[
            { label: 'Total Patients', value: patients.length, icon: 'people-outline' },
            { label: 'Avg Adherence', value: `${avgAdherence}%`, icon: 'stats-chart-outline' },
            { label: 'Needs Attention', value: patients.filter((p) => p.adherenceScore < 60).length, icon: 'alert-circle-outline' },
          ].map((stat, i) => (
            <View key={i} style={styles.summaryItem}>
              <Ionicons name={stat.icon as any} size={18} color="rgba(255,255,255,0.8)" />
              <AppText style={styles.summaryValue}>{stat.value}</AppText>
              <AppText style={styles.summaryLabel}>{stat.label}</AppText>
            </View>
          ))}
        </View>

        {/* Search */}
        <View style={styles.searchBar}>
          <Ionicons name="search-outline" size={18} color={Colors.onSurfaceVariant} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search by name, condition, room..."
            placeholderTextColor={Colors.onSurfaceVariant}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery.length > 0 && (
            <Pressable onPress={() => setSearchQuery('')}>
              <Ionicons name="close-circle" size={18} color={Colors.onSurfaceVariant} />
            </Pressable>
          )}
        </View>
      </View>

      {/* MD3 Filter Chips */}
      <View style={styles.filterRow}>
        {([
          { key: 'all', label: 'All Patients' },
          { key: 'good', label: 'Good (≥80%)' },
          { key: 'poor', label: 'Needs Care' },
        ] as const).map((f) => {
          const active = filterAdherence === f.key;
          return (
            <Pressable
              key={f.key}
              style={[styles.filterChip, active && styles.filterChipActive]}
              onPress={() => setFilterAdherence(f.key)}
              android_ripple={{ color: `${Colors.primary}25` }}
            >
              {active && <Ionicons name="checkmark" size={13} color={Colors.onSecondaryContainer} />}
              <AppText style={[styles.filterChipText, active && styles.filterChipTextActive]}>
                {f.label}
              </AppText>
            </Pressable>
          );
        })}
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <PatientCard
            patient={item}
            onPress={() => navigation.navigate('PatientDetail', { patientId: item.id })}
          />
        )}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={() => { setIsRefreshing(true); loadPatients(); }}
            colors={[Colors.primary]}
          />
        }
        ListEmptyComponent={() => (
          <EmptyState
            icon="people-outline"
            title="No patients found"
            description={searchQuery ? `No patients match "${searchQuery}"` : 'No patients loaded yet.'}
          />
        )}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },

  // ── Hero ─────────────────────────────────────────────────
  hero: {
    backgroundColor: Colors.primary,
    paddingTop: 16,
    paddingHorizontal: 20,
    paddingBottom: 24,
    overflow: 'hidden',
    position: 'relative',
  },
  heroTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  heroTitle: { ...TypeScale.headlineMedium, color: Colors.onPrimary },
  heroSub: { ...TypeScale.labelSmall, color: 'rgba(255,255,255,0.7)', marginTop: 2 },
  nurseBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.onPrimary,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderRadius: 16,
    padding: 14,
    marginBottom: 16,
  },
  summaryItem: { alignItems: 'center', gap: 4 },
  summaryValue: { ...TypeScale.titleLarge, color: Colors.onPrimary },
  summaryLabel: { ...TypeScale.labelSmall, color: 'rgba(255,255,255,0.75)', textAlign: 'center' },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surfaceContainerHigh,
    borderRadius: 999,
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 8,
  },
  searchInput: { flex: 1, ...TypeScale.bodyLarge, color: Colors.onSurface, padding: 0 },

  // ── Filter Chips ──────────────────────────────────────────
  filterRow: {
    flexDirection: 'row',
    padding: 12,
    gap: 8,
    backgroundColor: Colors.surfaceContainer,
    borderBottomWidth: 1,
    borderBottomColor: Colors.outlineVariant,
  },
  filterChip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 7,
    paddingHorizontal: 4,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: Colors.outline,
    gap: 4,
    overflow: 'hidden',
  },
  filterChipActive: { backgroundColor: Colors.secondaryContainer, borderColor: Colors.primary },
  filterChipText: { ...TypeScale.labelSmall, color: Colors.onSurfaceVariant, textAlign: 'center' },
  filterChipTextActive: { color: Colors.onSecondaryContainer },

  listContent: { padding: 16, paddingBottom: 40, flexGrow: 1 },
});

export default PatientListScreen;
