import { deleteField, doc, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import {
  getOccupationById,
  OTHER_OCCUPATION_ID,
  type OccupationCategoryId,
} from '../data/occupations';
import type {
  AvailabilityType,
  EmployerAccountType,
  EmployerProfile,
  WorkerProfile,
} from '../types/models';
import { db, isFirebaseConfigured } from './firebase';

function ensureDb() {
  if (!isFirebaseConfigured || !db) {
    throw new Error('Firebase no está configurado en el archivo .env.');
  }
  return db;
}

export interface SaveWorkerProfileInput {
  fullName: string;
  photoURL?: string;
  resumeURL?: string;
  resumeFileName?: string;
  occupationId: string;
  customOccupation?: string;
  yearsExperience: number;
  summary: string;
  skills: string[];
  certifications: string[];
  licenses: string[];
  availability: AvailabilityType;
  expectedSalaryMin: number;
  expectedSalaryMax?: number;
  province: string;
  district?: string;
  isActive: boolean;
}

export async function fetchWorkerProfile(uid: string): Promise<WorkerProfile | null> {
  if (!isFirebaseConfigured || !db) return null;
  const snap = await getDoc(doc(db, 'workerProfiles', uid));
  if (!snap.exists()) return null;
  return snap.data() as WorkerProfile;
}

export async function saveWorkerProfile(
  uid: string,
  input: SaveWorkerProfileInput,
): Promise<void> {
  const database = ensureDb();
  const occupationMeta = getOccupationById(input.occupationId);
  const categoryId: OccupationCategoryId = occupationMeta?.categoryId ?? 'otra';
  const customOccupation =
    input.occupationId === OTHER_OCCUPATION_ID ? input.customOccupation?.trim() : undefined;

  const profileData: Record<string, unknown> = {
    uid,
    fullName: input.fullName.trim(),
    occupationId: input.occupationId,
    categoryId,
    yearsExperience: Math.max(0, Math.min(60, Number(input.yearsExperience) || 0)),
    summary: input.summary.trim(),
    skills: input.skills,
    certifications: input.certifications,
    licenses: input.licenses,
    availability: input.availability,
    expectedSalaryMin: Math.max(0, Number(input.expectedSalaryMin) || 0),
    province: input.province,
    isActive: input.isActive,
    updatedAt: serverTimestamp(),
  };

  if (customOccupation) profileData.customOccupation = customOccupation;
  if (input.photoURL) profileData.photoURL = input.photoURL;
  if (input.resumeURL) profileData.resumeURL = input.resumeURL;
  if (input.resumeFileName) profileData.resumeFileName = input.resumeFileName;
  if (input.expectedSalaryMax && input.expectedSalaryMax >= input.expectedSalaryMin) {
    profileData.expectedSalaryMax = Number(input.expectedSalaryMax);
  }
  if (input.district?.trim()) profileData.district = input.district.trim();

  await setDoc(doc(database, 'workerProfiles', uid), profileData);

  const userUpdates: Record<string, unknown> = {
    fullName: input.fullName.trim(),
    province: input.province,
    occupationId: input.occupationId,
    categoryId,
    customOccupation: customOccupation ?? deleteField(),
    photoURL: input.photoURL ? input.photoURL : deleteField(),
    updatedAt: serverTimestamp(),
  };

  await updateDoc(doc(database, 'users', uid), userUpdates);
}

export interface SaveEmployerProfileInput {
  accountType: EmployerAccountType;
  displayName: string;
  companyName?: string;
  industry?: string;
  logoURL?: string;
  description: string;
  province: string;
  website?: string;
}

export async function fetchEmployerProfile(uid: string): Promise<EmployerProfile | null> {
  if (!isFirebaseConfigured || !db) return null;
  const snap = await getDoc(doc(db, 'employerProfiles', uid));
  if (!snap.exists()) return null;
  return snap.data() as EmployerProfile;
}

export async function saveEmployerProfile(
  uid: string,
  input: SaveEmployerProfileInput,
): Promise<void> {
  const database = ensureDb();
  const existing = await getDoc(doc(database, 'employerProfiles', uid));
  const existingVerified = existing.exists()
    ? Boolean((existing.data() as EmployerProfile).verified)
    : false;

  const normalizedWebsite = input.website?.trim()
    ? /^https?:\/\//i.test(input.website.trim())
      ? input.website.trim()
      : `https://${input.website.trim()}`
    : undefined;

  const profileData: Record<string, unknown> = {
    uid,
    accountType: input.accountType,
    displayName: input.displayName.trim(),
    description: input.description.trim(),
    province: input.province,
    verified: existingVerified,
    updatedAt: serverTimestamp(),
  };

  if (input.accountType === 'company' && input.companyName?.trim()) {
    profileData.companyName = input.companyName.trim();
  }
  if (input.industry?.trim()) profileData.industry = input.industry.trim();
  if (input.logoURL) profileData.logoURL = input.logoURL;
  if (normalizedWebsite) profileData.website = normalizedWebsite;

  await setDoc(doc(database, 'employerProfiles', uid), profileData);

  const userUpdates: Record<string, unknown> = {
    fullName: input.displayName.trim(),
    province: input.province,
    employerType: input.accountType,
    companyName:
      input.accountType === 'company' && input.companyName?.trim()
        ? input.companyName.trim()
        : deleteField(),
    photoURL: input.logoURL ? input.logoURL : deleteField(),
    updatedAt: serverTimestamp(),
  };

  await updateDoc(doc(database, 'users', uid), userUpdates);
}

export function calculateWorkerProfileCompletion(profile: WorkerProfile | null): number {
  if (!profile) return 0;
  const checks = [
    Boolean(profile.fullName?.trim()),
    Boolean(profile.occupationId),
    Boolean(profile.summary?.trim().length >= 20),
    profile.yearsExperience > 0,
    profile.skills.length > 0,
    Boolean(profile.province),
    profile.expectedSalaryMin > 0,
    Boolean(profile.photoURL),
    Boolean(profile.resumeURL),
  ];
  const done = checks.filter(Boolean).length;
  return Math.round((done / checks.length) * 100);
}
