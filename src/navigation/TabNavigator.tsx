// ============================================================
// Tab Navigator — Material You Navigation Bar
// MD3 tonal surface, indicator pills on active tab,
// onSurfaceVariant inactive / primary active tint
// ============================================================

import React, { useEffect, useState } from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createStackNavigator } from '@react-navigation/stack';
import { View, Platform, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { onSnapshot, query, collection, where } from 'firebase/firestore';

import { Colors } from '../constants/colors';
import { TypeScale } from '../constants/typography';
import {
  MainTabParamList, MedicineStackParamList,
  PatientStackParamList, ChatStackParamList,
} from '../types';
import { useAuth } from '../contexts/AuthContext';
import { db } from '../config/firebase';

// Screens
import DashboardScreen from '../screens/dashboard/DashboardScreen';
import MedicineListScreen from '../screens/medicines/MedicineListScreen';
import AddMedicineScreen from '../screens/medicines/AddMedicineScreen';
import MedicineDetailScreen from '../screens/medicines/MedicineDetailScreen';
import AdherenceScreen from '../screens/adherence/AdherenceScreen';
import NurseAdherenceScreen from '../screens/adherence/NurseAdherenceScreen';
import PatientListScreen from '../screens/patients/PatientListScreen';
import PatientDetailScreen from '../screens/patients/PatientDetailScreen';
import NurseMonitorScreen from '../screens/patients/NurseMonitorScreen';
import ProfileScreen from '../screens/profile/ProfileScreen';
import ConversationsScreen from '../screens/chat/ConversationsScreen';
import ChatScreen from '../screens/chat/ChatScreen';
import AppText from '../components/common/AppText';

const Tab = createBottomTabNavigator<MainTabParamList>();
const MedicineStack = createStackNavigator<MedicineStackParamList>();
const PatientStack = createStackNavigator<PatientStackParamList>();
const ChatStack = createStackNavigator<ChatStackParamList>();

const MedicineNavigator: React.FC = () => (
  <MedicineStack.Navigator screenOptions={{ headerShown: false }}>
    <MedicineStack.Screen name="MedicineList" component={MedicineListScreen} />
    <MedicineStack.Screen name="AddMedicine" component={AddMedicineScreen} />
    <MedicineStack.Screen name="MedicineDetail" component={MedicineDetailScreen} />
  </MedicineStack.Navigator>
);

const PatientNavigator: React.FC = () => (
  <PatientStack.Navigator screenOptions={{ headerShown: false }}>
    <PatientStack.Screen name="PatientList" component={PatientListScreen} />
    <PatientStack.Screen name="PatientDetail" component={PatientDetailScreen} />
    <PatientStack.Screen name="NurseMonitor" component={NurseMonitorScreen} />
  </PatientStack.Navigator>
);

const ChatNavigator: React.FC = () => (
  <ChatStack.Navigator screenOptions={{ headerShown: false }}>
    <ChatStack.Screen name="ConversationsList" component={ConversationsScreen} />
    <ChatStack.Screen name="Chat" component={ChatScreen} />
  </ChatStack.Navigator>
);

// ─── MD3 Tab Icon — icon inside indicator pill when active ────

interface TabIconProps {
  name: keyof typeof Ionicons.glyphMap;
  focused: boolean;
  color: string;
  size: number;
  badge?: number;
}

const TabIcon: React.FC<TabIconProps> = ({ name, focused, color, size, badge }) => (
  <View style={styles.iconWrapper}>
    {focused && <View style={styles.activeIndicator} />}
    <Ionicons
      name={focused ? name : (`${name}-outline` as keyof typeof Ionicons.glyphMap)}
      size={size}
      color={color}
    />
    {badge !== undefined && badge > 0 && (
      <View style={styles.badge}>
        <AppText style={styles.badgeText}>{badge > 9 ? '9+' : badge}</AppText>
      </View>
    )}
  </View>
);

// ─── Unread messages hook ─────────────────────────────────────

function useUnreadCount(userId: string, role: 'nurse' | 'patient'): number {
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (!userId) return;
    const field = role === 'nurse' ? 'nurseId' : 'patientId';
    const unreadField = role === 'nurse' ? 'nurseUnread' : 'patientUnread';
    const q = query(collection(db, 'chats'), where(field, '==', userId));
    const unsub = onSnapshot(q, (snap) => {
      const total = snap.docs.reduce((sum, d) => sum + (d.data()[unreadField] ?? 0), 0);
      setCount(total);
    });
    return unsub;
  }, [userId, role]);
  return count;
}

// ─── Main Tab Navigator ───────────────────────────────────────

const TabNavigator: React.FC = () => {
  const { user } = useAuth();
  const isNurse = user?.role === 'nurse';
  const unread = useUnreadCount(
    user?.uid ?? '',
    isNurse ? 'nurse' : 'patient'
  );

  return (
    <Tab.Navigator
      initialRouteName="Dashboard"
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: Colors.primary,
        tabBarInactiveTintColor: Colors.onSurfaceVariant,
        tabBarStyle: {
          backgroundColor: Colors.surfaceContainer,
          borderTopColor: Colors.outlineVariant,
          borderTopWidth: 1,
          paddingTop: 4,
          paddingBottom: Platform.OS === 'ios' ? 20 : 8,
          height: Platform.OS === 'ios' ? 82 : 62,
          ...Platform.select({
            android: { elevation: 8 },
            ios: {
              shadowColor: Colors.shadow,
              shadowOffset: { width: 0, height: -2 },
              shadowOpacity: 0.08,
              shadowRadius: 8,
            },
          }),
        },
        tabBarLabelStyle: {
          ...TypeScale.labelSmall,
          marginTop: 0,
        },
      }}
    >
      <Tab.Screen
        name="Dashboard"
        component={DashboardScreen}
        options={{
          tabBarLabel: 'Home',
          tabBarIcon: ({ focused, color, size }) => (
            <TabIcon name="home" focused={focused} color={color} size={size} />
          ),
        }}
      />

      {/* Medicines tab — patients only */}
      {!isNurse && (
        <Tab.Screen
          name="Medicines"
          component={MedicineNavigator}
          options={{
            tabBarLabel: 'Medicines',
            tabBarIcon: ({ focused, color, size }) => (
              <TabIcon name="medical" focused={focused} color={color} size={size} />
            ),
          }}
        />
      )}

      {/* Adherence — personal for patients, patient overview for nurses */}
      <Tab.Screen
        name="Adherence"
        component={isNurse ? NurseAdherenceScreen : AdherenceScreen}
        options={{
          tabBarLabel: isNurse ? 'Adherence' : 'Adherence',
          tabBarIcon: ({ focused, color, size }) => (
            <TabIcon name="stats-chart" focused={focused} color={color} size={size} />
          ),
        }}
      />

      {/* Patients tab — nurses only */}
      {isNurse && (
        <Tab.Screen
          name="Patients"
          component={PatientNavigator}
          options={{
            tabBarLabel: 'Patients',
            tabBarIcon: ({ focused, color, size }) => (
              <TabIcon name="people" focused={focused} color={color} size={size} />
            ),
          }}
        />
      )}

      {/* Messages — both nurses and patients */}
      <Tab.Screen
        name="Messages"
        component={ChatNavigator}
        options={{
          tabBarLabel: 'Messages',
          tabBarIcon: ({ focused, color, size }) => (
            <TabIcon name="chatbubbles" focused={focused} color={color} size={size} badge={unread} />
          ),
        }}
      />

      <Tab.Screen
        name="Profile"
        component={ProfileScreen}
        options={{
          tabBarLabel: 'Profile',
          tabBarIcon: ({ focused, color, size }) => (
            <TabIcon name="person" focused={focused} color={color} size={size} />
          ),
        }}
      />
    </Tab.Navigator>
  );
};

const styles = StyleSheet.create({
  iconWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 64,
    height: 32,
    position: 'relative',
  },
  activeIndicator: {
    position: 'absolute',
    width: 64,
    height: 32,
    borderRadius: 999,
    backgroundColor: Colors.secondaryContainer,
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: 4,
    backgroundColor: Colors.error,
    borderRadius: 8,
    minWidth: 16,
    height: 16,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  badgeText: {
    color: Colors.onPrimary,
    fontSize: 9,
    fontWeight: '700',
  },
});

export default TabNavigator;
