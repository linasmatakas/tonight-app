import { ActivityCategory, ScopeFilter } from './category';
import { AddModalInitialData } from './activity';

export interface BaseModalProps<T = undefined> {
  isOpen: boolean;
  onClose: () => void;
  payload?: T;
  onExitComplete?: () => void;
}

export enum AuthPromptReason {
  CREATE = 'create',
  PLUS_ONE = 'plus_one',
  GENERAL = 'general',
}

export enum ModalType {
  ADD_ACTIVITY = 'add_activity',
  CITY_SELECTOR = 'city_selector',
  AUTH = 'auth',
  NOTIFICATION = 'notification',
  VENUE_MAP = 'venue_map',
  SUGGESTIONS = 'suggestions',
}

export enum NotificationModalSource {
  BANNER = 'banner',
  HEADER = 'header',
  SETTINGS = 'settings',
}

export enum AuthModalMode {
  INFO = 'info',
  LOGIN = 'login',
  REGISTER = 'register',
}

export interface CitySelectorPayload {
  initialQuery?: string;
}

export interface NotificationModalPayload {
  source?: NotificationModalSource;
}

export interface VenueMapPayload {
  venue: string;
  city: string;
  activityTitle?: string;
  category?: ActivityCategory;
  lat?: number;
  lng?: number;
  address?: string;
  canPlanHere?: boolean;
}

export interface SuggestionsModalPayload {
  initialScope?: ScopeFilter;
}

export interface ModalPayloadMap {
  [ModalType.ADD_ACTIVITY]: AddModalInitialData | undefined;
  [ModalType.CITY_SELECTOR]: CitySelectorPayload | undefined;
  [ModalType.AUTH]: AuthPromptReason | undefined;
  [ModalType.NOTIFICATION]: NotificationModalPayload | undefined;
  [ModalType.VENUE_MAP]: VenueMapPayload | undefined;
  [ModalType.SUGGESTIONS]: SuggestionsModalPayload | undefined;
}

export interface ActiveModalState {
  readonly type: ModalType;
  readonly renderWith: <R>(
    renderModal: <K extends ModalType>(type: K, payload?: ModalPayloadMap[K]) => R
  ) => R;
}

export type ActiveModal = ActiveModalState | undefined;
