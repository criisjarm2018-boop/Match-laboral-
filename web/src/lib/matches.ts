import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import type {
  ChatMessage,
  MatchRecord,
  SwipeAction,
  WorkerProfile,
} from '../types/models';
import { db, isFirebaseConfigured } from './firebase';

function ensureDb() {
  if (!isFirebaseConfigured || !db) {
    throw new Error('Firebase no está configurado en el archivo .env.');
  }
  return db;
}

export function buildSwipeId(fromUserId: string, jobId: string, toUserId: string): string {
  return `${fromUserId}_${jobId}_${toUserId}`;
}

export function buildMatchId(jobId: string, workerId: string): string {
  return `${jobId}_${workerId}`;
}

export async function fetchActiveWorkerProfiles(): Promise<WorkerProfile[]> {
  if (!isFirebaseConfigured || !db) return [];
  const snap = await getDocs(
    query(collection(db, 'workerProfiles'), where('isActive', '==', true)),
  );
  return snap.docs.map((docSnap) => docSnap.data() as WorkerProfile);
}

export async function fetchUserSwipes(fromUserId: string): Promise<SwipeAction[]> {
  if (!isFirebaseConfigured || !db) return [];
  const snap = await getDocs(
    query(collection(db, 'swipes'), where('fromUserId', '==', fromUserId)),
  );
  return snap.docs.map((docSnap) => ({
    ...(docSnap.data() as Omit<SwipeAction, 'id'>),
    id: docSnap.id,
  }));
}

export async function fetchExistingSwipe(
  fromUserId: string,
  jobId: string,
  toUserId: string,
): Promise<SwipeAction | null> {
  if (!isFirebaseConfigured || !db) return null;
  const swipeRef = doc(db, 'swipes', buildSwipeId(fromUserId, jobId, toUserId));
  const snap = await getDoc(swipeRef);
  if (!snap.exists()) return null;
  return {
    ...(snap.data() as Omit<SwipeAction, 'id'>),
    id: snap.id,
  };
}

export interface RecordSwipeInput {
  fromUserId: string;
  fromRole: 'worker' | 'employer';
  toUserId: string;
  workerId: string;
  employerId: string;
  jobId: string;
  jobTitle: string;
  decision: 'like' | 'pass';
  score: number;
  criteriaSummary: string;
}

export interface RecordSwipeResult {
  matched: boolean;
  match: MatchRecord | null;
}

export async function recordSwipeAndCheckMatch(
  input: RecordSwipeInput,
): Promise<RecordSwipeResult> {
  const database = ensureDb();
  const swipeId = buildSwipeId(input.fromUserId, input.jobId, input.toUserId);

  await setDoc(doc(database, 'swipes', swipeId), {
    fromUserId: input.fromUserId,
    fromRole: input.fromRole,
    toUserId: input.toUserId,
    jobId: input.jobId,
    decision: input.decision,
    createdAt: serverTimestamp(),
  });

  if (input.decision !== 'like') {
    return { matched: false, match: null };
  }

  // Verificar si la otra parte ya expresó interés ('like') en la misma vacante.
  const reverseSwipeId = buildSwipeId(input.toUserId, input.jobId, input.fromUserId);
  const reverseSnap = await getDoc(doc(database, 'swipes', reverseSwipeId));

  if (!reverseSnap.exists()) {
    return { matched: false, match: null };
  }

  const reverseData = reverseSnap.data() as Partial<SwipeAction>;
  if (reverseData.decision !== 'like') {
    return { matched: false, match: null };
  }

  const matchId = buildMatchId(input.jobId, input.workerId);
  const matchRef = doc(database, 'matches', matchId);
  const existingMatchSnap = await getDoc(matchRef);

  if (existingMatchSnap.exists()) {
    return {
      matched: true,
      match: {
        ...(existingMatchSnap.data() as Omit<MatchRecord, 'id'>),
        id: existingMatchSnap.id,
      },
    };
  }

  const participantIds: [string, string] = [input.workerId, input.employerId];
  await setDoc(matchRef, {
    participantIds,
    workerId: input.workerId,
    employerId: input.employerId,
    jobId: input.jobId,
    jobTitle: input.jobTitle,
    score: Math.round(input.score),
    criteriaSummary: input.criteriaSummary,
    status: 'matched',
    createdAt: serverTimestamp(),
  });

  return {
    matched: true,
    match: {
      id: matchId,
      participantIds,
      workerId: input.workerId,
      employerId: input.employerId,
      jobId: input.jobId,
      jobTitle: input.jobTitle,
      score: Math.round(input.score),
      criteriaSummary: input.criteriaSummary,
      status: 'matched',
      createdAt: null,
    },
  };
}

export async function fetchMatchById(matchId: string): Promise<MatchRecord | null> {
  if (!isFirebaseConfigured || !db) return null;
  const snap = await getDoc(doc(db, 'matches', matchId));
  if (!snap.exists()) return null;
  return {
    ...(snap.data() as Omit<MatchRecord, 'id'>),
    id: snap.id,
  };
}

export function subscribeToUserMatches(
  userId: string,
  onUpdate: (matches: MatchRecord[]) => void,
  onError?: (error: Error) => void,
): Unsubscribe {
  if (!isFirebaseConfigured || !db) {
    onUpdate([]);
    return () => {};
  }

  const matchesQuery = query(
    collection(db, 'matches'),
    where('participantIds', 'array-contains', userId),
  );

  return onSnapshot(
    matchesQuery,
    (snapshot) => {
      const items = snapshot.docs.map((docSnap) => ({
        ...(docSnap.data() as Omit<MatchRecord, 'id'>),
        id: docSnap.id,
      }));
      items.sort((a, b) => {
        const aMs = a.createdAt?.toMillis?.() ?? Date.now();
        const bMs = b.createdAt?.toMillis?.() ?? Date.now();
        return bMs - aMs;
      });
      onUpdate(items);
    },
    (err) => {
      onError?.(err instanceof Error ? err : new Error('Error al leer coincidencias.'));
    },
  );
}

export function subscribeToMatchMessages(
  matchId: string,
  onUpdate: (messages: ChatMessage[]) => void,
  onError?: (error: Error) => void,
): Unsubscribe {
  if (!isFirebaseConfigured || !db) {
    onUpdate([]);
    return () => {};
  }

  const messagesQuery = query(
    collection(db, 'matches', matchId, 'messages'),
    orderBy('createdAt', 'asc'),
  );

  return onSnapshot(
    messagesQuery,
    (snapshot) => {
      const items = snapshot.docs.map((docSnap) => ({
        ...(docSnap.data() as Omit<ChatMessage, 'id'>),
        id: docSnap.id,
      }));
      onUpdate(items);
    },
    (err) => {
      onError?.(err instanceof Error ? err : new Error('Error al cargar mensajes.'));
    },
  );
}

export async function sendMatchMessage(
  matchId: string,
  senderId: string,
  text: string,
): Promise<void> {
  const database = ensureDb();
  const trimmed = text.trim();
  if (!trimmed) return;
  await addDoc(collection(database, 'matches', matchId, 'messages'), {
    senderId,
    text: trimmed.slice(0, 2000),
    createdAt: serverTimestamp(),
  });
}

export async function updateMatchStatus(
  matchId: string,
  status: 'matched' | 'archived' | 'blocked',
): Promise<void> {
  const database = ensureDb();
  await updateDoc(doc(database, 'matches', matchId), { status });
}

export async function submitReport(input: {
  reporterId: string;
  targetType: 'user' | 'job' | 'match';
  targetId: string;
  reason: string;
}): Promise<void> {
  const database = ensureDb();
  await addDoc(collection(database, 'reports'), {
    reporterId: input.reporterId,
    targetType: input.targetType,
    targetId: input.targetId,
    reason: input.reason.trim().slice(0, 500),
    status: 'open',
    createdAt: serverTimestamp(),
  });
}
