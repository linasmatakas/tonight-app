import { api } from '../apiClient';
import {
  Activity,
  FetchActivitiesParams,
  GetActivitiesResponse,
  GetMyTonightActivitiesResponse,
  AddActivityRequest,
  AddActivityResponse,
  TogglePlusOneResponse,
  DeleteActivityResponse,
  AdoptIdeaResponse,
} from '../../types';

export const activitiesApi = {
  getActivities: (params: FetchActivitiesParams) =>
    api.get<GetActivitiesResponse>('/api/activities', { params }),

  getMyTonightActivities: (userDate: string) =>
    api.get<GetMyTonightActivitiesResponse>('/api/activities/my-tonight', { params: { userDate } }),

  addActivity: (payload: AddActivityRequest) =>
    api.post<AddActivityResponse>('/api/activities', payload),

  togglePlusOne: (id: number, userDate: string) =>
    api.post<TogglePlusOneResponse>(`/api/activities/${id}/plus-one`, { userDate }),

  deleteActivity: (id: number) =>
    api.delete<DeleteActivityResponse>(`/api/activities/${id}`),

  adoptIdea: (activity: Activity) =>
    api.post<AdoptIdeaResponse>('/api/activities/adopt', { activity }),
};
