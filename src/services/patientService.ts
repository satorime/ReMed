// ============================================================
// Patient Service (Nurse Demo Feature)
// Manages simulated patient data for nursing demonstration
// ============================================================

import {
  collection,
  doc,
  addDoc,
  updateDoc,
  deleteDoc,
  getDocs,
  getDoc,
  query,
  where,
  orderBy,
  serverTimestamp,
  Timestamp,
  setDoc,
} from 'firebase/firestore';
import { db } from '../config/firebase';
import { Patient, PatientNote, Medicine } from '../types';
import { deleteAdherenceForDeletedMedicine } from './adherenceService';
import { SAMPLE_PATIENTS, SAMPLE_MEDICINES_DEMO } from '../constants/sampleData';
import { Colors } from '../constants/colors';

const COLLECTION = 'patients';

// ─── Seed Demo Patient Data ───────────────────────────────────
// Called when a nurse account first opens the patients tab

export const seedDemoPatients = async (nurseId: string): Promise<void> => {
  try {
    const existingQ = query(collection(db, COLLECTION), where('nurseId', '==', nurseId));
    const existing = await getDocs(existingQ);

    if (!existing.empty) return; // Already seeded

    for (const patient of SAMPLE_PATIENTS) {
      // Assign 2-3 random medicines to each patient
      const patientMedicines = SAMPLE_MEDICINES_DEMO
        .sort(() => Math.random() - 0.5)
        .slice(0, Math.floor(Math.random() * 2) + 2)
        .map((m, index) => ({
          ...m,
          id: `med_${patient.id}_${index}`,
          userId: nurseId,
          startDate: Timestamp.fromDate(patient.admissionDate),
          endDate: Timestamp.fromDate(
            new Date(patient.admissionDate.getTime() + 30 * 24 * 60 * 60 * 1000)
          ),
          times: ['08:00', '20:00'],
          notes: '',
          color: Colors.medicineColors[index % Colors.medicineColors.length],
          isActive: true,
          notificationIds: [],
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        }));

      const adherenceScore = 60 + Math.floor(Math.random() * 40); // 60-100%

      await setDoc(doc(db, COLLECTION, patient.id), {
        ...patient,
        nurseId,
        medicines: patientMedicines,
        adherenceScore,
        admissionDate: Timestamp.fromDate(patient.admissionDate),
        lastCheckIn: Timestamp.fromDate(patient.lastCheckIn),
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    console.error('Error seeding demo patients:', error);
    throw error;
  }
};

// ─── Get All Patients for Nurse ───────────────────────────────

export const getPatients = async (nurseId: string): Promise<Patient[]> => {
  try {
    const q = query(
      collection(db, COLLECTION),
      where('nurseId', '==', nurseId),
      orderBy('createdAt', 'asc')
    );

    const snapshot = await getDocs(q);

    return snapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
      admissionDate: doc.data().admissionDate?.toDate(),
      lastCheckIn: doc.data().lastCheckIn?.toDate(),
      createdAt: doc.data().createdAt?.toDate(),
      medicines: (doc.data().medicines ?? []).map((m: Record<string, unknown>) => ({
        ...m,
        startDate: (m.startDate as Timestamp)?.toDate?.() ?? new Date(),
        endDate: (m.endDate as Timestamp)?.toDate?.() ?? new Date(),
      })),
    })) as Patient[];
  } catch (error) {
    console.error('Error fetching patients:', error);
    throw error;
  }
};

// ─── Get Single Patient ───────────────────────────────────────

export const getPatient = async (patientId: string): Promise<Patient | null> => {
  try {
    const docRef = doc(db, COLLECTION, patientId);
    const snapshot = await getDoc(docRef);

    if (!snapshot.exists()) return null;

    const data = snapshot.data();
    return {
      id: snapshot.id,
      ...data,
      admissionDate: data.admissionDate?.toDate(),
      lastCheckIn: data.lastCheckIn?.toDate(),
      createdAt: data.createdAt?.toDate(),
      medicines: (data.medicines ?? []).map((m: Record<string, unknown>) => ({
        ...m,
        startDate: (m.startDate as Timestamp)?.toDate?.() ?? new Date(),
        endDate: (m.endDate as Timestamp)?.toDate?.() ?? new Date(),
      })),
    } as Patient;
  } catch (error) {
    console.error('Error fetching patient:', error);
    throw error;
  }
};

// ─── Update Patient Info (clinical / contact) ────────────────

export const updatePatientInfo = async (
  patientId: string,
  fields: Partial<{
    condition: string;
    diagnosis: string;
    bloodType: string;
    allergies: string[];
    roomNumber: string;
    age: number;
    gender: 'male' | 'female';
    notes: string;
    contactNumber: string;
    emergencyContact: string;
  }>
): Promise<void> => {
  await updateDoc(doc(db, COLLECTION, patientId), {
    ...fields,
    updatedAt: serverTimestamp(),
  });
};

// ─── Add Medicine to Patient ─────────────────────────────────
// Writes to both the patient doc array AND the medicines collection
// so the patient's MedicineListScreen picks it up automatically.

export const addMedicineToPatient = async (
  patientDocId: string,
  patient: Patient,
  medicine: Omit<Patient['medicines'][number], 'id' | 'userId' | 'notificationIds' | 'createdAt' | 'updatedAt'>,
  nurseId?: string
): Promise<void> => {
  const now = new Date();
  const startDate = medicine.startDate as unknown as Date;
  const endDate   = medicine.endDate   as unknown as Date;

  // 1. Write to the `medicines` collection with the patient's Firebase UID
  //    so MedicineListScreen (userId query) surfaces it on the patient's side.
  const patientUserId: string | undefined = (patient as any).patientUserId;
  let firestoreMedicineId: string | undefined;
  if (patientUserId) {
    const medRef = await addDoc(collection(db, 'medicines'), {
      userId: patientUserId,
      name: medicine.name,
      dosage: medicine.dosage,
      type: medicine.type,
      frequency: medicine.frequency,
      times: medicine.times ?? [],
      notes: medicine.notes ?? '',
      color: medicine.color,
      isActive: true,
      notificationIds: [],
      interactions: medicine.interactions ?? [],
      addedByNurse: true,
      nurseId: nurseId ?? null,
      startDate: Timestamp.fromDate(startDate),
      endDate: Timestamp.fromDate(endDate),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    firestoreMedicineId = medRef.id;
  }

  // 2. Also embed in the patient doc array (keeps PatientDetailScreen in sync)
  const newMed = {
    ...medicine,
    id: firestoreMedicineId ?? `med_${patientDocId}_${Date.now()}`,
    userId: patientUserId ?? patientDocId,
    notificationIds: [],
    isActive: true,
    addedByNurse: true,
    nurseId: nurseId ?? null,
    createdAt: Timestamp.fromDate(now),
    updatedAt: Timestamp.fromDate(now),
    startDate: Timestamp.fromDate(startDate),
    endDate: Timestamp.fromDate(endDate),
  };
  const updatedMeds = [
    ...(patient.medicines ?? []).map((m) => ({
      ...m,
      startDate: Timestamp.fromDate(m.startDate),
      endDate: Timestamp.fromDate(m.endDate),
    })),
    newMed,
  ];
  await updateDoc(doc(db, COLLECTION, patientDocId), {
    medicines: updatedMeds,
    updatedAt: serverTimestamp(),
  });
};

// ─── Remove Medicine from Patient ────────────────────────────
// Deletes from both the patient doc array AND the medicines collection.

export const removeMedicineFromPatient = async (
  patientDocId: string,
  patient: Patient,
  medicineId: string
): Promise<void> => {
  // 1. Delete from medicines collection (the id may be the Firestore doc ID)
  const patientUserId: string | undefined = (patient as any).patientUserId;
  try {
    await deleteDoc(doc(db, 'medicines', medicineId));
  } catch {
    // If not found in medicines collection (e.g. demo patient), silently continue
  }

  // 2. Delete today's + future adherence records so the medicine disappears
  //    from Today's Medicines immediately (covers pending AND missed status).
  if (patientUserId) {
    try {
      await deleteAdherenceForDeletedMedicine(patientUserId, medicineId);
    } catch {
      // Non-fatal — adherence records may not exist yet
    }
  }

  // 3. Remove from patient doc embedded array
  const updatedMeds = (patient.medicines ?? [])
    .filter((m) => m.id !== medicineId)
    .map((m) => ({
      ...m,
      startDate: Timestamp.fromDate(m.startDate),
      endDate: Timestamp.fromDate(m.endDate),
    }));
  await updateDoc(doc(db, COLLECTION, patientDocId), {
    medicines: updatedMeds,
    updatedAt: serverTimestamp(),
  });
};

// ─── Get Patient Medicines from medicines collection ──────────
// Returns medicines visible on the patient's own side.

export const getPatientMedicines = async (patientUserId: string): Promise<Medicine[]> => {
  if (!patientUserId) return [];
  const q = query(
    collection(db, 'medicines'),
    where('userId', '==', patientUserId)
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({
    id: d.id,
    ...d.data(),
    startDate: d.data().startDate?.toDate() ?? new Date(),
    endDate: d.data().endDate?.toDate() ?? new Date(),
    createdAt: d.data().createdAt?.toDate() ?? new Date(),
    updatedAt: d.data().updatedAt?.toDate() ?? new Date(),
  })) as Medicine[];
};

// ─── Update Patient Adherence Score ──────────────────────────

export const updatePatientAdherence = async (
  patientId: string,
  adherenceScore: number
): Promise<void> => {
  try {
    await updateDoc(doc(db, COLLECTION, patientId), {
      adherenceScore,
      lastCheckIn: serverTimestamp(),
    });
  } catch (error) {
    console.error('Error updating patient adherence:', error);
    throw error;
  }
};

// ─── Add Patient Note ─────────────────────────────────────────

export const addPatientNote = async (
  patientId: string,
  nurseId: string,
  nurseName: string,
  content: string
): Promise<void> => {
  try {
    await addDoc(collection(db, `patients/${patientId}/notes`), {
      patientId,
      nurseId,
      nurseName,
      content: content.trim(),
      timestamp: serverTimestamp(),
    });
  } catch (error) {
    console.error('Error adding patient note:', error);
    throw error;
  }
};

// ─── Get Patient Notes ────────────────────────────────────────

export const getPatientNotes = async (patientId: string): Promise<PatientNote[]> => {
  try {
    const q = query(
      collection(db, `patients/${patientId}/notes`),
      orderBy('timestamp', 'desc')
    );

    const snapshot = await getDocs(q);
    return snapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
      timestamp: doc.data().timestamp?.toDate(),
    })) as PatientNote[];
  } catch (error) {
    console.error('Error getting patient notes:', error);
    throw error;
  }
};

// ─── Generate Patient Report (CSV) ───────────────────────────

export const generatePatientReport = (patient: Patient): string => {
  const header = `MediCare Reminder - Patient Medication Report\n`;
  const info = [
    `Patient: ${patient.name}`,
    `Age: ${patient.age} years old`,
    `Room: ${patient.roomNumber}`,
    `Diagnosis: ${patient.diagnosis}`,
    `Allergies: ${patient.allergies.join(', ') || 'None'}`,
    `Blood Type: ${patient.bloodType}`,
    `Adherence Score: ${patient.adherenceScore}%`,
    `Admission Date: ${patient.admissionDate.toLocaleDateString()}`,
    `Report Generated: ${new Date().toLocaleDateString()}`,
    '',
    'CURRENT MEDICATIONS:',
  ].join('\n');

  const medicines = patient.medicines
    .map(
      (m, i) =>
        `${i + 1}. ${m.name} ${m.dosage} - ${m.frequency.replace(/_/g, ' ')} (${m.type})`
    )
    .join('\n');

  return `${header}${info}\n${medicines}`;
};
