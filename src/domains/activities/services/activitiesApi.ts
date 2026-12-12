import { api } from '#shared/services/apiClient';
import { activitiesContracts } from '#shared/schemas/activities';
import {
  FetchActivitiesMapParams,
  FetchActivitiesParams,
  AddActivityRequest,
  MoveTonightSlotRequest,
  PlusOneAction,
} from '#shared/types';

export const activitiesApi = {
  getActivities: (params: FetchActivitiesParams, cancelGroup?: string) =>
    api.call(activitiesContracts.getActivities, {
      query: params,
      cancelGroup,
    }),

  getActivitiesMap: (params: FetchActivitiesMapParams, cancelGroup?: string) =>
    api.call(activitiesContracts.getActivitiesMap, {
      query: params,
      cancelGroup,
    }),

  getMyTonightActivities: (userDate: string, cancelGroup?: string) =>
    api.call(activitiesContracts.getMyTonightActivities, {
      query: { userDate },
      cancelGroup,
    }),

  moveTonightSlot: (payload: MoveTonightSlotRequest) =>
    api.call(activitiesContracts.moveTonightSlot, {
      body: payload,
    }),

  getActivityById: (id: number) =>
    api.call(activitiesContracts.getActivityById, {
      params: { id },
    }),

  addActivity: (payload: AddActivityRequest) =>
    api.call(activitiesContracts.addActivity, {
      body: payload,
    }),

  togglePlusOne: (id: number, userDate: string, action: PlusOneAction) =>
    api.call(activitiesContracts.togglePlusOne, {
      params: { id },
      body: {
        action,
        userDate,
      },
    }),

  deleteActivity: (id: number) =>
    api.call(activitiesContracts.deleteActivity, {
      params: { id },
    }),
};
