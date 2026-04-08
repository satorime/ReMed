// ============================================================
// Forgot Password Screen — Material You
// Surface background + organic blobs, no gradient header
// ============================================================

import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';

import { useAuth } from '../../contexts/AuthContext';
import { Colors } from '../../constants/colors';
import { TypeScale } from '../../constants/typography';
import { SurfaceHeroShapes } from '../../components/common/OrgShape';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import AppText from '../../components/common/AppText';

const ForgotPasswordScreen: React.FC = () => {
  const navigation = useNavigation();
  const { resetPassword } = useAuth();

  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [emailSent, setEmailSent] = useState(false);

  const validate = (): boolean => {
    if (!email.trim()) {
      setEmailError('Email is required');
      return false;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setEmailError('Enter a valid email address');
      return false;
    }
    setEmailError('');
    return true;
  };

  const handleResetPassword = async () => {
    if (!validate()) return;
    setIsLoading(true);
    try {
      await resetPassword(email.trim());
      setEmailSent(true);
    } catch (error: any) {
      let message = 'Failed to send reset email. Please try again.';
      if (error.code === 'auth/user-not-found') message = 'No account found with this email address.';
      else if (error.code === 'auth/invalid-email') message = 'Invalid email address format.';
      Alert.alert('Reset Failed', message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        <SurfaceHeroShapes />
      </View>

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Back + icon row */}
          <View style={styles.topRow}>
            <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
              <Ionicons name="arrow-back" size={24} color={Colors.onSurface} />
            </TouchableOpacity>
            <View style={styles.appIconSmall}>
              <Ionicons name="key" size={24} color={Colors.primary} />
            </View>
          </View>

          <AppText style={styles.headline}>
            {emailSent ? 'Email sent!' : 'Reset password'}
          </AppText>
          <AppText style={styles.subline}>
            {emailSent
              ? `We sent a reset link to ${email}`
              : 'Enter your registered email and we\'ll send you a reset link'}
          </AppText>

          {emailSent ? (
            // ── Success State ─────────────────────────────────
            <View style={styles.successCard}>
              <View style={styles.successIconWrap}>
                <Ionicons name="checkmark-circle" size={56} color={Colors.tertiary} />
              </View>

              <AppText style={styles.successBody}>
                Check your inbox and follow the instructions to reset your password.
              </AppText>

              <Button
                title="Back to Login"
                onPress={() => navigation.navigate('Login' as never)}
                variant="filled"
                size="lg"
                icon="arrow-back"
                style={{ marginBottom: 12 }}
              />

              <Pressable style={styles.resendLink} onPress={() => setEmailSent(false)}>
                <AppText style={styles.resendText}>Didn't receive it? Try again</AppText>
              </Pressable>
            </View>
          ) : (
            // ── Form State ────────────────────────────────────
            <View style={styles.form}>
              <AppText style={styles.instruction}>
                Enter the email address associated with your account.
              </AppText>

              <Input
                label="Email Address"
                placeholder="Enter your registered email"
                value={email}
                onChangeText={(t) => { setEmail(t); if (emailError) setEmailError(''); }}
                error={emailError}
                icon="mail-outline"
                keyboardType="email-address"
                autoCapitalize="none"
                returnKeyType="done"
                onSubmitEditing={handleResetPassword}
                required
              />

              <Button
                title="Send Reset Link"
                onPress={handleResetPassword}
                isLoading={isLoading}
                size="lg"
                variant="filled"
                icon="send-outline"
                iconPosition="right"
                style={styles.sendBtn}
              />

              <Pressable style={styles.backLink} onPress={() => navigation.goBack()}>
                <Ionicons name="arrow-back" size={16} color={Colors.primary} />
                <AppText style={styles.backLinkText}>Back to Login</AppText>
              </Pressable>
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  scroll: { flexGrow: 1, paddingHorizontal: 24, paddingBottom: 40 },

  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 8,
    marginBottom: 20,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.surfaceContainer,
    alignItems: 'center',
    justifyContent: 'center',
  },
  appIconSmall: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.primaryContainer,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headline: {
    ...TypeScale.headlineMedium,
    color: Colors.onSurface,
    marginBottom: 6,
  },
  subline: {
    ...TypeScale.bodyMedium,
    color: Colors.onSurfaceVariant,
    marginBottom: 28,
  },

  // ── Form ─────────────────────────────────────────────
  form: { gap: 4 },
  instruction: {
    ...TypeScale.bodyMedium,
    color: Colors.onSurfaceVariant,
    lineHeight: 22,
    marginBottom: 20,
  },
  sendBtn: { marginTop: 8 },
  backLink: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 20,
    gap: 6,
    padding: 4,
  },
  backLinkText: { ...TypeScale.labelLarge, color: Colors.primary },

  // ── Success ───────────────────────────────────────────
  successCard: {
    backgroundColor: Colors.surfaceContainer,
    borderRadius: 28,
    padding: 28,
    alignItems: 'center',
    gap: 12,
  },
  successIconWrap: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: Colors.tertiaryContainer,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  successBody: {
    ...TypeScale.bodyMedium,
    color: Colors.onSurfaceVariant,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 8,
  },
  resendLink: { padding: 8 },
  resendText: { ...TypeScale.labelLarge, color: Colors.primary },
});

export default ForgotPasswordScreen;
