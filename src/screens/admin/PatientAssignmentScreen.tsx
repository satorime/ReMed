// ============================================================
// Patient Assignment Screen
// Admin assigns registered patients to approved nurses
// ============================================================

import React, { useEffect, useState, useCallback } from 'react';
import {
  View, StyleSheet, ScrollView, FlatList,
  RefreshControl, Pressable, Alert, Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';

import {
  getPatientUsers, getNurseApplications,
  assignPatientToNurse, unassignPatient,
} from '../../services/adminService';
import { User } from '../../types';
import { Colors } from '../../constants/colors';
import { TypeScale } from '../../constants/typography';
import AppText from '../../components/common/AppText';
import Card from '../../components/common/Card';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import Button from '../../components/common/Button';

const PatientAssignmentScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const [patients, setPatients] = useState<User[]>([]);
  const [nurses, setNurses] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Assign modal state
  const [assignModal, setAssignModal] = useState<{ visible: boolean; patient: User | null }>({
    visible: false, patient: null,
  });
  const [isActing, setIsActing] = useState(false);

  const load = useCallback(async () => {
    try {
      const [p, n] = await Promise.all([
        getPatientUsers(),
        getNurseApplications(),
      ]);
      setPatients(p);
      setNurses(n.filter((n) => n.nurseStatus === 'approved'));
    } catch {
      Alert.alert('Error', 'Failed to load data.');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleAssign = async (patient: User, nurse: User) => {
    setIsActing(true);
    try {
      await assignPatientToNurse(patient, nurse);
      setPatients((prev) =>
        prev.map((p) =>
          p.uid === patient.uid
            ? { ...p, assignedNurseId: nurse.uid, assignedNurseName: nurse.name } as any
            : p
        )
      );
      setAssignModal({ visible: false, patient: null });
      Alert.alert('Assigned', `${patient.name} has been assigned to ${nurse.name}.`);
    } catch {
      Alert.alert('Error', 'Failed to assign patient.');
    } finally {
      setIsActing(false);
    }
  };

  const handleUnassign = (patient: User) => {
    const p = patient as any;
    Alert.alert(
      'Remove Assignment',
      `Remove ${patient.name} from ${p.assignedNurseName}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: async () => {
            setIsActing(true);
            try {
              await unassignPatient(patient.uid, p.assignedNurseId);
              setPatients((prev) =>
                prev.map((pt) =>
                  pt.uid === patient.uid
                    ? { ...pt, assignedNurseId: undefined, assignedNurseName: undefined } as any
                    : pt
                )
              );
            } catch {
              Alert.alert('Error', 'Failed to unassign patient.');
            } finally {
              setIsActing(false);
            }
          },
        },
      ]
    );
  };

  if (isLoading) return <LoadingSpinner fullScreen message="Loading patients..." />;

  const assignedCount = patients.filter((p: any) => !!p.assignedNurseId).length;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable onPress={() => navigation.goBack()} style={styles.backBtn} android_ripple={{ color: 'rgba(255,255,255,0.3)', borderless: true }}>
          <Ionicons name="arrow-back" size={24} color={Colors.onPrimary} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <AppText style={styles.headerTitle}>Patient Assignment</AppText>
          <AppText style={styles.headerSub}>
            {patients.length} patients · {assignedCount} assigned · {nurses.length} nurses available
          </AppText>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={() => { setIsRefreshing(true); load(); }}
            colors={[Colors.primary]}
          />
        }
      >
        {nurses.length === 0 && (
          <Card style={styles.warnCard}>
            <View style={styles.warnRow}>
              <Ionicons name="alert-circle-outline" size={20} color={Colors.warning} />
              <AppText style={styles.warnText}>
                No approved nurses yet. Approve nurse applications before assigning patients.
              </AppText>
            </View>
          </Card>
        )}

        {patients.length === 0 ? (
          <Card style={styles.emptyCard}>
            <Ionicons name="people-outline" size={40} color={Colors.onSurfaceVariant} />
            <AppText style={styles.emptyTitle}>No registered patients</AppText>
            <AppText style={styles.emptyDesc}>
              Patients will appear here once they register with the Patient role.
            </AppText>
          </Card>
        ) : (
          patients.map((patient) => {
            const p = patient as any;
            const isAssigned = !!p.assignedNurseId;
            return (
              <Card key={patient.uid} style={styles.patientCard}>
                {/* Patient info */}
                <View style={styles.patientTop}>
                  <View style={styles.avatarCircle}>
                    <Ionicons name="person-outline" size={22} color={Colors.primary} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <AppText style={styles.patientName}>{patient.name}</AppText>
                    <AppText style={styles.patientEmail}>{patient.email}</AppText>
                  </View>
                  {isAssigned ? (
                    <View style={styles.assignedBadge}>
                      <Ionicons name="checkmark-circle" size={13} color={Colors.success} />
                      <AppText style={styles.assignedBadgeText}>Assigned</AppText>
                    </View>
                  ) : (
                    <View style={styles.unassignedBadge}>
                      <AppText style={styles.unassignedBadgeText}>Unassigned</AppText>
                    </View>
                  )}
                </View>

                {/* Current nurse */}
                {isAssigned && (
                  <View style={styles.nurseRow}>
                    <Ionicons name="medkit-outline" size={14} color={Colors.secondary} />
                    <AppText style={styles.nurseRowText}>
                      Monitored by: <AppText style={{ color: Colors.secondary }}>{p.assignedNurseName}</AppText>
                    </AppText>
                  </View>
                )}

                {/* Actions */}
                <View style={styles.cardActions}>
                  {isAssigned && (
                    <Button
                      title="Remove"
                      onPress={() => handleUnassign(patient)}
                      variant="outlined"
                      size="sm"
                      icon="unlink-outline"
                      style={{ flex: 1, borderColor: Colors.error }}
                      isLoading={isActing}
                    />
                  )}
                  <Button
                    title={isAssigned ? 'Reassign' : 'Assign Nurse'}
                    onPress={() => setAssignModal({ visible: true, patient })}
                    variant="filled"
                    size="sm"
                    icon="link-outline"
                    style={{ flex: 1 }}
                    disabled={nurses.length === 0}
                  />
                </View>
              </Card>
            );
          })
        )}
      </ScrollView>

      {/* Assign Nurse Modal */}
      <Modal
        visible={assignModal.visible}
        transparent
        animationType="slide"
        onRequestClose={() => setAssignModal({ visible: false, patient: null })}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <AppText style={styles.modalTitle}>Select Nurse</AppText>
              <Pressable onPress={() => setAssignModal({ visible: false, patient: null })} style={styles.modalCloseBtn} android_ripple={{ color: `${Colors.primary}20`, borderless: true }}>
                <Ionicons name="close" size={22} color={Colors.onSurface} />
              </Pressable>
            </View>
            <AppText style={styles.modalSub}>
              Assigning: <AppText style={{ color: Colors.primary }}>{assignModal.patient?.name}</AppText>
            </AppText>
            <FlatList
              data={nurses}
              keyExtractor={(n) => n.uid}
              style={{ maxHeight: 320 }}
              renderItem={({ item: nurse }) => (
                <Pressable
                  style={({ pressed }) => [styles.nurseItem, pressed && { backgroundColor: Colors.primaryContainer }]}
                  onPress={() => assignModal.patient && handleAssign(assignModal.patient, nurse)}
                  android_ripple={{ color: `${Colors.primary}15` }}
                >
                  <View style={styles.nurseItemLeft}>
                    <View style={styles.nurseAvatar}>
                      <Ionicons name="medkit-outline" size={18} color={Colors.primary} />
                    </View>
                    <View>
                      <AppText style={styles.nurseItemName}>{nurse.name}</AppText>
                      {nurse.institution ? (
                        <AppText style={styles.nurseItemSub}>{nurse.institution}</AppText>
                      ) : null}
                    </View>
                  </View>
                  <Ionicons name="chevron-forward" size={18} color={Colors.onSurfaceVariant} />
                </Pressable>
              )}
              ItemSeparatorComponent={() => <View style={styles.separator} />}
            />
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: { backgroundColor: Colors.primary, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 14, gap: 8 },
  backBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },
  headerTitle: { ...TypeScale.titleLarge, color: Colors.onPrimary },
  headerSub: { ...TypeScale.bodySmall, color: 'rgba(255,255,255,0.8)' },
  content: { padding: 16, gap: 12, paddingBottom: 32 },
  warnCard: { backgroundColor: Colors.warningContainer, marginBottom: 4 },
  warnRow: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  warnText: { flex: 1, ...TypeScale.bodySmall, color: Colors.onSurface, lineHeight: 18 },
  emptyCard: { alignItems: 'center', gap: 8, padding: 32 },
  emptyTitle: { ...TypeScale.titleMedium, color: Colors.onSurface },
  emptyDesc: { ...TypeScale.bodySmall, color: Colors.onSurfaceVariant, textAlign: 'center', lineHeight: 18 },
  patientCard: { padding: 14 },
  patientTop: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 8 },
  avatarCircle: { width: 44, height: 44, borderRadius: 22, backgroundColor: Colors.primaryContainer, alignItems: 'center', justifyContent: 'center' },
  patientName: { ...TypeScale.titleSmall, color: Colors.onSurface },
  patientEmail: { ...TypeScale.labelSmall, color: Colors.onSurfaceVariant, marginTop: 2 },
  assignedBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: Colors.tertiaryContainer, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 999 },
  assignedBadgeText: { ...TypeScale.labelSmall, color: Colors.success },
  unassignedBadge: { backgroundColor: Colors.surfaceContainerHigh, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 999 },
  unassignedBadgeText: { ...TypeScale.labelSmall, color: Colors.onSurfaceVariant },
  nurseRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 10, paddingLeft: 4 },
  nurseRowText: { ...TypeScale.bodySmall, color: Colors.onSurfaceVariant },
  cardActions: { flexDirection: 'row', gap: 10, marginTop: 4 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' },
  modalSheet: { backgroundColor: Colors.surfaceContainer, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 24, paddingBottom: 40 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  modalTitle: { ...TypeScale.titleLarge, color: Colors.onSurface },
  modalCloseBtn: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  modalSub: { ...TypeScale.bodyMedium, color: Colors.onSurfaceVariant, marginBottom: 16 },
  nurseItem: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 12, paddingHorizontal: 4, borderRadius: 12 },
  nurseItemLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  nurseAvatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: Colors.primaryContainer, alignItems: 'center', justifyContent: 'center' },
  nurseItemName: { ...TypeScale.titleSmall, color: Colors.onSurface },
  nurseItemSub: { ...TypeScale.labelSmall, color: Colors.onSurfaceVariant },
  separator: { height: 1, backgroundColor: Colors.outlineVariant, marginVertical: 4 },
});

export default PatientAssignmentScreen;
