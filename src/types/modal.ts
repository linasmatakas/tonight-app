import { ActivityCategory, ScopeFilter } from './category';
import { AddModalInitialData, LocationKind } from './activity';
import { CityOption, UserLocation } from './city';

export interface BaseModalProps<T = undefined> {
  isOpen: boolean;
  isPrompt?: boolean;
  onClose: () => void;
  onResolve?: <TResult = boolean>(value: TResult) => void;
  payload?: T;
  onExitComplete?: () => void;
}

export enum AuthPromptReason {
  CREATE = 'create',
  PLUS_ONE = 'plus_one',
  GENERAL = 'general',
}

export enum ModalType {
  ACTIVITY_DETAIL = 'activity_detail',
  ADD_ACTIVITY = 'add_activity',
  CITY_SELECTOR = 'city_selector',
  CITY_SWITCH_CONFIRM = 'city_switch_confirm',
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
  RESET_PASSWORD = 'reset_password',
  DELETE_ACCOUNT = 'delete_account',
}

export interface ActivityDetailModalPayload {
  activityId: number;
}

export interface CitySwitchConfirmPayload {
  targetCity: CityOption;
  currentCity: UserLocation;
  venueName?: string;
}

export interface NotificationModalPayload {
  source?: NotificationModalSource;
}

export enum SlotAvailabilityStatus {
  AVAILABLE = 'available',
  FULL = 'full',
  ERROR = 'error',
}

export type AvailableSlotResult =
  | { status: SlotAvailabilityStatus.AVAILABLE; slot: number }
  | { status: SlotAvailabilityStatus.FULL }
  | { status: SlotAvailabilityStatus.ERROR; error: string };

export interface VenueMapPayload {
  venue: string;
  city: string;
  activityTitle?: string;
  category?: ActivityCategory;
  lat?: number;
  lng?: number;
  address?: string;
  locationKind?: LocationKind;
  canPlanHere?: boolean;
  resolveAvailableSlot: () => Promise<AvailableSlotResult>;
}

export interface SuggestionsModalPayload {
  initialScope?: ScopeFilter;
}

export interface AuthModalPayload {
  reason?: AuthPromptReason;
}

export interface ModalPayloadMap {
  [ModalType.ACTIVITY_DETAIL]: ActivityDetailModalPayload | undefined;
  [ModalType.ADD_ACTIVITY]: AddModalInitialData | undefined;
  [ModalType.CITY_SELECTOR]: undefined;
  [ModalType.CITY_SWITCH_CONFIRM]: CitySwitchConfirmPayload | undefined;
  [ModalType.AUTH]: AuthModalPayload | undefined;
  [ModalType.NOTIFICATION]: NotificationModalPayload | undefined;
  [ModalType.VENUE_MAP]: VenueMapPayload | undefined;
  [ModalType.SUGGESTIONS]: SuggestionsModalPayload | undefined;
}

export interface ActiveModalState {
  readonly id: number;
  readonly type: ModalType;
  readonly isPrompt?: boolean;
  readonly onDismiss?: () => void;
  readonly renderWith: <R>(renderModal: <K extends ModalType>(type: K, payload?: ModalPayloadMap[K]) => R) => R;
}

export type ActiveModal = ActiveModalState | undefined;
