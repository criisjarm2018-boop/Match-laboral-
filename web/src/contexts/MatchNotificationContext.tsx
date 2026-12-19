import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { MatchCelebrationModal } from '../components/MatchCelebrationModal';
import { subscribeToUserMatches } from '../lib/matches';
import { fetchEmployerProfile, fetchWorkerProfile } from '../lib/profiles';
import type { MatchRecord } from '../types/models';
import { useAuth } from './AuthContext';

interface ActiveCelebration {
  match: MatchRecord;
  counterpartName: string;
}

interface MatchNotificationContextValue {
  celebrateMatch: (match: MatchRecord, counterpartName?: string) => void;
}

const MatchNotificationContext = createContext<MatchNotificationContextValue | undefined>(
  undefined,
);

function getSeenStorageKey(uid: string): string {
  return `match_laboral_seen_contracts_${uid}`;
}

function readSeenIds(uid: string): Set<string> {
  try {
    const raw = window.localStorage.getItem(getSeenStorageKey(uid));
    if (!raw) return new Set();
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? new Set(parsed.map(String)) : new Set();
  } catch {
    return new Set();
  }
}

function saveSeenIds(uid: string, ids: Set<string>): void {
  try {
    window.localStorage.setItem(getSeenStorageKey(uid), JSON.stringify(Array.from(ids)));
  } catch {
    // Si el almacenamiento local no está disponible, continuamos en memoria.
  }
}

export function MatchNotificationProvider({ children }: { children: ReactNode }) {
  const { firebaseUser } = useAuth();
  const [queue, setQueue] = useState<ActiveCelebration[]>([]);
  const seenRef = useRef<Set<string>>(new Set());
  const queuedIdsRef = useRef<Set<string>>(new Set());

  const resolveCounterpartName = useCallback(
    async (match: MatchRecord, currentUid: string): Promise<string> => {
      const isWorker = currentUid === match.workerId;
      try {
        if (isWorker) {
          const employer = await fetchEmployerProfile(match.employerId);
          return employer?.companyName || employer?.displayName || 'la empresa';
        }
        const worker = await fetchWorkerProfile(match.workerId);
        return worker?.fullName || 'el candidato';
      } catch {
        return isWorker ? 'la empresa' : 'el candidato';
      }
    },
    [],
  );

  const enqueueCelebration = useCallback(
    (uid: string, match: MatchRecord, counterpartName: string) => {
      if (queuedIdsRef.current.has(match.id)) return;
      queuedIdsRef.current.add(match.id);
      seenRef.current.add(match.id);
      saveSeenIds(uid, seenRef.current);
      setQueue((prev) => [...prev, { match, counterpartName }]);
    },
    [],
  );

  const celebrateMatch = useCallback(
    (match: MatchRecord, counterpartName?: string) => {
      if (!firebaseUser) return;
      if (counterpartName) {
        enqueueCelebration(firebaseUser.uid, match, counterpartName);
      } else {
        void resolveCounterpartName(match, firebaseUser.uid).then((name) => {
          enqueueCelebration(firebaseUser.uid, match, name);
        });
      }
    },
    [firebaseUser, enqueueCelebration, resolveCounterpartName],
  );

  // Escucha global en tiempo real: garantiza que AMBOS usuarios vean
  // la animación "Its` a CONTRACT" sin importar en qué página estén.
  useEffect(() => {
    if (!firebaseUser) {
      setQueue([]);
      seenRef.current = new Set();
      queuedIdsRef.current = new Set();
      return;
    }

    const uid = firebaseUser.uid;
    seenRef.current = readSeenIds(uid);

    const unsubscribe = subscribeToUserMatches(
      uid,
      (matches) => {
        const unseenActive = matches.filter(
          (m) =>
            m.status === 'matched' &&
            !seenRef.current.has(m.id) &&
            !queuedIdsRef.current.has(m.id),
        );

        unseenActive.forEach((match) => {
          void resolveCounterpartName(match, uid).then((name) => {
            enqueueCelebration(uid, match, name);
          });
        });
      },
      () => {
        // Silencioso si Firestore aún no está configurado.
      },
    );

    return () => unsubscribe();
  }, [firebaseUser, enqueueCelebration, resolveCounterpartName]);

  const current = queue[0] ?? null;

  const handleClose = () => {
    setQueue((prev) => prev.slice(1));
  };

  return (
    <MatchNotificationContext.Provider value={{ celebrateMatch }}>
      {children}
      {current && (
        <MatchCelebrationModal
          match={current.match}
          counterpartName={current.counterpartName}
          onClose={handleClose}
        />
      )}
    </MatchNotificationContext.Provider>
  );
}

export function useMatchNotifications(): MatchNotificationContextValue {
  const context = useContext(MatchNotificationContext);
  if (!context) {
    throw new Error(
      'useMatchNotifications debe utilizarse dentro de MatchNotificationProvider.',
    );
  }
  return context;
}
