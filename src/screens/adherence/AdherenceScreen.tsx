// ============================================================
// Adherence Tracking Screen — Material You
// Primary surface hero, MD3 filter chips, tonal breakdown cards
// ============================================================

import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  Pressable,
  Dimensions,
  Alert,
  RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { BarChart } from 'react-native-chart-kit';
import { format, subDays } from 'date-fns';

import { useAuth } from '../../contexts/AuthContext';
import { useAdherence } from '../../hooks/useAdherence';
import { getAdherenceHistory } from '../../services/adherenceService';
import { AdherenceRecord, DailyAdherence } from '../../types';
import { Colors } from '../../constants/colors';
import { TypeScale } from '../../constants/typography';
import { shareAdherenceReport } from '../../utils/exportUtils';
import { PrimaryHeroShapes } from '../../components/common/OrgShape';

import AdherenceCircle from '../../components/dashboard/AdherenceCircle';
import Card from '../../components/common/Card';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import AppText from '../../components/common/AppText';

const { width } = Dimensions.get('window');
const CHART_WIDTH = width - 40;

type FilterPeriod = '7days' | '14days' | '30days';

const AdherenceScreen: React.FC = () => {
  const { user } = useAuth();
  const { weeklyReport, calculateWeeklyReport, getAdherenceColor, getAdherenceLabel } =
    useAdherence(user?.uid);

  const [records, setRecords] = useState<AdherenceRecord[]>([]);
  const [dailyData, setDailyData] = useState<DailyAdherence[]>([]);
  const [filter, setFilter] = useState<FilterPeriod>('7days');
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [selectedDay, setSelectedDay] = useState<DailyAdherence | null>(null);

  const loadData = useCallback(async () => {
    if (!user?.uid) return;
    try {
      const days = filter === '7days' ? 7 : filter === '14days' ? 14 : 30;
      const endDate = format(new Date(), 'yyyy-MM-dd');
      const startDate = format(subDays(new Date(), days - 1), 'yyyy-MM-dd');
      const recs = await getAdherenceHistory(user.uid, startDate, endDate);
      setRecords(recs);

      const dailyMap: Record<string, DailyAdherence> = {};
      for (let i = days - 1; i >= 0; i--) {
        const date = format(subDays(new Date(), i), 'yyyy-MM-dd');
        dailyMap[date] = { date, total: 0, taken: 0, missed: 0, skipped: 0, percentage: 0 };
      }
      for (const rec of recs) {
        if (dailyMap[rec.scheduledDate]) {
          dailyMap[rec.scheduledDate].total++;
          if (rec.status === 'taken') dailyMap[rec.scheduledDate].taken++;
          if (rec.status === 'missed') dailyMap[rec.scheduledDate].missed++;
          if (rec.status === 'skipped') dailyMap[rec.scheduledDate].skipped++;
        }
      }
      const daily = Object.values(dailyMap).map((d) => ({
        ...d,
        percentage: d.total > 0 ? Math.round((d.taken / d.total) * 100) : 0,
      }));
      setDailyData(daily);
      await calculateWeeklyReport();
    } catch {
      Alert.alert('Error', 'Failed to load adherence data.');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [user?.uid, filter]);

  useEffect(() => { loadData(); }, [loadData]);

  // Reload when screen comes back into focus (e.g. after medicine delete)
  const isMounted = useRef(false);
  useFocusEffect(
    useCallback(() => {
      if (isMounted.current) loadData();
      else isMounted.current = true;
    }, [loadData])
  );

  const totalDoses = records.length;
  const takenDoses = records.filter((r) => r.status === 'taken').length;
  const missedDoses = records.filter((r) => r.status === 'missed').length;
  const skippedDoses = records.filter((r) => r.status === 'skipped').length;
  const overallRate = totalDoses > 0 ? Math.round((takenDoses / totalDoses) * 100) : 0;

  const chartLabels = dailyData
    .filter((_, i) => filter === '7days' || (filter === '14days' ? i % 2 === 0 : i % 4 === 0))
    .map((d) => format(new Date(d.date), 'MMM d'));
  const chartData = dailyData
    .filter((_, i) => filter === '7days' || (filter === '14days' ? i % 2 === 0 : i % 4 === 0))
    .map((d) => d.percentage);

  const handleExport = async () => {
    if (!user) return;
    const days = filter === '7days' ? 7 : filter === '14days' ? 14 : 30;
    await shareAdherenceReport(
      user.name,
      records,
      format(subDays(new Date(), days - 1), 'yyyy-MM-dd'),
      format(new Date(), 'yyyy-MM-dd')
    );
  };

  if (isLoading) return <LoadingSpinner fullScreen message="Loading adherence data..." />;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={() => { setIsRefreshing(true); loadData(); }}
            colors={[Colors.primary]}
          />
        }
      >
        {/* ── Primary hero ─────────────────────────────────── */}
        <View style={styles.hero}>
          <PrimaryHeroShapes />

          <View style={styles.heroTop}>
            <AppText style={styles.heroTitle}>Adherence Report</AppText>
            <Pressable
              style={({ pressed }) => [styles.exportBtn, pressed && { opacity: 0.8 }]}
              onPress={handleExport}
              android_ripple={{ color: 'rgba(255,255,255,0.2)', radius: 20 }}
            >
              <Ionicons name="share-outline" size={20} color={Colors.onPrimary} />
            </Pressable>
          </View>

          <View style={styles.overallSection}>
            <AdherenceCircle
              percentage={overallRate}
              size={120}
              strokeWidth={10}
              showPercentage
              label={getAdherenceLabel(overallRate)}
              onPrimary
            />
            <View style={styles.overallStats}>
              {[
                { label: 'Total', value: totalDoses, color: Colors.onPrimary },
                { label: 'Taken', value: takenDoses, color: Colors.tertiaryContainer },
                { label: 'Missed', value: missedDoses, color: Colors.errorContainer },
                { label: 'Skipped', value: skippedDoses, color: Colors.warningContainer },
              ].map((s, i) => (
                <View key={i} style={styles.overallStatItem}>
                  <AppText style={[styles.overallStatValue, { color: s.color }]}>{s.value}</AppText>
                  <AppText style={styles.overallStatLabel}>{s.label}</AppText>
                </View>
              ))}
            </View>
          </View>
        </View>

        {/* ── MD3 Filter Chips ────────────────────────────── */}
        <View style={styles.filterRow}>
          {(['7days', '14days', '30days'] as FilterPeriod[]).map((f) => {
            const active = filter === f;
            return (
              <Pressable
                key={f}
                style={[styles.filterChip, active && styles.filterChipActive]}
                onPress={() => setFilter(f)}
                android_ripple={{ color: `${Colors.primary}25` }}
              >
                {active && <Ionicons name="checkmark" size={14} color={Colors.onSecondaryContainer} />}
                <AppText style={[styles.filterChipText, active && styles.filterChipTextActive]}>
                  {f === '7days' ? '7 Days' : f === '14days' ? '14 Days' : '30 Days'}
                </AppText>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.content}>
          {/* Bar Chart */}
          {chartData.length > 0 && (
            <Card style={styles.chartCard}>
              <AppText style={styles.sectionTitle}>Daily Adherence (%)</AppText>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <BarChart
                  data={{
                    labels: chartLabels,
                    datasets: [{ data: chartData.length > 0 ? chartData : [0] }],
                  }}
                  width={Math.max(CHART_WIDTH - 32, chartLabels.length * 50)}
                  height={180}
                  yAxisLabel=""
                  yAxisSuffix="%"
                  chartConfig={{
                    backgroundColor: Colors.surfaceContainer,
                    backgroundGradientFrom: Colors.surfaceContainer,
                    backgroundGradientTo: Colors.surfaceContainer,
                    decimalPlaces: 0,
                    color: (opacity = 1) => `rgba(26, 94, 190, ${opacity})`,
                    labelColor: () => Colors.onSurfaceVariant,
                    style: { borderRadius: 12 },
                    propsForBackgroundLines: { strokeDasharray: '', stroke: Colors.outlineVariant },
                    barPercentage: 0.6,
                  }}
                  style={styles.chart}
                  showValuesOnTopOfBars
                  fromZero
                />
              </ScrollView>
            </Card>
          )}

          {/* Daily Breakdown */}
          <AppText style={styles.sectionTitle}>Daily Breakdown</AppText>
          {dailyData.map((day) => {
            const dayColor = getAdherenceColor(day.percentage);
            const isSelected = selectedDay?.date === day.date;

            return (
              <Pressable
                key={day.date}
                onPress={() => setSelectedDay(isSelected ? null : day)}
                android_ripple={{ color: `${Colors.primary}14` }}
              >
                <Card style={[styles.dayCard, isSelected && styles.dayCardSelected]}>
                  <View style={styles.dayHeader}>
                    <View>
                      <AppText style={styles.dayDate}>{format(new Date(day.date), 'EEEE, MMM d')}</AppText>
                      <AppText style={styles.dayTotal}>{day.total} doses</AppText>
                    </View>
                    <View style={styles.dayRight}>
                      <AppText style={[styles.dayPercentage, { color: dayColor }]}>{day.percentage}%</AppText>
                      <View style={styles.dayBar}>
                        <View
                          style={[
                            styles.dayBarFill,
                            { width: `${day.percentage}%` as any, backgroundColor: dayColor },
                          ]}
                        />
                      </View>
                    </View>
                  </View>

                  {isSelected && day.total > 0 && (
                    <View style={styles.dayDetails}>
                      {[
                        { label: 'Taken', count: day.taken, color: Colors.tertiary },
                        { label: 'Missed', count: day.missed, color: Colors.error },
                        { label: 'Skipped', count: day.skipped, color: Colors.warning },
                        { label: 'Pending', count: day.total - day.taken - day.missed - day.skipped, color: Colors.primary },
                      ].filter((s) => s.count > 0).map((s, i) => (
                        <View key={i} style={styles.dayDetailItem}>
                          <View style={[styles.dot, { backgroundColor: s.color }]} />
                          <AppText style={styles.dayDetailText}>{s.label}: {s.count}</AppText>
                        </View>
                      ))}
                    </View>
                  )}
                </Card>
              </Pressable>
            );
          })}

          {dailyData.every((d) => d.total === 0) && (
            <Card style={styles.emptyCard}>
              <Ionicons name="stats-chart-outline" size={48} color={Colors.onSurfaceVariant} />
              <AppText style={styles.emptyTitle}>No Data Yet</AppText>
              <AppText style={styles.emptyText}>
                Add medicines and mark your doses to see adherence reports here.
              </AppText>
            </Card>
          )}

          {/* Improvement tips */}
          {overallRate < 80 && overallRate > 0 && (
            <View style={styles.tipsCard}>
              <View style={styles.tipsHeader}>
                <Ionicons name="bulb-outline" size={20} color={Colors.warning} />
                <AppText style={styles.tipsTitle}>Improvement Tips</AppText>
              </View>
              {[
                'Set your phone on your medicine shelf as a visual reminder',
                'Take your medicines at the same time as daily habits (meals, brushing teeth)',
                'Ask a family member to help remind you',
                'Use the notification feature to get alerts on your phone',
              ].map((tip, i) => (
                <View key={i} style={styles.tipItem}>
                  <View style={styles.tipDot} />
                  <AppText style={styles.tipText}>{tip}</AppText>
                </View>
              ))}
            </View>
          )}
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
    paddingBottom: 28,
    overflow: 'hidden',
    position: 'relative',
  },
  heroTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  heroTitle: { ...TypeScale.headlineMedium, color: Colors.onPrimary },
  exportBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  overallSection: { flexDirection: 'row', alignItems: 'center', gap: 20 },
  overallStats: { flex: 1, gap: 10 },
  overallStatItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  overallStatValue: { ...TypeScale.titleLarge },
  overallStatLabel: { ...TypeScale.labelSmall, color: 'rgba(255,255,255,0.75)' },

  // ── Filter chips ─────────────────────────────────────────
  filterRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
    padding: 16,
    backgroundColor: Colors.surfaceContainer,
    borderBottomWidth: 1,
    borderBottomColor: Colors.outlineVariant,
  },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: Colors.outline,
    backgroundColor: Colors.surface,
    gap: 4,
    overflow: 'hidden',
  },
  filterChipActive: {
    backgroundColor: Colors.secondaryContainer,
    borderColor: Colors.primary,
  },
  filterChipText: { ...TypeScale.labelLarge, color: Colors.onSurfaceVariant },
  filterChipTextActive: { color: Colors.onSecondaryContainer },

  // ── Content ───────────────────────────────────────────────
  content: { padding: 20, gap: 16 },
  chartCard: { padding: 16 },
  chart: { borderRadius: 8, marginTop: 8 },
  sectionTitle: {
    ...TypeScale.titleMedium,
    color: Colors.onSurface,
    marginBottom: 8,
  },

  // Day cards
  dayCard: { marginBottom: 8, padding: 14 },
  dayCardSelected: { borderWidth: 1.5, borderColor: Colors.primary },
  dayHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  dayDate: { ...TypeScale.titleSmall, color: Colors.onSurface },
  dayTotal: { ...TypeScale.labelSmall, color: Colors.onSurfaceVariant, marginTop: 2 },
  dayRight: { alignItems: 'flex-end', gap: 4 },
  dayPercentage: { ...TypeScale.titleMedium },
  dayBar: {
    width: 80,
    height: 6,
    backgroundColor: Colors.outlineVariant,
    borderRadius: 3,
    overflow: 'hidden',
  },
  dayBarFill: { height: '100%', borderRadius: 3 },
  dayDetails: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: Colors.outlineVariant,
  },
  dayDetailItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  dayDetailText: { ...TypeScale.labelSmall, color: Colors.onSurfaceVariant },
  emptyCard: { padding: 32, alignItems: 'center', gap: 8 },
  emptyTitle: { ...TypeScale.titleMedium, color: Colors.onSurface },
  emptyText: {
    ...TypeScale.bodySmall,
    color: Colors.onSurfaceVariant,
    textAlign: 'center',
    lineHeight: 18,
  },

  // Tips card
  tipsCard: {
    backgroundColor: Colors.warningContainer,
    borderRadius: 16,
    padding: 16,
  },
  tipsHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
  tipsTitle: { ...TypeScale.titleSmall, color: Colors.warning },
  tipItem: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, marginBottom: 8 },
  tipDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.warning,
    marginTop: 6,
  },
  tipText: { flex: 1, ...TypeScale.bodySmall, color: Colors.onSurface, lineHeight: 18 },
});

export default AdherenceScreen;
