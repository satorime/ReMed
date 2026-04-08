// ============================================================
// Admin Dashboard Screen
// Overview stats: pending applications, nurse & patient counts
// ============================================================

import React, { useEffect, useState, useCallback } from 'react';
import { View, StyleSheet, ScrollView, RefreshControl, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { format } from 'date-fns';

import { useAuth } from '../../contexts/AuthContext';
import { getAdminStats, AdminStats } from '../../services/adminService';
import { Colors } from '../../constants/colors';
import { TypeScale } from '../../constants/typography';
import AppText from '../../components/common/AppText';
import Card from '../../components/common/Card';
import LoadingSpinner from '../../components/common/LoadingSpinner';

const AdminDashboardScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const { user, logout } = useAuth();
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const s = await getAdminStats();
      setStats(s);
    } catch {
      // silent — stats are non-critical
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  if (isLoading) return <LoadingSpinner fullScreen message="Loading dashboard..." />;

  const statCards = [
    { label: 'Total Nurses', value: stats?.totalNurses ?? 0, icon: 'medkit-outline', color: Colors.primary },
    { label: 'Pending Review', value: stats?.pendingNurses ?? 0, icon: 'hourglass-outline', color: Colors.warning, badge: true },
    { label: 'Approved Nurses', value: stats?.approvedNurses ?? 0, icon: 'checkmark-circle-outline', color: Colors.success },
    { label: 'Rejected', value: stats?.rejectedNurses ?? 0, icon: 'close-circle-outline', color: Colors.error },
    { label: 'Total Patients', value: stats?.totalPatients ?? 0, icon: 'people-outline', color: Colors.secondary },
    { label: 'Assigned', value: stats?.assignedPatients ?? 0, icon: 'link-outline', color: Colors.tertiary },
  ];

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <AppText style={styles.headerGreeting}>Admin Portal</AppText>
          <AppText style={styles.headerDate}>{format(new Date(), 'MMMM d, yyyy')}</AppText>
        </View>
        <Pressable
          style={({ pressed }) => [styles.logoutBtn, pressed && { opacity: 0.7 }]}
          onPress={logout}
          android_ripple={{ color: 'rgba(255,255,255,0.2)', borderless: true }}
        >
          <Ionicons name="log-out-outline" size={22} color={Colors.onPrimary} />
        </Pressable>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={() => { setIsRefreshing(true); load(); }}
            colors={[Colors.primary]}
          />
        }
      >
        <View style={styles.content}>
          <AppText style={styles.sectionTitle}>System Overview</AppText>

          {/* Stats Grid */}
          <View style={styles.statsGrid}>
            {statCards.map((s, i) => (
              <Card key={i} style={styles.statCard}>
                <View style={[styles.statIconBg, { backgroundColor: `${s.color}15` }]}>
                  <Ionicons name={s.icon as any} size={24} color={s.color} />
                  {s.badge && (stats?.pendingNurses ?? 0) > 0 && (
                    <View style={styles.badge}>
                      <AppText style={styles.badgeText}>{stats?.pendingNurses}</AppText>
                    </View>
                  )}
                </View>
                <AppText style={[styles.statValue, { color: s.color }]}>{s.value}</AppText>
                <AppText style={styles.statLabel}>{s.label}</AppText>
              </Card>
            ))}
          </View>

          {/* Quick Actions */}
          <AppText style={styles.sectionTitle}>Quick Actions</AppText>
          <View style={styles.actionsCol}>
            <Pressable
              style={({ pressed }) => [styles.actionCard, pressed && { opacity: 0.85 }]}
              onPress={() => navigation.navigate('NurseApplications')}
              android_ripple={{ color: `${Colors.primary}15` }}
            >
              <View style={[styles.actionIconBg, { backgroundColor: Colors.primaryContainer }]}>
                <Ionicons name="people-outline" size={26} color={Colors.primary} />
              </View>
              <View style={styles.actionText}>
                <AppText style={styles.actionTitle}>Nurse Applications</AppText>
                <AppText style={styles.actionDesc}>
                  Review and approve nurse / student nurse registrations
                </AppText>
              </View>
              {(stats?.pendingNurses ?? 0) > 0 && (
                <View style={styles.pendingPill}>
                  <AppText style={styles.pendingPillText}>{stats?.pendingNurses} pending</AppText>
                </View>
              )}
              <Ionicons name="chevron-forward" size={20} color={Colors.onSurfaceVariant} />
            </Pressable>

            <Pressable
              style={({ pressed }) => [styles.actionCard, pressed && { opacity: 0.85 }]}
              onPress={() => navigation.navigate('PatientAssignment')}
              android_ripple={{ color: `${Colors.primary}15` }}
            >
              <View style={[styles.actionIconBg, { backgroundColor: Colors.secondaryContainer }]}>
                <Ionicons name="link-outline" size={26} color={Colors.secondary} />
              </View>
              <View style={styles.actionText}>
                <AppText style={styles.actionTitle}>Patient Assignment</AppText>
                <AppText style={styles.actionDesc}>
                  Assign patients to nurses for monitoring
                </AppText>
              </View>
              <Ionicons name="chevron-forward" size={20} color={Colors.onSurfaceVariant} />
            </Pressable>
          </View>

          {/* Admin Info */}
          <Card style={styles.adminCard}>
            <View style={styles.adminRow}>
              <View style={styles.adminAvatar}>
                <Ionicons name="shield-checkmark" size={24} color={Colors.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <AppText style={styles.adminName}>{user?.name ?? 'Administrator'}</AppText>
                <AppText style={styles.adminEmail}>{user?.email}</AppText>
                <AppText style={styles.adminRole}>System Administrator</AppText>
              </View>
            </View>
          </Card>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 20,
    paddingVertical: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerGreeting: { ...TypeScale.headlineMedium, color: Colors.onPrimary },
  headerDate: { ...TypeScale.bodySmall, color: 'rgba(255,255,255,0.8)', marginTop: 2 },
  logoutBtn: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center', justifyContent: 'center',
  },
  content: { padding: 16, gap: 12 },
  sectionTitle: { ...TypeScale.titleMedium, color: Colors.onSurface, marginTop: 4 },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  statCard: { width: '47%', padding: 14, alignItems: 'center', gap: 6 },
  statIconBg: {
    width: 48, height: 48, borderRadius: 24,
    alignItems: 'center', justifyContent: 'center',
    position: 'relative',
  },
  badge: {
    position: 'absolute', top: -4, right: -4,
    backgroundColor: Colors.error, borderRadius: 999,
    minWidth: 18, height: 18, alignItems: 'center', justifyContent: 'center',
    paddingHorizontal: 4,
  },
  badgeText: { ...TypeScale.labelSmall, color: Colors.onError, fontSize: 10 },
  statValue: { ...TypeScale.headlineSmall },
  statLabel: { ...TypeScale.labelSmall, color: Colors.onSurfaceVariant, textAlign: 'center' },
  actionsCol: { gap: 10 },
  actionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: Colors.surfaceContainer,
    borderRadius: 16,
    padding: 16,
    overflow: 'hidden',
  },
  actionIconBg: {
    width: 48, height: 48, borderRadius: 24,
    alignItems: 'center', justifyContent: 'center',
  },
  actionText: { flex: 1 },
  actionTitle: { ...TypeScale.titleSmall, color: Colors.onSurface },
  actionDesc: { ...TypeScale.bodySmall, color: Colors.onSurfaceVariant, marginTop: 2, lineHeight: 16 },
  pendingPill: {
    backgroundColor: Colors.warningContainer,
    borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4,
  },
  pendingPillText: { ...TypeScale.labelSmall, color: Colors.warning },
  adminCard: { marginTop: 4, marginBottom: 16 },
  adminRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  adminAvatar: {
    width: 48, height: 48, borderRadius: 24,
    backgroundColor: Colors.primaryContainer,
    alignItems: 'center', justifyContent: 'center',
  },
  adminName: { ...TypeScale.titleSmall, color: Colors.onSurface },
  adminEmail: { ...TypeScale.bodySmall, color: Colors.onSurfaceVariant, marginTop: 2 },
  adminRole: { ...TypeScale.labelSmall, color: Colors.primary, marginTop: 4 },
});

export default AdminDashboardScreen;
