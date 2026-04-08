// ============================================================
// Patient Detail Screen
// Full patient profile, medications, notes
// Nurse can edit clinical/contact info and add medicines
// ============================================================

import React, { useState, useEffect, useCallback } from 'react';
import {
  View, StyleSheet, ScrollView, TouchableOpacity,
  Pressable, TextInput, Alert, Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { format } from 'date-fns';

import { useAuth } from '../../contexts/AuthContext';
import {
  getPatient, addPatientNote, getPatientNotes,
  updatePatientInfo, addMedicineToPatient, removeMedicineFromPatient,
  getPatientMedicines,
} from '../../services/patientService';
import { getTodayAdherence, markAsTaken, markAsSkipped } from '../../services/adherenceService';
import { sharePatientReport } from '../../utils/exportUtils';
import { Patient, PatientNote, PatientStackParamList, FrequencyType, MedicineType, AdherenceRecord } from '../../types';
import { Colors } from '../../constants/colors';
import { TypeScale } from '../../constants/typography';
import {
  MEDICINE_TYPE_LABELS, FREQUENCY_LABELS,
} from '../../constants/sampleData';

import AdherenceCircle from '../../components/dashboard/AdherenceCircle';
import Card from '../../components/common/Card';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import AppText from '../../components/common/AppText';
import Button from '../../components/common/Button';

type DetailRoute = RouteProp<PatientStackParamList, 'PatientDetail'>;

// ─── Constants ────────────────────────────────────────────────

const FREQ_OPTIONS: { value: FrequencyType; label: string }[] = [
  { value: 'once_daily',        label: 'Once daily' },
  { value: 'twice_daily',       label: 'Twice daily' },
  { value: 'three_times_daily', label: 'Three times daily' },
  { value: 'every_8_hours',     label: 'Every 8 hours' },
  { value: 'every_12_hours',    label: 'Every 12 hours' },
  { value: 'as_needed',         label: 'As needed' },
  { value: 'weekly',            label: 'Weekly' },
];

const TYPE_OPTIONS: { value: MedicineType; label: string }[] = [
  { value: 'tablet',    label: 'Tablet' },
  { value: 'capsule',   label: 'Capsule' },
  { value: 'syrup',     label: 'Syrup' },
  { value: 'injection', label: 'Injection' },
  { value: 'drops',     label: 'Drops' },
  { value: 'inhaler',   label: 'Inhaler' },
];

// ─── Component ────────────────────────────────────────────────

const PatientDetailScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<DetailRoute>();
  const { patientId } = route.params;
  const { user } = useAuth();

  const [patient, setPatient] = useState<Patient | null>(null);
  const [notes, setNotes] = useState<PatientNote[]>([]);
  const [todayDoses, setTodayDoses] = useState<AdherenceRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'info' | 'medicines' | 'today' | 'notes'>('info');

  // ── Note modal ──
  const [showNoteModal, setShowNoteModal] = useState(false);
  const [newNote, setNewNote] = useState('');
  const [isAddingNote, setIsAddingNote] = useState(false);

  // ── Edit clinical modal ──
  const [showClinicalModal, setShowClinicalModal] = useState(false);
  const [clinicalForm, setClinicalForm] = useState({
    condition: '', diagnosis: '', bloodType: '',
    allergiesText: '', roomNumber: '', age: '', gender: 'male' as 'male' | 'female',
    notes: '',
  });
  const [isSavingClinical, setIsSavingClinical] = useState(false);

  // ── Edit contact modal ──
  const [showContactModal, setShowContactModal] = useState(false);
  const [contactForm, setContactForm] = useState({ contactNumber: '', emergencyContact: '' });
  const [isSavingContact, setIsSavingContact] = useState(false);

  // ── Add medicine modal ──
  const [showMedModal, setShowMedModal] = useState(false);
  const [medForm, setMedForm] = useState({
    name: '', dosage: '', type: 'tablet' as MedicineType,
    frequency: 'once_daily' as FrequencyType,
    times: '08:00', color: Colors.primary,
    notes: '',
  });
  const [isSavingMed, setIsSavingMed] = useState(false);

  // ─── Load data ─────────────────────────────────────────────

  const loadData = useCallback(async () => {
    try {
      const [pat, patNotes] = await Promise.all([
        getPatient(patientId),
        getPatientNotes(patientId),
      ]);
      if (pat) {
        const patientUserId = (pat as any).patientUserId;
        if (patientUserId) {
          // Fetch medicines from the live medicines collection
          const [liveMeds, doses] = await Promise.all([
            getPatientMedicines(patientUserId),
            getTodayAdherence(patientUserId),
          ]);
          pat.medicines = liveMeds.length > 0 ? liveMeds : pat.medicines;
          setTodayDoses(doses);
        }
      }
      setPatient(pat);
      setNotes(patNotes);
    } catch {
      Alert.alert('Error', 'Could not load patient data.');
    } finally {
      setIsLoading(false);
    }
  }, [patientId]);

  useEffect(() => { loadData(); }, [loadData]);

  // ─── Open edit modals with current data ───────────────────

  const openClinicalModal = () => {
    if (!patient) return;
    setClinicalForm({
      condition: patient.condition ?? '',
      diagnosis: patient.diagnosis ?? '',
      bloodType: patient.bloodType ?? '',
      allergiesText: (patient.allergies ?? []).join(', '),
      roomNumber: patient.roomNumber ?? '',
      age: String(patient.age ?? ''),
      gender: patient.gender ?? 'male',
      notes: patient.notes ?? '',
    });
    setShowClinicalModal(true);
  };

  const openContactModal = () => {
    if (!patient) return;
    setContactForm({
      contactNumber: patient.contactNumber ?? '',
      emergencyContact: patient.emergencyContact ?? '',
    });
    setShowContactModal(true);
  };

  // ─── Save handlers ─────────────────────────────────────────

  const handleSaveClinical = async () => {
    if (!patient) return;
    setIsSavingClinical(true);
    try {
      const allergies = clinicalForm.allergiesText
        .split(',').map((s) => s.trim()).filter(Boolean);
      const age = parseInt(clinicalForm.age, 10);
      await updatePatientInfo(patient.id, {
        condition: clinicalForm.condition.trim(),
        diagnosis: clinicalForm.diagnosis.trim(),
        bloodType: clinicalForm.bloodType.trim(),
        allergies,
        roomNumber: clinicalForm.roomNumber.trim(),
        age: isNaN(age) ? patient.age : age,
        gender: clinicalForm.gender,
        notes: clinicalForm.notes.trim(),
      });
      setPatient((prev) => prev ? {
        ...prev,
        condition: clinicalForm.condition.trim(),
        diagnosis: clinicalForm.diagnosis.trim(),
        bloodType: clinicalForm.bloodType.trim(),
        allergies,
        roomNumber: clinicalForm.roomNumber.trim(),
        age: isNaN(age) ? prev.age : age,
        gender: clinicalForm.gender,
        notes: clinicalForm.notes.trim(),
      } : prev);
      setShowClinicalModal(false);
    } catch {
      Alert.alert('Error', 'Failed to save clinical info.');
    } finally {
      setIsSavingClinical(false);
    }
  };

  const handleSaveContact = async () => {
    if (!patient) return;
    setIsSavingContact(true);
    try {
      await updatePatientInfo(patient.id, {
        contactNumber: contactForm.contactNumber.trim(),
        emergencyContact: contactForm.emergencyContact.trim(),
      });
      setPatient((prev) => prev ? { ...prev, ...contactForm } : prev);
      setShowContactModal(false);
    } catch {
      Alert.alert('Error', 'Failed to save contact info.');
    } finally {
      setIsSavingContact(false);
    }
  };

  const handleAddMedicine = async () => {
    if (!patient || !medForm.name.trim() || !medForm.dosage.trim()) {
      Alert.alert('Required', 'Please fill in medicine name and dosage.');
      return;
    }
    setIsSavingMed(true);
    try {
      const times = medForm.frequency === 'as_needed'
        ? []
        : medForm.times.split(',').map((t) => t.trim()).filter(Boolean);
      const now = new Date();
      const endDate = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
      await addMedicineToPatient(patient.id, patient, {
        name: medForm.name.trim(),
        dosage: medForm.dosage.trim(),
        type: medForm.type,
        frequency: medForm.frequency,
        times,
        notes: medForm.notes.trim(),
        color: medForm.color,
        startDate: now as any,
        endDate: endDate as any,
        isActive: true,
        interactions: [],
      }, user?.uid);
      // Reload patient to get updated medicines list
      const updated = await getPatient(patient.id);
      setPatient(updated);
      setShowMedModal(false);
      setMedForm({ name: '', dosage: '', type: 'tablet', frequency: 'once_daily', times: '08:00', color: Colors.primary, notes: '' });
    } catch {
      Alert.alert('Error', 'Failed to add medicine.');
    } finally {
      setIsSavingMed(false);
    }
  };

  const handleRemoveMedicine = (medId: string, medName: string) => {
    if (!patient) return;
    Alert.alert('Remove Medicine', `Remove ${medName} from this patient?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove', style: 'destructive', onPress: async () => {
          try {
            await removeMedicineFromPatient(patient.id, patient, medId);
            setPatient((prev) => prev
              ? { ...prev, medicines: prev.medicines.filter((m) => m.id !== medId) }
              : prev);
          } catch {
            Alert.alert('Error', 'Failed to remove medicine.');
          }
        },
      },
    ]);
  };

  const handleAddNote = async () => {
    if (!newNote.trim() || !user || !patient) return;
    setIsAddingNote(true);
    try {
      await addPatientNote(patient.id, user.uid, user.name, newNote.trim());
      setNotes((prev) => [{
        id: Date.now().toString(),
        patientId: patient.id,
        nurseId: user.uid,
        nurseName: user.name,
        content: newNote.trim(),
        timestamp: new Date(),
      }, ...prev]);
      setNewNote('');
      setShowNoteModal(false);
    } catch {
      Alert.alert('Error', 'Could not add note.');
    } finally {
      setIsAddingNote(false);
    }
  };

  if (isLoading) return <LoadingSpinner fullScreen />;
  if (!patient) return null;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerNav}>
          <Pressable onPress={() => navigation.goBack()} style={styles.navBtn} android_ripple={{ color: 'rgba(255,255,255,0.3)', borderless: true }}>
            <Ionicons name="arrow-back" size={24} color={Colors.onPrimary} />
          </Pressable>
          <Pressable onPress={() => sharePatientReport(patient)} style={styles.navBtn} android_ripple={{ color: 'rgba(255,255,255,0.3)', borderless: true }}>
            <Ionicons name="share-outline" size={22} color={Colors.onPrimary} />
          </Pressable>
        </View>
        <View style={styles.headerContent}>
          <View style={styles.patientAvatar}>
            <Ionicons name="person" size={40} color={Colors.primary} />
          </View>
          <AppText style={styles.patientName}>{patient.name}</AppText>
          <AppText style={styles.patientMeta}>
            {patient.age} yrs • {patient.gender === 'male' ? 'Male' : 'Female'} • Room {patient.roomNumber}
          </AppText>
          <View style={styles.diagnosisBadge}>
            <AppText style={styles.diagnosisText} numberOfLines={1}>{patient.condition}</AppText>
          </View>
        </View>
        <View style={styles.adherenceRow}>
          <AdherenceCircle percentage={patient.adherenceScore} size={80} strokeWidth={7} showPercentage onPrimary />
          <View style={styles.adherenceInfo}>
            <AppText style={styles.adherenceLabel}>Medication Adherence</AppText>
            <AppText style={[styles.adherenceRating, { color: Colors.onPrimary }]}>
              {patient.adherenceScore >= 80 ? 'Excellent' : patient.adherenceScore >= 60 ? 'Good' : 'Needs Attention'}
            </AppText>
            <AppText style={styles.lastCheckIn}>
              Last check-in: {format(patient.lastCheckIn, 'MMM d, h:mm a')}
            </AppText>
          </View>
        </View>
      </View>

      {/* Tabs */}
      <View style={styles.tabs}>
        {(['info', 'medicines', 'today', 'notes'] as const).map((tab) => {
          const pendingCount = todayDoses.filter((d) => d.status === 'pending').length;
          const label =
            tab === 'info'      ? 'Info' :
            tab === 'medicines' ? `Medicines (${patient.medicines?.length ?? 0})` :
            tab === 'today'     ? `Today${pendingCount > 0 ? ` (${pendingCount})` : ''}` :
                                  `Notes (${notes.length})`;
          return (
            <TouchableOpacity key={tab} style={[styles.tab, activeTab === tab && styles.tabActive]} onPress={() => setActiveTab(tab)}>
              <AppText style={[styles.tabText, activeTab === tab && styles.tabTextActive]}>{label}</AppText>
            </TouchableOpacity>
          );
        })}
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* ─── INFO TAB ─────────────────────────────── */}
        {activeTab === 'info' && (
          <View style={styles.tabContent}>
            {/* Clinical Information */}
            <Card style={styles.infoCard}>
              <View style={styles.cardTitleRow}>
                <AppText style={styles.cardTitle}>Clinical Information</AppText>
                <Pressable style={styles.editBtn} onPress={openClinicalModal} android_ripple={{ color: `${Colors.primary}20`, borderless: true }}>
                  <Ionicons name="pencil-outline" size={16} color={Colors.primary} />
                  <AppText style={styles.editBtnText}>Edit</AppText>
                </Pressable>
              </View>
              {[
                { label: 'Condition', value: patient.condition },
                { label: 'Full Diagnosis', value: patient.diagnosis },
                { label: 'Blood Type', value: patient.bloodType },
                { label: 'Allergies', value: patient.allergies?.length > 0 ? patient.allergies.join(', ') : 'None reported' },
                { label: 'Room Number', value: patient.roomNumber },
                { label: 'Admission Date', value: format(patient.admissionDate, 'MMMM d, yyyy') },
              ].map((item, i) => (
                <View key={i} style={styles.infoRow}>
                  <AppText style={styles.infoLabel}>{item.label}</AppText>
                  <AppText style={[styles.infoValue, item.label === 'Allergies' && (patient.allergies?.length ?? 0) > 0 && { color: Colors.warning }]}>
                    {item.value}
                  </AppText>
                </View>
              ))}
              {patient.notes ? (
                <View style={styles.infoRow}>
                  <AppText style={styles.infoLabel}>Nurse Notes</AppText>
                  <AppText style={[styles.infoValue, { color: Colors.onSurfaceVariant }]}>{patient.notes}</AppText>
                </View>
              ) : null}
            </Card>

            {/* Contact Information */}
            <Card style={styles.infoCard}>
              <View style={styles.cardTitleRow}>
                <AppText style={styles.cardTitle}>Contact Information</AppText>
                <Pressable style={styles.editBtn} onPress={openContactModal} android_ripple={{ color: `${Colors.primary}20`, borderless: true }}>
                  <Ionicons name="pencil-outline" size={16} color={Colors.primary} />
                  <AppText style={styles.editBtnText}>Edit</AppText>
                </Pressable>
              </View>
              {[
                { label: 'Contact Number', value: patient.contactNumber || 'Not set', icon: 'call-outline' },
                { label: 'Emergency Contact', value: patient.emergencyContact || 'Not set', icon: 'alert-circle-outline' },
              ].map((item, i) => (
                <View key={i} style={styles.contactRow}>
                  <Ionicons name={item.icon as any} size={18} color={Colors.primary} />
                  <View style={{ flex: 1 }}>
                    <AppText style={styles.infoLabel}>{item.label}</AppText>
                    <AppText style={styles.infoValue}>{item.value}</AppText>
                  </View>
                </View>
              ))}
            </Card>
          </View>
        )}

        {/* ─── MEDICINES TAB ────────────────────────── */}
        {activeTab === 'medicines' && (
          <View style={styles.tabContent}>
            <Pressable style={styles.addBtn} onPress={() => setShowMedModal(true)}>
              <Ionicons name="add-circle-outline" size={20} color={Colors.primary} />
              <AppText style={styles.addBtnText}>Add Medicine</AppText>
            </Pressable>

            {(patient.medicines?.length ?? 0) === 0 ? (
              <Card>
                <AppText style={styles.emptyText}>No medicines assigned. Tap "Add Medicine" above.</AppText>
              </Card>
            ) : (
              patient.medicines?.map((med) => (
                <Card key={med.id} style={styles.medCard}>
                  <View style={styles.medHeader}>
                    <View style={[styles.medColorDot, { backgroundColor: med.color || Colors.primary }]} />
                    <View style={{ flex: 1 }}>
                      <AppText style={styles.medName}>{med.name}</AppText>
                      <AppText style={styles.medDosage}>{med.dosage} • {MEDICINE_TYPE_LABELS[med.type] ?? med.type}</AppText>
                    </View>
                    <Pressable
                      onPress={() => handleRemoveMedicine(med.id, med.name)}
                      style={styles.removeBtn}
                      android_ripple={{ color: Colors.errorContainer, borderless: true }}
                    >
                      <Ionicons name="trash-outline" size={18} color={Colors.error} />
                    </Pressable>
                  </View>
                  <View style={styles.medFooter}>
                    <View style={styles.medBadge}>
                      <Ionicons name="time-outline" size={12} color={Colors.primary} />
                      <AppText style={styles.medBadgeText}>{FREQUENCY_LABELS[med.frequency] ?? med.frequency}</AppText>
                    </View>
                    {med.times?.length > 0 && (
                      <View style={styles.medBadge}>
                        <Ionicons name="alarm-outline" size={12} color={Colors.primary} />
                        <AppText style={styles.medBadgeText}>{med.times.join(', ')}</AppText>
                      </View>
                    )}
                  </View>
                </Card>
              ))
            )}
          </View>
        )}

        {/* ─── TODAY'S DOSES TAB ───────────────────── */}
        {activeTab === 'today' && (
          <View style={styles.tabContent}>
            {todayDoses.length === 0 ? (
              <Card>
                <AppText style={styles.emptyText}>
                  No doses scheduled for today. This patient may not have medicines assigned yet.
                </AppText>
              </Card>
            ) : (
              todayDoses.map((dose) => {
                const isPending = dose.status === 'pending';
                const isTaken   = dose.status === 'taken';
                const isSkipped = dose.status === 'skipped';
                const statusColor =
                  isTaken   ? Colors.success :
                  isSkipped ? Colors.warning :
                  dose.status === 'missed' ? Colors.error :
                  Colors.primary;
                const statusBg =
                  isTaken   ? Colors.tertiaryContainer :
                  isSkipped ? Colors.warningContainer :
                  dose.status === 'missed' ? Colors.errorContainer :
                  Colors.primaryContainer;

                return (
                  <Card key={dose.id} style={styles.doseCard}>
                    <View style={styles.doseHeader}>
                      <View style={[styles.doseStatusDot, { backgroundColor: statusColor }]} />
                      <View style={{ flex: 1 }}>
                        <AppText style={styles.doseMedName}>{dose.medicineName}</AppText>
                        <AppText style={styles.doseTime}>
                          Scheduled: {dose.scheduledTime ? format(dose.scheduledTime, 'h:mm a') : '—'}
                          {isTaken && dose.takenAt ? `  ·  Taken: ${format(dose.takenAt, 'h:mm a')}` : ''}
                        </AppText>
                      </View>
                      <View style={[styles.doseStatusBadge, { backgroundColor: statusBg }]}>
                        <AppText style={[styles.doseStatusText, { color: statusColor }]}>
                          {dose.status.charAt(0).toUpperCase() + dose.status.slice(1)}
                        </AppText>
                      </View>
                    </View>

                    {isPending && (
                      <View style={styles.doseActions}>
                        <Pressable
                          style={[styles.doseActionBtn, { backgroundColor: Colors.tertiaryContainer }]}
                          onPress={async () => {
                            try {
                              await markAsTaken(dose.id);
                              setTodayDoses((prev) =>
                                prev.map((d) => d.id === dose.id ? { ...d, status: 'taken', takenAt: new Date() } : d)
                              );
                            } catch { Alert.alert('Error', 'Could not mark as taken.'); }
                          }}
                        >
                          <Ionicons name="checkmark-circle-outline" size={16} color={Colors.success} />
                          <AppText style={[styles.doseActionText, { color: Colors.success }]}>Mark Taken</AppText>
                        </Pressable>
                        <Pressable
                          style={[styles.doseActionBtn, { backgroundColor: Colors.warningContainer }]}
                          onPress={async () => {
                            try {
                              await markAsSkipped(dose.id, 'Marked by nurse');
                              setTodayDoses((prev) =>
                                prev.map((d) => d.id === dose.id ? { ...d, status: 'skipped' } : d)
                              );
                            } catch { Alert.alert('Error', 'Could not mark as skipped.'); }
                          }}
                        >
                          <Ionicons name="close-circle-outline" size={16} color={Colors.warning} />
                          <AppText style={[styles.doseActionText, { color: Colors.warning }]}>Skip</AppText>
                        </Pressable>
                      </View>
                    )}
                  </Card>
                );
              })
            )}
          </View>
        )}

        {/* ─── NOTES TAB ────────────────────────────── */}
        {activeTab === 'notes' && (
          <View style={styles.tabContent}>
            <Pressable style={styles.addBtn} onPress={() => setShowNoteModal(true)}>
              <Ionicons name="add-circle-outline" size={20} color={Colors.primary} />
              <AppText style={styles.addBtnText}>Add Nurse Note</AppText>
            </Pressable>
            {notes.length === 0 ? (
              <Card><AppText style={styles.emptyText}>No notes yet. Add observations for this patient.</AppText></Card>
            ) : (
              notes.map((note) => (
                <Card key={note.id} style={styles.noteCard}>
                  <View style={styles.noteHeader}>
                    <Ionicons name="document-text-outline" size={16} color={Colors.primary} />
                    <AppText style={styles.noteName}>{note.nurseName}</AppText>
                    <AppText style={styles.noteTime}>{format(note.timestamp, 'MMM d, h:mm a')}</AppText>
                  </View>
                  <AppText style={styles.noteContent}>{note.content}</AppText>
                </Card>
              ))
            )}
          </View>
        )}
      </ScrollView>

      {/* ── Add Note Modal ─────────────────────────────────────── */}
      <Modal visible={showNoteModal} animationType="slide" transparent onRequestClose={() => setShowNoteModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <AppText style={styles.modalTitle}>Add Nurse Note</AppText>
            <TextInput
              style={styles.textArea}
              multiline numberOfLines={5}
              placeholder="Enter your clinical observation..."
              value={newNote} onChangeText={setNewNote}
              textAlignVertical="top"
              placeholderTextColor={Colors.onSurfaceVariant}
            />
            <View style={styles.modalBtns}>
              <Button title="Cancel" onPress={() => { setShowNoteModal(false); setNewNote(''); }} variant="outlined" size="md" style={{ flex: 1 }} />
              <Button title="Save Note" onPress={handleAddNote} variant="filled" size="md" style={{ flex: 1 }} isLoading={isAddingNote} disabled={!newNote.trim()} />
            </View>
          </View>
        </View>
      </Modal>

      {/* ── Edit Clinical Modal ───────────────────────────────── */}
      <Modal visible={showClinicalModal} animationType="slide" transparent onRequestClose={() => setShowClinicalModal(false)}>
        <View style={styles.modalOverlay}>
          <ScrollView contentContainerStyle={styles.modalScrollContent} keyboardShouldPersistTaps="handled">
            <View style={styles.modalSheet}>
              <View style={styles.modalTitleRow}>
                <AppText style={styles.modalTitle}>Edit Clinical Info</AppText>
                <Pressable onPress={() => setShowClinicalModal(false)} style={styles.modalCloseBtn}>
                  <Ionicons name="close" size={22} color={Colors.onSurface} />
                </Pressable>
              </View>
              {[
                { key: 'condition', label: 'Condition / Chief Complaint', placeholder: 'e.g. Hypertension' },
                { key: 'diagnosis', label: 'Full Diagnosis', placeholder: 'e.g. Essential hypertension, Stage 2' },
                { key: 'bloodType', label: 'Blood Type', placeholder: 'e.g. A+' },
                { key: 'allergiesText', label: 'Allergies (comma-separated)', placeholder: 'e.g. Penicillin, Aspirin' },
                { key: 'roomNumber', label: 'Room Number', placeholder: 'e.g. 204-B' },
                { key: 'age', label: 'Age', placeholder: 'e.g. 45', keyboardType: 'numeric' as const },
              ].map((field) => (
                <View key={field.key} style={styles.fieldGroup}>
                  <AppText style={styles.fieldLabel}>{field.label}</AppText>
                  <TextInput
                    style={styles.fieldInput}
                    value={(clinicalForm as any)[field.key]}
                    onChangeText={(v) => setClinicalForm((f) => ({ ...f, [field.key]: v }))}
                    placeholder={field.placeholder}
                    placeholderTextColor={Colors.onSurfaceVariant}
                    keyboardType={field.keyboardType}
                  />
                </View>
              ))}
              {/* Gender */}
              <View style={styles.fieldGroup}>
                <AppText style={styles.fieldLabel}>Gender</AppText>
                <View style={styles.chipRow}>
                  {(['male', 'female'] as const).map((g) => (
                    <Pressable
                      key={g} style={[styles.chip, clinicalForm.gender === g && styles.chipActive]}
                      onPress={() => setClinicalForm((f) => ({ ...f, gender: g }))}
                    >
                      <AppText style={[styles.chipText, clinicalForm.gender === g && styles.chipTextActive]}>
                        {g.charAt(0).toUpperCase() + g.slice(1)}
                      </AppText>
                    </Pressable>
                  ))}
                </View>
              </View>
              {/* Nurse notes */}
              <View style={styles.fieldGroup}>
                <AppText style={styles.fieldLabel}>Nurse Notes</AppText>
                <TextInput
                  style={[styles.fieldInput, styles.textArea]}
                  value={clinicalForm.notes}
                  onChangeText={(v) => setClinicalForm((f) => ({ ...f, notes: v }))}
                  placeholder="General observations..."
                  placeholderTextColor={Colors.onSurfaceVariant}
                  multiline numberOfLines={3} textAlignVertical="top"
                />
              </View>
              <View style={styles.modalBtns}>
                <Button title="Cancel" onPress={() => setShowClinicalModal(false)} variant="outlined" size="md" style={{ flex: 1 }} />
                <Button title="Save" onPress={handleSaveClinical} variant="filled" size="md" style={{ flex: 1 }} isLoading={isSavingClinical} />
              </View>
            </View>
          </ScrollView>
        </View>
      </Modal>

      {/* ── Edit Contact Modal ────────────────────────────────── */}
      <Modal visible={showContactModal} animationType="slide" transparent onRequestClose={() => setShowContactModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalTitleRow}>
              <AppText style={styles.modalTitle}>Edit Contact Info</AppText>
              <Pressable onPress={() => setShowContactModal(false)} style={styles.modalCloseBtn}>
                <Ionicons name="close" size={22} color={Colors.onSurface} />
              </Pressable>
            </View>
            {[
              { key: 'contactNumber', label: 'Contact Number', placeholder: '+63 912 345 6789', keyboardType: 'phone-pad' as const },
              { key: 'emergencyContact', label: 'Emergency Contact', placeholder: 'Name — +63 912 345 6789', keyboardType: 'default' as const },
            ].map((field) => (
              <View key={field.key} style={styles.fieldGroup}>
                <AppText style={styles.fieldLabel}>{field.label}</AppText>
                <TextInput
                  style={styles.fieldInput}
                  value={(contactForm as any)[field.key]}
                  onChangeText={(v) => setContactForm((f) => ({ ...f, [field.key]: v }))}
                  placeholder={field.placeholder}
                  placeholderTextColor={Colors.onSurfaceVariant}
                  keyboardType={field.keyboardType}
                />
              </View>
            ))}
            <View style={styles.modalBtns}>
              <Button title="Cancel" onPress={() => setShowContactModal(false)} variant="outlined" size="md" style={{ flex: 1 }} />
              <Button title="Save" onPress={handleSaveContact} variant="filled" size="md" style={{ flex: 1 }} isLoading={isSavingContact} />
            </View>
          </View>
        </View>
      </Modal>

      {/* ── Add Medicine Modal ────────────────────────────────── */}
      <Modal visible={showMedModal} animationType="slide" transparent onRequestClose={() => setShowMedModal(false)}>
        <View style={styles.modalOverlay}>
          <ScrollView contentContainerStyle={styles.modalScrollContent} keyboardShouldPersistTaps="handled">
            <View style={styles.modalSheet}>
              <View style={styles.modalTitleRow}>
                <AppText style={styles.modalTitle}>Add Medicine</AppText>
                <Pressable onPress={() => setShowMedModal(false)} style={styles.modalCloseBtn}>
                  <Ionicons name="close" size={22} color={Colors.onSurface} />
                </Pressable>
              </View>
              {[
                { key: 'name', label: 'Medicine Name *', placeholder: 'e.g. Amlodipine' },
                { key: 'dosage', label: 'Dosage *', placeholder: 'e.g. 5mg' },
              ].map((f) => (
                <View key={f.key} style={styles.fieldGroup}>
                  <AppText style={styles.fieldLabel}>{f.label}</AppText>
                  <TextInput
                    style={styles.fieldInput}
                    value={(medForm as any)[f.key]}
                    onChangeText={(v) => setMedForm((m) => ({ ...m, [f.key]: v }))}
                    placeholder={f.placeholder}
                    placeholderTextColor={Colors.onSurfaceVariant}
                  />
                </View>
              ))}
              {/* Type */}
              <View style={styles.fieldGroup}>
                <AppText style={styles.fieldLabel}>Type</AppText>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingVertical: 4 }}>
                  {TYPE_OPTIONS.map((t) => (
                    <Pressable key={t.value} style={[styles.chip, medForm.type === t.value && styles.chipActive]} onPress={() => setMedForm((m) => ({ ...m, type: t.value }))}>
                      <AppText style={[styles.chipText, medForm.type === t.value && styles.chipTextActive]}>{t.label}</AppText>
                    </Pressable>
                  ))}
                </ScrollView>
              </View>
              {/* Frequency */}
              <View style={styles.fieldGroup}>
                <AppText style={styles.fieldLabel}>Frequency</AppText>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingVertical: 4 }}>
                  {FREQ_OPTIONS.map((f) => (
                    <Pressable key={f.value} style={[styles.chip, medForm.frequency === f.value && styles.chipActive]} onPress={() => setMedForm((m) => ({ ...m, frequency: f.value }))}>
                      <AppText style={[styles.chipText, medForm.frequency === f.value && styles.chipTextActive]}>{f.label}</AppText>
                    </Pressable>
                  ))}
                </ScrollView>
              </View>
              {/* Times */}
              {medForm.frequency !== 'as_needed' && (
                <View style={styles.fieldGroup}>
                  <AppText style={styles.fieldLabel}>Times (comma-separated, 24h format)</AppText>
                  <TextInput
                    style={styles.fieldInput}
                    value={medForm.times}
                    onChangeText={(v) => setMedForm((m) => ({ ...m, times: v }))}
                    placeholder="e.g. 08:00, 20:00"
                    placeholderTextColor={Colors.onSurfaceVariant}
                  />
                </View>
              )}
              {/* Color picker */}
              <View style={styles.fieldGroup}>
                <AppText style={styles.fieldLabel}>Color Tag</AppText>
                <View style={styles.colorRow}>
                  {Colors.medicineColors.map((c) => (
                    <Pressable key={c} onPress={() => setMedForm((m) => ({ ...m, color: c }))} style={[styles.colorDot, { backgroundColor: c }, medForm.color === c && styles.colorDotActive]} />
                  ))}
                </View>
              </View>
              <View style={styles.modalBtns}>
                <Button title="Cancel" onPress={() => setShowMedModal(false)} variant="outlined" size="md" style={{ flex: 1 }} />
                <Button title="Add Medicine" onPress={handleAddMedicine} variant="filled" size="md" style={{ flex: 1 }} isLoading={isSavingMed} disabled={!medForm.name.trim() || !medForm.dosage.trim()} />
              </View>
            </View>
          </ScrollView>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: { backgroundColor: Colors.primary, paddingTop: 8, paddingBottom: 20 },
  headerNav: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 16, marginBottom: 8 },
  navBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },
  headerContent: { alignItems: 'center', marginBottom: 16, gap: 4 },
  patientAvatar: { width: 72, height: 72, borderRadius: 36, backgroundColor: Colors.primaryContainer, alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  patientName: { ...TypeScale.headlineMedium, color: Colors.onPrimary },
  patientMeta: { ...TypeScale.bodySmall, color: 'rgba(255,255,255,0.8)' },
  diagnosisBadge: { backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 999, paddingHorizontal: 14, paddingVertical: 4, maxWidth: '80%' },
  diagnosisText: { ...TypeScale.labelMedium, color: Colors.onPrimary, textAlign: 'center' },
  adherenceRow: { flexDirection: 'row', alignItems: 'center', marginHorizontal: 20, backgroundColor: 'rgba(255,255,255,0.15)', borderRadius: 16, padding: 14, gap: 14 },
  adherenceInfo: { flex: 1 },
  adherenceLabel: { ...TypeScale.bodySmall, color: 'rgba(255,255,255,0.8)' },
  adherenceRating: { ...TypeScale.titleLarge, marginTop: 2 },
  lastCheckIn: { ...TypeScale.labelSmall, color: 'rgba(255,255,255,0.7)', marginTop: 4 },
  tabs: { flexDirection: 'row', backgroundColor: Colors.surfaceContainer, borderBottomWidth: 1, borderBottomColor: Colors.outlineVariant },
  tab: { flex: 1, paddingVertical: 12, alignItems: 'center', borderBottomWidth: 2, borderBottomColor: 'transparent' },
  tabActive: { borderBottomColor: Colors.primary },
  tabText: { ...TypeScale.labelLarge, color: Colors.onSurfaceVariant },
  tabTextActive: { color: Colors.primary },
  content: { flex: 1 },
  tabContent: { padding: 16, gap: 12, paddingBottom: 40 },
  infoCard: { padding: 16 },
  cardTitleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  cardTitle: { ...TypeScale.titleSmall, color: Colors.onSurface },
  editBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999, borderWidth: 1, borderColor: Colors.primary },
  editBtnText: { ...TypeScale.labelSmall, color: Colors.primary },
  infoRow: { paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: Colors.outlineVariant },
  infoLabel: { ...TypeScale.labelSmall, color: Colors.onSurfaceVariant, marginBottom: 2 },
  infoValue: { ...TypeScale.bodyMedium, color: Colors.onSurface },
  contactRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: Colors.outlineVariant },
  addBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: Colors.primaryContainer, borderRadius: 12, padding: 12, borderWidth: 1.5, borderColor: Colors.primary, borderStyle: 'dashed', marginBottom: 8 },
  addBtnText: { ...TypeScale.labelLarge, color: Colors.primary },
  medCard: { padding: 14 },
  medHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 8 },
  medColorDot: { width: 12, height: 12, borderRadius: 6 },
  medName: { ...TypeScale.titleSmall, color: Colors.onSurface },
  medDosage: { ...TypeScale.labelSmall, color: Colors.onSurfaceVariant },
  removeBtn: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  medFooter: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  medBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: Colors.primaryContainer, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3 },
  medBadgeText: { ...TypeScale.labelSmall, color: Colors.primary },
  noteCard: { padding: 14 },
  noteHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  noteName: { flex: 1, ...TypeScale.labelLarge, color: Colors.primary },
  noteTime: { ...TypeScale.labelSmall, color: Colors.onSurfaceVariant },
  noteContent: { ...TypeScale.bodySmall, color: Colors.onSurfaceVariant, lineHeight: 18 },
  emptyText: { ...TypeScale.bodySmall, color: Colors.onSurfaceVariant, textAlign: 'center', padding: 16 },
  doseCard: { padding: 14 },
  doseHeader: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  doseStatusDot: { width: 10, height: 10, borderRadius: 5, marginTop: 2 },
  doseMedName: { ...TypeScale.titleSmall, color: Colors.onSurface },
  doseTime: { ...TypeScale.labelSmall, color: Colors.onSurfaceVariant, marginTop: 2 },
  doseStatusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  doseStatusText: { ...TypeScale.labelSmall, fontWeight: '600' },
  doseActions: { flexDirection: 'row', gap: 10, marginTop: 12 },
  doseActionBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 9, borderRadius: 999 },
  doseActionText: { ...TypeScale.labelMedium, fontWeight: '600' },
  // Modals
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' },
  modalScrollContent: { justifyContent: 'flex-end', flexGrow: 1 },
  modalSheet: { backgroundColor: Colors.surfaceContainer, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 24, paddingBottom: 40, gap: 4 },
  modalTitleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  modalTitle: { ...TypeScale.titleLarge, color: Colors.onSurface },
  modalCloseBtn: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  modalBtns: { flexDirection: 'row', gap: 12, marginTop: 8 },
  fieldGroup: { marginBottom: 14 },
  fieldLabel: { ...TypeScale.labelMedium, color: Colors.onSurfaceVariant, marginBottom: 6 },
  fieldInput: { backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.outline, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10, ...TypeScale.bodyMedium, color: Colors.onSurface },
  textArea: { minHeight: 90, textAlignVertical: 'top', paddingTop: 10 },
  chipRow: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  chip: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 999, borderWidth: 1, borderColor: Colors.outline, backgroundColor: Colors.surface },
  chipActive: { backgroundColor: Colors.secondaryContainer, borderColor: Colors.primary },
  chipText: { ...TypeScale.labelMedium, color: Colors.onSurfaceVariant },
  chipTextActive: { color: Colors.onSecondaryContainer },
  colorRow: { flexDirection: 'row', gap: 10, flexWrap: 'wrap' },
  colorDot: { width: 30, height: 30, borderRadius: 15 },
  colorDotActive: { borderWidth: 3, borderColor: Colors.onSurface },
});

export default PatientDetailScreen;
