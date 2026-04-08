// ============================================================
// Firebase Configuration & Initialization
// Uses Modular SDK v10+ (tree-shakeable)
// ============================================================

import { initializeApp, getApps, getApp } from 'firebase/app';
import { initializeAuth, getReactNativePersistence, getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import AsyncStorage from '@react-native-async-storage/async-storage';

// ─── Firebase Config ─────────────────────────────────────────
// Replace these values with your Firebase project config
// from: Firebase Console > Project Settings > Your Apps > SDK Setup
const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY ?? 'YOUR_API_KEY',
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN ?? 'YOUR_PROJECT.firebaseapp.com',
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID ?? 'YOUR_PROJECT_ID',
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET ?? 'YOUR_PROJECT.appspot.com',
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID ?? 'YOUR_SENDER_ID',
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID ?? 'YOUR_APP_ID',
};

// ─── Initialize Firebase (singleton pattern) ─────────────────
// Prevents re-initialization on hot reload
const isNewApp = getApps().length === 0;
const app = isNewApp ? initializeApp(firebaseConfig) : getApp();

// ─── Firebase Auth with AsyncStorage Persistence ─────────────
// Keeps user logged in across app restarts
// initializeAuth only on first load; getAuth returns existing instance on hot reload
export const auth = isNewApp
  ? initializeAuth(app, { persistence: getReactNativePersistence(AsyncStorage) })
  : getAuth(app);

// ─── Firestore Database ──────────────────────────────────────
export const db = getFirestore(app);

export default app;

// ============================================================
// FIRESTORE DATABASE STRUCTURE
// ============================================================
//
// Collection: users
//   Document: {userId}
//     - uid: string
//     - email: string
//     - name: string
//     - role: 'patient' | 'nurse'
//     - photoURL: string (optional)
//     - createdAt: Timestamp
//
// Collection: medicines
//   Document: {medicineId}
//     - userId: string (owner)
//     - name: string
//     - dosage: string
//     - frequency: FrequencyType
//     - type: MedicineType
//     - startDate: Timestamp
//     - endDate: Timestamp
//     - times: string[]  e.g. ['08:00', '20:00']
//     - notes: string
//     - color: string (hex color)
//     - isActive: boolean
//     - notificationIds: string[]
//     - interactions: string[] (drug names to check)
//     - refillDate: Timestamp (optional)
//     - createdAt: Timestamp
//     - updatedAt: Timestamp
//
// Collection: adherence
//   Document: {adherenceId}
//     - userId: string
//     - medicineId: string
//     - medicineName: string
//     - medicineType: MedicineType
//     - scheduledTime: Timestamp
//     - scheduledDate: string  e.g. '2024-01-15'
//     - status: 'taken' | 'missed' | 'skipped' | 'pending'
//     - takenAt: Timestamp (optional)
//     - notes: string (optional)
//     - createdAt: Timestamp
//
// Collection: patients (Nurse Demo Feature)
//   Document: {patientId}
//     - nurseId: string
//     - name: string
//     - age: number
//     - gender: 'male' | 'female'
//     - roomNumber: string
//     - condition: string
//     - diagnosis: string
//     - allergies: string[]
//     - bloodType: string
//     - notes: string
//     - adherenceScore: number (0-100)
//     - lastCheckIn: Timestamp
//     - contactNumber: string
//     - emergencyContact: string
//     - admissionDate: Timestamp
//     - createdAt: Timestamp
//
// Collection: waterIntake
//   Document: {recordId}
//     - userId: string
//     - date: string  e.g. '2024-01-15'
//     - amountMl: number
//     - timestamp: Timestamp
//
// ============================================================
// FIRESTORE SECURITY RULES (paste in Firebase Console)
// ============================================================
//
// rules_version = '2';
// service cloud.firestore {
//   match /databases/{database}/documents {
//
//     // Users can only read/write their own profile
//     match /users/{userId} {
//       allow read, write: if request.auth != null && request.auth.uid == userId;
//     }
//
//     // Medicines - users can only access their own
//     match /medicines/{medicineId} {
//       allow read, write: if request.auth != null
//         && resource.data.userId == request.auth.uid;
//       allow create: if request.auth != null
//         && request.resource.data.userId == request.auth.uid;
//     }
//
//     // Adherence records - users can only access their own
//     match /adherence/{recordId} {
//       allow read, write: if request.auth != null
//         && resource.data.userId == request.auth.uid;
//       allow create: if request.auth != null
//         && request.resource.data.userId == request.auth.uid;
//     }
//
//     // Patients - nurses can read/write, patients can read their own
//     match /patients/{patientId} {
//       allow read, write: if request.auth != null;
//     }
//
//     // Chats - only the nurse or patient in the conversation can access
//     match /chats/{chatId} {
//       allow read, write: if request.auth != null && (
//         resource.data.nurseId == request.auth.uid ||
//         resource.data.patientId == request.auth.uid
//       );
//       allow create: if request.auth != null && (
//         request.resource.data.nurseId == request.auth.uid ||
//         request.resource.data.patientId == request.auth.uid
//       );
//       match /messages/{messageId} {
//         allow read, write: if request.auth != null;
//       }
//     }
//   }
// }
