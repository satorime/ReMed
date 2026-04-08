// ============================================================
// Realistic Sample Data for Nursing Informatics Demo
// Simulated patient and medication data (Philippines context)
// ============================================================

import { Patient, Medicine, DrugInteraction, DailyAdherence } from '../types';

// ─── Health Tips (Rotating) ──────────────────────────────────

export const HEALTH_TIPS = [
  {
    id: '1',
    tip: 'Taking your medications at the same time each day helps build a healthy habit and improves adherence.',
    icon: 'time-outline',
    category: 'Adherence',
  },
  {
    id: '2',
    tip: 'Drink a full glass of water (8 oz) when taking most oral medications unless otherwise directed.',
    icon: 'water-outline',
    category: 'Hydration',
  },
  {
    id: '3',
    tip: 'Never skip a dose of antibiotic treatment. Incomplete courses can lead to antibiotic resistance.',
    icon: 'shield-checkmark-outline',
    category: 'Safety',
  },
  {
    id: '4',
    tip: 'Store medications in a cool, dry place away from direct sunlight and out of children\'s reach.',
    icon: 'home-outline',
    category: 'Storage',
  },
  {
    id: '5',
    tip: 'Mabuting araw! Remember, consistent medication adherence is key to managing chronic conditions.',
    icon: 'sunny-outline',
    category: 'Motivation',
  },
  {
    id: '6',
    tip: 'Report any unusual side effects to your healthcare provider or nurse immediately.',
    icon: 'alert-circle-outline',
    category: 'Safety',
  },
  {
    id: '7',
    tip: 'Hypertension medications work best when combined with a low-sodium diet and regular light exercise.',
    icon: 'heart-outline',
    category: 'Lifestyle',
  },
  {
    id: '8',
    tip: 'For diabetic patients: Check blood sugar before taking insulin or diabetes medications.',
    icon: 'fitness-outline',
    category: 'Diabetes',
  },
];

// ─── Drug Interaction Database (Simulated) ───────────────────

export const DRUG_INTERACTIONS: DrugInteraction[] = [
  {
    drug1: 'Warfarin',
    drug2: 'Aspirin',
    severity: 'severe',
    description: 'Increased risk of bleeding. Avoid combination without medical supervision.',
  },
  {
    drug1: 'Metformin',
    drug2: 'Alcohol',
    severity: 'moderate',
    description: 'Alcohol increases risk of lactic acidosis with metformin.',
  },
  {
    drug1: 'Amlodipine',
    drug2: 'Simvastatin',
    severity: 'moderate',
    description: 'Amlodipine may increase simvastatin levels. Limit simvastatin dose.',
  },
  {
    drug1: 'Lisinopril',
    drug2: 'Potassium',
    severity: 'moderate',
    description: 'ACE inhibitors can increase potassium levels. Monitor potassium supplementation.',
  },
  {
    drug1: 'Ciprofloxacin',
    drug2: 'Antacids',
    severity: 'mild',
    description: 'Antacids can reduce absorption of ciprofloxacin. Take 2 hours apart.',
  },
  {
    drug1: 'Amoxicillin',
    drug2: 'Methotrexate',
    severity: 'severe',
    description: 'Amoxicillin may increase methotrexate toxicity. Medical supervision required.',
  },
];

// ─── Sample Patients (Filipino Names, Realistic Conditions) ──

export const SAMPLE_PATIENTS: Omit<Patient, 'medicines' | 'adherenceScore'>[] = [
  {
    id: 'p001',
    nurseId: 'nurse_demo',
    name: 'Maria Santos',
    age: 68,
    gender: 'female',
    roomNumber: '201-A',
    condition: 'Hypertension, Type 2 Diabetes',
    diagnosis: 'Stage 2 Hypertension with Diabetic Nephropathy',
    allergies: ['Penicillin', 'Sulfonamides'],
    bloodType: 'A+',
    notes: 'Patient is cooperative and understands medication importance. Family support present.',
    lastCheckIn: new Date(),
    contactNumber: '+63 917 123 4567',
    emergencyContact: 'Jose Santos (Son) - +63 918 765 4321',
    admissionDate: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
    createdAt: new Date(),
  },
  {
    id: 'p002',
    nurseId: 'nurse_demo',
    name: 'Ricardo dela Cruz',
    age: 72,
    gender: 'male',
    roomNumber: '203-B',
    condition: 'Heart Failure, Atrial Fibrillation',
    diagnosis: 'Congestive Heart Failure NYHA Class II',
    allergies: ['Aspirin'],
    bloodType: 'O+',
    notes: 'Requires daily weight monitoring. Alert patient and family about fluid restriction.',
    lastCheckIn: new Date(),
    contactNumber: '+63 916 234 5678',
    emergencyContact: 'Ana dela Cruz (Wife) - +63 919 876 5432',
    admissionDate: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000),
    createdAt: new Date(),
  },
  {
    id: 'p003',
    nurseId: 'nurse_demo',
    name: 'Elena Reyes',
    age: 55,
    gender: 'female',
    roomNumber: '105-C',
    condition: 'Asthma, GERD',
    diagnosis: 'Moderate Persistent Asthma',
    allergies: ['NSAIDs'],
    bloodType: 'B+',
    notes: 'Educate patient on proper inhaler technique. Avoid trigger foods for GERD.',
    lastCheckIn: new Date(),
    contactNumber: '+63 915 345 6789',
    emergencyContact: 'Roberto Reyes (Husband) - +63 920 987 6543',
    admissionDate: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
    createdAt: new Date(),
  },
  {
    id: 'p004',
    nurseId: 'nurse_demo',
    name: 'Benjamin Flores',
    age: 45,
    gender: 'male',
    roomNumber: '302-A',
    condition: 'Pulmonary Tuberculosis',
    diagnosis: 'Pulmonary TB - DOTS Category I, Month 2',
    allergies: [],
    bloodType: 'AB+',
    notes: 'Strict DOTS compliance required. Family member trained as treatment partner.',
    lastCheckIn: new Date(),
    contactNumber: '+63 914 456 7890',
    emergencyContact: 'Carmen Flores (Wife) - +63 921 098 7654',
    admissionDate: new Date(Date.now() - 60 * 24 * 60 * 60 * 1000),
    createdAt: new Date(),
  },
  {
    id: 'p005',
    nurseId: 'nurse_demo',
    name: 'Luisa Mendoza',
    age: 34,
    gender: 'female',
    roomNumber: '404-B',
    condition: 'Postpartum Depression, Anemia',
    diagnosis: 'Moderate Postpartum Depression with Iron Deficiency Anemia',
    allergies: ['Latex'],
    bloodType: 'O-',
    notes: 'Sensitive case. Requires emotional support and mental health referral coordination.',
    lastCheckIn: new Date(),
    contactNumber: '+63 913 567 8901',
    emergencyContact: 'Marco Mendoza (Husband) - +63 922 109 8765',
    admissionDate: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
    createdAt: new Date(),
  },
];

// ─── Sample Medicine Templates (Common Philippine Medicines) ─

export const SAMPLE_MEDICINES_DEMO = [
  { name: 'Amlodipine', dosage: '5mg', type: 'tablet', frequency: 'once_daily', purpose: 'Hypertension' },
  { name: 'Metformin', dosage: '500mg', type: 'tablet', frequency: 'twice_daily', purpose: 'Diabetes' },
  { name: 'Losartan', dosage: '50mg', type: 'tablet', frequency: 'once_daily', purpose: 'Hypertension' },
  { name: 'Atorvastatin', dosage: '20mg', type: 'tablet', frequency: 'once_daily', purpose: 'Cholesterol' },
  { name: 'Furosemide', dosage: '40mg', type: 'tablet', frequency: 'once_daily', purpose: 'Heart Failure' },
  { name: 'Carvedilol', dosage: '12.5mg', type: 'tablet', frequency: 'twice_daily', purpose: 'Heart Failure' },
  { name: 'Warfarin', dosage: '2mg', type: 'tablet', frequency: 'once_daily', purpose: 'Anticoagulation' },
  { name: 'Salbutamol', dosage: '100mcg/puff', type: 'inhaler', frequency: 'as_needed', purpose: 'Asthma' },
  { name: 'Omeprazole', dosage: '20mg', type: 'capsule', frequency: 'once_daily', purpose: 'GERD' },
  { name: 'Isoniazid', dosage: '300mg', type: 'tablet', frequency: 'once_daily', purpose: 'Tuberculosis' },
  { name: 'Rifampicin', dosage: '600mg', type: 'capsule', frequency: 'once_daily', purpose: 'Tuberculosis' },
  { name: 'Ferrous Sulfate', dosage: '325mg', type: 'tablet', frequency: 'twice_daily', purpose: 'Anemia' },
  { name: 'Folic Acid', dosage: '400mcg', type: 'tablet', frequency: 'once_daily', purpose: 'Anemia' },
  { name: 'Paracetamol', dosage: '500mg', type: 'tablet', frequency: 'as_needed', purpose: 'Pain/Fever' },
  { name: 'Cetirizine', dosage: '10mg', type: 'tablet', frequency: 'once_daily', purpose: 'Allergy' },
  { name: 'Vitamin D3', dosage: '1000 IU', type: 'capsule', frequency: 'once_daily', purpose: 'Supplement' },
];

// ─── Mock Weekly Adherence Data (for charts) ─────────────────

export const MOCK_WEEKLY_DATA: DailyAdherence[] = [
  { date: '2024-01-15', total: 3, taken: 3, missed: 0, skipped: 0, percentage: 100 },
  { date: '2024-01-16', total: 3, taken: 2, missed: 1, skipped: 0, percentage: 67 },
  { date: '2024-01-17', total: 3, taken: 3, missed: 0, skipped: 0, percentage: 100 },
  { date: '2024-01-18', total: 3, taken: 1, missed: 2, skipped: 0, percentage: 33 },
  { date: '2024-01-19', total: 3, taken: 3, missed: 0, skipped: 0, percentage: 100 },
  { date: '2024-01-20', total: 3, taken: 2, missed: 0, skipped: 1, percentage: 67 },
  { date: '2024-01-21', total: 3, taken: 3, missed: 0, skipped: 0, percentage: 100 },
];

// ─── Frequency Display Labels ─────────────────────────────────

export const FREQUENCY_LABELS: Record<string, string> = {
  once_daily: 'Once Daily',
  twice_daily: 'Twice Daily',
  three_times_daily: '3x Daily',
  every_8_hours: 'Every 8 Hours',
  every_12_hours: 'Every 12 Hours',
  as_needed: 'As Needed',
  weekly: 'Weekly',
};

export const FREQUENCY_TIMES: Record<string, string[]> = {
  once_daily: ['08:00'],
  twice_daily: ['08:00', '20:00'],
  three_times_daily: ['08:00', '14:00', '20:00'],
  every_8_hours: ['06:00', '14:00', '22:00'],
  every_12_hours: ['08:00', '20:00'],
  as_needed: [],
  weekly: ['08:00'],
};

// ─── Medicine Type Labels ─────────────────────────────────────

export const MEDICINE_TYPE_LABELS: Record<string, string> = {
  tablet: 'Tablet',
  capsule: 'Capsule',
  syrup: 'Syrup',
  injection: 'Injection',
  drops: 'Drops',
  inhaler: 'Inhaler',
};

// ─── Water Intake Goals ───────────────────────────────────────

export const WATER_INTAKE_GOAL_ML = 2000; // 2 liters/day
export const WATER_QUICK_ADD_ML = [150, 250, 350, 500]; // Quick-add options

// ─── Motivational Messages ────────────────────────────────────

export const MOTIVATIONAL_MESSAGES = {
  excellent: ['Outstanding! 100% adherence today! 🌟', 'Excellent work! Keep it up!', 'You\'re a champion! Perfect today!'],
  good: ['Great job! Almost there!', 'Good progress! Stay consistent!', 'You\'re doing well! Keep going!'],
  fair: ['You can do better! Don\'t give up!', 'Remember: every dose matters for your health.', 'Halfway there! Stay committed!'],
  poor: ['Please take your medications. Your health depends on it.', 'Talk to your nurse if you\'re having trouble.', 'Missing doses can affect your recovery.'],
};
