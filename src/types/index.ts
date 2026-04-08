// ============================================================
// Global TypeScript Type Definitions
// MediCare Reminder - Nursing Informatics Project
// ============================================================

// ─── User & Auth ────────────────────────────────────────────

export type UserRole = 'patient' | 'nurse' | 'admin';
export type NurseStatus = 'pending' | 'approved' | 'rejected';

export interface User {
  uid: string;
  email: string;
  name: string;
  role: UserRole;
  photoURL?: string;
  createdAt: Date;
  // Nurse-specific fields
  nurseStatus?: NurseStatus;
  nurseCredential?: string;  // PRC license no. or student ID
  institution?: string;      // hospital / school
  rejectionReason?: string;
  // Patient assignment (set by admin)
  assignedNurseId?: string;
  assignedNurseName?: string;
}

// ─── Medicine ───────────────────────────────────────────────

export type MedicineType = 'tablet' | 'capsule' | 'syrup' | 'injection' | 'drops' | 'inhaler';

export type FrequencyType =
  | 'once_daily'
  | 'twice_daily'
  | 'three_times_daily'
  | 'every_8_hours'
  | 'every_12_hours'
  | 'as_needed'
  | 'weekly';

export interface Medicine {
  id: string;
  userId: string;
  name: string;
  dosage: string;
  frequency: FrequencyType;
  type: MedicineType;
  startDate: Date;
  endDate: Date;
  times: string[];          // e.g., ['08:00', '14:00', '20:00']
  notes: string;
  color: string;            // color tag for visual identification
  isActive: boolean;
  notificationIds: string[];
  interactions?: string[];  // drug interaction warnings
  refillDate?: Date;
  refillCount?: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface MedicineFormData {
  name: string;
  dosage: string;
  frequency: FrequencyType;
  type: MedicineType;
  startDate: Date;
  endDate: Date;
  times: string[];
  notes: string;
  color: string;
}

// ─── Adherence ──────────────────────────────────────────────

export type AdherenceStatus = 'taken' | 'missed' | 'skipped' | 'pending';

export interface AdherenceRecord {
  id: string;
  userId: string;
  medicineId: string;
  medicineName: string;
  medicineType: MedicineType;
  scheduledTime: Date;
  scheduledDate: string;    // 'YYYY-MM-DD'
  status: AdherenceStatus;
  takenAt?: Date;
  notes?: string;
  createdAt: Date;
}

export interface DailyAdherence {
  date: string;             // 'YYYY-MM-DD'
  total: number;
  taken: number;
  missed: number;
  skipped: number;
  percentage: number;
}

export interface WeeklyReport {
  startDate: string;
  endDate: string;
  totalDoses: number;
  takenDoses: number;
  missedDoses: number;
  skippedDoses: number;
  adherenceRate: number;
  dailyBreakdown: DailyAdherence[];
}

// ─── Patient (Nurse Demo) ────────────────────────────────────

export interface Patient {
  id: string;
  nurseId: string;
  name: string;
  age: number;
  gender: 'male' | 'female';
  roomNumber: string;
  condition: string;
  diagnosis: string;
  allergies: string[];
  bloodType: string;
  notes: string;
  medicines: Medicine[];
  adherenceScore: number;
  lastCheckIn: Date;
  avatar?: string;
  contactNumber: string;
  emergencyContact: string;
  admissionDate: Date;
  createdAt: Date;
}

export interface PatientNote {
  id: string;
  patientId: string;
  nurseId: string;
  nurseName: string;
  content: string;
  timestamp: Date;
}

// ─── Notifications ───────────────────────────────────────────

export interface NotificationData {
  medicineId: string;
  medicineName: string;
  dosage: string;
  scheduledTime: string;
  adherenceRecordId?: string;
}

// ─── Dashboard ───────────────────────────────────────────────

export interface TodayMedicine {
  medicine: Medicine;
  adherenceRecord: AdherenceRecord;
  scheduledTime: string;
  status: AdherenceStatus;
}

export interface DashboardStats {
  todayTotal: number;
  todayTaken: number;
  todayMissed: number;
  adherenceRate: number;
  streakDays: number;
  weeklyRate: number;
}

// ─── Smart Features ──────────────────────────────────────────

export interface DrugInteraction {
  drug1: string;
  drug2: string;
  severity: 'mild' | 'moderate' | 'severe';
  description: string;
}

export interface ReminderSuggestion {
  medicineId: string;
  medicineName: string;
  suggestedTime: string;
  reason: string;
  confidence: number;       // 0-100%
}

export interface WaterIntakeRecord {
  id: string;
  userId: string;
  date: string;
  amountMl: number;
  timestamp: Date;
}

// ─── Chat ────────────────────────────────────────────────────

export interface ChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  senderRole: UserRole;
  text: string;
  createdAt: Date;
}

export interface ChatConversation {
  id: string;           // nurseId_patientId
  nurseId: string;
  patientId: string;
  nurseName: string;
  patientName: string;
  lastMessage: string;
  lastMessageAt: Date | null;
  lastSenderId: string;
  nurseUnread: number;
  patientUnread: number;
  createdAt: Date;
}

// ─── Navigation ──────────────────────────────────────────────

export type RootStackParamList = {
  Auth: undefined;
  Main: undefined;
  Admin: undefined;
  PendingApproval: undefined;
};

export type AdminStackParamList = {
  AdminDashboard: undefined;
  NurseApplications: undefined;
  PatientAssignment: undefined;
  AssignPatients: { nurseId: string; nurseName: string };
};

export type AuthStackParamList = {
  Login: undefined;
  Register: undefined;
  ForgotPassword: undefined;
};

export type MainTabParamList = {
  Dashboard: undefined;
  Medicines: undefined;
  Adherence: undefined;
  Patients: undefined;
  Messages: undefined;
  Profile: undefined;
};

export type ChatStackParamList = {
  ConversationsList: undefined;
  Chat: { chatId: string; otherName: string; otherUserId: string };
};

export type MedicineStackParamList = {
  MedicineList: undefined;
  AddMedicine: { medicineId?: string };
  MedicineDetail: { medicineId: string };
};

export type PatientStackParamList = {
  PatientList: undefined;
  PatientDetail: { patientId: string };
  NurseMonitor: undefined;
};

// ─── Theme ───────────────────────────────────────────────────

export interface Theme {
  colors: {
    primary: string;
    primaryLight: string;
    primaryDark: string;
    secondary: string;
    secondaryLight: string;
    background: string;
    surface: string;
    text: string;
    textSecondary: string;
    textMuted: string;
    border: string;
    error: string;
    warning: string;
    success: string;
    white: string;
  };
  fontSizes: {
    xs: number;
    sm: number;
    md: number;
    lg: number;
    xl: number;
    xxl: number;
    xxxl: number;
  };
  spacing: {
    xs: number;
    sm: number;
    md: number;
    lg: number;
    xl: number;
    xxl: number;
  };
  borderRadius: {
    sm: number;
    md: number;
    lg: number;
    xl: number;
    full: number;
  };
  isHighContrast: boolean;
  isLargeText: boolean;
}
