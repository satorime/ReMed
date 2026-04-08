// ============================================================
// Profile & Settings Screen — Material You
// Primary surface hero, tonal setting cards, MD3 tokens
// ============================================================

import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  Pressable,
  Switch,
  Alert,
  Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import { sendTestNotification, scheduleWaterReminder } from '../../services/notificationService';
import { Colors } from '../../constants/colors';
import { TypeScale } from '../../constants/typography';
import { PrimaryHeroShapes } from '../../components/common/OrgShape';
import Card from '../../components/common/Card';
import AppText from '../../components/common/AppText';

const ProfileScreen: React.FC = () => {
  const { user, logout } = useAuth();
  const { isHighContrast, isLargeText, toggleHighContrast, toggleLargeText } = useTheme();
  const [waterReminder, setWaterReminder] = useState(false);
  const [refillReminder, setRefillReminder] = useState(true);
  const [isSigningOut, setIsSigningOut] = useState(false);

  const handleLogout = () => {
    Alert.alert(
      'Sign Out',
      'Are you sure you want to sign out of MediCare Reminder?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Sign Out',
          style: 'destructive',
          onPress: async () => {
            setIsSigningOut(true);
            try { await logout(); } catch { Alert.alert('Error', 'Could not sign out. Please try again.'); }
            finally { setIsSigningOut(false); }
          },
        },
      ]
    );
  };

  const handleTestNotification = async () => {
    try {
      await sendTestNotification();
      Alert.alert('Test Sent', 'A test notification will appear in ~2 seconds.');
    } catch {
      Alert.alert('Error', 'Could not send test notification. Check notification permissions in Settings.');
    }
  };

  const handleWaterReminderToggle = async (value: boolean) => {
    setWaterReminder(value);
    try {
      await scheduleWaterReminder(value);
    } catch {
      setWaterReminder(!value);
      Alert.alert('Error', 'Could not update water reminders.');
    }
  };

  const roleLabel = user?.role === 'nurse' ? 'Nursing Student / Nurse' : 'Patient';
  const roleIcon = user?.role === 'nurse' ? 'medkit' : 'person';

  const initials = user?.name
    ?.split(' ')
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase() ?? 'U';

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* ── MD3 primary hero ─────────────────────────── */}
        <View style={styles.hero}>
          <PrimaryHeroShapes />

          {/* Avatar */}
          <View style={styles.avatarContainer}>
            <View style={styles.avatar}>
              <AppText style={styles.avatarText}>{initials}</AppText>
            </View>
            <View style={styles.roleBadge}>
              <Ionicons name={roleIcon as any} size={12} color={Colors.onPrimary} />
            </View>
          </View>

          <AppText style={styles.userName}>{user?.name ?? 'User'}</AppText>
          <AppText style={styles.userEmail}>{user?.email ?? ''}</AppText>

          <View style={styles.roleTag}>
            <Ionicons name={roleIcon as any} size={14} color={Colors.onPrimary} />
            <AppText style={styles.roleTagText}>{roleLabel}</AppText>
          </View>
        </View>

        {/* ── Settings Content ──────────────────────────── */}
        <View style={styles.content}>

          {/* Accessibility */}
          <AppText style={styles.sectionLabel}>Accessibility</AppText>
          <Card style={styles.settingsCard}>
            <SettingRow
              icon="eye-outline"
              label="High Contrast Mode"
              description="Increases text and border contrast"
              value={isHighContrast}
              onToggle={toggleHighContrast}
            />
            <View style={styles.divider} />
            <SettingRow
              icon="text-outline"
              label="Large Text Mode"
              description="Increases font sizes throughout the app"
              value={isLargeText}
              onToggle={toggleLargeText}
            />
          </Card>

          {/* Notifications */}
          <AppText style={styles.sectionLabel}>Notifications</AppText>
          <Card style={styles.settingsCard}>
            <SettingRow
              icon="water-outline"
              label="Water Intake Reminders"
              description="Every 2 hours from 8 AM – 8 PM"
              value={waterReminder}
              onToggle={() => handleWaterReminderToggle(!waterReminder)}
            />
            <View style={styles.divider} />
            <SettingRow
              icon="refresh-circle-outline"
              label="Refill Reminders"
              description="3 days before medicine runs out"
              value={refillReminder}
              onToggle={() => setRefillReminder(!refillReminder)}
            />
          </Card>

          {/* Quick Actions */}
          <AppText style={styles.sectionLabel}>Quick Actions</AppText>
          <Card style={styles.settingsCard}>
            <ActionRow
              icon="notifications-outline"
              label="Test Notification"
              description="Send a test reminder notification"
              onPress={handleTestNotification}
              tint={Colors.primary}
            />
            <View style={styles.divider} />
            <ActionRow
              icon="shield-checkmark-outline"
              label="Privacy Policy"
              description="How we handle your health data"
              onPress={() => Alert.alert('Privacy Policy', 'Your health data is stored securely in Firebase and never shared with third parties. This app is for academic demonstration purposes only.')}
              tint={Colors.tertiary}
            />
            <View style={styles.divider} />
            <ActionRow
              icon="information-circle-outline"
              label="About MediCare Reminder"
              description="Version 1.0.0 — Nursing Informatics Project"
              onPress={() => Alert.alert('About', 'Version: 1.0.0\nPlatform: React Native + Expo\nBackend: Firebase\n\nNursing Informatics academic project — Philippines\n\n© 2024 Nursing Informatics Team')}
              tint={Colors.secondary}
            />
          </Card>

          {/* Academic project card */}
          <Card style={styles.projectCard}>
            <View style={styles.projectHeader}>
              <View style={styles.projectIconBg}>
                <Ionicons name="school-outline" size={24} color={Colors.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <AppText style={styles.projectTitle}>Academic Project</AppText>
                <AppText style={styles.projectSubtitle}>Nursing Informatics</AppText>
              </View>
            </View>
            <AppText style={styles.projectDesc}>
              MediCare Reminder is developed as part of a Nursing Informatics course project,
              demonstrating the application of information technology in improving patient
              medication adherence in the Philippine healthcare setting.
            </AppText>
            <View style={styles.projectTags}>
              {['React Native', 'Firebase', 'TypeScript', 'Expo'].map((tag) => (
                <View key={tag} style={styles.projectTag}>
                  <AppText style={styles.projectTagText}>{tag}</AppText>
                </View>
              ))}
            </View>
          </Card>

          {/* Thesis suggestion */}
          <Card style={styles.thesisCard}>
            <View style={styles.thesisHeader}>
              <Ionicons name="document-text-outline" size={20} color={Colors.secondary} />
              <AppText style={styles.thesisTitle}>Suggested Thesis Title</AppText>
            </View>
            <AppText style={styles.thesisTitleText}>
              "Development and Evaluation of a Mobile-Based Medication Reminder and
              Adherence Tracking System for Enhancing Patient Compliance in Community
              Health Settings in the Philippines"
            </AppText>
          </Card>

          {/* Sign out */}
          <Pressable
            style={({ pressed }) => [styles.signOutBtn, pressed && { opacity: 0.85 }, isSigningOut && { opacity: 0.6 }]}
            onPress={handleLogout}
            disabled={isSigningOut}
            android_ripple={{ color: `${Colors.error}20` }}
          >
            <Ionicons name={isSigningOut ? 'hourglass-outline' : 'log-out-outline'} size={20} color={Colors.error} />
            <AppText style={styles.signOutText}>{isSigningOut ? 'Signing Out...' : 'Sign Out'}</AppText>
          </Pressable>

          <AppText style={styles.versionText}>
            MediCare Reminder v1.0.0{'\n'}
            Nursing Informatics Academic Project
          </AppText>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

// ─── Setting Row ─────────────────────────────────────────────

interface SettingRowProps {
  icon: string;
  label: string;
  description?: string;
  value: boolean;
  onToggle: () => void;
}

const SettingRow: React.FC<SettingRowProps> = ({ icon, label, description, value, onToggle }) => (
  <View style={rowStyles.container}>
    <View style={rowStyles.iconBg}>
      <Ionicons name={icon as any} size={20} color={Colors.primary} />
    </View>
    <View style={rowStyles.info}>
      <AppText style={rowStyles.label}>{label}</AppText>
      {description && <AppText style={rowStyles.description}>{description}</AppText>}
    </View>
    <Switch
      value={value}
      onValueChange={onToggle}
      trackColor={{ false: Colors.outlineVariant, true: Colors.primaryContainer }}
      thumbColor={value ? Colors.primary : Colors.surfaceContainerHigh}
    />
  </View>
);

// ─── Action Row ───────────────────────────────────────────────

interface ActionRowProps {
  icon: string;
  label: string;
  description?: string;
  onPress: () => void;
  tint?: string;
}

const ActionRow: React.FC<ActionRowProps> = ({ icon, label, description, onPress, tint = Colors.primary }) => (
  <Pressable
    style={({ pressed }) => [rowStyles.container, pressed && { opacity: 0.8 }]}
    onPress={onPress}
    android_ripple={{ color: `${tint}14` }}
  >
    <View style={[rowStyles.iconBg, { backgroundColor: `${tint}18` }]}>
      <Ionicons name={icon as any} size={20} color={tint} />
    </View>
    <View style={rowStyles.info}>
      <AppText style={rowStyles.label}>{label}</AppText>
      {description && <AppText style={rowStyles.description}>{description}</AppText>}
    </View>
    <Ionicons name="chevron-forward" size={18} color={Colors.onSurfaceVariant} />
  </Pressable>
);

const rowStyles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    gap: 12,
  },
  iconBg: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.primaryContainer,
    alignItems: 'center',
    justifyContent: 'center',
  },
  info: { flex: 1 },
  label: { ...TypeScale.bodyMedium, color: Colors.onSurface },
  description: { ...TypeScale.labelSmall, color: Colors.onSurfaceVariant, marginTop: 2 },
});

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },

  // ── Hero ─────────────────────────────────────────────────
  hero: {
    backgroundColor: Colors.primary,
    alignItems: 'center',
    paddingTop: 24,
    paddingBottom: 32,
    paddingHorizontal: 20,
    overflow: 'hidden',
    position: 'relative',
  },
  avatarContainer: { position: 'relative', marginBottom: 12 },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(255,255,255,0.25)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: 'rgba(255,255,255,0.5)',
  },
  avatarText: { ...TypeScale.headlineMedium, color: Colors.onPrimary },
  roleBadge: {
    position: 'absolute',
    bottom: 2,
    right: 2,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: Colors.secondary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: Colors.onPrimary,
  },
  userName: { ...TypeScale.titleLarge, color: Colors.onPrimary },
  userEmail: { ...TypeScale.bodySmall, color: 'rgba(255,255,255,0.8)', marginTop: 2 },
  roleTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 5,
    marginTop: 8,
  },
  roleTagText: { ...TypeScale.labelMedium, color: Colors.onPrimary },

  // ── Content ───────────────────────────────────────────────
  content: {
    padding: 20,
    backgroundColor: Colors.background,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    marginTop: -24,
    paddingBottom: 40,
    gap: 4,
  },
  sectionLabel: {
    ...TypeScale.labelMedium,
    color: Colors.onSurfaceVariant,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginTop: 16,
    marginBottom: 8,
  },
  settingsCard: { padding: 16 },
  divider: { height: 1, backgroundColor: Colors.outlineVariant },

  // Project card
  projectCard: { padding: 16, marginTop: 8 },
  projectHeader: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 12 },
  projectIconBg: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Colors.primaryContainer,
    alignItems: 'center',
    justifyContent: 'center',
  },
  projectTitle: { ...TypeScale.titleSmall, color: Colors.onSurface },
  projectSubtitle: { ...TypeScale.labelSmall, color: Colors.onSurfaceVariant },
  projectDesc: {
    ...TypeScale.bodySmall,
    color: Colors.onSurfaceVariant,
    lineHeight: 18,
    marginBottom: 12,
  },
  projectTags: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  projectTag: {
    backgroundColor: Colors.primaryContainer,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  projectTagText: { ...TypeScale.labelSmall, color: Colors.primary },

  // Thesis card
  thesisCard: { padding: 16, backgroundColor: Colors.secondaryContainer, marginTop: 4 },
  thesisHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 },
  thesisTitle: { ...TypeScale.titleSmall, color: Colors.onSecondaryContainer },
  thesisTitleText: {
    ...TypeScale.bodySmall,
    color: Colors.onSurfaceVariant,
    lineHeight: 18,
    fontStyle: 'italic',
  },

  // Sign out
  signOutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: Colors.errorContainer,
    borderRadius: 16,
    paddingVertical: 16,
    marginTop: 20,
    overflow: 'hidden',
  },
  signOutText: { ...TypeScale.labelLarge, color: Colors.error },
  versionText: {
    ...TypeScale.labelSmall,
    color: Colors.onSurfaceVariant,
    textAlign: 'center',
    marginTop: 16,
    lineHeight: 18,
  },
});

export default ProfileScreen;
