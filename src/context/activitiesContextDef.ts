import { createContext } from 'react';
import { Activity, AddActivityRequest } from '#shared/types';

export interface ActivitySlots {
  used: number;
  max: number;
  remaining: number;
}

export interface ActivitiesContextType {
  activities: Activity[];
  myTonightActivities: Activity[];
  loading: boolean;
  activeTonightDate: string;
  cutoffHoursRemaining: number;
  slots: ActivitySlots;
  mySlotsUsed: number;
  mySlotsRemaining: number;
  maxSlots: number;
  refreshActivities: () => Promise<void>;
  addActivity: (payload: AddActivityRequest) => Promise<{ success: boolean; activity?: Activity; error?: string }>;
  togglePlusOne: (id: number) => Promise<void>;
  deleteActivity: (id: number) => Promise<void>;
  adoptIdea: (activity: Activity) => Promise<{ success: boolean; error?: string }>;
}

export const ActivitiesContext = createContext<ActivitiesContextType | undefined>(undefined);
