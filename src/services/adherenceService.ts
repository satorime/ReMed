// ============================================================
// Adherence Service
// Manages medication adherence records in Firestore
// ============================================================

import {
  collection,
  doc,
  addDoc,
  updateDoc,
  getDocs,
  query,
  where,
  orderBy,
  serverTimestamp,
  Timestamp,
  writeBatch,
  limit as firestoreLimit,
} from 'firebase/firestore';
import { db } from '../config/firebase';
import { AdherenceRecord, AdherenceStatus, Medicine } from '../types';
import { format, parseISO, eachDayOfInterval, isAfter, isBefore, isEqual } from 'date-fns';

const COLLECTION = 'adherence';

// ─── Create Adherence Record ──────────────────────────────────

export const createAdherenceRecord = async (
  userId: string,
  medicine: Medicine,
  scheduledTime: Date,
  scheduledDate: string
): Promise<string> => {
  try {
    const record = {
      userId,
      medicineId: medicine.id,
      medicineName: medicine.name,
      medicineType: medicine.type,
      scheduledTime: Timestamp.fromDate(scheduledTime),
      scheduledDate,
      status: 'pending' as AdherenceStatus,
      takenAt: null,
      notes: '',
      createdAt: serverTimestamp(),
    };

    const docRef = await addDoc(collection(db, COLLECTION), record);
    return docRef.id;
  } catch (error) {
    console.error('Error creating adherence record:', error);
    throw error;
  }
};

// ─── Bulk Create Records for a Medicine ──────────────────────
// Called when a medicine is added; creates records for all scheduled doses

export const createAdherenceRecordsForMedicine = async (
  userId: string,
  medicine: Medicine
): Promise<void> => {
  try {
    const batch = writeBatch(db);
    const today = new Date();
    const startDate = isAfter(medicine.startDate, today) ? medicine.startDate : today;
    const endDate = medicine.endDate;

    // Only create records for the next 7 days to avoid excessive records
    const sevenDaysFromNow = new Date();
    sevenDaysFromNow.setDate(sevenDaysFromNow.getDate() + 7);
    const rangeEnd = isBefore(endDate, sevenDaysFromNow) ? endDate : sevenDaysFromNow;

    const days = eachDayOfInterval({ start: startDate, end: rangeEnd });

    for (const day of days) {
      const dateStr = format(day, 'yyyy-MM-dd');

      for (const timeStr of medicine.times) {
        const [hours, minutes] = timeStr.split(':').map(Number);
        const scheduledTime = new Date(day);
        scheduledTime.setHours(hours, minutes, 0, 0);

        // Skip past scheduled times
        if (isBefore(scheduledTime, new Date())) continue;

        const newDocRef = doc(collection(db, COLLECTION));
        batch.set(newDocRef, {
          userId,
          medicineId: medicine.id,
          medicineName: medicine.name,
          medicineType: medicine.type,
          scheduledTime: Timestamp.fromDate(scheduledTime),
          scheduledDate: dateStr,
          status: 'pending',
          takenAt: null,
          notes: '',
          createdAt: serverTimestamp(),
        });
      }
    }

    await batch.commit();
  } catch (error) {
    console.error('Error creating adherence records:', error);
    throw error;
  }
};

// ─── Mark Medicine as Taken ───────────────────────────────────

export const markAsTaken = async (
  recordId: string,
  notes?: string
): Promise<void> => {
  try {
    await updateDoc(doc(db, COLLECTION, recordId), {
      status: 'taken',
      takenAt: serverTimestamp(),
      notes: notes ?? '',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    console.error('Error marking as taken:', error);
    throw error;
  }
};

// ─── Mark Medicine as Skipped ─────────────────────────────────

export const markAsSkipped = async (
  recordId: string,
  reason?: string
): Promise<void> => {
  try {
    await updateDoc(doc(db, COLLECTION, recordId), {
      status: 'skipped',
      notes: reason ?? 'User skipped',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    console.error('Error marking as skipped:', error);
    throw error;
  }
};

// ─── Delete Pending Records for a Deleted Medicine ───────────
// Called when a medicine is removed so it no longer shows on the dashboard

export const deletePendingAdherenceForMedicine = async (
  userId: string,
  medicineId: string
): Promise<void> => {
  try {
    const q = query(
      collection(db, COLLECTION),
      where('userId', '==', userId),
      where('medicineId', '==', medicineId),
      where('status', '==', 'pending')
    );

    const snapshot = await getDocs(q);
    if (snapshot.empty) return;

    const batch = writeBatch(db);
    snapshot.docs.forEach((document) => batch.delete(document.ref));
    await batch.commit();
  } catch (error) {
    console.error('Error deleting pending adherence records:', error);
    throw error;
  }
};

// ─── Delete All Upcoming Records for a Deleted Medicine ──────
// Removes pending (future) + ALL of today's records so the deleted
// medicine doesn't linger in Today's Medicines even after being
// flipped to 'missed' by the overdue checker.

export const deleteAdherenceForDeletedMedicine = async (
  userId: string,
  medicineId: string
): Promise<void> => {
  try {
    const today = format(new Date(), 'yyyy-MM-dd');

    // Fetch all records for this medicine (no status filter)
    const q = query(
      collection(db, COLLECTION),
      where('userId', '==', userId),
      where('medicineId', '==', medicineId)
    );

    const snapshot = await getDocs(q);
    if (snapshot.empty) return;

    const batch = writeBatch(db);
    snapshot.docs.forEach((d) => {
      const scheduledDate: string = d.data().scheduledDate ?? '';
      const status: string = d.data().status ?? '';
      // Delete: today's records (any status) + future pending records
      if (scheduledDate >= today && (scheduledDate === today || status === 'pending')) {
        batch.delete(d.ref);
      }
    });
    await batch.commit();
  } catch (error) {
    console.error('Error deleting adherence for deleted medicine:', error);
    throw error;
  }
};

// ─── Mark Overdue Records as Missed ──────────────────────────

export const markOverdueAsMissed = async (userId: string): Promise<void> => {
  try {
    const now = new Date();
    const thirtyMinutesAgo = new Date(now.getTime() - 30 * 60 * 1000);

    const q = query(
      collection(db, COLLECTION),
      where('userId', '==', userId),
      where('status', '==', 'pending')
    );

    const snapshot = await getDocs(q);
    const batch = writeBatch(db);

    snapshot.docs.forEach((document) => {
      const scheduledTime = document.data().scheduledTime?.toDate();
      if (scheduledTime && isBefore(scheduledTime, thirtyMinutesAgo)) {
        batch.update(document.ref, {
          status: 'missed',
          updatedAt: serverTimestamp(),
        });
      }
    });

    await batch.commit();
  } catch (error) {
    console.error('Error marking overdue as missed:', error);
    throw error;
  }
};

// ─── Get Today's Adherence Records ───────────────────────────

export const getTodayAdherence = async (userId: string): Promise<AdherenceRecord[]> => {
  try {
    const today = format(new Date(), 'yyyy-MM-dd');
    const q = query(
      collection(db, COLLECTION),
      where('userId', '==', userId),
      where('scheduledDate', '==', today),
      orderBy('scheduledTime', 'asc')
    );

    const snapshot = await getDocs(q);
    return snapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
      scheduledTime: doc.data().scheduledTime?.toDate(),
      takenAt: doc.data().takenAt?.toDate(),
      createdAt: doc.data().createdAt?.toDate(),
    })) as AdherenceRecord[];
  } catch (error) {
    console.error('Error getting today adherence:', error);
    throw error;
  }
};

// ─── Get Adherence History (date range) ──────────────────────

export const getAdherenceHistory = async (
  userId: string,
  startDate: string,
  endDate: string
): Promise<AdherenceRecord[]> => {
  try {
    const q = query(
      collection(db, COLLECTION),
      where('userId', '==', userId),
      where('scheduledDate', '>=', startDate),
      where('scheduledDate', '<=', endDate),
      orderBy('scheduledDate', 'desc'),
      orderBy('scheduledTime', 'asc')
    );

    const snapshot = await getDocs(q);
    return snapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
      scheduledTime: doc.data().scheduledTime?.toDate(),
      takenAt: doc.data().takenAt?.toDate(),
      createdAt: doc.data().createdAt?.toDate(),
    })) as AdherenceRecord[];
  } catch (error) {
    console.error('Error getting adherence history:', error);
    throw error;
  }
};

// ─── Get Records for Specific Medicine ───────────────────────

export const getMedicineAdherence = async (
  userId: string,
  medicineId: string,
  limit = 30
): Promise<AdherenceRecord[]> => {
  try {
    const q = query(
      collection(db, COLLECTION),
      where('userId', '==', userId),
      where('medicineId', '==', medicineId),
      orderBy('scheduledTime', 'desc'),
      firestoreLimit(limit)
    );

    const snapshot = await getDocs(q);
    return snapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
      scheduledTime: doc.data().scheduledTime?.toDate(),
      takenAt: doc.data().takenAt?.toDate(),
      createdAt: doc.data().createdAt?.toDate(),
    })) as AdherenceRecord[];
  } catch (error) {
    console.error('Error getting medicine adherence:', error);
    throw error;
  }
};

// ─── Generate Export Data (CSV format) ───────────────────────

export const generateExportData = async (
  userId: string,
  patientName: string,
  startDate: string,
  endDate: string
): Promise<string> => {
  try {
    const records = await getAdherenceHistory(userId, startDate, endDate);

    const header = 'Date,Medicine,Dosage Type,Scheduled Time,Status,Taken At,Notes\n';
    const rows = records.map((r) => {
      const takenAt = r.takenAt ? format(r.takenAt, 'HH:mm') : 'N/A';
      const scheduledTime = r.scheduledTime ? format(r.scheduledTime, 'HH:mm') : 'N/A';
      return `${r.scheduledDate},${r.medicineName},${r.medicineType},${scheduledTime},${r.status},${takenAt},"${r.notes ?? ''}"`;
    });

    const reportTitle = `MediCare Reminder - Adherence Report\nPatient: ${patientName}\nPeriod: ${startDate} to ${endDate}\nGenerated: ${format(new Date(), 'yyyy-MM-dd HH:mm')}\n\n`;

    return reportTitle + header + rows.join('\n');
  } catch (error) {
    console.error('Error generating export data:', error);
    throw error;
  }
};
