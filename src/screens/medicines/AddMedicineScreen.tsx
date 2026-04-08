// ============================================================
// Add Medicine Screen — Material You
// Multi-step form with custom time picker for reminder times
// ============================================================

import React, { useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  Pressable,
  Alert,
  Modal,
  FlatList } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';

import { useAuth } from '../../contexts/AuthContext';
import { addMedicine, getMedicine, updateMedicine, checkDrugInteractions } from '../../services/medicineService';
import { createAdherenceRecordsForMedicine, deletePendingAdherenceForMedicine } from '../../services/adherenceService';
import { scheduleMedicineNotifications, cancelMedicineNotifications, registerNotificationCategories } from '../../services/notificationService';
import { MedicineFormData, MedicineType, FrequencyType, MedicineStackParamList } from '../../types';
import { Colors } from '../../constants/colors';
import { TypeScale } from '../../constants/typography';
import {
  FREQUENCY_LABELS,
  FREQUENCY_TIMES,
  MEDICINE_TYPE_LABELS,
  SAMPLE_MEDICINES_DEMO,
} from '../../constants/sampleData';

import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import Card from '../../components/common/Card';
import MedicineTypeIcon from '../../components/medicine/MedicineTypeIcon';
import { addDays, format } from 'date-fns';
import AppText from '../../components/common/AppText';

const MEDICINE_TYPES: MedicineType[] = ['tablet', 'capsule', 'syrup', 'injection', 'drops', 'inhaler'];
const FREQUENCIES: FrequencyType[] = ['once_daily', 'twice_daily', 'three_times_daily', 'every_8_hours', 'every_12_hours', 'as_needed'];
const COLOR_OPTIONS = Colors.medicineColors;

// ─── Time Picker Modal ────────────────────────────────────────

interface TimePickerProps {
  visible: boolean;
  hour: number;
  minute: number;
  onConfirm: (h: number, m: number) => void;
  onCancel: () => void;
}

const TimePicker: React.FC<TimePickerProps> = ({ visible, hour, minute, onConfirm, onCancel }) => {
  const [h, setH] = useState(hour);
  const [m, setM] = useState(minute);

  React.useEffect(() => {
    if (visible) { setH(hour); setM(minute); }
  }, [visible, hour, minute]);

  const pad = (n: number) => String(n).padStart(2, '0');
  const adjustHour = (delta: number) => setH((prev) => (prev + delta + 24) % 24);
  const adjustMinute = (delta: number) => setM((prev) => (prev + delta + 60) % 60);

  // Format for display (0 = 12 AM, 12 = 12 PM, 13-23 = 1-11 PM)
  const displayHour = h === 0 ? 12 : h > 12 ? h - 12 : h;
  const ampm = h < 12 ? 'AM' : 'PM';

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <View style={tpStyles.overlay}>
        <View style={tpStyles.sheet}>
          <AppText style={tpStyles.title}>Set Reminder Time</AppText>

          <View style={tpStyles.pickerRow}>
            {/* Hour column */}
            <View style={tpStyles.column}>
              <Pressable style={tpStyles.arrowBtn} onPress={() => adjustHour(1)} android_ripple={{ color: `${Colors.primary}30`, borderless: true }}>
                <Ionicons name="chevron-up" size={28} color={Colors.primary} />
              </Pressable>
              <View style={tpStyles.valueBox}>
                <AppText style={tpStyles.valueText}>{pad(displayHour)}</AppText>
              </View>
              <Pressable style={tpStyles.arrowBtn} onPress={() => adjustHour(-1)} android_ripple={{ color: `${Colors.primary}30`, borderless: true }}>
                <Ionicons name="chevron-down" size={28} color={Colors.primary} />
              </Pressable>
              <AppText style={tpStyles.colLabel}>Hour</AppText>
            </View>

            <AppText style={tpStyles.colon}>:</AppText>

            {/* Minute column */}
            <View style={tpStyles.column}>
              <Pressable style={tpStyles.arrowBtn} onPress={() => adjustMinute(5)} android_ripple={{ color: `${Colors.primary}30`, borderless: true }}>
                <Ionicons name="chevron-up" size={28} color={Colors.primary} />
              </Pressable>
              <View style={tpStyles.valueBox}>
                <AppText style={tpStyles.valueText}>{pad(m)}</AppText>
              </View>
              <Pressable style={tpStyles.arrowBtn} onPress={() => adjustMinute(-5)} android_ripple={{ color: `${Colors.primary}30`, borderless: true }}>
                <Ionicons name="chevron-down" size={28} color={Colors.primary} />
              </Pressable>
              <AppText style={tpStyles.colLabel}>Minute</AppText>
            </View>

            {/* AM/PM column */}
            <View style={tpStyles.column}>
              <Pressable
                style={[tpStyles.ampmBtn, ampm === 'AM' && tpStyles.ampmBtnActive]}
                onPress={() => { if (h >= 12) setH(h - 12); }}
                android_ripple={{ color: `${Colors.primary}30` }}
              >
                <AppText style={[tpStyles.ampmText, ampm === 'AM' && tpStyles.ampmTextActive]}>AM</AppText>
              </Pressable>
              <Pressable
                style={[tpStyles.ampmBtn, ampm === 'PM' && tpStyles.ampmBtnActive]}
                onPress={() => { if (h < 12) setH(h + 12); }}
                android_ripple={{ color: `${Colors.primary}30` }}
              >
                <AppText style={[tpStyles.ampmText, ampm === 'PM' && tpStyles.ampmTextActive]}>PM</AppText>
              </Pressable>
            </View>
          </View>

          {/* Preview */}
          <View style={tpStyles.preview}>
            <Ionicons name="alarm-outline" size={18} color={Colors.primary} />
            <AppText style={tpStyles.previewText}>
              {pad(displayHour)}:{pad(m)} {ampm}  ({pad(h)}:{pad(m)} 24-hr)
            </AppText>
          </View>

          <View style={tpStyles.btnRow}>
            <Button title="Cancel" onPress={onCancel} variant="outlined" size="md" style={{ flex: 1 }} />
            <Button title="Set Time" onPress={() => onConfirm(h, m)} variant="filled" size="md" style={{ flex: 1 }} />
          </View>
        </View>
      </View>
    </Modal>
  );
};

const tpStyles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'center', alignItems: 'center', padding: 24 },
  sheet: { backgroundColor: Colors.surfaceContainer, borderRadius: 28, padding: 24, width: '100%', maxWidth: 360 },
  title: { ...TypeScale.titleLarge, color: Colors.onSurface, textAlign: 'center', marginBottom: 24 },
  pickerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  column: { alignItems: 'center', gap: 4 },
  arrowBtn: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  valueBox: {
    width: 72, height: 64, borderRadius: 16,
    backgroundColor: Colors.primaryContainer,
    alignItems: 'center', justifyContent: 'center',
  },
  valueText: { ...TypeScale.displaySmall, color: Colors.primary },
  colLabel: { ...TypeScale.labelSmall, color: Colors.onSurfaceVariant, marginTop: 4 },
  colon: { ...TypeScale.displaySmall, color: Colors.onSurface, marginBottom: 24 },
  ampmBtn: {
    width: 56, height: 40, borderRadius: 20,
    backgroundColor: Colors.surfaceContainerLow,
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: Colors.outline,
    overflow: 'hidden',
  },
  ampmBtnActive: { backgroundColor: Colors.secondaryContainer, borderColor: Colors.primary },
  ampmText: { ...TypeScale.labelLarge, color: Colors.onSurfaceVariant },
  ampmTextActive: { color: Colors.onSecondaryContainer },
  preview: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: Colors.primaryContainer, borderRadius: 12,
    padding: 12, marginTop: 20, marginBottom: 20,
  },
  previewText: { ...TypeScale.bodyMedium, color: Colors.primary },
  btnRow: { flexDirection: 'row', gap: 12 },
});

type AddMedicineRoute = RouteProp<MedicineStackParamList, 'AddMedicine'>;

// ─── Main Screen ──────────────────────────────────────────────

const AddMedicineScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<AddMedicineRoute>();
  const { user } = useAuth();

  const editingMedicineId = route.params?.medicineId;
  const isEditMode = !!editingMedicineId;

  const [step, setStep] = useState(1);
  const [isLoading, setIsLoading] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);

  // Time picker state
  const [editingTimeIndex, setEditingTimeIndex] = useState<number | null>(null);
  const [pickerHour, setPickerHour] = useState(8);
  const [pickerMinute, setPickerMinute] = useState(0);

  const [formData, setFormData] = useState<MedicineFormData>({
    name: '',
    dosage: '',
    frequency: 'once_daily',
    type: 'tablet',
    startDate: new Date(),
    endDate: addDays(new Date(), 30),
    times: FREQUENCY_TIMES.once_daily,
    notes: '',
    color: COLOR_OPTIONS[0],
  });

  const [errors, setErrors] = useState<Record<string, string>>({});

  // ─── Load existing medicine in edit mode ──────────────────

  useEffect(() => {
    if (!editingMedicineId) return;
    setIsLoading(true);
    getMedicine(editingMedicineId)
      .then((med) => {
        if (!med) return;
        setFormData({
          name: med.name,
          dosage: med.dosage,
          frequency: med.frequency,
          type: med.type,
          startDate: med.startDate,
          endDate: med.endDate,
          times: med.times,
          notes: med.notes,
          color: med.color,
        });
      })
      .catch(() => Alert.alert('Error', 'Could not load medicine details.'))
      .finally(() => setIsLoading(false));
  }, [editingMedicineId]);

  // ─── Helpers ──────────────────────────────────────────────

  const formatDisplayTime = (time: string): string => {
    const [hStr, mStr] = time.split(':');
    const h = parseInt(hStr, 10);
    const m = parseInt(mStr, 10);
    const period = h < 12 ? 'AM' : 'PM';
    const displayH = h % 12 === 0 ? 12 : h % 12;
    return `${String(displayH).padStart(2, '0')}:${String(m).padStart(2, '0')} ${period}`;
  };

  const openTimePicker = (index: number) => {
    const [hStr, mStr] = formData.times[index].split(':');
    setPickerHour(parseInt(hStr, 10));
    setPickerMinute(parseInt(mStr, 10));
    setEditingTimeIndex(index);
  };

  const confirmTime = (h: number, m: number) => {
    if (editingTimeIndex === null) return;
    const newTimes = [...formData.times];
    newTimes[editingTimeIndex] = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
    setFormData((p) => ({ ...p, times: newTimes }));
    setEditingTimeIndex(null);
  };

  // ─── Validation ───────────────────────────────────────────

  const validateStep1 = (): boolean => {
    const newErrors: Record<string, string> = {};
    if (!formData.name.trim()) newErrors.name = 'Medicine name is required';
    if (!formData.dosage.trim()) newErrors.dosage = 'Dosage is required';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const validateStep2 = (): boolean => {
    const newErrors: Record<string, string> = {};
    if (formData.endDate < formData.startDate) {
      newErrors.endDate = 'End date must be after start date';
    }
    if (formData.frequency !== 'as_needed' && formData.times.length === 0) {
      newErrors.times = 'At least one reminder time is required';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // ─── Frequency Change ─────────────────────────────────────

  const handleFrequencyChange = (freq: FrequencyType) => {
    setFormData((prev) => ({
      ...prev,
      frequency: freq,
      times: FREQUENCY_TIMES[freq] ?? [],
    }));
  };

  // ─── Submit ───────────────────────────────────────────────

  const handleSubmit = async () => {
    if (!user?.uid) return;
    setIsLoading(true);
    try {
      const interactions = await checkDrugInteractions(user.uid, formData.name);

      if (interactions.length > 0) {
        const interactionMsg = interactions
          .map((i) => `• ${i.drug1} + ${i.drug2}: ${i.description} (${i.severity} severity)`)
          .join('\n\n');

        await new Promise<void>((resolve, reject) => {
          Alert.alert(
            'Drug Interaction Warning',
            `Potential interactions detected:\n\n${interactionMsg}\n\nConsult your healthcare provider before proceeding.`,
            [
              { text: 'Cancel', style: 'cancel', onPress: () => reject(new Error('User cancelled')) },
              { text: isEditMode ? 'Save Anyway' : 'Add Anyway', style: 'destructive', onPress: () => resolve() },
            ]
          );
        });
      }

      if (isEditMode && editingMedicineId) {
        // ── Edit existing medicine ──
        const existing = await getMedicine(editingMedicineId);
        if (!existing) throw new Error('Medicine not found');

        await updateMedicine(editingMedicineId, {
          ...formData,
          interactions: interactions.map((i) => i.description),
        });

        // Cancel old notifications and schedule new ones
        await cancelMedicineNotifications(existing);
        const updatedMedicine = {
          ...existing,
          ...formData,
          interactions: interactions.map((i) => i.description),
          notificationIds: [],
          updatedAt: new Date(),
        };
        await registerNotificationCategories();
        const notificationIds = await scheduleMedicineNotifications(updatedMedicine);

        // Rebuild pending adherence records (preserve history)
        await deletePendingAdherenceForMedicine(user.uid, editingMedicineId);
        await createAdherenceRecordsForMedicine(user.uid, { ...updatedMedicine, notificationIds });

        Alert.alert(
          'Medicine Updated!',
          `${formData.name} has been updated.\n${notificationIds.length} reminder${notificationIds.length !== 1 ? 's' : ''} scheduled.`,
          [{ text: 'Done', onPress: () => navigation.goBack() }]
        );
      } else {
        // ── Add new medicine ──
        const medicineId = await addMedicine(user.uid, formData);
        const medicine = {
          id: medicineId,
          userId: user.uid,
          ...formData,
          isActive: true,
          notificationIds: [],
          interactions: interactions.map((i) => i.description),
          createdAt: new Date(),
          updatedAt: new Date(),
        };

        await registerNotificationCategories();
        const notificationIds = await scheduleMedicineNotifications(medicine);
        await createAdherenceRecordsForMedicine(user.uid, medicine);

        Alert.alert(
          'Medicine Added!',
          `${formData.name} has been added.\n${notificationIds.length} reminder${notificationIds.length !== 1 ? 's' : ''} scheduled.`,
          [{ text: 'Done', onPress: () => navigation.goBack() }]
        );
      }
    } catch (error: any) {
      if (error?.message !== 'User cancelled') {
        Alert.alert('Error', isEditMode ? 'Failed to update medicine. Please try again.' : 'Failed to add medicine. Please try again.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  // ─── Step 1: Basic Info ───────────────────────────────────

  const renderStep1 = () => (
    <View style={styles.stepContent}>
      <AppText style={styles.stepTitle}>Medicine Information</AppText>
      <AppText style={styles.stepDesc}>Enter the basic details about your medicine</AppText>

      {/* Quick Suggestions */}
      <Pressable
        style={({ pressed }) => [styles.suggestionBtn, pressed && { opacity: 0.8 }]}
        onPress={() => setShowSuggestions(true)}
        android_ripple={{ color: `${Colors.primary}20` }}
      >
        <Ionicons name="search" size={16} color={Colors.primary} />
        <AppText style={styles.suggestionText}>Browse common medicines</AppText>
      </Pressable>

      <Input
        label="Medicine Name"
        placeholder="e.g., Amlodipine, Metformin"
        value={formData.name}
        onChangeText={(t) => { setFormData((p) => ({ ...p, name: t })); setErrors((e) => ({ ...e, name: '' })); }}
        error={errors.name}
        icon="medical-outline"
        autoCapitalize="words"
        required
      />

      <Input
        label="Dosage"
        placeholder="e.g., 5mg, 500mg, 1 tablet"
        value={formData.dosage}
        onChangeText={(t) => { setFormData((p) => ({ ...p, dosage: t })); setErrors((e) => ({ ...e, dosage: '' })); }}
        error={errors.dosage}
        icon="scale-outline"
        required
      />

      {/* Medicine Type */}
      <AppText style={styles.fieldLabel}>Medicine Type *</AppText>
      <View style={styles.typeGrid}>
        {MEDICINE_TYPES.map((type) => (
          <Pressable
            key={type}
            style={({ pressed }) => [
              styles.typeCard,
              formData.type === type && styles.typeCardActive,
              pressed && { opacity: 0.8 },
            ]}
            onPress={() => setFormData((p) => ({ ...p, type }))}
            android_ripple={{ color: `${Colors.primary}20` }}
          >
            <MedicineTypeIcon
              type={type}
              color={formData.type === type ? Colors.onSecondaryContainer : Colors.primary}
              size={22}
            />
            <AppText style={[styles.typeLabel, formData.type === type && styles.typeLabelActive]}>
              {MEDICINE_TYPE_LABELS[type]}
            </AppText>
          </Pressable>
        ))}
      </View>

      {/* Color Tag */}
      <AppText style={styles.fieldLabel}>Color Tag</AppText>
      <View style={styles.colorRow}>
        {COLOR_OPTIONS.map((color) => (
          <Pressable
            key={color}
            style={[styles.colorDot, { backgroundColor: color }, formData.color === color && styles.colorDotSelected]}
            onPress={() => setFormData((p) => ({ ...p, color }))}
            android_ripple={{ color: 'rgba(255,255,255,0.3)', borderless: true }}
          >
            {formData.color === color && (
              <Ionicons name="checkmark" size={14} color={Colors.white} />
            )}
          </Pressable>
        ))}
      </View>

      <Input
        label="Notes (Optional)"
        placeholder="Special instructions, side effects to watch for..."
        value={formData.notes}
        onChangeText={(t) => setFormData((p) => ({ ...p, notes: t }))}
        icon="document-text-outline"
        multiline
        numberOfLines={3}
      />
    </View>
  );

  // ─── Step 2: Schedule ─────────────────────────────────────

  const renderStep2 = () => (
    <View style={styles.stepContent}>
      <AppText style={styles.stepTitle}>Dosage Schedule</AppText>
      <AppText style={styles.stepDesc}>Set frequency and customize your reminder times</AppText>

      {/* Frequency */}
      <AppText style={styles.fieldLabel}>Frequency *</AppText>
      <View style={styles.frequencyGrid}>
        {FREQUENCIES.map((freq) => (
          <Pressable
            key={freq}
            style={({ pressed }) => [
              styles.freqCard,
              formData.frequency === freq && styles.freqCardActive,
              pressed && { opacity: 0.8 },
            ]}
            onPress={() => handleFrequencyChange(freq)}
            android_ripple={{ color: `${Colors.primary}25` }}
          >
            <AppText style={[styles.freqLabel, formData.frequency === freq && styles.freqLabelActive]}>
              {FREQUENCY_LABELS[freq]}
            </AppText>
          </Pressable>
        ))}
      </View>

      {/* Reminder Times */}
      {formData.times.length > 0 && (
        <>
          <AppText style={styles.fieldLabel}>Reminder Times</AppText>
          <AppText style={styles.timeHint}>Tap a time to customize it</AppText>
          {formData.times.map((time, index) => (
            <Pressable
              key={index}
              style={({ pressed }) => [styles.timeRow, pressed && { opacity: 0.75 }]}
              onPress={() => openTimePicker(index)}
              android_ripple={{ color: `${Colors.primary}20` }}
            >
              <View style={styles.timeIconWrap}>
                <Ionicons name="alarm-outline" size={20} color={Colors.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <AppText style={styles.timeText}>{formatDisplayTime(time)}</AppText>
                <AppText style={styles.timeLabel}>Reminder {index + 1} — tap to change</AppText>
              </View>
              <Ionicons name="pencil-outline" size={18} color={Colors.onSurfaceVariant} />
            </Pressable>
          ))}
        </>
      )}

      {formData.frequency === 'as_needed' && (
        <View style={styles.asNeededCard}>
          <Ionicons name="information-circle-outline" size={20} color={Colors.primary} />
          <AppText style={styles.asNeededText}>
            As-needed medicines don't have fixed reminder times. You can log doses manually from the dashboard.
          </AppText>
        </View>
      )}

      {/* Date Range */}
      <AppText style={styles.fieldLabel}>Treatment Period</AppText>
      <View style={styles.dateRow}>
        <View style={styles.dateItem}>
          <AppText style={styles.dateSublabel}>Start Date</AppText>
          <View style={styles.dateCard}>
            <Ionicons name="calendar-outline" size={18} color={Colors.primary} />
            <AppText style={styles.dateText}>{format(formData.startDate, 'MMM d, yyyy')}</AppText>
          </View>
        </View>
        <View style={styles.dateItem}>
          <AppText style={styles.dateSublabel}>End Date</AppText>
          <View style={[styles.dateCard, !!errors.endDate && { borderColor: Colors.error }]}>
            <Ionicons name="calendar-outline" size={18} color={errors.endDate ? Colors.error : Colors.primary} />
            <AppText style={[styles.dateText, !!errors.endDate && { color: Colors.error }]}>
              {format(formData.endDate, 'MMM d, yyyy')}
            </AppText>
          </View>
        </View>
      </View>
      {errors.endDate && <AppText style={styles.errorText}>{errors.endDate}</AppText>}

      {/* Duration chips */}
      <AppText style={styles.fieldLabel}>Quick Duration</AppText>
      <View style={styles.durationRow}>
        {[7, 14, 30, 60, 90].map((days) => (
          <Pressable
            key={days}
            style={({ pressed }) => [styles.durationChip, pressed && { opacity: 0.75 }]}
            onPress={() => setFormData((p) => ({ ...p, endDate: addDays(p.startDate, days) }))}
            android_ripple={{ color: `${Colors.primary}30` }}
          >
            <AppText style={styles.durationChipText}>{days}d</AppText>
          </Pressable>
        ))}
      </View>

      {/* Refill reminder */}
      <Card style={styles.refillCard}>
        <View style={styles.refillRow}>
          <Ionicons name="refresh-circle-outline" size={22} color={Colors.warning} />
          <View style={{ flex: 1 }}>
            <AppText style={styles.refillTitle}>Refill Reminder</AppText>
            <AppText style={styles.refillDesc}>
              You'll be reminded to refill 3 days before running out
            </AppText>
          </View>
          <Ionicons name="checkmark-circle" size={22} color={Colors.success} />
        </View>
      </Card>
    </View>
  );

  // ─── Suggestions Modal ────────────────────────────────────

  const renderSuggestionsModal = () => (
    <Modal
      visible={showSuggestions}
      animationType="slide"
      transparent
      onRequestClose={() => setShowSuggestions(false)}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <AppText style={styles.modalTitle}>Common Medicines</AppText>
            <Pressable
              onPress={() => setShowSuggestions(false)}
              style={styles.modalCloseBtn}
              android_ripple={{ color: `${Colors.primary}20`, borderless: true }}
            >
              <Ionicons name="close" size={22} color={Colors.onSurface} />
            </Pressable>
          </View>
          <FlatList
            data={SAMPLE_MEDICINES_DEMO}
            keyExtractor={(item, i) => `${item.name}_${i}`}
            renderItem={({ item }) => (
              <Pressable
                style={({ pressed }) => [styles.suggestionItem, pressed && { backgroundColor: Colors.primaryContainer }]}
                onPress={() => {
                  setFormData((p) => ({
                    ...p,
                    name: item.name,
                    dosage: item.dosage,
                    type: item.type as MedicineType,
                    frequency: item.frequency as FrequencyType,
                    times: FREQUENCY_TIMES[item.frequency as FrequencyType] ?? [],
                  }));
                  setShowSuggestions(false);
                }}
                android_ripple={{ color: `${Colors.primary}15` }}
              >
                <View style={{ flex: 1 }}>
                  <AppText style={styles.suggestionName}>{item.name}</AppText>
                  <AppText style={styles.suggestionMeta}>
                    {item.dosage} · {MEDICINE_TYPE_LABELS[item.type as MedicineType]} · {item.purpose}
                  </AppText>
                </View>
                <Ionicons name="add-circle-outline" size={22} color={Colors.primary} />
              </Pressable>
            )}
          />
        </View>
      </View>
    </Modal>
  );

  // ─── Render ───────────────────────────────────────────────

  return (
    <SafeAreaView style={styles.container} edges={['top']}>

      {/* Header */}
      <View style={styles.header}>
        <Pressable
          onPress={() => navigation.goBack()}
          style={({ pressed }) => [styles.backBtn, pressed && { opacity: 0.7 }]}
          android_ripple={{ color: `${Colors.primary}20`, borderless: true }}
        >
          <Ionicons name="arrow-back" size={22} color={Colors.onSurface} />
        </Pressable>
        <AppText style={styles.headerTitle}>
          {isEditMode ? 'Edit Medicine' : step === 1 ? 'Add Medicine' : 'Set Schedule'}
        </AppText>
        <View style={{ width: 40 }} />
      </View>

      {/* Step Indicator */}
      <View style={styles.stepIndicator}>
        {[1, 2].map((s) => (
          <React.Fragment key={s}>
            <View style={[styles.stepDot, step >= s && styles.stepDotActive]}>
              {step > s
                ? <Ionicons name="checkmark" size={14} color={Colors.onPrimary} />
                : <AppText style={[styles.stepDotText, step >= s && styles.stepDotTextActive]}>{s}</AppText>
              }
            </View>
            {s < 2 && <View style={[styles.stepLine, step > 1 && styles.stepLineActive]} />}
          </React.Fragment>
        ))}
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {step === 1 ? renderStep1() : renderStep2()}
      </ScrollView>

      {/* Bottom Buttons */}
      <View style={styles.buttonRow}>
        {step === 2 && (
          <Button
            title="Back"
            onPress={() => setStep(1)}
            variant="outlined"
            size="lg"
            icon="arrow-back"
            style={{ flex: 1 }}
          />
        )}
        <Button
          title={step === 1 ? 'Next: Schedule' : isEditMode ? 'Save Changes' : 'Add Medicine'}
          onPress={() => {
            if (step === 1) { if (validateStep1()) setStep(2); }
            else { if (validateStep2()) handleSubmit(); }
          }}
          isLoading={isLoading}
          variant="filled"
          size="lg"
          icon={step === 1 ? 'arrow-forward' : isEditMode ? 'save-outline' : 'checkmark-circle-outline'}
          iconPosition="right"
          style={{ flex: step === 2 ? 1 : undefined }}
        />
      </View>

      {renderSuggestionsModal()}

      {/* Time Picker Modal */}
      <TimePicker
        visible={editingTimeIndex !== null}
        hour={pickerHour}
        minute={pickerMinute}
        onConfirm={confirmTime}
        onCancel={() => setEditingTimeIndex(null)}
      />
    </SafeAreaView>
  );
};

// ─── Styles ───────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },

  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: Colors.surfaceContainer,
    borderBottomWidth: 1,
    borderBottomColor: Colors.outlineVariant,
  },
  backBtn: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: Colors.surfaceContainerHigh,
    alignItems: 'center', justifyContent: 'center',
  },
  headerTitle: { ...TypeScale.titleLarge, color: Colors.onSurface },

  // Step indicator
  stepIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    backgroundColor: Colors.surfaceContainer,
    borderBottomWidth: 1,
    borderBottomColor: Colors.outlineVariant,
  },
  stepDot: {
    width: 32, height: 32, borderRadius: 16,
    backgroundColor: Colors.outlineVariant,
    alignItems: 'center', justifyContent: 'center',
  },
  stepDotActive: { backgroundColor: Colors.primary },
  stepDotText: { ...TypeScale.labelMedium, color: Colors.onSurfaceVariant },
  stepDotTextActive: { color: Colors.onPrimary },
  stepLine: { width: 60, height: 2, backgroundColor: Colors.outlineVariant },
  stepLineActive: { backgroundColor: Colors.primary },

  scrollContent: { padding: 20, paddingBottom: 120 },
  stepContent: { gap: 4 },
  stepTitle: { ...TypeScale.headlineSmall, color: Colors.onSurface, marginBottom: 4 },
  stepDesc: { ...TypeScale.bodyMedium, color: Colors.onSurfaceVariant, marginBottom: 16 },
  fieldLabel: { ...TypeScale.labelLarge, color: Colors.onSurface, marginBottom: 8, marginTop: 12 },

  // Suggestions button
  suggestionBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: Colors.primaryContainer,
    borderRadius: 12, padding: 12, marginBottom: 16,
    borderWidth: 1, borderColor: Colors.primary, borderStyle: 'dashed',
    overflow: 'hidden',
  },
  suggestionText: { ...TypeScale.labelLarge, color: Colors.primary },

  // Type grid
  typeGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 8 },
  typeCard: {
    width: '30%', borderRadius: 12, padding: 12,
    alignItems: 'center', gap: 6,
    backgroundColor: Colors.surfaceContainer,
    borderWidth: 1.5, borderColor: Colors.outline,
    overflow: 'hidden',
  },
  typeCardActive: { backgroundColor: Colors.secondaryContainer, borderColor: Colors.primary },
  typeLabel: { ...TypeScale.labelSmall, color: Colors.onSurfaceVariant },
  typeLabelActive: { color: Colors.onSecondaryContainer },

  // Color picker
  colorRow: { flexDirection: 'row', gap: 10, flexWrap: 'wrap', marginBottom: 8 },
  colorDot: {
    width: 32, height: 32, borderRadius: 16,
    alignItems: 'center', justifyContent: 'center',
    overflow: 'hidden',
  },
  colorDotSelected: {
    borderWidth: 3, borderColor: Colors.white,
    elevation: 4,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3, shadowRadius: 4,
  },

  // Frequency
  frequencyGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 },
  freqCard: {
    borderRadius: 999, paddingHorizontal: 14, paddingVertical: 8,
    borderWidth: 1, borderColor: Colors.outline,
    backgroundColor: Colors.surface, overflow: 'hidden',
  },
  freqCardActive: { backgroundColor: Colors.secondaryContainer, borderColor: Colors.primary },
  freqLabel: { ...TypeScale.labelLarge, color: Colors.onSurfaceVariant },
  freqLabelActive: { color: Colors.onSecondaryContainer },

  // Time rows
  timeHint: { ...TypeScale.labelSmall, color: Colors.onSurfaceVariant, marginBottom: 8, marginTop: -4 },
  timeRow: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    backgroundColor: Colors.primaryContainer,
    borderRadius: 14, padding: 14, marginBottom: 8,
    borderWidth: 1, borderColor: `${Colors.primary}30`,
    overflow: 'hidden',
  },
  timeIconWrap: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: `${Colors.primary}15`,
    alignItems: 'center', justifyContent: 'center',
  },
  timeText: { ...TypeScale.titleMedium, color: Colors.primary },
  timeLabel: { ...TypeScale.labelSmall, color: Colors.onSurfaceVariant, marginTop: 2 },

  // As-needed
  asNeededCard: {
    flexDirection: 'row', alignItems: 'flex-start', gap: 10,
    backgroundColor: Colors.primaryContainer, borderRadius: 12, padding: 14, marginBottom: 8,
  },
  asNeededText: { flex: 1, ...TypeScale.bodySmall, color: Colors.onPrimaryContainer, lineHeight: 18 },

  // Dates
  dateRow: { flexDirection: 'row', gap: 12, marginBottom: 4 },
  dateItem: { flex: 1 },
  dateSublabel: { ...TypeScale.labelSmall, color: Colors.onSurfaceVariant, marginBottom: 6 },
  dateCard: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: Colors.surfaceContainer,
    borderRadius: 12, padding: 12,
    borderWidth: 1, borderColor: Colors.outlineVariant,
  },
  dateText: { ...TypeScale.labelLarge, color: Colors.onSurface },
  errorText: { ...TypeScale.labelSmall, color: Colors.error, marginBottom: 8 },

  // Duration
  durationRow: { flexDirection: 'row', gap: 8, marginBottom: 16 },
  durationChip: {
    backgroundColor: Colors.primaryContainer, borderRadius: 999,
    paddingHorizontal: 14, paddingVertical: 8, overflow: 'hidden',
  },
  durationChipText: { ...TypeScale.labelLarge, color: Colors.primary },

  // Refill
  refillCard: { marginTop: 4 },
  refillRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  refillTitle: { ...TypeScale.labelLarge, color: Colors.onSurface },
  refillDesc: { ...TypeScale.labelSmall, color: Colors.onSurfaceVariant, marginTop: 2 },

  // Bottom buttons
  buttonRow: {
    flexDirection: 'row', gap: 12,
    padding: 16, paddingBottom: 28,
    backgroundColor: Colors.surfaceContainer,
    borderTopWidth: 1, borderTopColor: Colors.outlineVariant,
  },

  // Suggestions modal
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContent: {
    backgroundColor: Colors.surfaceContainer,
    borderTopLeftRadius: 28, borderTopRightRadius: 28,
    maxHeight: '75%', padding: 20,
  },
  modalHeader: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', marginBottom: 16,
  },
  modalTitle: { ...TypeScale.titleLarge, color: Colors.onSurface },
  modalCloseBtn: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: Colors.surfaceContainerHigh,
    alignItems: 'center', justifyContent: 'center',
  },
  suggestionItem: {
    flexDirection: 'row', alignItems: 'center',
    justifyContent: 'space-between', paddingVertical: 12,
    borderBottomWidth: 1, borderBottomColor: Colors.outlineVariant,
    borderRadius: 8, paddingHorizontal: 4,
  },
  suggestionName: { ...TypeScale.titleSmall, color: Colors.onSurface },
  suggestionMeta: { ...TypeScale.labelSmall, color: Colors.onSurfaceVariant, marginTop: 2 },
});

export default AddMedicineScreen;
