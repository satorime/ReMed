// ============================================================
// Date Utility Functions
// Helpers for formatting dates used throughout the app
// ============================================================

import { format, formatDistanceToNow, isToday, isYesterday, isTomorrow, parseISO } from 'date-fns';

/**
 * Format a date for display in the app
 */
export const formatDate = (date: Date | string, pattern = 'MMM d, yyyy'): string => {
  const d = typeof date === 'string' ? parseISO(date) : date;
  return format(d, pattern);
};

/**
 * Format time from a Date object to HH:mm
 */
export const formatTime = (date: Date): string => {
  return format(date, 'h:mm a');
};

/**
 * Get a human-readable relative date (Today, Yesterday, etc.)
 */
export const getRelativeDate = (date: Date | string): string => {
  const d = typeof date === 'string' ? parseISO(date) : date;

  if (isToday(d)) return 'Today';
  if (isYesterday(d)) return 'Yesterday';
  if (isTomorrow(d)) return 'Tomorrow';

  return format(d, 'EEEE, MMM d');
};

/**
 * Get time ago string (e.g., "2 hours ago")
 */
export const getTimeAgo = (date: Date): string => {
  return formatDistanceToNow(date, { addSuffix: true });
};

/**
 * Parse time string "HH:mm" to hours and minutes
 */
export const parseTimeString = (timeStr: string): { hours: number; minutes: number } => {
  const [hours, minutes] = timeStr.split(':').map(Number);
  return { hours: hours ?? 0, minutes: minutes ?? 0 };
};

/**
 * Convert "HH:mm" 24hr to "h:mm AM/PM"
 */
export const formatTimeString = (timeStr: string): string => {
  const { hours, minutes } = parseTimeString(timeStr);
  const date = new Date();
  date.setHours(hours, minutes, 0, 0);
  return format(date, 'h:mm a');
};

/**
 * Get today's date as YYYY-MM-DD string
 */
export const getTodayString = (): string => {
  return format(new Date(), 'yyyy-MM-dd');
};

/**
 * Format date to YYYY-MM-DD string
 */
export const toDateString = (date: Date): string => {
  return format(date, 'yyyy-MM-dd');
};

/**
 * Get day name (Mon, Tue, etc.)
 */
export const getDayName = (date: Date | string, short = true): string => {
  const d = typeof date === 'string' ? parseISO(date) : date;
  return format(d, short ? 'EEE' : 'EEEE');
};

/**
 * Get greeting based on time of day
 */
export const getGreeting = (): string => {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good Morning';
  if (hour < 17) return 'Good Afternoon';
  return 'Good Evening';
};

/**
 * Check if a time string has already passed today
 */
export const hasTimePassed = (timeStr: string): boolean => {
  const { hours, minutes } = parseTimeString(timeStr);
  const now = new Date();
  const scheduled = new Date();
  scheduled.setHours(hours, minutes, 0, 0);
  return now > scheduled;
};

/**
 * Get minutes until a scheduled time today
 */
export const minutesUntil = (timeStr: string): number => {
  const { hours, minutes } = parseTimeString(timeStr);
  const now = new Date();
  const scheduled = new Date();
  scheduled.setHours(hours, minutes, 0, 0);

  if (scheduled < now) {
    scheduled.setDate(scheduled.getDate() + 1); // Next day
  }

  return Math.round((scheduled.getTime() - now.getTime()) / (1000 * 60));
};
