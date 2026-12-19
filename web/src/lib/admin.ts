import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  serverTimestamp,
  updateDoc,
} from 'firebase/firestore';
import type {
  EmployerProfile,
  JobPosting,
  JobStatus,
  MatchRecord,
  ReportRecord,
  UserAccount,
  UserRole,
} from '../types/models';
import { db, isFirebaseConfigured } from './firebase';

export interface CustomCategoryRecord {
  id: string;
  name: string;
  description: string;
  active: boolean;
}

export interface AdminSnapshotData {
  users: UserAccount[];
  employers: EmployerProfile[];
  jobs: JobPosting[];
  matches: MatchRecord[];
  reports: ReportRecord[];
  customCategories: CustomCategoryRecord[];
}

function ensureDb() {
  if (!isFirebaseConfigured || !db) {
    throw new Error('Firebase no está configurado en el archivo .env.');
  }
  return db;
}

export async function fetchAdminSnapshot(): Promise<AdminSnapshotData> {
  const database = ensureDb();

  const [usersSnap, employersSnap, jobsSnap, matchesSnap, reportsSnap, categoriesSnap] =
    await Promise.all([
      getDocs(collection(database, 'users')),
      getDocs(collection(database, 'employerProfiles')),
      getDocs(collection(database, 'jobs')),
      getDocs(collection(database, 'matches')),
      getDocs(collection(database, 'reports')),
      getDocs(collection(database, 'categories')),
    ]);

  const users = usersSnap.docs.map((d) => d.data() as UserAccount);
  const employers = employersSnap.docs.map((d) => d.data() as EmployerProfile);
  const jobs = jobsSnap.docs.map((d) => ({
    ...(d.data() as Omit<JobPosting, 'id'>),
    id: d.id,
  }));
  const matches = matchesSnap.docs.map((d) => ({
    ...(d.data() as Omit<MatchRecord, 'id'>),
    id: d.id,
  }));
  const reports = reportsSnap.docs.map((d) => ({
    ...(d.data() as Omit<ReportRecord, 'id'>),
    id: d.id,
  }));
  const customCategories = categoriesSnap.docs.map((d) => ({
    ...(d.data() as Omit<CustomCategoryRecord, 'id'>),
    id: d.id,
  }));

  jobs.sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
  matches.sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
  reports.sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));

  return { users, employers, jobs, matches, reports, customCategories };
}

export async function adminUpdateUserRole(uid: string, role: UserRole): Promise<void> {
  const database = ensureDb();
  await updateDoc(doc(database, 'users', uid), {
    role,
    updatedAt: serverTimestamp(),
  });
}

export async function adminSetEmployerVerified(uid: string, verified: boolean): Promise<void> {
  const database = ensureDb();
  await updateDoc(doc(database, 'employerProfiles', uid), {
    verified,
    updatedAt: serverTimestamp(),
  });
}

export async function adminUpdateJobStatus(jobId: string, status: JobStatus): Promise<void> {
  const database = ensureDb();
  await updateDoc(doc(database, 'jobs', jobId), {
    status,
    updatedAt: serverTimestamp(),
  });
}

export async function adminDeleteJob(jobId: string): Promise<void> {
  const database = ensureDb();
  await deleteDoc(doc(database, 'jobs', jobId));
}

export async function adminUpdateMatchStatus(
  matchId: string,
  status: MatchRecord['status'],
): Promise<void> {
  const database = ensureDb();
  await updateDoc(doc(database, 'matches', matchId), { status });
}

export async function adminDeleteMatch(matchId: string): Promise<void> {
  const database = ensureDb();
  await deleteDoc(doc(database, 'matches', matchId));
}

export async function adminUpdateReportStatus(
  reportId: string,
  status: ReportRecord['status'],
): Promise<void> {
  const database = ensureDb();
  await updateDoc(doc(database, 'reports', reportId), { status });
}

export async function adminAddCustomCategory(
  name: string,
  description: string,
): Promise<string> {
  const database = ensureDb();
  const ref = await addDoc(collection(database, 'categories'), {
    name: name.trim(),
    description: description.trim(),
    active: true,
    createdAt: serverTimestamp(),
  });
  return ref.id;
}

export async function adminDeleteCustomCategory(categoryId: string): Promise<void> {
  const database = ensureDb();
  await deleteDoc(doc(database, 'categories', categoryId));
}
