import { ActivityCategory, ScopeFilter } from './category';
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
  SUGGESTIONS = 'suggestions',
}

export enum ToastVariantEnum {
  SUCCESS = 'success',
  ERROR = 'error',
  WARNING = 'warning',
  INFO = 'info',
}

export type ToastVariant = ToastVariantEnum | `${ToastVariantEnum}`;
export const ToastVariant = ToastVariantEnum;

export enum NotificationModalSourceEnum {
  BANNER = 'banner',
  HEADER = 'header',
  SETTINGS = 'settings',
}

export type NotificationModalSource = NotificationModalSourceEnum | `${NotificationModalSourceEnum}`;
export const NotificationModalSource = NotificationModalSourceEnum;

export enum AuthModalModeEnum {
  INFO = 'info',
  LOGIN = 'login',
  REGISTER = 'register',
}

export type AuthModalMode = AuthModalModeEnum | `${AuthModalModeEnum}`;
export const AuthModalMode = AuthModalModeEnum;

export interface ToastData {
  message: string;
  subtext?: string;
  variant?: ToastVariant;
}

export interface CitySelectorPayload {
  initialQuery?: string;
}

export interface NotificationModalPayload {
  source?: NotificationModalSource;
}

export interface SuggestionsModalPayload {
  initialScope?: ScopeFilter;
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
  [ModalType.ADD_ACTIVITY]?: AddModalInitialData;
  [ModalType.CITY_SELECTOR]?: CitySelectorPayload;
  [ModalType.AUTH]?: AuthPromptReason;
  [ModalType.NOTIFICATION]?: NotificationModalPayload;
  [ModalType.VENUE_MAP]: VenueMapPayload;
  [ModalType.SUGGESTIONS]?: SuggestionsModalPayload;
};

export type ActiveModal =
  | { type: ModalType.ADD_ACTIVITY; payload?: AddModalInitialData }
  | { type: ModalType.CITY_SELECTOR; payload?: CitySelectorPayload }
  | { type: ModalType.AUTH; payload?: AuthPromptReason }
  | { type: ModalType.NOTIFICATION; payload?: NotificationModalPayload }
  | { type: ModalType.VENUE_MAP; payload: VenueMapPayload }
  | { type: ModalType.SUGGESTIONS; payload?: SuggestionsModalPayload }
  | undefined;
