// ============================================================
// Nurse Applications Screen
// Admin reviews, approves, or rejects nurse registrations
// ============================================================

import React, { useEffect, useState, useCallback } from 'react';
import {
  View, StyleSheet, ScrollView, RefreshControl,
  Pressable, Alert, TextInput, Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { format } from 'date-fns';

import { getNurseApplications, approveNurse, rejectNurse } from '../../services/adminService';
import { User, NurseStatus } from '../../types';
import { Colors } from '../../constants/colors';
import { TypeScale } from '../../constants/typography';
import AppText from '../../components/common/AppText';
import Card from '../../components/common/Card';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import Button from '../../components/common/Button';

type FilterTab = 'pending' | 'approved' | 'rejected' | 'all';

const STATUS_CONFIG: Record<NurseStatus, { color: string; bg: string; icon: string; label: string }> = {
  pending:  { color: Colors.warning,  bg: Colors.warningContainer,  icon: 'hourglass-outline',      label: 'Pending'  },
  approved: { color: Colors.success,  bg: Colors.tertiaryContainer, icon: 'checkmark-circle-outline', label: 'Approved' },
  rejected: { color: Colors.error,    bg: Colors.errorContainer,    icon: 'close-circle-outline',    label: 'Rejected' },
};

const NurseApplicationsScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const [nurses, setNurses] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [filter, setFilter] = useState<FilterTab>('pending');
  const [rejectModal, setRejectModal] = useState<{ visible: boolean; nurse: User | null }>({
    visible: false, nurse: null,
  });
  const [rejectReason, setRejectReason] = useState('');
  const [isActing, setIsActing] = useState(false);

  const load = useCallback(async () => {
    try {
      const list = await getNurseApplications();
      setNurses(list);
    } catch {
      Alert.alert('Error', 'Failed to load applications.');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const filtered = nurses.filter((n) =>
    filter === 'all' ? true : n.nurseStatus === filter
  );

  const handleApprove = async (nurse: User) => {
    Alert.alert(
      'Approve Nurse',
      `Approve ${nurse.name} as a verified nurse?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Approve',
          onPress: async () => {
            setIsActing(true);
            try {
              await approveNurse(nurse.uid);
              setNurses((prev) =>
                prev.map((n) => n.uid === nurse.uid ? { ...n, nurseStatus: 'approved' } : n)
              );
            } catch {
              Alert.alert('Error', 'Failed to approve nurse.');
            } finally {
              setIsActing(false);
            }
          },
        },
      ]
    );
  };

  const openRejectModal = (nurse: User) => {
    setRejectReason('');
    setRejectModal({ visible: true, nurse });
  };

  const handleReject = async () => {
    if (!rejectModal.nurse) return;
    if (!rejectReason.trim()) {
      Alert.alert('Required', 'Please provide a rejection reason.');
      return;
    }
    setIsActing(true);
    try {
      await rejectNurse(rejectModal.nurse.uid, rejectReason);
      setNurses((prev) =>
        prev.map((n) =>
          n.uid === rejectModal.nurse!.uid
            ? { ...n, nurseStatus: 'rejected', rejectionReason: rejectReason }
            : n
        )
      );
      setRejectModal({ visible: false, nurse: null });
    } catch {
      Alert.alert('Error', 'Failed to reject application.');
    } finally {
      setIsActing(false);
    }
  };

  const pendingCount = nurses.filter((n) => n.nurseStatus === 'pending').length;

  if (isLoading) return <LoadingSpinner fullScreen message="Loading applications..." />;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable onPress={() => navigation.goBack()} style={styles.backBtn} android_ripple={{ color: 'rgba(255,255,255,0.3)', borderless: true }}>
          <Ionicons name="arrow-back" size={24} color={Colors.onPrimary} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <AppText style={styles.headerTitle}>Nurse Applications</AppText>
          <AppText style={styles.headerSub}>{nurses.length} total · {pendingCount} pending</AppText>
        </View>
      </View>

      {/* Filter Tabs */}
      <View style={styles.filterRow}>
        {(['pending', 'approved', 'rejected', 'all'] as FilterTab[]).map((f) => (
          <Pressable
            key={f}
            style={[styles.filterChip, filter === f && styles.filterChipActive]}
            onPress={() => setFilter(f)}
            android_ripple={{ color: `${Colors.primary}25` }}
          >
            {filter === f && <Ionicons name="checkmark" size={12} color={Colors.onSecondaryContainer} />}
            <AppText style={[styles.filterChipText, filter === f && styles.filterChipTextActive]}>
              {f.charAt(0).toUpperCase() + f.slice(1)}
              {f === 'pending' && pendingCount > 0 ? ` (${pendingCount})` : ''}
            </AppText>
          </Pressable>
        ))}
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={isRefreshing} onRefresh={() => { setIsRefreshing(true); load(); }} colors={[Colors.primary]} />
        }
      >
        {filtered.length === 0 ? (
          <Card style={styles.emptyCard}>
            <Ionicons name="document-outline" size={40} color={Colors.onSurfaceVariant} />
            <AppText style={styles.emptyTitle}>No {filter === 'all' ? '' : filter} applications</AppText>
          </Card>
        ) : (
          filtered.map((nurse) => {
            const sc = STATUS_CONFIG[nurse.nurseStatus ?? 'pending'];
            return (
              <Card key={nurse.uid} style={styles.nurseCard}>
                {/* Status badge */}
                <View style={[styles.statusBadge, { backgroundColor: sc.bg }]}>
                  <Ionicons name={sc.icon as any} size={13} color={sc.color} />
                  <AppText style={[styles.statusText, { color: sc.color }]}>{sc.label}</AppText>
                </View>

                {/* Name & email */}
                <AppText style={styles.nurseName}>{nurse.name}</AppText>
                <AppText style={styles.nurseEmail}>{nurse.email}</AppText>

                {/* Details */}
                <View style={styles.detailsRow}>
                  {nurse.nurseCredential ? (
                    <View style={styles.detailItem}>
                      <Ionicons name="card-outline" size={13} color={Colors.onSurfaceVariant} />
                      <AppText style={styles.detailText}>{nurse.nurseCredential}</AppText>
                    </View>
                  ) : null}
                  {nurse.institution ? (
                    <View style={styles.detailItem}>
                      <Ionicons name="business-outline" size={13} color={Colors.onSurfaceVariant} />
                      <AppText style={styles.detailText}>{nurse.institution}</AppText>
                    </View>
                  ) : null}
                  <View style={styles.detailItem}>
                    <Ionicons name="calendar-outline" size={13} color={Colors.onSurfaceVariant} />
                    <AppText style={styles.detailText}>
                      Applied {format(nurse.createdAt, 'MMM d, yyyy')}
                    </AppText>
                  </View>
                </View>

                {/* Rejection reason */}
                {nurse.nurseStatus === 'rejected' && nurse.rejectionReason ? (
                  <View style={styles.rejectReasonBox}>
                    <AppText style={styles.rejectReasonLabel}>Rejection reason:</AppText>
                    <AppText style={styles.rejectReasonText}>{nurse.rejectionReason}</AppText>
                  </View>
                ) : null}

                {/* Actions */}
                {nurse.nurseStatus === 'pending' && (
                  <View style={styles.actionRow}>
                    <Button
                      title="Reject"
                      onPress={() => openRejectModal(nurse)}
                      variant="outlined"
                      size="sm"
                      icon="close-outline"
                      style={{ flex: 1, borderColor: Colors.error }}
                      isLoading={isActing}
                    />
                    <Button
                      title="Approve"
                      onPress={() => handleApprove(nurse)}
                      variant="filled"
                      size="sm"
                      icon="checkmark-outline"
                      style={{ flex: 1 }}
                      isLoading={isActing}
                    />
                  </View>
                )}
                {nurse.nurseStatus === 'rejected' && (
                  <Button
                    title="Approve Instead"
                    onPress={() => handleApprove(nurse)}
                    variant="outlined"
                    size="sm"
                    icon="checkmark-outline"
                    style={{ marginTop: 10 }}
                    isLoading={isActing}
                  />
                )}
              </Card>
            );
          })
        )}
      </ScrollView>

      {/* Reject Modal */}
      <Modal visible={rejectModal.visible} transparent animationType="fade" onRequestClose={() => setRejectModal({ visible: false, nurse: null })}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <AppText style={styles.modalTitle}>Reject Application</AppText>
            <AppText style={styles.modalSub}>
              Provide a reason for rejecting {rejectModal.nurse?.name}'s application.
            </AppText>
            <TextInput
              style={styles.reasonInput}
              placeholder="e.g. Invalid license number, Incomplete information..."
              placeholderTextColor={Colors.onSurfaceVariant}
              value={rejectReason}
              onChangeText={setRejectReason}
              multiline
              numberOfLines={3}
              textAlignVertical="top"
            />
            <View style={styles.modalBtns}>
              <Button title="Cancel" onPress={() => setRejectModal({ visible: false, nurse: null })} variant="outlined" size="md" style={{ flex: 1 }} />
              <Button title="Reject" onPress={handleReject} variant="filled" size="md" style={{ flex: 1, backgroundColor: Colors.error }} isLoading={isActing} />
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: {
    backgroundColor: Colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 14,
    gap: 8,
  },
  backBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },
  headerTitle: { ...TypeScale.titleLarge, color: Colors.onPrimary },
  headerSub: { ...TypeScale.bodySmall, color: 'rgba(255,255,255,0.8)' },
  filterRow: { flexDirection: 'row', padding: 12, gap: 8, backgroundColor: Colors.surfaceContainer, borderBottomWidth: 1, borderBottomColor: Colors.outlineVariant, flexWrap: 'wrap' },
  filterChip: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, borderWidth: 1, borderColor: Colors.outline, backgroundColor: Colors.surface, gap: 4, overflow: 'hidden' },
  filterChipActive: { backgroundColor: Colors.secondaryContainer, borderColor: Colors.primary },
  filterChipText: { ...TypeScale.labelMedium, color: Colors.onSurfaceVariant },
  filterChipTextActive: { color: Colors.onSecondaryContainer },
  content: { padding: 16, gap: 12, paddingBottom: 32 },
  emptyCard: { alignItems: 'center', gap: 8, padding: 32 },
  emptyTitle: { ...TypeScale.titleMedium, color: Colors.onSurfaceVariant },
  nurseCard: { padding: 16 },
  statusBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, marginBottom: 10 },
  statusText: { ...TypeScale.labelSmall },
  nurseName: { ...TypeScale.titleMedium, color: Colors.onSurface },
  nurseEmail: { ...TypeScale.bodySmall, color: Colors.onSurfaceVariant, marginBottom: 8 },
  detailsRow: { gap: 6, marginBottom: 8 },
  detailItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  detailText: { ...TypeScale.bodySmall, color: Colors.onSurfaceVariant },
  rejectReasonBox: { backgroundColor: Colors.errorContainer, borderRadius: 8, padding: 10, marginBottom: 8 },
  rejectReasonLabel: { ...TypeScale.labelSmall, color: Colors.error, marginBottom: 4 },
  rejectReasonText: { ...TypeScale.bodySmall, color: Colors.onSurface },
  actionRow: { flexDirection: 'row', gap: 10, marginTop: 10 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'center', alignItems: 'center', padding: 24 },
  modalSheet: { backgroundColor: Colors.surfaceContainer, borderRadius: 28, padding: 24, width: '100%' },
  modalTitle: { ...TypeScale.titleLarge, color: Colors.onSurface, marginBottom: 8 },
  modalSub: { ...TypeScale.bodyMedium, color: Colors.onSurfaceVariant, marginBottom: 16 },
  reasonInput: { backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.outline, borderRadius: 12, padding: 12, ...TypeScale.bodyMedium, color: Colors.onSurface, minHeight: 80, marginBottom: 16 },
  modalBtns: { flexDirection: 'row', gap: 12 },
});

export default NurseApplicationsScreen;
