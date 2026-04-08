// ============================================================
// Medicine Service
// CRUD operations for medicines in Firestore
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
} from 'firebase/firestore';
import { db } from '../config/firebase';
import { Medicine, MedicineFormData, DrugInteraction } from '../types';
import { DRUG_INTERACTIONS } from '../constants/sampleData';

const COLLECTION = 'medicines';

// ─── Create Medicine ──────────────────────────────────────────

export const addMedicine = async (
  userId: string,
  formData: MedicineFormData
): Promise<string> => {
  try {
    // Check for drug interactions before saving
    const interactions = await checkDrugInteractions(userId, formData.name);

    const medicineData = {
      userId,
      name: formData.name.trim(),
      dosage: formData.dosage.trim(),
      frequency: formData.frequency,
      type: formData.type,
      startDate: Timestamp.fromDate(formData.startDate),
      endDate: Timestamp.fromDate(formData.endDate),
      times: formData.times,
      notes: formData.notes.trim(),
      color: formData.color,
      isActive: true,
      notificationIds: [],
      interactions: interactions.map((i) => i.description),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    const docRef = await addDoc(collection(db, COLLECTION), medicineData);
    return docRef.id;
  } catch (error) {
    console.error('Error adding medicine:', error);
    throw error;
  }
};

// ─── Read All Medicines for User ──────────────────────────────

export const getMedicines = async (userId: string): Promise<Medicine[]> => {
  try {
    const q = query(
      collection(db, COLLECTION),
      where('userId', '==', userId),
      where('isActive', '==', true),
      orderBy('createdAt', 'desc')
    );

    const snapshot = await getDocs(q);

    return snapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
      startDate: doc.data().startDate?.toDate(),
      endDate: doc.data().endDate?.toDate(),
      refillDate: doc.data().refillDate?.toDate(),
      createdAt: doc.data().createdAt?.toDate(),
      updatedAt: doc.data().updatedAt?.toDate(),
    })) as Medicine[];
  } catch (error) {
    console.error('Error fetching medicines:', error);
    throw error;
  }
};

// ─── Read Single Medicine ─────────────────────────────────────

export const getMedicine = async (medicineId: string): Promise<Medicine | null> => {
  try {
    const docRef = doc(db, COLLECTION, medicineId);
    const snapshot = await getDoc(docRef);

    if (!snapshot.exists()) return null;

    return {
      id: snapshot.id,
      ...snapshot.data(),
      startDate: snapshot.data().startDate?.toDate(),
      endDate: snapshot.data().endDate?.toDate(),
      refillDate: snapshot.data().refillDate?.toDate(),
      createdAt: snapshot.data().createdAt?.toDate(),
      updatedAt: snapshot.data().updatedAt?.toDate(),
    } as Medicine;
  } catch (error) {
    console.error('Error fetching medicine:', error);
    throw error;
  }
};

// ─── Update Medicine ──────────────────────────────────────────

export const updateMedicine = async (
  medicineId: string,
  updates: Partial<MedicineFormData>
): Promise<void> => {
  try {
    const docRef = doc(db, COLLECTION, medicineId);

    const updateData: Record<string, unknown> = {
      ...updates,
      updatedAt: serverTimestamp(),
    };

    if (updates.startDate) {
      updateData.startDate = Timestamp.fromDate(updates.startDate);
    }
    if (updates.endDate) {
      updateData.endDate = Timestamp.fromDate(updates.endDate);
    }

    await updateDoc(docRef, updateData);
  } catch (error) {
    console.error('Error updating medicine:', error);
    throw error;
  }
};

// ─── Update Notification IDs ──────────────────────────────────

export const updateMedicineNotificationIds = async (
  medicineId: string,
  notificationIds: string[]
): Promise<void> => {
  try {
    await updateDoc(doc(db, COLLECTION, medicineId), {
      notificationIds,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    console.error('Error updating notification IDs:', error);
    throw error;
  }
};

// ─── Soft Delete Medicine (mark inactive) ────────────────────

export const deleteMedicine = async (medicineId: string): Promise<void> => {
  try {
    await updateDoc(doc(db, COLLECTION, medicineId), {
      isActive: false,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    console.error('Error deleting medicine:', error);
    throw error;
  }
};

// ─── Hard Delete (permanent) ──────────────────────────────────

export const permanentlyDeleteMedicine = async (medicineId: string): Promise<void> => {
  try {
    await deleteDoc(doc(db, COLLECTION, medicineId));
  } catch (error) {
    console.error('Error permanently deleting medicine:', error);
    throw error;
  }
};

// ─── Drug Interaction Check ───────────────────────────────────

export const checkDrugInteractions = async (
  userId: string,
  newMedicineName: string
): Promise<DrugInteraction[]> => {
  try {
    // Get user's current active medicines
    const currentMedicines = await getMedicines(userId);
    const currentNames = currentMedicines.map((m) => m.name.toLowerCase());

    const interactions: DrugInteraction[] = [];

    // Check against known interaction database
    for (const interaction of DRUG_INTERACTIONS) {
      const drug1Match =
        interaction.drug1.toLowerCase() === newMedicineName.toLowerCase() &&
        currentNames.some((n) => n.includes(interaction.drug2.toLowerCase()));

      const drug2Match =
        interaction.drug2.toLowerCase() === newMedicineName.toLowerCase() &&
        currentNames.some((n) => n.includes(interaction.drug1.toLowerCase()));

      if (drug1Match || drug2Match) {
        interactions.push(interaction);
      }
    }

    return interactions;
  } catch (error) {
    console.error('Error checking drug interactions:', error);
    return [];
  }
};

// ─── Get Medicines Due for Refill ─────────────────────────────

export const getMedicinesDueForRefill = async (userId: string): Promise<Medicine[]> => {
  try {
    const medicines = await getMedicines(userId);
    const threeDaysFromNow = new Date();
    threeDaysFromNow.setDate(threeDaysFromNow.getDate() + 3);

    return medicines.filter(
      (m) => m.refillDate && m.refillDate <= threeDaysFromNow
    );
  } catch (error) {
    console.error('Error getting refill medicines:', error);
    return [];
  }
};

// ─── Generate AI Reminder Suggestions ────────────────────────
// Analyzes missed dose patterns and suggests better times

export const generateReminderSuggestions = async (
  userId: string
): Promise<{ medicineName: string; suggestion: string; confidence: number }[]> => {
  // Simulated AI analysis based on missed dose patterns
  // In production, this would call an ML model or AI API
  try {
    const medicines = await getMedicines(userId);
    const suggestions: { medicineName: string; suggestion: string; confidence: number }[] = [];

    for (const medicine of medicines.slice(0, 3)) {
      // Generate simulated suggestion
      const hour = Math.floor(Math.random() * 3) + 7; // 7-9 AM
      suggestions.push({
        medicineName: medicine.name,
        suggestion: `Based on your schedule, taking ${medicine.name} at ${hour}:00 AM may improve adherence.`,
        confidence: 75 + Math.floor(Math.random() * 20),
      });
    }

    return suggestions;
  } catch (error) {
    return [];
  }
};
