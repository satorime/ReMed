# 💊 MediCare Reminder
### A Mobile-Based Medication Reminder & Patient Adherence Tracking App
---

## 📋 Table of Contents
1. [Project Overview](#project-overview)
2. [Folder Structure](#folder-structure)
3. [Tech Stack](#tech-stack)
4. [Firebase Setup](#firebase-setup)
5. [Step-by-Step Run Guide](#step-by-step-run-guide)
6. [Firestore Database Structure](#firestore-database-structure)
7. [App Features Summary](#app-features-summary)
8. [Suggested Thesis Titles](#suggested-thesis-titles)
9. [Future Improvements](#future-improvements)
10. [Academic References](#academic-references)

---

## 📌 Project Overview

**MediCare Reminder** is a React Native + Firebase mobile application designed to help patients and nursing students in the Philippines:

- **Track and manage** daily medication schedules
- **Receive push notifications** for medicine reminders
- **Monitor adherence rates** with charts and weekly reports
- **Demonstrate** a simulated nurse patient-monitoring dashboard

This app is designed for academic presentation to nursing professors and demonstrates how **Nursing Informatics** principles can be applied using modern mobile technology.


## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | React Native + Expo SDK 51 |
| Language | TypeScript |
| Auth | Firebase Authentication |
| Database | Cloud Firestore |
| Notifications | Expo Notifications |
| Navigation | React Navigation v6 |
| Charts | react-native-chart-kit |
| UI Gradient | expo-linear-gradient |
| Icons | @expo/vector-icons (Ionicons) |
| Date Handling | date-fns |
| State | React Context API |
| Storage | AsyncStorage (session persistence) |

---

## 🔥 Firebase Setup

### Step 1 — Create a Firebase Project

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Click **"Add project"** → Name it `medicare-reminder`
3. Disable Google Analytics (optional) → **Create project**

### Step 2 — Enable Authentication

1. In the Firebase Console, go to **Build → Authentication**
2. Click **"Get started"**
3. Under **Sign-in method**, enable **Email/Password**
4. Click **Save**

### Step 3 — Create Firestore Database

1. Go to **Build → Firestore Database**
2. Click **"Create database"**
3. Start in **production mode**
4. Choose a location (e.g., `asia-southeast1` for Philippines)
5. Click **Done**

### Step 4 — Add Security Rules

In Firestore → Rules tab, paste:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {

    match /users/{userId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }

    match /medicines/{medicineId} {
      allow read, write: if request.auth != null
        && resource.data.userId == request.auth.uid;
      allow create: if request.auth != null
        && request.resource.data.userId == request.auth.uid;
    }

    match /adherence/{recordId} {
      allow read, write: if request.auth != null
        && resource.data.userId == request.auth.uid;
      allow create: if request.auth != null
        && request.resource.data.userId == request.auth.uid;
    }

    match /patients/{patientId} {
      allow read, write: if request.auth != null;
    }

    match /patients/{patientId}/notes/{noteId} {
      allow read, write: if request.auth != null;
    }

    match /waterIntake/{recordId} {
      allow read, write: if request.auth != null
        && resource.data.userId == request.auth.uid;
    }
  }
}
```

### Step 5 — Get Your Firebase Config

1. In Firebase Console → **Project Settings** (⚙️ gear icon)
2. Under **"Your apps"**, click **"Add app"** → Web (`</>`)
3. Register the app → Copy the `firebaseConfig` object

### Step 6 — Create Your `.env` File

```bash
cp .env.example .env
```

Edit `.env` and fill in your Firebase values:

```env
EXPO_PUBLIC_FIREBASE_API_KEY=AIza...
EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
EXPO_PUBLIC_FIREBASE_PROJECT_ID=your-project-id
EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET=your-project.appspot.com
EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=123456789
EXPO_PUBLIC_FIREBASE_APP_ID=1:123:web:abc123
```

---

## 🚀 Step-by-Step Run Guide

### Prerequisites

Make sure you have installed:
- [Node.js](https://nodejs.org/) v18 or newer
- [Expo CLI](https://docs.expo.dev/get-started/installation/): `npm install -g expo-cli`
- [Expo Go app](https://expo.dev/go) on your Android phone
- A Firebase project (see above)

### Installation

```bash
# 1. Navigate into the project folder
cd ReMed

# 2. Install all dependencies
npm install

# 3. Copy the environment file and fill in your Firebase keys
cp .env.example .env
# Then edit .env with your Firebase config

# 4. Start the Expo development server
npx expo start

# 5. Scan the QR code with Expo Go app on your Android phone
```

### For Android Emulator

```bash
# Start Android emulator first, then:
npx expo start --android
```

### Build APK (for demo submission)

```bash
# Install EAS CLI
npm install -g eas-cli

# Login to Expo account
eas login

# Build preview APK
eas build --platform android --profile preview
```

### Troubleshooting

| Problem | Solution |
|---------|----------|
| `Module not found` | Run `npm install` again |
| Firebase auth error | Check `.env` values match Firebase console exactly |
| Notifications not working | Allow permissions when prompted; test on real device |
| Firestore permission denied | Update Firestore security rules (Step 4 above) |
| Metro bundler error | Clear cache: `npx expo start --clear` |
| `babel-plugin-module-resolver` error | Run `npm install --save-dev babel-plugin-module-resolver` |

---

## 🗄️ Firestore Database Structure

```
Firestore Root
│
├── users/
│   └── {userId}/
│       ├── uid: string
│       ├── email: string
│       ├── name: string
│       ├── role: "patient" | "nurse"
│       └── createdAt: Timestamp
│
├── medicines/
│   └── {medicineId}/
│       ├── userId: string
│       ├── name: string
│       ├── dosage: string
│       ├── frequency: "once_daily" | "twice_daily" | ...
│       ├── type: "tablet" | "capsule" | "syrup" | ...
│       ├── startDate: Timestamp
│       ├── endDate: Timestamp
│       ├── times: string[]       // ["08:00", "20:00"]
│       ├── notes: string
│       ├── color: string         // hex color
│       ├── isActive: boolean
│       ├── notificationIds: string[]
│       ├── interactions: string[]
│       ├── createdAt: Timestamp
│       └── updatedAt: Timestamp
│
├── adherence/
│   └── {recordId}/
│       ├── userId: string
│       ├── medicineId: string
│       ├── medicineName: string
│       ├── medicineType: string
│       ├── scheduledTime: Timestamp
│       ├── scheduledDate: string   // "2024-01-15"
│       ├── status: "pending" | "taken" | "missed" | "skipped"
│       ├── takenAt: Timestamp | null
│       ├── notes: string
│       └── createdAt: Timestamp
│
├── patients/
│   └── {patientId}/
│       ├── nurseId: string
│       ├── name: string
│       ├── age: number
│       ├── gender: "male" | "female"
│       ├── roomNumber: string
│       ├── condition: string
│       ├── diagnosis: string
│       ├── allergies: string[]
│       ├── bloodType: string
│       ├── adherenceScore: number
│       ├── medicines: Medicine[]   // embedded
│       ├── admissionDate: Timestamp
│       ├── lastCheckIn: Timestamp
│       └── createdAt: Timestamp
│       │
│       └── notes/ (sub-collection)
│           └── {noteId}/
│               ├── patientId: string
│               ├── nurseId: string
│               ├── nurseName: string
│               ├── content: string
│               └── timestamp: Timestamp
│
└── waterIntake/
    └── {recordId}/
        ├── userId: string
        ├── date: string
        ├── amountMl: number
        └── timestamp: Timestamp
```

---

## ✨ App Features Summary

### 1. User Authentication
- Email/password login and registration
- Role selection: **Patient** or **Nurse**
- Firebase Auth persistent sessions
- Password reset via email

### 2. Medicine Reminder
- Add medicines with name, dosage, type, frequency
- Color-coded medicine tags (8 colors)
- Start/end date with quick duration picker (7/14/30/60/90 days)
- Auto-suggested times based on frequency
- Browse 16 common Philippine medicines
- Notes field for special instructions

### 3. Local Notifications
- Scheduled push notifications for each dose
- Works when app is closed or in background
- "Mark as Taken" and "Skip" actions from notification
- Water intake reminders (hourly)
- Refill reminders (3 days before end date)
- Test notification button

### 4. Drug Interaction Detection
- Simulated database of common drug interactions
- Severity levels: mild, moderate, severe
- Warning shown before saving a medicine
- Interactions displayed on medicine detail screen

### 5. Adherence Tracking
- Daily taken/missed/skipped statistics
- SVG circular adherence indicator
- Bar chart with 7/14/30-day filter
- Day-by-day breakdown with color coding
- Streak counter (consecutive good adherence days)
- Improvement tips when adherence < 80%

### 6. Export / Share Reports
- Shareable text adherence report
- Patient medication report (for nurses)
- Native share sheet for WhatsApp/email/etc.

### 7. Patient Dashboard (Nurse Demo)
- 5 pre-seeded Filipino patient profiles
- Each patient has 2–3 assigned medicines
- Search by name, condition, or room number
- Filter by adherence level (all/good/poor)
- Per-patient: clinical info, medicines, nurse notes
- Nurse Monitor: ward overview with adherence chart

### 8. Accessibility
- High contrast mode toggle
- Large text mode toggle (+20% font scaling)
- Large touch targets (min 44px)
- Clear color-coding for status (green/orange/red)
- Descriptive labels on all interactive elements

---

## 📚 Suggested Thesis Titles

1. **"Development and Evaluation of a Mobile-Based Medication Reminder and Adherence Tracking System for Enhancing Patient Compliance in Community Health Settings in the Philippines"**

2. **"MediCare Reminder: A React Native Application for Improving Medication Adherence Among Elderly Patients in Philippine Primary Care Facilities"**

3. **"Design and Implementation of a Smart Medication Management System with AI-Assisted Reminder Optimization for Nursing Practice in the Philippines"**

4. **"Effectiveness of a Mobile Health (mHealth) Application in Promoting Medication Adherence Among Hypertensive and Diabetic Patients in Barangay Health Centers"**

5. **"A Patient-Centered Mobile Application for Medication Adherence Tracking: Bridging the Gap Between Nursing Care and Technology in Philippine Healthcare"**

---

## 🔮 Future Improvements

### Technical Enhancements
- [ ] **Real AI Integration** — Connect to Claude API or Gemini for personalized adherence coaching
- [ ] **Voice Reminders** — Text-to-speech medication reminders for elderly patients
- [ ] **Barcode Scanner** — Scan medicine barcodes to auto-fill medicine details
- [ ] **Cloud Sync** — Real-time sync across multiple devices
- [ ] **Offline Mode** — Full offline support with background sync
- [ ] **Wearable Integration** — Smartwatch reminders via Watch/WearOS

### Clinical Features
- [ ] **Vital Signs Logging** — Blood pressure, blood sugar, temperature tracking
- [ ] **Lab Result Storage** — Photo capture of laboratory results
- [ ] **Doctor/Pharmacist Sharing** — Share adherence reports with healthcare providers
- [ ] **e-Prescription Integration** — Import prescriptions directly
- [ ] **Telemedicine Link** — Quick connect to remote consultation
- [ ] **Multi-language Support** — Filipino/Tagalog interface option

### Nursing Features
- [ ] **Real Patient Accounts** — Nurses invite patients via unique code
- [ ] **Shift Management** — Nursing schedule and handover notes
- [ ] **Medication Administration Record (MAR)** — Digital MAR compatible with Philippine DOH standards
- [ ] **DOTS Compliance Tracker** — Dedicated TB-DOTS monitoring module

### Analytics & Reporting
- [ ] **Predictive Analytics** — ML model predicting patient non-adherence
- [ ] **Population-Level Reports** — Aggregate adherence data for barangay health workers
- [ ] **PDF Export** — Generate professional PDF reports
- [ ] **Email Reports** — Schedule weekly adherence email summaries

### Security & Compliance
- [ ] **Biometric Authentication** — Fingerprint/Face ID login
- [ ] **HIPAA/Data Privacy Compliance** — Full compliance with Philippine Data Privacy Act
- [ ] **Audit Logging** — Complete audit trail for nurse actions
- [ ] **Role-Based Access Control** — Doctor, nurse, pharmacist, patient roles

---

## 📖 Academic References

1. Brown, M.T. & Bussell, J.K. (2011). Medication adherence: WHO cares? *Mayo Clinic Proceedings*, 86(4), 304–314.

2. World Health Organization (2003). *Adherence to long-term therapies: Evidence for action*. WHO Press.

3. Philippine Department of Health (2023). *National Medicines Policy*. DOH Philippines.

4. Osterberg, L. & Blaschke, T. (2005). Adherence to medication. *New England Journal of Medicine*, 353(5), 487–497.

5. Dayer, L., Heldenbrand, S., Anderson, P., Gubbins, P.O., & Martin, B.C. (2013). Smartphone medication adherence apps: Potential benefits to patients and providers. *Journal of the American Pharmacists Association*, 53(2), 172–181.

6. Nursing Informatics Working Group, Philippine Nurses Association (2022). *Integration of Information Technology in Philippine Nursing Practice*.

---

## 📄 License

This project is developed for **academic purposes only**. All patient data is simulated and does not represent real individuals. Not intended for production medical use without proper clinical validation.

---

*Built with ❤️ for Filipino nursing students and patients.*
*Mabuhay ang nars ng Pilipinas! 🇵🇭*
