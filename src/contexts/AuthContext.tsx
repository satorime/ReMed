// ============================================================
// Authentication Context
// Manages user session state across the entire app
// ============================================================

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
  updateProfile,
  User as FirebaseUser,
} from 'firebase/auth';
import { doc, setDoc, getDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db } from '../config/firebase';
import { User, UserRole, NurseStatus } from '../types';

// ─── Context Interface ───────────────────────────────────────

interface AuthContextType {
  user: User | null;
  firebaseUser: FirebaseUser | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (
    email: string,
    password: string,
    name: string,
    role: UserRole,
    nurseCredential?: string,
    institution?: string
  ) => Promise<void>;
  logout: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  refreshUser: () => Promise<void>;
}

// ─── Create Context ──────────────────────────────────────────

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// ─── Provider Component ───────────────────────────────────────

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  // Tracks when register() is mid-flight so onAuthStateChanged doesn't race it
  const isRegistering = React.useRef(false);

  // ─── Fetch User Profile from Firestore ────────────────────

  const fetchUserProfile = async (firebaseUid: string): Promise<User | null> => {
    try {
      const userDoc = await getDoc(doc(db, 'users', firebaseUid));
      if (userDoc.exists()) {
        const data = userDoc.data();
        return {
          uid: firebaseUid,
          email: data.email,
          name: data.name,
          role: data.role as UserRole,
          photoURL: data.photoURL,
          createdAt: data.createdAt?.toDate() ?? new Date(),
          nurseStatus: data.nurseStatus as NurseStatus | undefined,
          nurseCredential: data.nurseCredential,
          institution: data.institution,
          rejectionReason: data.rejectionReason,
          assignedNurseId: data.assignedNurseId,
          assignedNurseName: data.assignedNurseName,
        };
      }
      return null;
    } catch (error) {
      console.error('Error fetching user profile:', error);
      return null;
    }
  };

  // ─── Auth State Observer ──────────────────────────────────

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setFirebaseUser(firebaseUser);

      if (firebaseUser) {
        // Skip fetching profile during register() — it sets user itself after writing the doc
        if (!isRegistering.current) {
          const userProfile = await fetchUserProfile(firebaseUser.uid);
          setUser(userProfile);
        }
      } else {
        setUser(null);
      }

      setIsLoading(false);
    });

    // Cleanup subscription on unmount
    return unsubscribe;
  }, []);

  // ─── Login ────────────────────────────────────────────────

  const login = async (email: string, password: string): Promise<void> => {
    setIsLoading(true);
    try {
      const credential = await signInWithEmailAndPassword(auth, email.trim(), password);
      const userProfile = await fetchUserProfile(credential.user.uid);
      setUser(userProfile);
    } finally {
      setIsLoading(false);
    }
  };

  // ─── Register ─────────────────────────────────────────────

  const register = async (
    email: string,
    password: string,
    name: string,
    role: UserRole,
    nurseCredential?: string,
    institution?: string
  ): Promise<void> => {
    isRegistering.current = true;
    setIsLoading(true);
    try {
      const credential = await createUserWithEmailAndPassword(auth, email.trim(), password);
      await updateProfile(credential.user, { displayName: name });

      const nurseStatus: NurseStatus | undefined = role === 'nurse' ? 'pending' : undefined;

      const userDoc: Record<string, any> = {
        email: email.trim().toLowerCase(),
        name: name.trim(),
        role,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (nurseStatus) userDoc.nurseStatus = nurseStatus;
      if (nurseCredential) userDoc.nurseCredential = nurseCredential.trim();
      if (institution) userDoc.institution = institution.trim();

      await setDoc(doc(db, 'users', credential.user.uid), userDoc);

      setUser({
        uid: credential.user.uid,
        email: email.trim().toLowerCase(),
        name: name.trim(),
        role,
        createdAt: new Date(),
        nurseStatus,
        nurseCredential,
        institution,
        assignedNurseId: undefined,
        assignedNurseName: undefined,
      });
    } finally {
      isRegistering.current = false;
      setIsLoading(false);
    }
  };

  // ─── Logout ───────────────────────────────────────────────

  const logout = async (): Promise<void> => {
    try {
      await signOut(auth);
      setUser(null);
      setFirebaseUser(null);
    } catch (error) {
      console.error('Error signing out:', error);
      throw error;
    }
  };

  // ─── Reset Password ───────────────────────────────────────

  const resetPassword = async (email: string): Promise<void> => {
    await sendPasswordResetEmail(auth, email.trim());
  };

  // ─── Refresh User Profile ─────────────────────────────────

  const refreshUser = useCallback(async (): Promise<void> => {
    if (firebaseUser) {
      const userProfile = await fetchUserProfile(firebaseUser.uid);
      setUser(userProfile);
    }
  }, [firebaseUser]);

  const value: AuthContextType = {
    user,
    firebaseUser,
    isLoading,
    isAuthenticated: !!user,
    login,
    register,
    logout,
    resetPassword,
    refreshUser,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

// ─── Custom Hook ──────────────────────────────────────────────

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
