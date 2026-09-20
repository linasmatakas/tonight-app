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
import {
  getActivitiesResponseSchema,
  getMyTonightActivitiesResponseSchema,
  addActivityResponseSchema,
  adoptIdeaResponseSchema,
} from '../../schemas/validation';

export const activitiesApi = {
  getActivities: (params: FetchActivitiesParams, signal?: AbortSignal) =>
    api.get<GetActivitiesResponse>('/api/activities', {
      params,
      signal,
      schema: getActivitiesResponseSchema,
    }),

  getMyTonightActivities: (userDate: string, signal?: AbortSignal) =>
    api.get<GetMyTonightActivitiesResponse>('/api/activities/my-tonight', {
      params: { userDate },
      signal,
      schema: getMyTonightActivitiesResponseSchema,
    }),

  addActivity: (payload: AddActivityRequest) =>
    api.post<AddActivityResponse>('/api/activities', payload, {
      schema: addActivityResponseSchema,
    }),

  togglePlusOne: (id: number, userDate: string) =>
    api.post<TogglePlusOneResponse>(`/api/activities/${id}/plus-one`, { userDate }),

  deleteActivity: (id: number) =>
    api.delete<DeleteActivityResponse>(`/api/activities/${id}`),

  adoptIdea: (activity: Activity) =>
    api.post<AdoptIdeaResponse>('/api/activities/adopt', { activity }, {
      schema: adoptIdeaResponseSchema,
    }),
};
