// ============================================================
// Chat Screen — Material You
// Real-time messaging between nurse and patient
// ============================================================

import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  View, StyleSheet, FlatList, TextInput, Pressable,
  KeyboardAvoidingView, Platform, ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute, RouteProp, useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { format, isToday } from 'date-fns';

import { useAuth } from '../../contexts/AuthContext';
import {
  subscribeToMessages,
  sendMessage,
  markAsRead,
} from '../../services/chatService';
import { ChatMessage, ChatStackParamList } from '../../types';
import { Colors } from '../../constants/colors';
import { TypeScale } from '../../constants/typography';
import AppText from '../../components/common/AppText';

type ChatRoute = RouteProp<ChatStackParamList, 'Chat'>;

const formatMsgTime = (date: Date) =>
  isToday(date) ? format(date, 'h:mm a') : format(date, 'MMM d, h:mm a');

// ─── Message Bubble ───────────────────────────────────────────

interface BubbleProps {
  message: ChatMessage;
  isOwn: boolean;
  showName: boolean;
}

const Bubble: React.FC<BubbleProps> = ({ message, isOwn, showName }) => (
  <View style={[styles.bubbleRow, isOwn ? styles.bubbleRowOwn : styles.bubbleRowOther]}>
    {!isOwn && showName && (
      <AppText style={styles.senderName}>{message.senderName}</AppText>
    )}
    <View style={[styles.bubble, isOwn ? styles.bubbleOwn : styles.bubbleOther]}>
      <AppText style={[styles.bubbleText, isOwn ? styles.bubbleTextOwn : styles.bubbleTextOther]}>
        {message.text}
      </AppText>
      <AppText style={[styles.bubbleTime, isOwn ? styles.bubbleTimeOwn : styles.bubbleTimeOther]}>
        {formatMsgTime(message.createdAt)}
      </AppText>
    </View>
  </View>
);

// ─── Date Separator ───────────────────────────────────────────

const DateSeparator: React.FC<{ date: Date }> = ({ date }) => (
  <View style={styles.dateSep}>
    <View style={styles.dateSepLine} />
    <AppText style={styles.dateSepText}>
      {isToday(date) ? 'Today' : format(date, 'MMMM d, yyyy')}
    </AppText>
    <View style={styles.dateSepLine} />
  </View>
);

// ─── Main Component ───────────────────────────────────────────

const ChatScreen: React.FC = () => {
  const navigation = useNavigation();
  const route = useRoute<ChatRoute>();
  const { chatId, otherName } = route.params;
  const { user } = useAuth();

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  const listRef = useRef<FlatList>(null);

  // ─── Hide tab bar so it doesn't cover the input ───────────
  useFocusEffect(
    useCallback(() => {
      // ChatStack is the Messages tab child — one getParent() reaches the Tab Navigator
      const tabNav = navigation.getParent();
      tabNav?.setOptions({ tabBarStyle: { display: 'none' } });
      return () => tabNav?.setOptions({ tabBarStyle: undefined });
    }, [navigation])
  );

  // ─── Subscribe to messages + mark as read ─────────────────

  useEffect(() => {
    if (!user) return;
    const unsub = subscribeToMessages(chatId, (msgs) => {
      setMessages(msgs);
      setIsLoading(false);
    });
    // Mark this conversation as read when opened
    markAsRead(chatId, user.role).catch(() => {});
    return unsub;
  }, [chatId, user?.uid]);

  // ─── Auto-scroll to bottom on new messages ─────────────────

  useEffect(() => {
    if (messages.length > 0) {
      setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 80);
    }
  }, [messages.length]);

  // ─── Send ──────────────────────────────────────────────────

  const handleSend = useCallback(async () => {
    const text = inputText.trim();
    if (!text || !user || isSending) return;
    setInputText('');
    setIsSending(true);
    try {
      await sendMessage(chatId, user.uid, user.name, user.role, text);
    } finally {
      setIsSending(false);
    }
  }, [inputText, user, chatId, isSending]);

  // ─── Build items list with date separators ─────────────────

  type ListItem = { type: 'message'; msg: ChatMessage } | { type: 'date'; date: Date; key: string };

  const listItems: ListItem[] = [];
  let lastDate = '';
  for (const msg of messages) {
    const dateStr = format(msg.createdAt, 'yyyy-MM-dd');
    if (dateStr !== lastDate) {
      listItems.push({ type: 'date', date: msg.createdAt, key: `date-${dateStr}` });
      lastDate = dateStr;
    }
    listItems.push({ type: 'message', msg });
  }

  // ─── Render ────────────────────────────────────────────────

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable onPress={() => navigation.goBack()} style={styles.backBtn} android_ripple={{ color: 'rgba(255,255,255,0.3)', borderless: true }}>
          <Ionicons name="arrow-back" size={24} color={Colors.onPrimary} />
        </Pressable>
        <View style={styles.headerAvatar}>
          <AppText style={styles.headerAvatarText}>
            {otherName.split(' ').map((n) => n[0]).slice(0, 2).join('').toUpperCase()}
          </AppText>
        </View>
        <View style={{ flex: 1 }}>
          <AppText style={styles.headerName}>{otherName}</AppText>
          <AppText style={styles.headerSub}>
            {user?.role === 'nurse' ? 'Patient' : 'Your Nurse'}
          </AppText>
        </View>
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={0}
      >
        {/* Messages */}
        {isLoading ? (
          <View style={styles.center}>
            <ActivityIndicator color={Colors.primary} size="large" />
          </View>
        ) : (
          <FlatList
            ref={listRef}
            data={listItems}
            keyExtractor={(item) => item.type === 'date' ? item.key : item.msg.id}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
            onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: false })}
            ListEmptyComponent={
              <View style={styles.center}>
                <Ionicons name="chatbubble-ellipses-outline" size={48} color={Colors.outlineVariant} />
                <AppText style={styles.emptyText}>No messages yet. Say hello!</AppText>
              </View>
            }
            renderItem={({ item, index }) => {
              if (item.type === 'date') return <DateSeparator date={item.date} />;
              const { msg } = item;
              const isOwn = msg.senderId === user?.uid;
              // Show sender name if the previous message was from a different sender
              const prevItem = listItems[index - 1];
              const prevMsg = prevItem?.type === 'message' ? prevItem.msg : null;
              const showName = !isOwn && (!prevMsg || prevMsg.senderId !== msg.senderId);
              return <Bubble message={msg} isOwn={isOwn} showName={showName} />;
            }}
          />
        )}

        {/* Input bar */}
        <View style={styles.inputBar}>
          <TextInput
            style={styles.input}
            placeholder="Type a message..."
            placeholderTextColor={Colors.onSurfaceVariant}
            value={inputText}
            onChangeText={setInputText}
            multiline
            maxLength={1000}
            onSubmitEditing={Platform.OS === 'ios' ? handleSend : undefined}
          />
          <Pressable
            style={[styles.sendBtn, (!inputText.trim() || isSending) && styles.sendBtnDisabled]}
            onPress={handleSend}
            disabled={!inputText.trim() || isSending}
            android_ripple={{ color: Colors.primaryContainer, borderless: true }}
          >
            {isSending
              ? <ActivityIndicator size="small" color={Colors.onPrimary} />
              : <Ionicons name="send" size={20} color={Colors.onPrimary} />
            }
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  header: {
    backgroundColor: Colors.primary,
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 8, paddingVertical: 10, gap: 10,
  },
  backBtn: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  headerAvatar: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: Colors.primaryContainer,
    alignItems: 'center', justifyContent: 'center',
  },
  headerAvatarText: { ...TypeScale.labelLarge, color: Colors.onPrimaryContainer, fontWeight: '700' },
  headerName: { ...TypeScale.titleMedium, color: Colors.onPrimary },
  headerSub: { ...TypeScale.labelSmall, color: 'rgba(255,255,255,0.75)' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  emptyText: { ...TypeScale.bodyMedium, color: Colors.onSurfaceVariant },
  listContent: { paddingHorizontal: 16, paddingVertical: 12, flexGrow: 1, gap: 2 },

  // Date separator
  dateSep: { flexDirection: 'row', alignItems: 'center', marginVertical: 12, gap: 8 },
  dateSepLine: { flex: 1, height: 1, backgroundColor: Colors.outlineVariant },
  dateSepText: { ...TypeScale.labelSmall, color: Colors.onSurfaceVariant },

  // Bubbles
  bubbleRow: { marginVertical: 2 },
  bubbleRowOwn: { alignItems: 'flex-end' },
  bubbleRowOther: { alignItems: 'flex-start' },
  senderName: { ...TypeScale.labelSmall, color: Colors.secondary, marginBottom: 3, marginLeft: 4 },
  bubble: {
    maxWidth: '78%', paddingHorizontal: 14, paddingVertical: 10,
    borderRadius: 18,
  },
  bubbleOwn: {
    backgroundColor: Colors.primary,
    borderBottomRightRadius: 4,
  },
  bubbleOther: {
    backgroundColor: Colors.surfaceContainer,
    borderBottomLeftRadius: 4,
  },
  bubbleText: { ...TypeScale.bodyMedium, lineHeight: 20 },
  bubbleTextOwn: { color: Colors.onPrimary },
  bubbleTextOther: { color: Colors.onSurface },
  bubbleTime: { ...TypeScale.labelSmall, marginTop: 4, fontSize: 10 },
  bubbleTimeOwn: { color: 'rgba(255,255,255,0.65)', textAlign: 'right' },
  bubbleTimeOther: { color: Colors.onSurfaceVariant },

  // Input
  inputBar: {
    flexDirection: 'row', alignItems: 'flex-end', gap: 10,
    paddingHorizontal: 12, paddingTop: 10,
    paddingBottom: Platform.OS === 'ios' ? 28 : 12,
    backgroundColor: Colors.surfaceContainer,
    borderTopWidth: 1, borderTopColor: Colors.outlineVariant,
  },
  input: {
    flex: 1, backgroundColor: Colors.surface, borderRadius: 24,
    borderWidth: 1, borderColor: Colors.outlineVariant,
    paddingHorizontal: 16, paddingVertical: 10,
    ...TypeScale.bodyMedium, color: Colors.onSurface,
    maxHeight: 120,
  },
  sendBtn: {
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: Colors.primary,
    alignItems: 'center', justifyContent: 'center',
  },
  sendBtnDisabled: { backgroundColor: Colors.outlineVariant },
});

export default ChatScreen;
