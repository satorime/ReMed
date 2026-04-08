// ============================================================
// Conversations Screen — Material You
// Nurse: lists all assigned patients (tap to open chat)
// Patient: shows their nurse conversation
// ============================================================

import React, { useEffect, useState, useCallback } from 'react';
import {
  View, StyleSheet, FlatList, Pressable,
  TextInput, ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { Ionicons } from '@expo/vector-icons';

import { useAuth } from '../../contexts/AuthContext';
import { getPatients } from '../../services/patientService';
import {
  subscribeToNurseConversations,
  subscribeToPatientConversation,
  getOrCreateChat,
} from '../../services/chatService';
import { ChatConversation, ChatStackParamList, Patient } from '../../types';
import { Colors } from '../../constants/colors';
import { TypeScale } from '../../constants/typography';
import AppText from '../../components/common/AppText';
import { format, isToday, isYesterday } from 'date-fns';

type ConvNav = StackNavigationProp<ChatStackParamList, 'ConversationsList'>;

// ─── Helpers ─────────────────────────────────────────────────

const formatTime = (date: Date | null): string => {
  if (!date) return '';
  if (isToday(date)) return format(date, 'h:mm a');
  if (isYesterday(date)) return 'Yesterday';
  return format(date, 'MMM d');
};

const getInitials = (name: string) =>
  name.split(' ').map((n) => n[0]).slice(0, 2).join('').toUpperCase();

// ─── Component ───────────────────────────────────────────────

const ConversationsScreen: React.FC = () => {
  const navigation = useNavigation<ConvNav>();
  const { user } = useAuth();
  const isNurse = user?.role === 'nurse';

  const [search, setSearch] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  // Nurse state
  const [patients, setPatients] = useState<Patient[]>([]);
  const [conversations, setConversations] = useState<ChatConversation[]>([]);

  // Patient state
  const [patientConv, setPatientConv] = useState<ChatConversation | null | 'none'>('none');

  // ─── Load data ─────────────────────────────────────────────

  useEffect(() => {
    if (!user) return;

    if (isNurse) {
      // Load patients list + subscribe to conversations
      getPatients(user.uid).then((list) => {
        setPatients(list);
        setIsLoading(false);
      });
      const unsub = subscribeToNurseConversations(user.uid, setConversations);
      return unsub;
    } else {
      // Patient: subscribe to their single conversation
      setIsLoading(false);
      if (!user.assignedNurseId) {
        setPatientConv(null);
        return;
      }
      const unsub = subscribeToPatientConversation(user.uid, (conv) => {
        setPatientConv(conv ?? null);
      });
      return unsub;
    }
  }, [user?.uid, isNurse]);

  // ─── Open chat ─────────────────────────────────────────────

  const openNurseChat = useCallback(async (patient: Patient) => {
    if (!user) return;
    const nurseId = user.uid;
    const patientUserId = (patient as any).patientUserId ?? patient.id;
    const chatId = await getOrCreateChat(nurseId, patientUserId, user.name, patient.name);
    navigation.navigate('Chat', {
      chatId,
      otherName: patient.name,
      otherUserId: patientUserId,
    });
  }, [user, navigation]);

  const openPatientChat = useCallback(async () => {
    if (!user?.assignedNurseId || !user.assignedNurseName) return;
    const chatId = await getOrCreateChat(
      user.assignedNurseId, user.uid,
      user.assignedNurseName, user.name
    );
    navigation.navigate('Chat', {
      chatId,
      otherName: user.assignedNurseName,
      otherUserId: user.assignedNurseId,
    });
  }, [user, navigation]);

  // ─── Nurse: merge patients + conversation data ─────────────

  // Key by patientId (stored in the doc) — safe, no string splitting needed
  const convMap = new Map(conversations.map((c) => [c.patientId, c]));

  const filteredPatients = patients.filter((p) =>
    p.name.toLowerCase().includes(search.toLowerCase())
  );

  // ─── Render ────────────────────────────────────────────────

  if (isLoading) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.header}><AppText style={styles.headerTitle}>Messages</AppText></View>
        <View style={styles.center}><ActivityIndicator color={Colors.primary} size="large" /></View>
      </SafeAreaView>
    );
  }

  // ── Patient view ──
  if (!isNurse) {
    if (!user?.assignedNurseId) {
      return (
        <SafeAreaView style={styles.safe} edges={['top']}>
          <View style={styles.header}><AppText style={styles.headerTitle}>Messages</AppText></View>
          <View style={styles.center}>
            <View style={styles.emptyIcon}>
              <Ionicons name="chatbubbles-outline" size={48} color={Colors.onSurfaceVariant} />
            </View>
            <AppText style={styles.emptyTitle}>No nurse assigned yet</AppText>
            <AppText style={styles.emptyDesc}>
              An admin will assign a nurse to you. You can chat with them once assigned.
            </AppText>
          </View>
        </SafeAreaView>
      );
    }

    const unread = patientConv && patientConv !== 'none' ? patientConv.patientUnread : 0;
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.header}><AppText style={styles.headerTitle}>Messages</AppText></View>
        <View style={{ padding: 16 }}>
          <Pressable
            style={({ pressed }) => [styles.convItem, pressed && { backgroundColor: Colors.primaryContainer }]}
            onPress={openPatientChat}
            android_ripple={{ color: `${Colors.primary}18` }}
          >
            <View style={[styles.avatar, { backgroundColor: Colors.primaryContainer }]}>
              <AppText style={styles.avatarText}>
                {getInitials(user.assignedNurseName ?? 'N')}
              </AppText>
            </View>
            <View style={{ flex: 1 }}>
              <View style={styles.convTopRow}>
                <AppText style={styles.convName}>{user.assignedNurseName}</AppText>
                {patientConv && patientConv !== 'none' && patientConv.lastMessageAt && (
                  <AppText style={styles.convTime}>{formatTime(patientConv.lastMessageAt)}</AppText>
                )}
              </View>
              <AppText style={styles.convLastMsg} numberOfLines={1}>
                {patientConv && patientConv !== 'none' && patientConv.lastMessage
                  ? patientConv.lastMessage
                  : 'Tap to start conversation'}
              </AppText>
            </View>
            {unread > 0 && (
              <View style={styles.unreadBadge}>
                <AppText style={styles.unreadText}>{unread > 9 ? '9+' : unread}</AppText>
              </View>
            )}
            <Ionicons name="chevron-forward" size={18} color={Colors.onSurfaceVariant} style={{ marginLeft: 4 }} />
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  // ── Nurse view ──
  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <AppText style={styles.headerTitle}>Messages</AppText>
        <AppText style={styles.headerSub}>{patients.length} patient{patients.length !== 1 ? 's' : ''}</AppText>
      </View>

      {/* Search */}
      <View style={styles.searchBar}>
        <Ionicons name="search-outline" size={18} color={Colors.onSurfaceVariant} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search patients..."
          placeholderTextColor={Colors.onSurfaceVariant}
          value={search}
          onChangeText={setSearch}
        />
        {search.length > 0 && (
          <Pressable onPress={() => setSearch('')}>
            <Ionicons name="close-circle" size={18} color={Colors.onSurfaceVariant} />
          </Pressable>
        )}
      </View>

      {filteredPatients.length === 0 ? (
        <View style={styles.center}>
          <Ionicons name="chatbubbles-outline" size={48} color={Colors.onSurfaceVariant} />
          <AppText style={styles.emptyTitle}>
            {patients.length === 0 ? 'No patients assigned' : 'No results found'}
          </AppText>
          <AppText style={styles.emptyDesc}>
            {patients.length === 0
              ? 'Ask your admin to assign patients to you.'
              : `No patient named "${search}"`}
          </AppText>
        </View>
      ) : (
        <FlatList
          data={filteredPatients}
          keyExtractor={(p) => p.id}
          contentContainerStyle={{ paddingVertical: 8 }}
          renderItem={({ item: patient }) => {
            const patientUserId = (patient as any).patientUserId ?? patient.id;
            const conv = convMap.get(patientUserId);
            const unread = conv?.nurseUnread ?? 0;
            return (
              <Pressable
                style={({ pressed }) => [styles.convItem, pressed && { backgroundColor: Colors.primaryContainer }]}
                onPress={() => openNurseChat(patient)}
                android_ripple={{ color: `${Colors.primary}18` }}
              >
                <View style={[styles.avatar, { backgroundColor: Colors.secondaryContainer }]}>
                  <AppText style={[styles.avatarText, { color: Colors.onSecondaryContainer }]}>
                    {getInitials(patient.name)}
                  </AppText>
                </View>
                <View style={{ flex: 1 }}>
                  <View style={styles.convTopRow}>
                    <AppText style={styles.convName}>{patient.name}</AppText>
                    {conv?.lastMessageAt && (
                      <AppText style={styles.convTime}>{formatTime(conv.lastMessageAt)}</AppText>
                    )}
                  </View>
                  <AppText style={styles.convLastMsg} numberOfLines={1}>
                    {conv?.lastMessage || 'Tap to start conversation'}
                  </AppText>
                </View>
                {unread > 0 && (
                  <View style={styles.unreadBadge}>
                    <AppText style={styles.unreadText}>{unread > 9 ? '9+' : unread}</AppText>
                  </View>
                )}
                <Ionicons name="chevron-forward" size={18} color={Colors.onSurfaceVariant} style={{ marginLeft: 4 }} />
              </Pressable>
            );
          }}
          ItemSeparatorComponent={() => <View style={styles.separator} />}
        />
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  header: { backgroundColor: Colors.primary, paddingHorizontal: 20, paddingVertical: 16 },
  headerTitle: { ...TypeScale.titleLarge, color: Colors.onPrimary },
  headerSub: { ...TypeScale.bodySmall, color: 'rgba(255,255,255,0.75)', marginTop: 2 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 },
  emptyIcon: { marginBottom: 12 },
  emptyTitle: { ...TypeScale.titleMedium, color: Colors.onSurface, marginBottom: 6, textAlign: 'center' },
  emptyDesc: { ...TypeScale.bodySmall, color: Colors.onSurfaceVariant, textAlign: 'center', lineHeight: 18 },
  searchBar: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    marginHorizontal: 16, marginVertical: 12,
    backgroundColor: Colors.surfaceContainer,
    borderRadius: 999, paddingHorizontal: 16, paddingVertical: 10,
    borderWidth: 1, borderColor: Colors.outlineVariant,
  },
  searchInput: { flex: 1, ...TypeScale.bodyMedium, color: Colors.onSurface, padding: 0 },
  convItem: {
    flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16,
    paddingVertical: 14, gap: 14, backgroundColor: Colors.surface,
  },
  avatar: {
    width: 48, height: 48, borderRadius: 24,
    alignItems: 'center', justifyContent: 'center',
  },
  avatarText: { ...TypeScale.titleMedium, color: Colors.onPrimaryContainer, fontWeight: '600' },
  convTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 2 },
  convName: { ...TypeScale.titleSmall, color: Colors.onSurface },
  convTime: { ...TypeScale.labelSmall, color: Colors.onSurfaceVariant },
  convLastMsg: { ...TypeScale.bodySmall, color: Colors.onSurfaceVariant },
  unreadBadge: {
    backgroundColor: Colors.primary, borderRadius: 12,
    minWidth: 22, height: 22, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 5,
  },
  unreadText: { color: Colors.onPrimary, fontSize: 11, fontWeight: '700' },
  separator: { height: 1, backgroundColor: Colors.outlineVariant, marginLeft: 78 },
});

export default ConversationsScreen;
