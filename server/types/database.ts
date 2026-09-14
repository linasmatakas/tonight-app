import { Activity, User } from '../../src/types';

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
  activities: Activity[];
  users: User[];
  plusOnes: Record<string, number[]>; // activityId -> array of userIds
  tokens: Record<string, SessionRecord>; // token -> SessionRecord
  passwords: Record<string, string>; // userId (stringified ID) -> bcrypt hash
  verificationCodes: Record<string, VerificationRecord>; // email -> record
}
