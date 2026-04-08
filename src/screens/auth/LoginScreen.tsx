// ============================================================
// Login Screen — Material You
// Surface background with organic ambient blobs (no gradient header).
// Form sits on surfaceContainer card with 28px radius.
// All buttons are pill-shaped. MD3 filled text fields.
// ============================================================

import React, { useState, useRef } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  TextInput,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { Ionicons } from '@expo/vector-icons';

import { useAuth } from '../../contexts/AuthContext';
import { AuthStackParamList } from '../../types';
import { Colors } from '../../constants/colors';
import { TypeScale } from '../../constants/typography';
import { SurfaceHeroShapes } from '../../components/common/OrgShape';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import AppText from '../../components/common/AppText';

type LoginNav = StackNavigationProp<AuthStackParamList, 'Login'>;

const LoginScreen: React.FC = () => {
  const navigation = useNavigation<LoginNav>();
  const { login, isLoading } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const passwordRef = useRef<TextInput>(null);

  const validate = (): boolean => {
    const e: typeof errors = {};
    if (!email.trim()) e.email = 'Email is required';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) e.email = 'Enter a valid email';
    if (!password) e.password = 'Password is required';
    else if (password.length < 6) e.password = 'At least 6 characters';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleLogin = async () => {
    if (!validate()) return;
    try {
      await login(email.trim(), password);
    } catch (error: any) {
      const msgs: Record<string, string> = {
        'auth/user-not-found': 'No account found with this email.',
        'auth/wrong-password': 'Incorrect password.',
        'auth/invalid-credential': 'Incorrect email or password.',
        'auth/too-many-requests': 'Too many attempts. Try again later.',
        'auth/network-request-failed': 'No internet connection.',
      };
      Alert.alert('Sign In Failed', msgs[error.code] ?? 'Login failed. Please try again.');
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      {/* MD3 organic background blobs */}
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        <SurfaceHeroShapes />
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.kav}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* ── Brand Section ─────────────────────── */}
          <View style={styles.brandSection}>
            {/* App icon — tonal primary container */}
            <View style={styles.appIcon}>
              <Ionicons name="medical" size={44} color={Colors.primary} />
            </View>

            <AppText style={styles.appName}>MediCare Reminder</AppText>
            <AppText style={styles.appTagline}>Your Personal Medicine Companion</AppText>
          </View>

          {/* ── Form Card ─────────────────────────── */}
          <View style={styles.formCard}>
            <AppText style={styles.welcomeHeadline}>Welcome back</AppText>
            <AppText style={styles.welcomeBody}>Sign in to continue managing your health</AppText>

            <View style={styles.form}>
              <Input
                label="Email address"
                placeholder="you@example.com"
                value={email}
                onChangeText={(t) => { setEmail(t); setErrors(e => ({ ...e, email: undefined })); }}
                error={errors.email}
                icon="mail-outline"
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                returnKeyType="next"
                onSubmitEditing={() => passwordRef.current?.focus()}
                required
              />

              <Input
                inputRef={passwordRef}
                label="Password"
                placeholder="Enter your password"
                value={password}
                onChangeText={(t) => { setPassword(t); setErrors(e => ({ ...e, password: undefined })); }}
                error={errors.password}
                icon="lock-closed-outline"
                secureTextEntry
                returnKeyType="done"
                onSubmitEditing={handleLogin}
                required
              />

              {/* Forgot password — text button, right-aligned */}
              <Pressable
                style={styles.forgotRow}
                onPress={() => navigation.navigate('ForgotPassword')}
              >
                <AppText style={styles.forgotText}>Forgot password?</AppText>
              </Pressable>

              <Button
                title="Sign In"
                onPress={handleLogin}
                isLoading={isLoading}
                size="lg"
                variant="filled"
                icon="arrow-forward"
                iconPosition="right"
                style={styles.signInBtn}
              />
            </View>

            {/* Divider */}
            <View style={styles.dividerRow}>
              <View style={styles.dividerLine} />
              <AppText style={styles.dividerLabel}>or</AppText>
              <View style={styles.dividerLine} />
            </View>

            {/* Register CTA */}
            <View style={styles.registerRow}>
              <AppText style={styles.registerPrompt}>Don't have an account?</AppText>
              <Pressable onPress={() => navigation.navigate('Register')}>
                <AppText style={styles.registerLink}> Create account</AppText>
              </Pressable>
            </View>
          </View>

          {/* ── Academic Note ─────────────────────── */}
          <View style={styles.academicNote}>
            <Ionicons name="school-outline" size={15} color={Colors.onSurfaceVariant} />
            <AppText style={styles.academicNoteText}>
              Nursing Informatics Academic Project — Philippines
            </AppText>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: Colors.background, // MD3 surface — NOT pure white
  },
  kav: { flex: 1 },
  scroll: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingBottom: 32,
  },

  // ── Brand ───────────────────────────────────────
  brandSection: {
    alignItems: 'center',
    paddingTop: 48,
    paddingBottom: 36,
  },
  appIcon: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: Colors.primaryContainer, // MD3 tonal container
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  appName: {
    ...TypeScale.headlineMedium,
    color: Colors.onSurface,
    marginBottom: 6,
    textAlign: 'center',
  },
  appTagline: {
    ...TypeScale.bodyMedium,
    color: Colors.onSurfaceVariant,
    textAlign: 'center',
  },

  // ── Form Card ────────────────────────────────────
  formCard: {
    backgroundColor: Colors.surfaceContainer, // MD3 tonal surface
    borderRadius: 28,                          // MD3 extra-large shape
    padding: 24,
    // Subtle elevation
    ...Platform.select({
      android: { elevation: 1 },
      ios: {
        shadowColor: Colors.shadow,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 1,
        shadowRadius: 8,
      },
    }),
  },
  welcomeHeadline: {
    ...TypeScale.headlineSmall,
    color: Colors.onSurface,
    marginBottom: 4,
  },
  welcomeBody: {
    ...TypeScale.bodyMedium,
    color: Colors.onSurfaceVariant,
    marginBottom: 24,
  },
  form: {
    gap: 4,
  },
  forgotRow: {
    alignSelf: 'flex-end',
    marginTop: -4,
    marginBottom: 4,
    padding: 4,
  },
  forgotText: {
    ...TypeScale.labelLarge,
    color: Colors.primary,
  },
  signInBtn: {
    marginTop: 12,
  },

  // ── Divider ──────────────────────────────────────
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 20,
    gap: 12,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: Colors.outlineVariant,
  },
  dividerLabel: {
    ...TypeScale.labelMedium,
    color: Colors.onSurfaceVariant,
  },

  // ── Register ─────────────────────────────────────
  registerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  registerPrompt: {
    ...TypeScale.bodyMedium,
    color: Colors.onSurfaceVariant,
  },
  registerLink: {
    ...TypeScale.labelLarge,
    color: Colors.primary,
  },

  // ── Academic note ─────────────────────────────────
  academicNote: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 28,
  },
  academicNoteText: {
    ...TypeScale.labelSmall,
    color: Colors.onSurfaceVariant,
  },
});

export default LoginScreen;
