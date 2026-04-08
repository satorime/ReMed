// ============================================================
// Pending Approval Screen
// Shown to nurses who have registered but not yet been
// approved (or have been rejected) by an admin.
// ============================================================

import React from 'react';
import { View, StyleSheet, ScrollView, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { useAuth } from '../../contexts/AuthContext';
import { Colors } from '../../constants/colors';
import { TypeScale } from '../../constants/typography';
import AppText from '../../components/common/AppText';
import Button from '../../components/common/Button';
import Card from '../../components/common/Card';

const PendingApprovalScreen: React.FC = () => {
  const { user, logout, refreshUser } = useAuth();

  const isRejected = user?.nurseStatus === 'rejected';

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Icon */}
        <View style={[styles.iconCircle, isRejected && styles.iconCircleRejected]}>
          <Ionicons
            name={isRejected ? 'close-circle-outline' : 'hourglass-outline'}
            size={56}
            color={isRejected ? Colors.error : Colors.primary}
          />
        </View>

        {/* Title */}
        <AppText style={[styles.title, isRejected && { color: Colors.error }]}>
          {isRejected ? 'Application Rejected' : 'Application Under Review'}
        </AppText>

        <AppText style={styles.subtitle}>
          {isRejected
            ? 'Your nurse registration was not approved.'
            : 'Your nurse registration is being reviewed by an administrator.'}
        </AppText>

        {/* Details Card */}
        <Card style={styles.detailsCard}>
          <View style={styles.detailRow}>
            <Ionicons name="person-outline" size={18} color={Colors.primary} />
            <View style={{ flex: 1 }}>
              <AppText style={styles.detailLabel}>Name</AppText>
              <AppText style={styles.detailValue}>{user?.name}</AppText>
            </View>
          </View>

          {user?.nurseCredential ? (
            <View style={styles.detailRow}>
              <Ionicons name="card-outline" size={18} color={Colors.primary} />
              <View style={{ flex: 1 }}>
                <AppText style={styles.detailLabel}>Credential / License No.</AppText>
                <AppText style={styles.detailValue}>{user.nurseCredential}</AppText>
              </View>
            </View>
          ) : null}

          {user?.institution ? (
            <View style={styles.detailRow}>
              <Ionicons name="business-outline" size={18} color={Colors.primary} />
              <View style={{ flex: 1 }}>
                <AppText style={styles.detailLabel}>Institution</AppText>
                <AppText style={styles.detailValue}>{user.institution}</AppText>
              </View>
            </View>
          ) : null}

          <View style={[styles.detailRow, { borderBottomWidth: 0 }]}>
            <Ionicons
              name={isRejected ? 'close-circle-outline' : 'time-outline'}
              size={18}
              color={isRejected ? Colors.error : Colors.warning}
            />
            <View style={{ flex: 1 }}>
              <AppText style={styles.detailLabel}>Status</AppText>
              <AppText
                style={[
                  styles.detailValue,
                  { color: isRejected ? Colors.error : Colors.warning },
                ]}
              >
                {isRejected ? 'Rejected' : 'Pending Review'}
              </AppText>
            </View>
          </View>
        </Card>

        {/* Rejection reason */}
        {isRejected && user?.rejectionReason ? (
          <Card style={styles.rejectionCard}>
            <View style={styles.rejectionHeader}>
              <Ionicons name="alert-circle-outline" size={18} color={Colors.error} />
              <AppText style={styles.rejectionTitle}>Reason</AppText>
            </View>
            <AppText style={styles.rejectionReason}>{user.rejectionReason}</AppText>
          </Card>
        ) : null}

        {/* Info box */}
        {!isRejected && (
          <Card style={styles.infoCard}>
            <View style={styles.infoRow}>
              <Ionicons name="information-circle-outline" size={18} color={Colors.primary} />
              <AppText style={styles.infoText}>
                An administrator will review your credentials. You'll be able to access
                the nurse monitoring features once approved. This usually takes 1–2 business days.
              </AppText>
            </View>
          </Card>
        )}

        {/* Actions */}
        {!isRejected && (
          <Pressable
            style={({ pressed }) => [styles.refreshBtn, pressed && { opacity: 0.7 }]}
            onPress={refreshUser}
            android_ripple={{ color: `${Colors.primary}20` }}
          >
            <Ionicons name="refresh-outline" size={18} color={Colors.primary} />
            <AppText style={styles.refreshText}>Check approval status</AppText>
          </Pressable>
        )}

        <Button
          title="Sign Out"
          onPress={logout}
          variant="outlined"
          size="lg"
          icon="log-out-outline"
          style={styles.signOutBtn}
        />
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  content: {
    padding: 24,
    alignItems: 'center',
    paddingBottom: 48,
  },
  iconCircle: {
    width: 112,
    height: 112,
    borderRadius: 56,
    backgroundColor: Colors.primaryContainer,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
    marginTop: 16,
  },
  iconCircleRejected: { backgroundColor: Colors.errorContainer },
  title: {
    ...TypeScale.headlineMedium,
    color: Colors.onSurface,
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    ...TypeScale.bodyMedium,
    color: Colors.onSurfaceVariant,
    textAlign: 'center',
    marginBottom: 24,
    paddingHorizontal: 16,
    lineHeight: 22,
  },
  detailsCard: { width: '100%', padding: 0, marginBottom: 16, overflow: 'hidden' },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderBottomWidth: 1,
    borderBottomColor: Colors.outlineVariant,
  },
  detailLabel: { ...TypeScale.labelSmall, color: Colors.onSurfaceVariant },
  detailValue: { ...TypeScale.bodyMedium, color: Colors.onSurface, marginTop: 2 },
  rejectionCard: {
    width: '100%',
    backgroundColor: Colors.errorContainer,
    marginBottom: 16,
  },
  rejectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  rejectionTitle: { ...TypeScale.titleSmall, color: Colors.error },
  rejectionReason: { ...TypeScale.bodyMedium, color: Colors.onSurface, lineHeight: 20 },
  infoCard: {
    width: '100%',
    backgroundColor: Colors.primaryContainer,
    marginBottom: 24,
  },
  infoRow: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  infoText: {
    flex: 1,
    ...TypeScale.bodySmall,
    color: Colors.onSurface,
    lineHeight: 18,
  },
  refreshBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: Colors.primary,
    marginBottom: 16,
  },
  refreshText: { ...TypeScale.labelLarge, color: Colors.primary },
  signOutBtn: { width: '100%' },
});

export default PendingApprovalScreen;
