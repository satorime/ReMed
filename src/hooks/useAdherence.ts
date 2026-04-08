// ============================================================
// useAdherence Hook
// Calculates and tracks medication adherence statistics
// ============================================================

import { useState, useEffect, useCallback } from 'react';
import {
  collection,
  query,
  where,
  getDocs,
  orderBy,
  Timestamp,
} from 'firebase/firestore';
import { db } from '../config/firebase';
import { AdherenceRecord, DailyAdherence, WeeklyReport, DashboardStats } from '../types';
import { Colors } from '../constants/colors';
import { format, startOfWeek, endOfWeek, eachDayOfInterval, subDays } from 'date-fns';

export const useAdherence = (userId: string | undefined) => {
  const [isLoading, setIsLoading] = useState(false);
  const [todayRecords, setTodayRecords] = useState<AdherenceRecord[]>([]);
  const [weeklyReport, setWeeklyReport] = useState<WeeklyReport | null>(null);
  const [dashboardStats, setDashboardStats] = useState<DashboardStats>({
    todayTotal: 0,
    todayTaken: 0,
    todayMissed: 0,
    adherenceRate: 0,
    streakDays: 0,
    weeklyRate: 0,
  });

  // ─── Load Today's Adherence ───────────────────────────────

  const loadTodayAdherence = useCallback(async () => {
    if (!userId) return;

    setIsLoading(true);
    try {
      const today = format(new Date(), 'yyyy-MM-dd');
      const q = query(
        collection(db, 'adherence'),
        where('userId', '==', userId),
        where('scheduledDate', '==', today)
      );

      const snapshot = await getDocs(q);
      const records: AdherenceRecord[] = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
        scheduledTime: doc.data().scheduledTime?.toDate(),
        takenAt: doc.data().takenAt?.toDate(),
        createdAt: doc.data().createdAt?.toDate(),
      })) as AdherenceRecord[];

      setTodayRecords(records);
    } catch (error) {
      console.error('Error loading today adherence:', error);
    } finally {
      setIsLoading(false);
    }
  }, [userId]);

  // ─── Calculate Weekly Report ──────────────────────────────

  const calculateWeeklyReport = useCallback(async (): Promise<WeeklyReport | null> => {
    if (!userId) return null;

    try {
      const weekStart = startOfWeek(new Date(), { weekStartsOn: 1 }); // Monday
      const weekEnd = endOfWeek(new Date(), { weekStartsOn: 1 });

      const q = query(
        collection(db, 'adherence'),
        where('userId', '==', userId),
        where('scheduledDate', '>=', format(weekStart, 'yyyy-MM-dd')),
        where('scheduledDate', '<=', format(weekEnd, 'yyyy-MM-dd'))
      );

      const snapshot = await getDocs(q);
      const records: AdherenceRecord[] = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
        scheduledTime: doc.data().scheduledTime?.toDate(),
        takenAt: doc.data().takenAt?.toDate(),
        createdAt: doc.data().createdAt?.toDate(),
      })) as AdherenceRecord[];

      // Build daily breakdown
      const days = eachDayOfInterval({ start: weekStart, end: weekEnd });
      const dailyBreakdown: DailyAdherence[] = days.map((day) => {
        const dateStr = format(day, 'yyyy-MM-dd');
        const dayRecords = records.filter((r) => r.scheduledDate === dateStr);
        const total = dayRecords.length;
        const taken = dayRecords.filter((r) => r.status === 'taken').length;
        const missed = dayRecords.filter((r) => r.status === 'missed').length;
        const skipped = dayRecords.filter((r) => r.status === 'skipped').length;

        return {
          date: dateStr,
          total,
          taken,
          missed,
          skipped,
          percentage: total > 0 ? Math.round((taken / total) * 100) : 0,
        };
      });

      const totalDoses = records.length;
      const takenDoses = records.filter((r) => r.status === 'taken').length;
      const missedDoses = records.filter((r) => r.status === 'missed').length;
      const skippedDoses = records.filter((r) => r.status === 'skipped').length;
      const adherenceRate = totalDoses > 0 ? Math.round((takenDoses / totalDoses) * 100) : 0;

      const report: WeeklyReport = {
        startDate: format(weekStart, 'yyyy-MM-dd'),
        endDate: format(weekEnd, 'yyyy-MM-dd'),
        totalDoses,
        takenDoses,
        missedDoses,
        skippedDoses,
        adherenceRate,
        dailyBreakdown,
      };

      setWeeklyReport(report);
      return report;
    } catch (error) {
      console.error('Error calculating weekly report:', error);
      return null;
    }
  }, [userId]);

  // ─── Calculate Streak Days ────────────────────────────────

  const calculateStreakDays = useCallback(async (): Promise<number> => {
    if (!userId) return 0;

    try {
      let streakDays = 0;
      let checkDate = new Date();

      // Check up to 30 days back
      for (let i = 0; i < 30; i++) {
        const dateStr = format(checkDate, 'yyyy-MM-dd');
        const q = query(
          collection(db, 'adherence'),
          where('userId', '==', userId),
          where('scheduledDate', '==', dateStr)
        );

        const snapshot = await getDocs(q);
        if (snapshot.empty) break;

        const records = snapshot.docs.map((d) => d.data());
        const total = records.length;
        const taken = records.filter((r) => r.status === 'taken').length;

        if (total > 0 && taken / total >= 0.8) {
          // 80% threshold for streak
          streakDays++;
          checkDate = subDays(checkDate, 1);
        } else {
          break;
        }
      }

      return streakDays;
    } catch (error) {
      console.error('Error calculating streak:', error);
      return 0;
    }
  }, [userId]);

  // ─── Load Dashboard Stats ─────────────────────────────────

  const loadDashboardStats = useCallback(async () => {
    if (!userId) return;

    setIsLoading(true);
    try {
      const today = format(new Date(), 'yyyy-MM-dd');

      // Get today's records
      const todayQ = query(
        collection(db, 'adherence'),
        where('userId', '==', userId),
        where('scheduledDate', '==', today)
      );
      const todaySnapshot = await getDocs(todayQ);
      const todayRecs = todaySnapshot.docs.map((d) => d.data());

      const todayTotal = todayRecs.length;
      const todayTaken = todayRecs.filter((r) => r.status === 'taken').length;
      const todayMissed = todayRecs.filter((r) => r.status === 'missed').length;
      const adherenceRate =
        todayTotal > 0 ? Math.round((todayTaken / todayTotal) * 100) : 0;

      // Get weekly rate
      const weekStart = startOfWeek(new Date(), { weekStartsOn: 1 });
      const weekQ = query(
        collection(db, 'adherence'),
        where('userId', '==', userId),
        where('scheduledDate', '>=', format(weekStart, 'yyyy-MM-dd'))
      );
      const weekSnapshot = await getDocs(weekQ);
      const weekRecs = weekSnapshot.docs.map((d) => d.data());
      const weekTotal = weekRecs.length;
      const weekTaken = weekRecs.filter((r) => r.status === 'taken').length;
      const weeklyRate = weekTotal > 0 ? Math.round((weekTaken / weekTotal) * 100) : 0;

      const streakDays = await calculateStreakDays();

      setDashboardStats({
        todayTotal,
        todayTaken,
        todayMissed,
        adherenceRate,
        streakDays,
        weeklyRate,
      });
    } catch (error) {
      console.error('Error loading dashboard stats:', error);
    } finally {
      setIsLoading(false);
    }
  }, [userId, calculateStreakDays]);

  // ─── Get Adherence Color Based on % ──────────────────────

  const getAdherenceColor = (percentage: number): string => {
    if (percentage >= 80) return Colors.success;
    if (percentage >= 60) return Colors.warning;
    return Colors.error;
  };

  // ─── Get Adherence Label ──────────────────────────────────

  const getAdherenceLabel = (percentage: number): string => {
    if (percentage >= 80) return 'Excellent';
    if (percentage >= 60) return 'Good';
    if (percentage >= 40) return 'Fair';
    return 'Poor';
  };

  useEffect(() => {
    if (userId) {
      loadTodayAdherence();
      loadDashboardStats();
      calculateWeeklyReport();
    }
  }, [userId, loadTodayAdherence, loadDashboardStats, calculateWeeklyReport]);

  return {
    isLoading,
    todayRecords,
    weeklyReport,
    dashboardStats,
    loadTodayAdherence,
    loadDashboardStats,
    calculateWeeklyReport,
    getAdherenceColor,
    getAdherenceLabel,
  };
};
