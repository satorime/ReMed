// ============================================================
// Chat Service
// Real-time messaging between assigned nurse and patient
// Firestore: chats/{nurseId_patientId}/messages/{messageId}
// ============================================================

import {
  collection,
  doc,
  getDoc,
  setDoc,
  addDoc,
  onSnapshot,
  query,
  where,
  orderBy,
  updateDoc,
  serverTimestamp,
  increment,
} from 'firebase/firestore';
import { db } from '../config/firebase';
import { ChatMessage, ChatConversation, UserRole } from '../types';

const CHATS_COL = 'chats';

// ─── Helpers ─────────────────────────────────────────────────

const toConversation = (id: string, data: any): ChatConversation => ({
  id,
  nurseId: data.nurseId ?? '',
  patientId: data.patientId ?? '',
  nurseName: data.nurseName ?? '',
  patientName: data.patientName ?? '',
  lastMessage: data.lastMessage ?? '',
  lastMessageAt: data.lastMessageAt?.toDate() ?? null,
  lastSenderId: data.lastSenderId ?? '',
  nurseUnread: data.nurseUnread ?? 0,
  patientUnread: data.patientUnread ?? 0,
  createdAt: data.createdAt?.toDate() ?? new Date(),
});

const toMessage = (id: string, data: any): ChatMessage => ({
  id,
  senderId: data.senderId ?? '',
  senderName: data.senderName ?? '',
  senderRole: data.senderRole ?? 'patient',
  text: data.text ?? '',
  createdAt: data.createdAt?.toDate() ?? new Date(),
});

// ─── Get or Create Chat ───────────────────────────────────────

/** Returns the chatId (creates the doc if it doesn't exist yet). */
export const getOrCreateChat = async (
  nurseId: string,
  patientId: string,
  nurseName: string,
  patientName: string
): Promise<string> => {
  const chatId = `${nurseId}_${patientId}`;
  const chatRef = doc(db, CHATS_COL, chatId);
  const snap = await getDoc(chatRef);
  if (!snap.exists()) {
    await setDoc(chatRef, {
      nurseId,
      patientId,
      nurseName,
      patientName,
      lastMessage: '',
      lastMessageAt: null,
      lastSenderId: '',
      nurseUnread: 0,
      patientUnread: 0,
      createdAt: serverTimestamp(),
    });
  }
  return chatId;
};

// ─── Send Message ─────────────────────────────────────────────

export const sendMessage = async (
  chatId: string,
  senderId: string,
  senderName: string,
  senderRole: UserRole,
  text: string
): Promise<void> => {
  const trimmed = text.trim();
  if (!trimmed) return;

  // Write message to subcollection
  await addDoc(collection(db, CHATS_COL, chatId, 'messages'), {
    senderId,
    senderName,
    senderRole,
    text: trimmed,
    createdAt: serverTimestamp(),
  });

  // Update chat doc: last message + increment the other side's unread count
  const unreadField = senderRole === 'nurse' ? 'patientUnread' : 'nurseUnread';
  await updateDoc(doc(db, CHATS_COL, chatId), {
    lastMessage: trimmed,
    lastMessageAt: serverTimestamp(),
    lastSenderId: senderId,
    [unreadField]: increment(1),
  });
};

// ─── Real-time Subscriptions ──────────────────────────────────

/** Subscribe to messages in a single chat (ordered oldest → newest). */
export const subscribeToMessages = (
  chatId: string,
  callback: (messages: ChatMessage[]) => void
): (() => void) => {
  const q = query(
    collection(db, CHATS_COL, chatId, 'messages'),
    orderBy('createdAt', 'asc')
  );
  return onSnapshot(q, (snap) => {
    callback(snap.docs.map((d) => toMessage(d.id, d.data())));
  });
};

/** Subscribe to all conversations for a nurse. */
export const subscribeToNurseConversations = (
  nurseId: string,
  callback: (conversations: ChatConversation[]) => void
): (() => void) => {
  const q = query(collection(db, CHATS_COL), where('nurseId', '==', nurseId));
  return onSnapshot(q, (snap) => {
    const convs = snap.docs.map((d) => toConversation(d.id, d.data()));
    convs.sort((a, b) => (b.lastMessageAt?.getTime() ?? 0) - (a.lastMessageAt?.getTime() ?? 0));
    callback(convs);
  });
};

/** Subscribe to the single conversation a patient has with their nurse. */
export const subscribeToPatientConversation = (
  patientId: string,
  callback: (conversation: ChatConversation | null) => void
): (() => void) => {
  const q = query(collection(db, CHATS_COL), where('patientId', '==', patientId));
  return onSnapshot(q, (snap) => {
    if (snap.empty) {
      callback(null);
    } else {
      callback(toConversation(snap.docs[0].id, snap.docs[0].data()));
    }
  });
};

// ─── Mark as Read ─────────────────────────────────────────────

export const markAsRead = async (chatId: string, role: UserRole): Promise<void> => {
  const field = role === 'nurse' ? 'nurseUnread' : 'patientUnread';
  await updateDoc(doc(db, CHATS_COL, chatId), { [field]: 0 });
};
