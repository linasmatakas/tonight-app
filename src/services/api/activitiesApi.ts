import { api } from '../apiClient';
import {
  FetchActivitiesParams,
  GetActivitiesResponse,
  GetMyTonightActivitiesResponse,
  AddActivityRequest,
  AddActivityResponse,
  TogglePlusOneResponse,
  DeleteActivityResponse,
} from '#shared/types';
import {
  getActivitiesResponseSchema,
  getMyTonightActivitiesResponseSchema,
  addActivityResponseSchema,
  togglePlusOneResponseSchema,
  deleteActivityResponseSchema,
} from '#shared/schemas/validation';

export const activitiesApi = {
  getActivities: (params: FetchActivitiesParams, cancelGroup?: string) =>
    api.get<GetActivitiesResponse>('/api/activities', {
      params,
      cancelGroup,
      schema: getActivitiesResponseSchema,
    }),

  getMyTonightActivities: (userDate: string, cancelGroup?: string) =>
    api.get<GetMyTonightActivitiesResponse>('/api/activities/my-tonight', {
      params: { userDate },
      cancelGroup,
      schema: getMyTonightActivitiesResponseSchema,
    }),

  addActivity: (payload: AddActivityRequest) =>
    api.post<AddActivityResponse>('/api/activities', payload, {
      schema: addActivityResponseSchema,
    }),

  togglePlusOne: (id: number, userDate: string) =>
    api.post<TogglePlusOneResponse>(`/api/activities/${id}/plus-one`, { userDate }, {
      schema: togglePlusOneResponseSchema,
    }),

  deleteActivity: (id: number) =>
    api.delete<DeleteActivityResponse>(`/api/activities/${id}`, {
      schema: deleteActivityResponseSchema,
    }),
};
