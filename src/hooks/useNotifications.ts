// ============================================================
// useNotifications Hook
// Manages Expo local notification permissions and scheduling
// ============================================================

import { useState, useEffect, useRef } from 'react';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { NotificationData } from '../types';

// Configure how notifications behave when app is in foreground
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

export interface UseNotificationsReturn {
  hasPermission: boolean;
  isRequesting: boolean;
  requestPermissions: () => Promise<boolean>;
  scheduleNotification: (
    title: string,
    body: string,
    triggerDate: Date,
    data?: NotificationData
  ) => Promise<string | null>;
  cancelNotification: (notificationId: string) => Promise<void>;
  cancelAllNotifications: () => Promise<void>;
  scheduleRepeatingNotification: (
    title: string,
    body: string,
    hour: number,
    minute: number,
    data?: NotificationData
  ) => Promise<string | null>;
  getBadgeCount: () => Promise<number>;
  clearBadge: () => Promise<void>;
}

export const useNotifications = (): UseNotificationsReturn => {
  const [hasPermission, setHasPermission] = useState(false);
  const [isRequesting, setIsRequesting] = useState(false);
  const notificationListener = useRef<Notifications.Subscription>();
  const responseListener = useRef<Notifications.Subscription>();

  useEffect(() => {
    // Check existing permissions on mount
    checkPermissions();

    // Listen for notifications received while app is foregrounded
    notificationListener.current = Notifications.addNotificationReceivedListener(
      (_notification) => {
        // Foreground notification received — no action needed here
      }
    );

    // Listen for user interactions with notifications
    responseListener.current = Notifications.addNotificationResponseReceivedListener(
      (_response) => {
        // Navigation handled in AppNavigator via notification response listener
      }
    );

    return () => {
      notificationListener.current?.remove();
      responseListener.current?.remove();
    };
  }, []);

  // ─── Check Existing Permissions ──────────────────────────

  const checkPermissions = async (): Promise<boolean> => {
    const { status } = await Notifications.getPermissionsAsync();
    const granted = status === 'granted';
    setHasPermission(granted);
    return granted;
  };

  // ─── Request Permissions ──────────────────────────────────

  const requestPermissions = async (): Promise<boolean> => {
    setIsRequesting(true);
    try {
      if (Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync('medicine-reminders', {
          name: 'Medicine Reminders',
          importance: Notifications.AndroidImportance.HIGH,
          vibrationPattern: [0, 250, 250, 250],
          lightColor: '#1565C0',
          sound: 'default',
          enableVibrate: true,
          showBadge: true,
          description: 'Reminders to take your medications on time',
        });
      }

      const { status } = await Notifications.requestPermissionsAsync({
        ios: {
          allowAlert: true,
          allowBadge: true,
          allowSound: true,
          allowAnnouncements: true,
        },
      });

      const granted = status === 'granted';
      setHasPermission(granted);
      return granted;
    } catch (error) {
      console.error('Error requesting notification permissions:', error);
      return false;
    } finally {
      setIsRequesting(false);
    }
  };

  // ─── Schedule a One-time Notification ────────────────────

  const scheduleNotification = async (
    title: string,
    body: string,
    triggerDate: Date,
    data?: NotificationData
  ): Promise<string | null> => {
    if (!hasPermission) {
      const granted = await requestPermissions();
      if (!granted) return null;
    }

    try {
      const notificationId = await Notifications.scheduleNotificationAsync({
        content: {
          title,
          body,
          data: data as Record<string, unknown>,
          sound: 'default',
          priority: Notifications.AndroidNotificationPriority.HIGH,
          color: '#1565C0',
          categoryIdentifier: 'medicine-reminder',
        },
        trigger: {
          date: triggerDate,
          channelId: 'medicine-reminders',
        },
      });

      return notificationId;
    } catch (error) {
      console.error('Error scheduling notification:', error);
      return null;
    }
  };

  // ─── Schedule a Daily Repeating Notification ─────────────

  const scheduleRepeatingNotification = async (
    title: string,
    body: string,
    hour: number,
    minute: number,
    data?: NotificationData
  ): Promise<string | null> => {
    if (!hasPermission) {
      const granted = await requestPermissions();
      if (!granted) return null;
    }

    try {
      const notificationId = await Notifications.scheduleNotificationAsync({
        content: {
          title,
          body,
          data: data as Record<string, unknown>,
          sound: 'default',
          priority: Notifications.AndroidNotificationPriority.HIGH,
          color: '#1565C0',
        },
        trigger: {
          hour,
          minute,
          repeats: true,
          channelId: 'medicine-reminders',
        },
      });

      return notificationId;
    } catch (error) {
      console.error('Error scheduling repeating notification:', error);
      return null;
    }
  };

  // ─── Cancel a Specific Notification ──────────────────────

  const cancelNotification = async (notificationId: string): Promise<void> => {
    try {
      await Notifications.cancelScheduledNotificationAsync(notificationId);
    } catch (error) {
      console.error('Error canceling notification:', error);
    }
  };

  // ─── Cancel All Notifications ─────────────────────────────

  const cancelAllNotifications = async (): Promise<void> => {
    try {
      await Notifications.cancelAllScheduledNotificationsAsync();
    } catch (error) {
      console.error('Error canceling all notifications:', error);
    }
  };

  // ─── Badge Management ─────────────────────────────────────

  const getBadgeCount = async (): Promise<number> => {
    return await Notifications.getBadgeCountAsync();
  };

  const clearBadge = async (): Promise<void> => {
    await Notifications.setBadgeCountAsync(0);
  };

  return {
    hasPermission,
    isRequesting,
    requestPermissions,
    scheduleNotification,
    cancelNotification,
    cancelAllNotifications,
    scheduleRepeatingNotification,
    getBadgeCount,
    clearBadge,
  };
};
