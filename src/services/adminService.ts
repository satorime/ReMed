// ============================================================
// Admin Service
// Nurse application approval + patient assignment to nurses
// ============================================================

import {
  collection,
  query,
  where,
  getDocs,
  getDoc,
  doc,
  updateDoc,
  setDoc,
  serverTimestamp,
} from 'firebase/firestore';
import { db } from '../config/firebase';
import { User, NurseStatus, Patient } from '../types';

const USERS_COL = 'users';
const PATIENTS_COL = 'patients';

// ─── Helpers ──────────────────────────────────────────────────

const toUser = (id: string, data: any): User => ({
  uid: id,
  email: data.email ?? '',
  name: data.name ?? '',
  role: data.role,
  createdAt: data.createdAt?.toDate() ?? new Date(),
  // Default to 'pending' so old nurse accounts (registered before admin system)
  // are still visible and can be reviewed/approved.
  nurseStatus: data.nurseStatus ?? (data.role === 'nurse' ? 'pending' : undefined),
  nurseCredential: data.nurseCredential,
  institution: data.institution,
  rejectionReason: data.rejectionReason,
});

// ─── Nurse Applications ───────────────────────────────────────

/** All nurses grouped by status, newest first */
export const getNurseApplications = async (): Promise<User[]> => {
  // Simple where-only query — no composite index needed.
  // Sorting is done client-side so old Firestore indexes don't block the fetch.
  const q = query(collection(db, USERS_COL), where('role', '==', 'nurse'));
  const snap = await getDocs(q);
  const nurses = snap.docs.map((d) => toUser(d.id, d.data()));
  // Newest first
  return nurses.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
};

export const approveNurse = async (nurseUid: string): Promise<void> => {
  await updateDoc(doc(db, USERS_COL, nurseUid), {
    nurseStatus: 'approved' as NurseStatus,
    rejectionReason: null,
    updatedAt: serverTimestamp(),
  });
};

export const rejectNurse = async (nurseUid: string, reason: string): Promise<void> => {
  await updateDoc(doc(db, USERS_COL, nurseUid), {
    nurseStatus: 'rejected' as NurseStatus,
    rejectionReason: reason.trim(),
    updatedAt: serverTimestamp(),
  });
};

// ─── Patient Users ────────────────────────────────────────────

/** All registered users with role='patient' */
export const getPatientUsers = async (): Promise<User[]> => {
  const q = query(collection(db, USERS_COL), where('role', '==', 'patient'));
  const snap = await getDocs(q);
  const patients = snap.docs.map((d) => toUser(d.id, d.data()));
  return patients.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
};

/** Current nurse assignment for a patient user (null = unassigned) */
export const getPatientAssignment = async (
  patientUid: string
): Promise<{ nurseId: string | null; nurseName: string | null }> => {
  const snap = await getDoc(doc(db, USERS_COL, patientUid));
  if (!snap.exists()) return { nurseId: null, nurseName: null };
  const data = snap.data();
  return {
    nurseId: data.assignedNurseId ?? null,
    nurseName: data.assignedNurseName ?? null,
  };
};

// ─── Patient Assignment ───────────────────────────────────────

/**
 * Assigns a patient (registered user) to a nurse.
 * Creates / updates a record in the `patients` collection so the
 * nurse's PatientList screen can see them.
 */
export const assignPatientToNurse = async (
  patientUser: User,
  nurse: User
): Promise<void> => {
  // 1. Mark the assignment on the patient's user doc
  await updateDoc(doc(db, USERS_COL, patientUser.uid), {
    assignedNurseId: nurse.uid,
    assignedNurseName: nurse.name,
    updatedAt: serverTimestamp(),
  });

  // 2. Upsert a patient-monitoring record so the nurse can see them
  const patientRef = doc(db, PATIENTS_COL, `${nurse.uid}_${patientUser.uid}`);
  const existing = await getDoc(patientRef);
  if (!existing.exists()) {
    const patientDoc: Omit<Patient, 'id' | 'medicines'> & { createdAt: any } = {
      nurseId: nurse.uid,
      name: patientUser.name,
      age: 0,
      gender: 'male',
      roomNumber: 'TBD',
      condition: 'To be filled by nurse',
      diagnosis: '',
      allergies: [],
      bloodType: '',
      notes: '',
      adherenceScore: 0,
      lastCheckIn: new Date(),
      contactNumber: '',
      emergencyContact: '',
      admissionDate: new Date(),
      createdAt: serverTimestamp(),
      // link back to the real user account
      patientUserId: patientUser.uid,
    } as any;
    await setDoc(patientRef, patientDoc);
  } else {
    await updateDoc(patientRef, {
      nurseId: nurse.uid,
      updatedAt: serverTimestamp(),
    });
  }
};

/** Removes a patient from a nurse. */
export const unassignPatient = async (
  patientUid: string,
  nurseId: string
): Promise<void> => {
  await updateDoc(doc(db, USERS_COL, patientUid), {
    assignedNurseId: null,
    assignedNurseName: null,
    updatedAt: serverTimestamp(),
  });
  // Remove the monitoring record
  const patientRef = doc(db, PATIENTS_COL, `${nurseId}_${patientUid}`);
  const existing = await getDoc(patientRef);
  if (existing.exists()) {
    await updateDoc(patientRef, { nurseId: '', updatedAt: serverTimestamp() });
  }
};

// ─── Admin Overview Stats ─────────────────────────────────────

export interface AdminStats {
  totalNurses: number;
  pendingNurses: number;
  approvedNurses: number;
  rejectedNurses: number;
  totalPatients: number;
  assignedPatients: number;
}

export const getAdminStats = async (): Promise<AdminStats> => {
  const [nursesSnap, patientsSnap] = await Promise.all([
    getDocs(query(collection(db, USERS_COL), where('role', '==', 'nurse'))),
    getDocs(query(collection(db, USERS_COL), where('role', '==', 'patient'))),
  ]);

  const nurses = nursesSnap.docs.map((d) => d.data());
  const patients = patientsSnap.docs.map((d) => d.data());

  return {
    totalNurses: nurses.length,
    pendingNurses: nurses.filter((n) => n.nurseStatus === 'pending').length,
    approvedNurses: nurses.filter((n) => n.nurseStatus === 'approved').length,
    rejectedNurses: nurses.filter((n) => n.nurseStatus === 'rejected').length,
    totalPatients: patients.length,
    assignedPatients: patients.filter((p) => !!p.assignedNurseId).length,
  };
};
