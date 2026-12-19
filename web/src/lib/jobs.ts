import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  where,
  type QueryConstraint,
} from 'firebase/firestore';
import {
  getOccupationById,
  OTHER_OCCUPATION_ID,
  type OccupationCategoryId,
} from '../data/occupations';
import type { AvailabilityType, JobPosting, JobStatus } from '../types/models';
import { db, isFirebaseConfigured } from './firebase';

export interface JobQueryFilters {
  categoryId?: OccupationCategoryId | '';
  occupationId?: string;
  province?: string;
  search?: string;
  maxResults?: number;
}

export interface SaveJobInput {
  employerId: string;
  companyName: string;
  title: string;
  occupationId: string;
  customOccupation?: string;
  description: string;
  requiredCriteria: string[];
  desiredCriteria: string[];
  salaryMin: number;
  salaryMax?: number;
  schedule: string;
  availability: AvailabilityType;
  province: string;
  district?: string;
  status: JobStatus;
}

function ensureDb() {
  if (!isFirebaseConfigured || !db) {
    throw new Error('Firebase no está configurado en el archivo .env.');
  }
  return db;
}

export async function fetchActiveJobs(filters: JobQueryFilters = {}): Promise<JobPosting[]> {
  if (!isFirebaseConfigured || !db) {
    return [];
  }

  const constraints: QueryConstraint[] = [where('status', '==', 'active')];

  if (filters.categoryId) {
    constraints.push(where('categoryId', '==', filters.categoryId));
  } else if (filters.province) {
    constraints.push(where('province', '==', filters.province));
  }

  constraints.push(orderBy('createdAt', 'desc'));
  constraints.push(limit(filters.maxResults ?? 24));

  const snapshot = await getDocs(query(collection(db, 'jobs'), ...constraints));
  const rawJobs = snapshot.docs.map((docSnap) => ({
    ...(docSnap.data() as Omit<JobPosting, 'id'>),
    id: docSnap.id,
  }));

  const normalizedSearch = filters.search?.trim().toLowerCase() ?? '';

  return rawJobs.filter((job) => {
    if (filters.occupationId && job.occupationId !== filters.occupationId) {
      return false;
    }
    if (filters.province && filters.categoryId && job.province !== filters.province) {
      return false;
    }
    if (normalizedSearch) {
      const haystack = [
        job.title,
        job.companyName,
        job.customOccupation ?? '',
        job.description,
        job.province,
        ...(job.requiredCriteria ?? []),
        ...(job.desiredCriteria ?? []),
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(normalizedSearch);
    }
    return true;
  });
}

export async function fetchJobById(jobId: string): Promise<JobPosting | null> {
  if (!isFirebaseConfigured || !db) return null;
  const snap = await getDoc(doc(db, 'jobs', jobId));
  if (!snap.exists()) return null;
  return {
    ...(snap.data() as Omit<JobPosting, 'id'>),
    id: snap.id,
  };
}

export async function fetchEmployerJobs(employerId: string): Promise<JobPosting[]> {
  if (!isFirebaseConfigured || !db) return [];
  const snapshot = await getDocs(
    query(collection(db, 'jobs'), where('employerId', '==', employerId)),
  );
  const items = snapshot.docs.map((docSnap) => ({
    ...(docSnap.data() as Omit<JobPosting, 'id'>),
    id: docSnap.id,
  }));

  // Ordenamos en cliente para no exigir un índice compuesto adicional en esta etapa.
  return items.sort((a, b) => {
    const aMs = a.createdAt?.toMillis?.() ?? 0;
    const bMs = b.createdAt?.toMillis?.() ?? 0;
    return bMs - aMs;
  });
}

function buildJobPayload(input: SaveJobInput): Record<string, unknown> {
  const occupationMeta = getOccupationById(input.occupationId);
  const categoryId: OccupationCategoryId = occupationMeta?.categoryId ?? 'otra';
  const customOccupation =
    input.occupationId === OTHER_OCCUPATION_ID ? input.customOccupation?.trim() : undefined;

  const payload: Record<string, unknown> = {
    employerId: input.employerId,
    companyName: input.companyName.trim(),
    title: input.title.trim(),
    occupationId: input.occupationId,
    categoryId,
    description: input.description.trim(),
    requiredCriteria: input.requiredCriteria,
    desiredCriteria: input.desiredCriteria,
    salaryMin: Math.max(0, Number(input.salaryMin) || 0),
    schedule: input.schedule.trim(),
    availability: input.availability,
    province: input.province,
    status: input.status,
    updatedAt: serverTimestamp(),
  };

  if (customOccupation) payload.customOccupation = customOccupation;
  if (input.salaryMax && input.salaryMax >= input.salaryMin) {
    payload.salaryMax = Number(input.salaryMax);
  }
  if (input.district?.trim()) payload.district = input.district.trim();

  return payload;
}

export async function createJobPosting(input: SaveJobInput): Promise<string> {
  const database = ensureDb();
  const payload = buildJobPayload(input);
  // firestore.rules exige status 'active' o 'draft' en creación.
  const safeStatus: JobStatus = input.status === 'draft' ? 'draft' : 'active';
  const docRef = await addDoc(collection(database, 'jobs'), {
    ...payload,
    status: safeStatus,
    createdAt: serverTimestamp(),
  });
  return docRef.id;
}

export async function updateJobPosting(
  jobId: string,
  input: SaveJobInput,
): Promise<void> {
  const database = ensureDb();
  const payload = buildJobPayload(input);
  await updateDoc(doc(database, 'jobs', jobId), payload);
}

export async function updateJobStatus(jobId: string, status: JobStatus): Promise<void> {
  const database = ensureDb();
  await updateDoc(doc(database, 'jobs', jobId), {
    status,
    updatedAt: serverTimestamp(),
  });
}

export async function deleteJobPosting(jobId: string): Promise<void> {
  const database = ensureDb();
  await deleteDoc(doc(database, 'jobs', jobId));
}

export function formatSalaryRange(min: number, max?: number): string {
  const formatter = new Intl.NumberFormat('es-PA', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  });
  if (max && max > min) {
    return `${formatter.format(min)} – ${formatter.format(max)} / mes`;
  }
  return `Desde ${formatter.format(min)} / mes`;
}

export const JOB_STATUS_LABELS: Record<JobStatus, string> = {
  active: 'Activa',
  draft: 'Borrador',
  paused: 'Pausada',
  closed: 'Cerrada',
};
