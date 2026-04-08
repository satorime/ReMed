// ============================================================
// Medicine List Screen — Material You
// Primary surface header + organic blobs, tonal search bar, MD3 FAB
// ============================================================

import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  StyleSheet,
  FlatList,
  TextInput,
  Pressable,
  Alert,
  RefreshControl,
  Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { Ionicons } from '@expo/vector-icons';

import { useAuth } from '../../contexts/AuthContext';
import { getMedicines, deleteMedicine } from '../../services/medicineService';
import { deleteAdherenceForDeletedMedicine } from '../../services/adherenceService';
import { cancelMedicineNotifications } from '../../services/notificationService';
import { Medicine, MedicineStackParamList } from '../../types';
import { Colors } from '../../constants/colors';
import { TypeScale } from '../../constants/typography';
import { PrimaryHeroShapes } from '../../components/common/OrgShape';
import MedicineCard from '../../components/medicine/MedicineCard';
import EmptyState from '../../components/common/EmptyState';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import AppText from '../../components/common/AppText';

type MedListNav = StackNavigationProp<MedicineStackParamList, 'MedicineList'>;

const MedicineListScreen: React.FC = () => {
  const navigation = useNavigation<MedListNav>();
  const { user } = useAuth();
  const isPatient = user?.role === 'patient'; // patients: read-only view

  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [filtered, setFiltered] = useState<Medicine[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const loadMedicines = useCallback(async () => {
    if (!user?.uid) return;
    try {
      const meds = await getMedicines(user.uid);
      setMedicines(meds);
      setFiltered(meds);
    } catch {
      Alert.alert('Error', 'Failed to load medicines. Please try again.');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [user?.uid]);

  useEffect(() => { loadMedicines(); }, [loadMedicines]);

  useEffect(() => {
    if (searchQuery.trim() === '') {
      setFiltered(medicines);
    } else {
      const q = searchQuery.toLowerCase();
      setFiltered(medicines.filter(
        (m) => m.name.toLowerCase().includes(q) || m.dosage.toLowerCase().includes(q) || m.type.toLowerCase().includes(q)
      ));
    }
  }, [searchQuery, medicines]);

  const handleDelete = (medicine: Medicine) => {
    Alert.alert(
      'Remove Medicine',
      `Are you sure you want to remove ${medicine.name}? All reminders will be cancelled.`,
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
              setMedicines((prev) => prev.filter((m) => m.id !== medicine.id));
            } catch {
              Alert.alert('Error', 'Could not remove medicine. Please try again.');
            }
          },
        },
      ]
    );
  };

  if (isLoading) {
    return <LoadingSpinner fullScreen message="Loading medicines..." />;
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* MD3 primary hero header */}
      <View style={styles.header}>
        <PrimaryHeroShapes />

        <View style={styles.headerRow}>
          <View>
            <AppText style={styles.headerTitle}>My Medicines</AppText>
            <AppText style={styles.headerSub}>
              {medicines.length} active medicine{medicines.length !== 1 ? 's' : ''}
            </AppText>
          </View>
          {!isPatient && (
            <Pressable
              style={({ pressed }) => [styles.addBtn, pressed && { opacity: 0.85 }]}
              onPress={() => navigation.navigate('AddMedicine', {})}
              android_ripple={{ color: `${Colors.primary}20`, radius: 22 }}
            >
              <Ionicons name="add" size={24} color={Colors.primary} />
            </Pressable>
          )}
        </View>

        {/* MD3 search bar — tonal surface */}
        <View style={styles.searchBar}>
          <Ionicons name="search-outline" size={18} color={Colors.onSurfaceVariant} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search medicines..."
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

      {/* List */}
      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <MedicineCard
            medicine={item}
            onPress={() => navigation.navigate('MedicineDetail', { medicineId: item.id })}
            onDelete={() => handleDelete(item)}
          />
        )}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={() => { setIsRefreshing(true); loadMedicines(); }}
            colors={[Colors.primary]}
          />
        }
        ListEmptyComponent={() => (
          <EmptyState
            icon="medical-outline"
            title={searchQuery ? 'No results found' : 'No medicines yet'}
            description={
              searchQuery
                ? `No medicines match "${searchQuery}". Try a different search.`
                : isPatient
                  ? 'Your nurse will add medicines for you once assigned.'
                  : 'Add your first medicine to start tracking your adherence and receiving reminders.'
            }
            actionLabel={searchQuery || isPatient ? undefined : 'Add Your First Medicine'}
            onAction={searchQuery || isPatient ? undefined : () => navigation.navigate('AddMedicine', {})}
          />
        )}
      />

      {/* MD3 FAB — only for non-patients */}
      {!isPatient && medicines.length > 0 && (
        <Pressable
          style={({ pressed }) => [styles.fab, pressed && { opacity: 0.9, transform: [{ scale: 0.95 }] }]}
          onPress={() => navigation.navigate('AddMedicine', {})}
          android_ripple={{ color: `${Colors.onPrimary}30`, radius: 28 }}
        >
          <Ionicons name="add" size={28} color={Colors.onPrimary} />
        </Pressable>
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },

  // ── Header ────────────────────────────────────────────────
  header: {
    backgroundColor: Colors.primary,
    paddingTop: 16,
    paddingHorizontal: 20,
    paddingBottom: 24,
    overflow: 'hidden',
    position: 'relative',
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  headerTitle: { ...TypeScale.headlineMedium, color: Colors.onPrimary },
  headerSub: { ...TypeScale.bodySmall, color: 'rgba(255,255,255,0.8)', marginTop: 2 },
  addBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.onPrimary,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },

  // MD3 search bar — surfaceContainerHigh tint
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surfaceContainerHigh,
    borderRadius: 999,
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    ...TypeScale.bodyLarge,
    color: Colors.onSurface,
    padding: 0,
  },

  // ── List ──────────────────────────────────────────────────
  listContent: { padding: 20, paddingBottom: 100, flexGrow: 1 },

  // ── FAB ───────────────────────────────────────────────────
  fab: {
    position: 'absolute',
    bottom: 24,
    right: 20,
    width: 56,
    height: 56,
    borderRadius: 16,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    ...Platform.select({
      android: { elevation: 6 },
      ios: {
        shadowColor: Colors.primary,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.35,
        shadowRadius: 8,
      },
    }),
  },
});

export default MedicineListScreen;
