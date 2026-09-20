import { ActivityCategory, ActivityVibe, PlanScope, TimeSlot, AnonymousAuthor, User } from '../../src/types';

export interface StoredActivity {
  id: number;
  userId: number;
  title: string;
  description?: string;
  category: ActivityCategory;
  venueOrPlace?: string;
  venueAddress?: string;
  lat?: number;
  lng?: number;
  city?: string;
  region?: string;
  country?: string;
  scope?: PlanScope;
  timeSlot?: TimeSlot;
  vibe?: ActivityVibe;
  plusOnesCount: number;
  usedAlias?: boolean;
  anonymousAuthor?: AnonymousAuthor;
  createdAt: Date;
  date: string;
}

export interface SessionRecord {
  userId: number;
  createdAt: number;
  expiresAt: number;
  lastUsedAt: number;
}

export interface VerificationRecord {
  code: string;
  expiresAt: number;
  attempts: number;
  lastSentAt: number;
}

export interface DbSchema {
  activities: StoredActivity[];
  users: User[];
  plusOnes: Record<string, number[]>; // activityId -> array of userIds
  tokens: Record<string, SessionRecord>; // token -> SessionRecord
  passwords: Record<string, string>; // userId (stringified ID) -> bcrypt hash
  verificationCodes: Record<string, VerificationRecord>; // email -> record
}
