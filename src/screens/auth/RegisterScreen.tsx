// ============================================================
// Register Screen — Material You
// Surface background + organic blobs + role selection chips
// ============================================================

import React, { useState, useRef } from 'react';
import {
  View, StyleSheet, ScrollView, TouchableOpacity,
  TextInput, Alert, KeyboardAvoidingView, Platform, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { Ionicons } from '@expo/vector-icons';

import { useAuth } from '../../contexts/AuthContext';
import { AuthStackParamList, UserRole } from '../../types';
import { Colors } from '../../constants/colors';
import { TypeScale } from '../../constants/typography';
import { SurfaceHeroShapes } from '../../components/common/OrgShape';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import AppText from '../../components/common/AppText';

type RegisterNav = StackNavigationProp<AuthStackParamList, 'Register'>;

const RegisterScreen: React.FC = () => {
  const navigation = useNavigation<RegisterNav>();
  const { register, isLoading } = useAuth();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [role, setRole] = useState<UserRole>('patient');
  const [nurseCredential, setNurseCredential] = useState('');
  const [institution, setInstitution] = useState('');
  const [agreed, setAgreed] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const emailRef = useRef<TextInput>(null);
  const pwRef = useRef<TextInput>(null);
  const cfRef = useRef<TextInput>(null);

  const validate = (): boolean => {
    const e: Record<string, string> = {};
    if (!name.trim() || name.trim().length < 2) e.name = 'Full name must be at least 2 characters';
    if (!email.trim()) e.email = 'Email is required';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) e.email = 'Enter a valid email';
    if (!password) e.password = 'Password is required';
    else if (password.length < 8) e.password = 'At least 8 characters';
    else if (!/[A-Z]/.test(password)) e.password = 'Must include an uppercase letter';
    else if (!/[0-9]/.test(password)) e.password = 'Must include a number';
    if (password !== confirm) e.confirm = 'Passwords do not match';
    if (role === 'nurse' && !nurseCredential.trim()) e.nurseCredential = 'License / Student ID is required';
    if (role === 'nurse' && !institution.trim()) e.institution = 'Institution is required';
    if (!agreed) e.terms = 'Please agree to continue';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleRegister = async () => {
    if (!validate()) return;
    try {
      await register(email.trim(), password, name.trim(), role, nurseCredential, institution);
    } catch (error: any) {
      const msgs: Record<string, string> = {
        'auth/email-already-in-use': 'This email is already registered.',
        'auth/weak-password': 'Password is too weak.',
        'auth/network-request-failed': 'No internet connection.',
      };
      Alert.alert('Registration Failed', msgs[error.code] ?? 'Registration failed. Please try again.');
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
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Back + Title */}
          <View style={styles.topRow}>
            <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
              <Ionicons name="arrow-back" size={24} color={Colors.onSurface} />
            </TouchableOpacity>
            <View style={styles.appIconSmall}>
              <Ionicons name="person-add" size={24} color={Colors.primary} />
            </View>
          </View>

          <AppText style={styles.headline}>Create account</AppText>
          <AppText style={styles.subline}>Join MediCare Reminder to track your health</AppText>

          {/* Role Chips — MD3 FilterChip style */}
          <AppText style={styles.fieldLabel}>I am a</AppText>
          <View style={styles.roleRow}>
            {(['patient', 'nurse'] as UserRole[]).map((r) => {
              const selected = role === r;
              return (
                <Pressable
                  key={r}
                  style={[styles.roleChip, selected && styles.roleChipSelected]}
                  onPress={() => setRole(r)}
                  android_ripple={{ color: `${Colors.primary}25` }}
                >
                  <Ionicons
                    name={r === 'patient' ? 'person-outline' : 'medkit-outline'}
                    size={18}
                    color={selected ? Colors.onSecondaryContainer : Colors.onSurfaceVariant}
                  />
                  <AppText style={[styles.roleChipText, selected && styles.roleChipTextSelected]}>
                    {r === 'patient' ? 'Patient' : 'Nurse / Student'}
                  </AppText>
                  {selected && <Ionicons name="checkmark" size={16} color={Colors.onSecondaryContainer} />}
                </Pressable>
              );
            })}
          </View>

          {/* Form */}
          <View style={styles.form}>
            <Input label="Full name" placeholder="Maria Santos" value={name}
              onChangeText={(t) => { setName(t); setErrors(e => ({ ...e, name: '' })); }}
              error={errors.name} icon="person-outline" autoCapitalize="words"
              returnKeyType="next" onSubmitEditing={() => emailRef.current?.focus()} required />

            <Input inputRef={emailRef} label="Email address" placeholder="you@example.com" value={email}
              onChangeText={(t) => { setEmail(t); setErrors(e => ({ ...e, email: '' })); }}
              error={errors.email} icon="mail-outline" keyboardType="email-address" autoCapitalize="none"
              returnKeyType="next" onSubmitEditing={() => pwRef.current?.focus()} required />

            <Input inputRef={pwRef} label="Password" placeholder="Min. 8 chars, uppercase + number" value={password}
              onChangeText={(t) => { setPassword(t); setErrors(e => ({ ...e, password: '' })); }}
              error={errors.password} icon="lock-closed-outline" secureTextEntry
              returnKeyType="next" onSubmitEditing={() => cfRef.current?.focus()} required />

            <Input inputRef={cfRef} label="Confirm password" placeholder="Re-enter password" value={confirm}
              onChangeText={(t) => { setConfirm(t); setErrors(e => ({ ...e, confirm: '' })); }}
              error={errors.confirm} icon="shield-checkmark-outline" secureTextEntry
              returnKeyType="done" onSubmitEditing={handleRegister} required />

            {/* Nurse-only credential fields */}
            {role === 'nurse' && (
              <>
                <Input
                  label="License / Student ID"
                  placeholder="e.g., PRC-123456 or SN-2024-001"
                  value={nurseCredential}
                  onChangeText={(t) => { setNurseCredential(t); setErrors(e => ({ ...e, nurseCredential: '' })); }}
                  error={errors.nurseCredential}
                  icon="card-outline"
                  required
                />
                <Input
                  label="Institution / Hospital"
                  placeholder="e.g., Philippine General Hospital"
                  value={institution}
                  onChangeText={(t) => { setInstitution(t); setErrors(e => ({ ...e, institution: '' })); }}
                  error={errors.institution}
                  icon="business-outline"
                  required
                />
                <View style={styles.approvalNotice}>
                  <Ionicons name="information-circle-outline" size={18} color={Colors.primary} />
                  <AppText style={styles.approvalNoticeText}>
                    Nurse accounts require admin approval before access is granted. You'll be notified once reviewed.
                  </AppText>
                </View>
              </>
            )}

            {/* Terms checkbox — MD3 checkbox style */}
            <Pressable
              style={styles.termsRow}
              onPress={() => { setAgreed(!agreed); setErrors(e => ({ ...e, terms: '' })); }}
            >
              <View style={[styles.checkbox, agreed && styles.checkboxChecked]}>
                {agreed && <Ionicons name="checkmark" size={14} color={Colors.onPrimary} />}
              </View>
              <AppText style={styles.termsText}>
                I agree to the{' '}
                <AppText style={styles.termsLink}>Terms of Service</AppText>
                {' '}and{' '}
                <AppText style={styles.termsLink}>Privacy Policy</AppText>
              </AppText>
            </Pressable>
            {errors.terms ? <AppText style={styles.errorText}>{errors.terms}</AppText> : null}
          </View>

          <Button
            title="Create Account"
            onPress={handleRegister}
            isLoading={isLoading}
            size="lg"
            variant="filled"
            icon="checkmark-circle-outline"
            iconPosition="right"
            style={styles.createBtn}
          />

          <View style={styles.loginRow}>
            <AppText style={styles.loginPrompt}>Already have an account?</AppText>
            <Pressable onPress={() => navigation.navigate('Login')}>
              <AppText style={styles.loginLink}> Sign in</AppText>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  scroll: { flexGrow: 1, paddingHorizontal: 24, paddingBottom: 40 },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingTop: 8, marginBottom: 20 },
  backBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: Colors.surfaceContainer, alignItems: 'center', justifyContent: 'center' },
  appIconSmall: { width: 40, height: 40, borderRadius: 20, backgroundColor: Colors.primaryContainer, alignItems: 'center', justifyContent: 'center' },
  headline: { ...TypeScale.headlineMedium, color: Colors.onSurface, marginBottom: 6 },
  subline: { ...TypeScale.bodyMedium, color: Colors.onSurfaceVariant, marginBottom: 28 },
  fieldLabel: { ...TypeScale.titleSmall, color: Colors.onSurface, marginBottom: 10 },
  roleRow: { flexDirection: 'row', gap: 10, marginBottom: 24 },
  roleChip: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 6, paddingVertical: 10, paddingHorizontal: 14,
    borderRadius: 999, borderWidth: 1, borderColor: Colors.outline,
    backgroundColor: Colors.surface,
    overflow: 'hidden',
  },
  roleChipSelected: { backgroundColor: Colors.secondaryContainer, borderColor: Colors.primary },
  roleChipText: { ...TypeScale.labelLarge, color: Colors.onSurfaceVariant },
  roleChipTextSelected: { color: Colors.onSecondaryContainer },
  form: { gap: 4 },
  termsRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, marginTop: 8, marginBottom: 4 },
  checkbox: {
    width: 20, height: 20, borderRadius: 4, borderWidth: 2, borderColor: Colors.outline,
    alignItems: 'center', justifyContent: 'center', marginTop: 2,
  },
  checkboxChecked: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  termsText: { flex: 1, ...TypeScale.bodySmall, color: Colors.onSurfaceVariant, lineHeight: 18 },
  termsLink: { color: Colors.primary, fontWeight: '500' },
  errorText: { ...TypeScale.labelSmall, color: Colors.error, paddingHorizontal: 16, marginTop: -4 },
  createBtn: { marginTop: 20 },
  loginRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginTop: 20 },
  loginPrompt: { ...TypeScale.bodyMedium, color: Colors.onSurfaceVariant },
  loginLink: { ...TypeScale.labelLarge, color: Colors.primary },
  approvalNotice: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, backgroundColor: Colors.primaryContainer, borderRadius: 12, padding: 12, marginTop: 4 },
  approvalNoticeText: { flex: 1, ...TypeScale.bodySmall, color: Colors.onPrimaryContainer, lineHeight: 18 },
});

export default RegisterScreen;
