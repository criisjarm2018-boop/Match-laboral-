import type { Timestamp } from 'firebase/firestore';
import type { OccupationCategoryId } from '../data/occupations';

export type UserRole = 'worker' | 'employer' | 'admin';

export type EmployerAccountType = 'personal' | 'company';

export type AvailabilityType =
  | 'Tiempo completo'
  | 'Medio tiempo'
  | 'Por turnos'
  | 'Fines de semana'
  | 'Por proyecto';

export interface UserAccount {
  uid: string;
  email: string;
  fullName: string;
  role: UserRole;
  province: string;
  occupationId?: string;
  categoryId?: OccupationCategoryId;
  customOccupation?: string;
  employerType?: EmployerAccountType;
  companyName?: string;
  photoURL?: string;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface WorkerProfile {
  uid: string;
  fullName: string;
  photoURL?: string;
  resumeURL?: string;
  resumeFileName?: string;
  occupationId: string;
  categoryId: OccupationCategoryId;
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
  updatedAt: Timestamp | null;
}

export interface EmployerProfile {
  uid: string;
  accountType: EmployerAccountType;
  displayName: string;
  companyName?: string;
  industry?: string;
  logoURL?: string;
  description: string;
  province: string;
  website?: string;
  verified?: boolean;
  updatedAt: Timestamp | null;
}

export type JobStatus = 'active' | 'draft' | 'paused' | 'closed';

export interface JobPosting {
  id: string;
  employerId: string;
  companyName: string;
  title: string;
  occupationId: string;
  categoryId: OccupationCategoryId;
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
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface SwipeAction {
  id: string;
  fromUserId: string;
  fromRole: Exclude<UserRole, 'admin'>;
  toUserId: string;
  jobId: string;
  decision: 'like' | 'pass';
  createdAt: Timestamp | null;
}

export interface MatchCriterion {
  label: string;
  matched: boolean;
  weight: number;
  detail: string;
}

export interface MatchScoreBreakdown {
  percentage: number;
  criteria: MatchCriterion[];
  summary: string;
}

export interface MatchRecord {
  id: string;
  participantIds: [string, string];
  workerId: string;
  employerId: string;
  jobId: string;
  jobTitle: string;
  score: number;
  criteriaSummary: string;
  status: 'matched' | 'archived' | 'blocked';
  createdAt: Timestamp | null;
}

export interface ChatMessage {
  id: string;
  senderId: string;
  text: string;
  createdAt: Timestamp | null;
}

export interface ReportRecord {
  id: string;
  reporterId: string;
  targetType: 'user' | 'job' | 'match';
  targetId: string;
  reason: string;
  status: 'open' | 'reviewed' | 'resolved';
  createdAt: Timestamp | null;
}
