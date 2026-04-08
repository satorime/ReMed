// ============================================================
// Admin Navigator
// Stack navigator for all admin screens
// ============================================================

import React from 'react';
import { createStackNavigator } from '@react-navigation/stack';
import { AdminStackParamList } from '../types';

import AdminDashboardScreen from '../screens/admin/AdminDashboardScreen';
import NurseApplicationsScreen from '../screens/admin/NurseApplicationsScreen';
import PatientAssignmentScreen from '../screens/admin/PatientAssignmentScreen';

const Stack = createStackNavigator<AdminStackParamList>();

const AdminNavigator: React.FC = () => (
  <Stack.Navigator screenOptions={{ headerShown: false }}>
    <Stack.Screen name="AdminDashboard" component={AdminDashboardScreen} />
    <Stack.Screen name="NurseApplications" component={NurseApplicationsScreen} />
    <Stack.Screen name="PatientAssignment" component={PatientAssignmentScreen} />
  </Stack.Navigator>
);

export default AdminNavigator;
