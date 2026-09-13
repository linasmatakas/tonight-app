import { ActivityCategory } from './category';
import { AddModalInitialData } from './activity';

export enum AuthPromptReasonEnum {
  CREATE = 'create',
  PLUS_ONE = 'plus_one',
  GENERAL = 'general',
}

export type AuthPromptReason = AuthPromptReasonEnum | `${AuthPromptReasonEnum}`;
export const AuthPromptReason = AuthPromptReasonEnum;

export enum ModalType {
  ADD_ACTIVITY = 'add_activity',
  CITY_SELECTOR = 'city_selector',
  AUTH = 'auth',
  NOTIFICATION = 'notification',
  VENUE_MAP = 'venue_map',
}

export interface VenueMapPayload {
  venue: string;
  city: string;
  activityTitle?: string;
  category?: ActivityCategory;
  lat?: number;
  lng?: number;
  address?: string;
}

export type ModalPayloadMap = {
  [ModalType.ADD_ACTIVITY]: AddModalInitialData | undefined;
  [ModalType.CITY_SELECTOR]: undefined;
  [ModalType.AUTH]: AuthPromptReason | undefined;
  [ModalType.NOTIFICATION]: undefined;
  [ModalType.VENUE_MAP]: VenueMapPayload;
};

export type ActiveModal =
  | { type: ModalType.ADD_ACTIVITY; payload?: AddModalInitialData }
  | { type: ModalType.CITY_SELECTOR; payload?: undefined }
  | { type: ModalType.AUTH; payload?: AuthPromptReason }
  | { type: ModalType.NOTIFICATION; payload?: undefined }
  | { type: ModalType.VENUE_MAP; payload: VenueMapPayload }
  | null;
