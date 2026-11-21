import { api } from '#shared/services/apiClient';
import { activitiesContracts } from '#shared/schemas/activities';
import { FetchActivitiesParams, AddActivityRequest } from '#shared/types';

export const activitiesApi = {
  getActivities: (params: FetchActivitiesParams, cancelGroup?: string) =>
    api.call(activitiesContracts.getActivities, {
      query: params,
      cancelGroup,
    }),

  getMyTonightActivities: (userDate: string, cancelGroup?: string) =>
    api.call(activitiesContracts.getMyTonightActivities, {
      query: { userDate },
      cancelGroup,
    }),

  getActivityById: (id: number) =>
    api.call(activitiesContracts.getActivityById, {
      params: { id },
    }),

  addActivity: (payload: AddActivityRequest) =>
    api.call(activitiesContracts.addActivity, {
      body: payload,
    }),

  togglePlusOne: (id: number, userDate: string) =>
    api.call(activitiesContracts.togglePlusOne, {
      params: { id },
      body: { userDate },
    }),

  deleteActivity: (id: number) =>
    api.call(activitiesContracts.deleteActivity, {
      params: { id },
    }),
};
