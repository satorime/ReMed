// ============================================================
// Dashboard Screen — Material You
// Primary surface hero + organic blobs, tonal stat cards,
// surfaceContainer content cards, no LinearGradient.
// ============================================================

import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  RefreshControl,
  Pressable,
  Alert,
  Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';

import { useAuth } from '../../contexts/AuthContext';
import { useAdherence } from '../../hooks/useAdherence';
import { useNotifications } from '../../hooks/useNotifications';
import { getTodayAdherence, markOverdueAsMissed } from '../../services/adherenceService';
import { getMedicines } from '../../services/medicineService';
import { AdherenceRecord, Medicine } from '../../types';
import { Colors } from '../../constants/colors';
import { TypeScale } from '../../constants/typography';
import { HEALTH_TIPS, MOTIVATIONAL_MESSAGES } from '../../constants/sampleData';
import { getGreeting, formatDate } from '../../utils/dateUtils';
import { PrimaryHeroShapes } from '../../components/common/OrgShape';

import AdherenceCircle from '../../components/dashboard/AdherenceCircle';
import TodayMedicineItem from '../../components/dashboard/TodayMedicineItem';
import HealthTip from '../../components/dashboard/HealthTip';
import Card from '../../components/common/Card';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';
import AppText from '../../components/common/AppText';

const DashboardScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const { user } = useAuth();
  const { hasPermission, requestPermissions } = useNotifications();
  const { dashboardStats, loadDashboardStats } = useAdherence(user?.uid);

  const [todayRecords, setTodayRecords] = useState<AdherenceRecord[]>([]);
  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [currentTipIndex, setCurrentTipIndex] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentTipIndex((prev) => (prev + 1) % HEALTH_TIPS.length);
    }, 30000);
    return () => clearInterval(interval);
  }, []);

  const loadData = useCallback(async () => {
    if (!user?.uid) return;
    try {
      // Best-effort: don't block dashboard load if this fails
      await markOverdueAsMissed(user.uid).catch(() => {});
      const [records, meds] = await Promise.all([
        getTodayAdherence(user.uid),
        getMedicines(user.uid),
      ]);
      setTodayRecords(records);
      setMedicines(meds);
      await loadDashboardStats();
    } catch (error) {
      console.error('Error loading dashboard:', error);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [user?.uid]);

  useEffect(() => { loadData(); }, [loadData]);

  useEffect(() => {
    if (!hasPermission) requestPermissions();
  }, []);

  const handleRefresh = () => { setIsRefreshing(true); loadData(); };

  const getMotivationalMessage = (): string => {
    const pct = dashboardStats.adherenceRate;
    const messages =
      pct >= 80 ? MOTIVATIONAL_MESSAGES.excellent
      : pct >= 60 ? MOTIVATIONAL_MESSAGES.good
      : pct >= 40 ? MOTIVATIONAL_MESSAGES.fair
      : MOTIVATIONAL_MESSAGES.poor;
    return messages[Math.floor(Math.random() * messages.length)];
  };

  const pendingCount = todayRecords.filter((r) => r.status === 'pending').length;
  const currentTip = HEALTH_TIPS[currentTipIndex];

  if (isLoading) {
    return <LoadingSpinner fullScreen message="Loading your medicines..." />;
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={handleRefresh}
            colors={[Colors.primary]}
            tintColor={Colors.primary}
          />
        }
      >
        {/* ─── Hero Header — MD3 primary surface + organic blobs ── */}
        <View style={styles.hero}>
          {/* Organic ambient blobs */}
          <PrimaryHeroShapes />

          {/* Greeting Row */}
          <View style={styles.greetingRow}>
            <View>
              <AppText style={styles.greeting}>{getGreeting()},</AppText>
              <AppText style={styles.userName} numberOfLines={1}>
                {user?.name?.split(' ')[0] ?? 'User'}!
              </AppText>
            </View>

            <Pressable
              style={({ pressed }) => [styles.avatarBtn, pressed && { opacity: 0.8 }]}
              onPress={() => navigation.navigate('Profile')}
              android_ripple={{ color: `${Colors.onPrimary}20`, radius: 21 }}
            >
              <View style={styles.avatarBg}>
                <Ionicons name="person" size={20} color={Colors.primary} />
              </View>
              {pendingCount > 0 && (
                <View style={styles.notifBadge}>
                  <AppText style={styles.notifBadgeText}>{pendingCount}</AppText>
                </View>
              )}
            </Pressable>
          </View>

          {/* Date */}
          <AppText style={styles.dateText}>{formatDate(new Date(), 'EEEE, MMMM d, yyyy')}</AppText>

          {/* Adherence Circle + Stats */}
          <View style={styles.adherenceSection}>
            <AdherenceCircle
              percentage={dashboardStats.adherenceRate}
              size={130}
              strokeWidth={12}
              label={
                dashboardStats.adherenceRate >= 80 ? 'Excellent'
                : dashboardStats.adherenceRate >= 60 ? 'Good'
                : 'Needs Attention'
              }
              showPercentage
              onPrimary
            />
            <View style={styles.adherenceStats}>
              {[
                { value: dashboardStats.todayTaken, label: 'Taken' },
                { value: dashboardStats.todayMissed, label: 'Missed' },
                { value: dashboardStats.todayTotal, label: 'Total' },
              ].map((s, i, arr) => (
                <React.Fragment key={s.label}>
                  <View style={styles.statItem}>
                    <AppText style={styles.statValue}>{s.value}</AppText>
                    <AppText style={styles.statLabel}>{s.label}</AppText>
                  </View>
                  {i < arr.length - 1 && <View style={styles.statDivider} />}
                </React.Fragment>
              ))}
            </View>
          </View>

          {/* Streak badge */}
          {dashboardStats.streakDays > 0 && (
            <View style={styles.streakBadge}>
              <Ionicons name="flame" size={16} color={Colors.warningContainer} />
              <AppText style={styles.streakText}>
                {dashboardStats.streakDays} day streak! Keep it up!
              </AppText>
            </View>
          )}
        </View>

        {/* ─── Quick Actions ─────────────────────────────── */}
        <View style={styles.quickActions}>
          {[
            { icon: 'add-circle-outline', label: 'Add Medicine', tint: Colors.primary, onPress: () => navigation.navigate('Medicines', { screen: 'AddMedicine', params: {} }) },
            { icon: 'stats-chart-outline', label: 'View Report', tint: Colors.secondary, onPress: () => navigation.navigate('Adherence') },
            ...(user?.role === 'nurse' ? [{ icon: 'people-outline', label: 'Patients', tint: Colors.tertiary, onPress: () => navigation.navigate('Patients') }] : []),
            { icon: 'water-outline', label: 'Water Log', tint: Colors.info, onPress: () => Alert.alert('Water Intake', 'Daily goal: 2000ml\nRemember to stay hydrated throughout the day!') },
          ].map((action, i) => (
            <Pressable
              key={i}
              style={({ pressed }) => [styles.quickActionItem, pressed && { opacity: 0.75 }]}
              onPress={action.onPress}
              android_ripple={{ color: `${action.tint}18`, radius: 40 }}
            >
              <View style={[styles.quickActionIcon, { backgroundColor: `${action.tint}18` }]}>
                <Ionicons name={action.icon as any} size={24} color={action.tint} />
              </View>
              <AppText style={styles.quickActionLabel}>{action.label}</AppText>
            </Pressable>
          ))}
        </View>

        <View style={styles.mainContent}>
          {/* Motivational message */}
          {dashboardStats.todayTotal > 0 && (
            <View style={styles.motivationRow}>
              <Ionicons name="heart" size={16} color={Colors.error} />
              <AppText style={styles.motivationText}>{getMotivationalMessage()}</AppText>
            </View>
          )}

          {/* ─── Today's Medicines ───────────────────────── */}
          <View style={styles.sectionHeader}>
            <AppText style={styles.sectionTitle}>Today's Medicines</AppText>
            {todayRecords.length > 0 && (
              <Pressable onPress={() => navigation.navigate('Medicines')}>
                <AppText style={styles.seeAllText}>See all</AppText>
              </Pressable>
            )}
          </View>

          {todayRecords.length === 0 ? (
            <Card style={styles.emptyCard}>
              <EmptyState
                icon="medical-outline"
                title="No medicines today"
                description={
                  medicines.length === 0
                    ? "You haven't added any medicines yet. Add your first medicine to get started."
                    : "Great! No doses scheduled for today."
                }
                actionLabel={medicines.length === 0 ? 'Add Medicine' : undefined}
                onAction={medicines.length === 0 ? () => navigation.navigate('Medicines', { screen: 'AddMedicine', params: {} }) : undefined}
              />
            </Card>
          ) : (
            <>
              {todayRecords.slice(0, 5).map((record) => (
                <TodayMedicineItem key={`${record.id}_${record.status}`} record={record} onStatusChange={loadData} />
              ))}
              {todayRecords.length > 5 && (
                <Pressable
                  style={({ pressed }) => [styles.viewMoreBtn, pressed && { opacity: 0.7 }]}
                  onPress={() => navigation.navigate('Adherence')}
                >
                  <AppText style={styles.viewMoreText}>+{todayRecords.length - 5} more doses</AppText>
                  <Ionicons name="chevron-forward" size={14} color={Colors.primary} />
                </Pressable>
              )}
            </>
          )}

          {/* ─── This Week ──────────────────────────────── */}
          <View style={styles.sectionHeader}>
            <AppText style={styles.sectionTitle}>This Week</AppText>
          </View>

          <Card style={styles.weeklyCard}>
            <View style={styles.weeklyRow}>
              {[
                { value: `${dashboardStats.weeklyRate}%`, label: 'Weekly Rate' },
                { value: String(dashboardStats.streakDays), label: 'Day Streak' },
                { value: String(medicines.length), label: 'Medicines' },
              ].map((s, i, arr) => (
                <React.Fragment key={s.label}>
                  <View style={styles.weeklyItem}>
                    <AppText style={styles.weeklyValue}>{s.value}</AppText>
                    <AppText style={styles.weeklyLabel}>{s.label}</AppText>
                  </View>
                  {i < arr.length - 1 && <View style={styles.weeklyDivider} />}
                </React.Fragment>
              ))}
            </View>

            <Pressable
              style={({ pressed }) => [styles.weeklyReportBtn, pressed && { opacity: 0.8 }]}
              onPress={() => navigation.navigate('Adherence')}
              android_ripple={{ color: `${Colors.primary}18` }}
            >
              <AppText style={styles.weeklyReportText}>View Full Report</AppText>
              <Ionicons name="chevron-forward" size={14} color={Colors.primary} />
            </Pressable>
          </Card>

          {/* ─── Health Tip ─────────────────────────────── */}
          <View style={styles.sectionHeader}>
            <AppText style={styles.sectionTitle}>Health Tip</AppText>
            <AppText style={styles.tipCounter}>{currentTipIndex + 1}/{HEALTH_TIPS.length}</AppText>
          </View>
          <HealthTip tip={currentTip.tip} icon={currentTip.icon as any} category={currentTip.category} />

          {/* ─── AI Suggestion — MD3 tonal card ─────────── */}
          <Pressable
            style={({ pressed }) => [styles.aiCard, pressed && { opacity: 0.85 }]}
            onPress={() =>
              Alert.alert(
                'Smart Suggestions',
                'Based on your missed dose patterns, the AI suggests adjusting your morning medicines to 8:30 AM for better adherence. Would you like to update your schedule?',
                [
                  { text: 'Not Now', style: 'cancel' },
                  { text: 'Update Schedule', onPress: () => navigation.navigate('Medicines') },
                ]
              )
            }
            android_ripple={{ color: `${Colors.primary}18` }}
          >
            <View style={styles.aiInner}>
              <View style={styles.aiIconWrap}>
                <Ionicons name="bulb" size={22} color={Colors.primary} />
              </View>
              <View style={styles.aiContent}>
                <AppText style={styles.aiTitle}>AI Suggestion Available</AppText>
                <AppText style={styles.aiSubtext}>Tap to see personalized adherence tips</AppText>
              </View>
              <Ionicons name="chevron-forward" size={18} color={Colors.onSurfaceVariant} />
            </View>
          </Pressable>
        </View>
      </ScrollView>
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
    paddingBottom: 36,
    overflow: 'hidden',
    position: 'relative',
  },
  greetingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 4,
  },
  greeting: {
    ...TypeScale.bodyLarge,
    color: 'rgba(255,255,255,0.8)',
  },
  userName: {
    ...TypeScale.headlineMedium,
    color: Colors.onPrimary,
  },
  avatarBtn: { position: 'relative' },
  avatarBg: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: Colors.onPrimary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  notifBadge: {
    position: 'absolute',
    top: -3,
    right: -3,
    backgroundColor: Colors.error,
    borderRadius: 8,
    minWidth: 18,
    height: 18,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
    borderWidth: 1.5,
    borderColor: Colors.primary,
  },
  notifBadgeText: { ...TypeScale.labelSmall, color: Colors.onPrimary, fontSize: 9 },
  dateText: {
    ...TypeScale.bodySmall,
    color: 'rgba(255,255,255,0.75)',
    marginBottom: 20,
    marginTop: 2,
  },
  adherenceSection: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
  },
  adherenceStats: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
  },
  statItem: { alignItems: 'center', gap: 4 },
  statValue: { ...TypeScale.headlineSmall, color: Colors.onPrimary },
  statLabel: { ...TypeScale.labelSmall, color: 'rgba(255,255,255,0.75)', textAlign: 'center' },
  statDivider: { width: 1, height: 36, backgroundColor: 'rgba(255,255,255,0.3)' },
  streakBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 6,
    alignSelf: 'center',
    marginTop: 14,
    gap: 6,
  },
  streakText: { ...TypeScale.labelMedium, color: Colors.onPrimary },

  // ── Quick Actions ─────────────────────────────────────────
  quickActions: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    backgroundColor: Colors.surfaceContainer,
    paddingVertical: 16,
    paddingHorizontal: 12,
    marginTop: -20,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    ...Platform.select({
      android: { elevation: 3 },
      ios: {
        shadowColor: Colors.shadow,
        shadowOffset: { width: 0, height: -2 },
        shadowOpacity: 0.4,
        shadowRadius: 8,
      },
    }),
  },
  quickActionItem: { alignItems: 'center', gap: 6, flex: 1 },
  quickActionIcon: {
    width: 50,
    height: 50,
    borderRadius: 25,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickActionLabel: {
    ...TypeScale.labelSmall,
    color: Colors.onSurfaceVariant,
    textAlign: 'center',
  },

  // ── Main Content ──────────────────────────────────────────
  mainContent: { padding: 20, gap: 4 },
  motivationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.errorContainer,
    borderRadius: 12,
    padding: 12,
    gap: 8,
    marginBottom: 16,
  },
  motivationText: {
    flex: 1,
    ...TypeScale.bodySmall,
    color: Colors.onSurface,
    lineHeight: 18,
  },

  // ── Section Headers ───────────────────────────────────────
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
    marginTop: 8,
  },
  sectionTitle: { ...TypeScale.titleMedium, color: Colors.onSurface },
  seeAllText: { ...TypeScale.labelLarge, color: Colors.primary },
  tipCounter: { ...TypeScale.labelSmall, color: Colors.onSurfaceVariant },

  emptyCard: { marginBottom: 16 },
  viewMoreBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    gap: 4,
    marginBottom: 8,
  },
  viewMoreText: { ...TypeScale.labelLarge, color: Colors.primary },

  // ── Weekly Card ───────────────────────────────────────────
  weeklyCard: { marginBottom: 16, padding: 16 },
  weeklyRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    marginBottom: 14,
  },
  weeklyItem: { alignItems: 'center', gap: 4 },
  weeklyValue: { ...TypeScale.headlineSmall, color: Colors.primary },
  weeklyLabel: { ...TypeScale.labelSmall, color: Colors.onSurfaceVariant },
  weeklyDivider: { width: 1, height: 40, backgroundColor: Colors.outlineVariant },
  weeklyReportBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.primaryContainer,
    borderRadius: 999,
    paddingVertical: 10,
    paddingHorizontal: 16,
    gap: 4,
    overflow: 'hidden',
  },
  weeklyReportText: { ...TypeScale.labelLarge, color: Colors.primary },

  // ── AI Card — MD3 tonal surface ───────────────────────────
  aiCard: {
    marginTop: 8,
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: Colors.secondaryContainer,
  },
  aiInner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    gap: 12,
  },
  aiIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: `${Colors.primary}20`,
    alignItems: 'center',
    justifyContent: 'center',
  },
  aiContent: { flex: 1 },
  aiTitle: { ...TypeScale.titleSmall, color: Colors.onSecondaryContainer },
  aiSubtext: { ...TypeScale.bodySmall, color: Colors.onSurfaceVariant, marginTop: 2 },
});

export default DashboardScreen;
