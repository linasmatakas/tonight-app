import { api } from '../apiClient';
import { Activity, AddActivityPayload } from '../../types';

export interface FetchActivitiesParams {
  scope: string;
  city: string;
  region?: string;
  category: string;
  sort: string;
  userDate: string;
  q?: string;
  includePast?: boolean;
}

export const activitiesApi = {
  getActivities: (params: FetchActivitiesParams) =>
    api.get<{
      activities: Activity[];
      activeTonightDate?: string;
      cutoffHoursRemaining?: number;
      mySlotsUsed?: number;
      maxSlots?: number;
    }>('/api/activities', { params: params as unknown as Record<string, string | number | boolean | null | undefined> }),

  getMyTonightActivities: (userDate: string) =>
    api.get<{ activities: Activity[] }>('/api/activities/my-tonight', { params: { userDate } }),

  addActivity: (payload: AddActivityPayload & { date?: string; city?: string; region?: string }) =>
    api.post<{ success: boolean; activity: Activity }>('/api/activities', payload),

  togglePlusOne: (id: number, userDate: string) =>
    api.post<{ success: boolean; hasPlusOned: boolean; plusOnesCount: number }>(`/api/activities/${id}/plus-one`, { userDate }),

  deleteActivity: (id: number) =>
    api.delete<{ success: boolean; keptForOthers?: boolean }>(`/api/activities/${id}`),

  adoptIdea: (activity: Activity) =>
    api.post<{ success: boolean; activity: Activity }>('/api/activities/adopt', { activity }),
};
