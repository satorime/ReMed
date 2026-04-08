// ============================================================
// Notification Service
// Schedules and manages medicine reminder notifications
// ============================================================

import * as Notifications from 'expo-notifications';
import { Medicine, NotificationData } from '../types';
import { format, addDays, isAfter, isBefore, parseISO } from 'date-fns';
import { updateMedicineNotificationIds } from './medicineService';

// ─── Schedule Notifications for a Medicine ───────────────────

export const scheduleMedicineNotifications = async (
  medicine: Medicine
): Promise<string[]> => {
  const notificationIds: string[] = [];
  const today = new Date();
  const endDate = medicine.endDate;

  // Schedule for the next 7 days (to avoid excessive notifications)
  for (let dayOffset = 0; dayOffset <= 7; dayOffset++) {
    const scheduleDate = addDays(today, dayOffset);

    // Don't schedule past end date
    if (isAfter(scheduleDate, endDate)) break;

    for (const timeStr of medicine.times) {
      const [hours, minutes] = timeStr.split(':').map(Number);
      const scheduledTime = new Date(scheduleDate);
      scheduledTime.setHours(hours, minutes, 0, 0);

      // Skip past times
      if (isBefore(scheduledTime, new Date())) continue;

      try {
        const notificationData: NotificationData = {
          medicineId: medicine.id,
          medicineName: medicine.name,
          dosage: medicine.dosage,
          scheduledTime: timeStr,
        };

        const notificationId = await Notifications.scheduleNotificationAsync({
          content: {
            title: `💊 Time to take ${medicine.name}`,
            body: `Dosage: ${medicine.dosage} — Tap to mark as taken`,
            data: notificationData as unknown as Record<string, unknown>,
            sound: 'default',
            priority: Notifications.AndroidNotificationPriority.HIGH,
            color: '#1565C0',
            categoryIdentifier: 'MEDICINE_REMINDER',
          },
          trigger: {
            date: scheduledTime,
            channelId: 'medicine-reminders',
          },
        });

        notificationIds.push(notificationId);
      } catch (error) {
        console.error(`Error scheduling notification for ${medicine.name}:`, error);
      }
    }
  }

  // Save notification IDs to Firestore
  if (notificationIds.length > 0) {
    try {
      await updateMedicineNotificationIds(medicine.id, [
        ...medicine.notificationIds,
        ...notificationIds,
      ]);
    } catch (error) {
      console.error('Error saving notification IDs:', error);
    }
  }

  return notificationIds;
};

// ─── Cancel Notifications for a Medicine ─────────────────────

export const cancelMedicineNotifications = async (
  medicine: Medicine
): Promise<void> => {
  for (const notificationId of medicine.notificationIds) {
    try {
      await Notifications.cancelScheduledNotificationAsync(notificationId);
    } catch (error) {
      console.error(`Error canceling notification ${notificationId}:`, error);
    }
  }

  // Clear IDs from Firestore
  await updateMedicineNotificationIds(medicine.id, []);
};

// ─── Register Notification Action Categories ─────────────────
// Allows "Mark as Taken" and "Skip" from notification

export const registerNotificationCategories = async (): Promise<void> => {
  try {
    await Notifications.setNotificationCategoryAsync('MEDICINE_REMINDER', [
      {
        identifier: 'MARK_TAKEN',
        buttonTitle: 'Mark as Taken',
        options: { opensAppToForeground: false },
      },
      {
        identifier: 'SKIP_DOSE',
        buttonTitle: 'Skip',
        options: { opensAppToForeground: false, isDestructive: false },
      },
    ]);
  } catch (error) {
    console.error('Error registering notification categories:', error);
    // Non-fatal — app still works without action buttons
  }
};

// ─── Schedule Water Intake Reminder ──────────────────────────

export const scheduleWaterReminder = async (enabled: boolean): Promise<void> => {
  // Cancel any existing water reminders
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  const waterReminders = scheduled.filter(
    (n) => (n.content.data as Record<string, unknown>)?.type === 'water_reminder'
  );

  for (const reminder of waterReminders) {
    await Notifications.cancelScheduledNotificationAsync(reminder.identifier);
  }

  if (!enabled) return;

  // Schedule reminders every 2 hours from 8 AM to 8 PM
  const reminderHours = [8, 10, 12, 14, 16, 18, 20];

  for (const hour of reminderHours) {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: '💧 Hydration Reminder',
        body: 'Time to drink a glass of water! Staying hydrated helps your medications work better.',
        data: { type: 'water_reminder' },
        color: '#1E88E5',
      },
      trigger: {
        hour,
        minute: 0,
        repeats: true,
        channelId: 'medicine-reminders',
      },
    });
  }
};

// ─── Schedule Refill Reminder ─────────────────────────────────

export const scheduleRefillReminder = async (
  medicineName: string,
  refillDate: Date
): Promise<string | null> => {
  try {
    // Remind 3 days before refill date
    const reminderDate = new Date(refillDate);
    reminderDate.setDate(reminderDate.getDate() - 3);
    reminderDate.setHours(9, 0, 0, 0);

    if (isBefore(reminderDate, new Date())) return null;

    const notificationId = await Notifications.scheduleNotificationAsync({
      content: {
        title: '💊 Refill Reminder',
        body: `Your ${medicineName} supply is running low. Please refill in 3 days.`,
        data: { type: 'refill_reminder', medicineName },
        color: '#F57C00',
      },
      trigger: {
        date: reminderDate,
        channelId: 'medicine-reminders',
      },
    });

    return notificationId;
  } catch (error) {
    console.error('Error scheduling refill reminder:', error);
    return null;
  }
};

// ─── Get All Scheduled Notifications ─────────────────────────

export const getScheduledNotifications = async (): Promise<
  Notifications.NotificationRequest[]
> => {
  try {
    return await Notifications.getAllScheduledNotificationsAsync();
  } catch (error) {
    console.error('Error getting scheduled notifications:', error);
    return [];
  }
};

// ─── Send Immediate Test Notification ────────────────────────

export const sendTestNotification = async (): Promise<void> => {
  try {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: 'MediCare Reminder',
        body: 'Your notification is working correctly! You will receive medicine reminders on time.',
        sound: 'default',
      },
      trigger: { seconds: 2 },
    });
  } catch (error) {
    console.error('Error sending test notification:', error);
    throw error;
  }
};
