import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut as firebaseSignOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import {
  getOccupationById,
  OTHER_OCCUPATION_ID,
  type OccupationCategoryId,
} from '../data/occupations';
import { auth, db, googleProvider, isFirebaseConfigured } from '../lib/firebase';
import type { EmployerAccountType, UserAccount, UserRole } from '../types/models';

export interface RegisterPayload {
  email: string;
  password: string;
  fullName: string;
  role: Exclude<UserRole, 'admin'>;
  province: string;
  occupationId?: string;
  customOccupation?: string;
  employerType?: EmployerAccountType;
  companyName?: string;
}

interface AuthContextValue {
  firebaseUser: User | null;
  account: UserAccount | null;
  loading: boolean;
  isConfigured: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  register: (payload: RegisterPayload) => Promise<void>;
  signInWithGoogle: (defaultRole: Exclude<UserRole, 'admin'>, province: string) => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  signOut: () => Promise<void>;
  refreshAccount: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function mapFirebaseAuthError(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code)
      : '';

  switch (code) {
    case 'auth/invalid-email':
      return 'El correo electrónico no tiene un formato válido.';
    case 'auth/user-disabled':
      return 'Esta cuenta ha sido deshabilitada.';
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'Correo electrónico o contraseña incorrectos.';
    case 'auth/email-already-in-use':
      return 'Ya existe una cuenta registrada con este correo electrónico.';
    case 'auth/weak-password':
      return 'La contraseña debe tener al menos 6 caracteres.';
    case 'auth/popup-closed-by-user':
      return 'Se cerró la ventana de acceso con Google antes de completar.';
    case 'auth/network-request-failed':
      return 'No hay conexión con el servidor. Verifica tu internet.';
    case 'auth/too-many-requests':
      return 'Demasiados intentos seguidos. Espera unos minutos e inténtalo nuevamente.';
    default:
      return error instanceof Error && error.message
        ? error.message
        : 'Ocurrió un error al autenticar. Inténtalo de nuevo.';
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [account, setAccount] = useState<UserAccount | null>(null);
  const [loading, setLoading] = useState<boolean>(isFirebaseConfigured);

  const loadAccount = useCallback(async (uid: string): Promise<UserAccount | null> => {
    if (!db) return null;
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    return snap.data() as UserAccount;
  }, []);

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      setLoading(false);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (user) {
        try {
          const loaded = await loadAccount(user.uid);
          setAccount(loaded);
        } catch {
          setAccount(null);
        }
      } else {
        setAccount(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, [loadAccount]);

  const ensureConfigured = () => {
    if (!isFirebaseConfigured || !auth || !db) {
      throw new Error(
        'Firebase aún no está configurado en el archivo .env. Completa las variables VITE_FIREBASE_* para habilitar el acceso real.',
      );
    }
    return { authInstance: auth, dbInstance: db };
  };

  const signIn = useCallback(async (email: string, password: string) => {
    const { authInstance } = ensureConfigured();
    try {
      await signInWithEmailAndPassword(authInstance, email.trim(), password);
    } catch (error) {
      throw new Error(mapFirebaseAuthError(error));
    }
  }, []);

  const register = useCallback(async (payload: RegisterPayload) => {
    const { authInstance, dbInstance } = ensureConfigured();
    try {
      const credential = await createUserWithEmailAndPassword(
        authInstance,
        payload.email.trim(),
        payload.password,
      );
      await updateProfile(credential.user, {
        displayName: payload.fullName.trim(),
      });

      const occupationId = payload.occupationId || undefined;
      const occupationMeta = occupationId ? getOccupationById(occupationId) : undefined;
      const categoryId: OccupationCategoryId | undefined = occupationMeta?.categoryId;
      const customOccupation =
        occupationId === OTHER_OCCUPATION_ID ? payload.customOccupation?.trim() : undefined;

      const userDoc: Record<string, unknown> = {
        uid: credential.user.uid,
        email: payload.email.trim().toLowerCase(),
        fullName: payload.fullName.trim(),
        role: payload.role,
        province: payload.province,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      if (payload.role === 'worker' && occupationId) {
        userDoc.occupationId = occupationId;
        userDoc.categoryId = categoryId ?? 'otra';
        if (customOccupation) {
          userDoc.customOccupation = customOccupation;
        }
      }

      if (payload.role === 'employer') {
        userDoc.employerType = payload.employerType ?? 'company';
        if (payload.companyName?.trim()) {
          userDoc.companyName = payload.companyName.trim();
        }
      }

      await setDoc(doc(dbInstance, 'users', credential.user.uid), userDoc);

      if (payload.role === 'worker' && occupationId) {
        await setDoc(doc(dbInstance, 'workerProfiles', credential.user.uid), {
          uid: credential.user.uid,
          fullName: payload.fullName.trim(),
          occupationId,
          categoryId: categoryId ?? 'otra',
          ...(customOccupation ? { customOccupation } : {}),
          yearsExperience: 0,
          summary: '',
          skills: [],
          certifications: [],
          licenses: [],
          availability: 'Tiempo completo',
          expectedSalaryMin: 0,
          province: payload.province,
          isActive: true,
          updatedAt: serverTimestamp(),
        });
      } else if (payload.role === 'employer') {
        await setDoc(doc(dbInstance, 'employerProfiles', credential.user.uid), {
          uid: credential.user.uid,
          accountType: payload.employerType ?? 'company',
          displayName: payload.fullName.trim(),
          ...(payload.companyName?.trim() ? { companyName: payload.companyName.trim() } : {}),
          description: '',
          province: payload.province,
          verified: false,
          updatedAt: serverTimestamp(),
        });
      }

      const loaded = await loadAccount(credential.user.uid);
      setAccount(loaded);
    } catch (error) {
      throw new Error(mapFirebaseAuthError(error));
    }
  }, [loadAccount]);

  const signInWithGoogle = useCallback(
    async (defaultRole: Exclude<UserRole, 'admin'>, province: string) => {
      const { authInstance, dbInstance } = ensureConfigured();
      try {
        const result = await signInWithPopup(authInstance, googleProvider);
        const userRef = doc(dbInstance, 'users', result.user.uid);
        const existing = await getDoc(userRef);

        if (!existing.exists()) {
          const fullName = result.user.displayName?.trim() || 'Usuario Match Laboral';
          await setDoc(userRef, {
            uid: result.user.uid,
            email: (result.user.email ?? '').toLowerCase(),
            fullName,
            role: defaultRole,
            province: province || 'Panamá',
            ...(result.user.photoURL ? { photoURL: result.user.photoURL } : {}),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });

          if (defaultRole === 'employer') {
            await setDoc(doc(dbInstance, 'employerProfiles', result.user.uid), {
              uid: result.user.uid,
              accountType: 'company',
              displayName: fullName,
              description: '',
              province: province || 'Panamá',
              verified: false,
              updatedAt: serverTimestamp(),
            });
          }
        }

        const loaded = await loadAccount(result.user.uid);
        setAccount(loaded);
      } catch (error) {
        throw new Error(mapFirebaseAuthError(error));
      }
    },
    [loadAccount],
  );

  const resetPassword = useCallback(async (email: string) => {
    const { authInstance } = ensureConfigured();
    try {
      await sendPasswordResetEmail(authInstance, email.trim());
    } catch (error) {
      throw new Error(mapFirebaseAuthError(error));
    }
  }, []);

  const signOut = useCallback(async () => {
    if (!auth) return;
    await firebaseSignOut(auth);
    setAccount(null);
  }, []);

  const refreshAccount = useCallback(async () => {
    if (!firebaseUser) return;
    const loaded = await loadAccount(firebaseUser.uid);
    setAccount(loaded);
  }, [firebaseUser, loadAccount]);

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        account,
        loading,
        isConfigured: isFirebaseConfigured,
        signIn,
        register,
        signInWithGoogle,
        resetPassword,
        signOut,
        refreshAccount,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth debe utilizarse dentro de AuthProvider.');
  }
  return context;
}
