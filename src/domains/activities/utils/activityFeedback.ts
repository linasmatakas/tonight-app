import { Activity, AuthPromptReason, ToastVariant } from '#shared/types';

export enum ActivityMutationErrorCode {
  AUTH_REQUIRED = 'auth_required',
  SLOTS_FULL = 'slots_full',
  PLAN_EXPIRED = 'plan_expired',
  EDIT_LOCKED = 'edit_locked',
  ALREADY_IN_PLANS = 'already_in_plans',
  IN_FLIGHT = 'in_flight',
  REQUEST_FAILED = 'request_failed',
}

type ActivityMutationResult<TSuccess extends object = Record<never, never>> =
  | ({ ok: true; code?: undefined; error?: undefined } & TSuccess)
  | ({ ok: false; code: ActivityMutationErrorCode; error: string } & { [K in keyof TSuccess]?: undefined });

export type AddActivityResult = ActivityMutationResult<{ activity: Activity; slotsRemaining: number }>;

export type UpdateActivityResult = ActivityMutationResult<{ activity: Activity }>;

export type TogglePlusOneResult = ActivityMutationResult<{
  joined: boolean;
  alreadyJoined?: boolean;
  deleted?: boolean;
}>;

export type DeleteActivityResult = ActivityMutationResult<{ keptForOthers: boolean }>;

export type MoveSlotResult = ActivityMutationResult;

export interface ActivityMutationFeedback {
  toast?: {
    title: string;
    message?: string;
    variant: ToastVariant;
  };
  authPromptReason?: AuthPromptReason;
}

export function resolveAddActivityFeedback(res: AddActivityResult): ActivityMutationFeedback {
  if (res.ok) {
    return {
      toast: {
        title: 'Plan locked in for tonight! 🌙',
        message: `${res.slotsRemaining} slots remaining today.`,
        variant: ToastVariant.SUCCESS,
      },
    };
  }

  if (res.code === ActivityMutationErrorCode.AUTH_REQUIRED) {
    return {
      authPromptReason: AuthPromptReason.CREATE,
      toast: {
        title: 'Registration Required 🛡️',
        message: res.error,
        variant: ToastVariant.WARNING,
      },
    };
  }

  if (res.code === ActivityMutationErrorCode.SLOTS_FULL) {
    return {
      toast: {
        title: 'Daily limit reached',
        message: res.error,
        variant: ToastVariant.WARNING,
      },
    };
  }

  return {};
}

export function resolveUpdateActivityFeedback(res: UpdateActivityResult): ActivityMutationFeedback {
  if (res.ok) {
    return {
      toast: {
        title: 'Plan updated 🌙',
        message: 'Your tonight plan details were saved.',
        variant: ToastVariant.SUCCESS,
      },
    };
  }

  if (res.code === ActivityMutationErrorCode.AUTH_REQUIRED) {
    return {
      authPromptReason: AuthPromptReason.GENERAL,
      toast: {
        title: 'Registration Required 🛡️',
        message: res.error,
        variant: ToastVariant.WARNING,
      },
    };
  }

  return {};
}

export function resolveAdoptIdeaFeedback(res: AddActivityResult): ActivityMutationFeedback {
  if (res.ok) {
    return {
      toast: {
        title: 'Plan locked in for tonight! 🌙',
        message: `${res.slotsRemaining} slots remaining today.`,
        variant: ToastVariant.SUCCESS,
      },
    };
  }

  if (res.code === ActivityMutationErrorCode.AUTH_REQUIRED) {
    return {
      authPromptReason: AuthPromptReason.CREATE,
      toast: {
        title: 'Registration Required 🛡️',
        message: res.error,
        variant: ToastVariant.WARNING,
      },
    };
  }

  if (res.code === ActivityMutationErrorCode.SLOTS_FULL) {
    return {
      toast: {
        title: 'Itinerary full',
        message: res.error,
        variant: ToastVariant.WARNING,
      },
    };
  }

  if (res.code === ActivityMutationErrorCode.ALREADY_IN_PLANS) {
    return {
      toast: {
        title: 'Already in your plans',
        message: res.error,
        variant: ToastVariant.WARNING,
      },
    };
  }

  return {};
}

export function resolveTogglePlusOneFeedback(res: TogglePlusOneResult): ActivityMutationFeedback {
  if (res.ok) {
    if (res.alreadyJoined) {
      return {
        toast: {
          title: 'Already in your plans 🌙',
          message: 'You are already going to this tonight plan.',
          variant: ToastVariant.INFO,
        },
      };
    }

    if (res.deleted) {
      return {
        toast: {
          title: 'Plan deleted',
          message: 'Your plan was removed from tonight.',
          variant: ToastVariant.INFO,
        },
      };
    }

    return res.joined
      ? {
          toast: {
            title: 'Doing this too! 🔥',
            message: 'Locked into your tonight itinerary.',
            variant: ToastVariant.SUCCESS,
          },
        }
      : {
          toast: {
            title: 'Left plan',
            message: 'You freed up a slot in your tonight itinerary.',
            variant: ToastVariant.INFO,
          },
        };
  }

  if (res.code === ActivityMutationErrorCode.IN_FLIGHT) {
    return {};
  }

  if (res.code === ActivityMutationErrorCode.AUTH_REQUIRED) {
    return {
      authPromptReason: AuthPromptReason.PLUS_ONE,
      toast: {
        title: 'Registration Required 🛡️',
        message: res.error,
        variant: ToastVariant.WARNING,
      },
    };
  }

  if (res.code === ActivityMutationErrorCode.PLAN_EXPIRED) {
    return {
      toast: {
        title: 'Plan Closed',
        message: res.error,
        variant: ToastVariant.WARNING,
      },
    };
  }

  if (res.code === ActivityMutationErrorCode.SLOTS_FULL) {
    return {
      toast: {
        title: 'All 3 tonight slots full!',
        message: res.error,
        variant: ToastVariant.WARNING,
      },
    };
  }

  return {
    toast: {
      title: 'Could not update plan',
      message: res.error,
      variant: ToastVariant.ERROR,
    },
  };
}

export function resolveDeleteActivityFeedback(res: DeleteActivityResult): ActivityMutationFeedback {
  if (res.ok) {
    return res.keptForOthers
      ? {
          toast: {
            title: 'Slot freed 🌙',
            message: 'You left this plan. It remains active for the other planners.',
            variant: ToastVariant.INFO,
          },
        }
      : {
          toast: {
            title: 'Plan deleted',
            message: 'Your plan was removed from tonight.',
            variant: ToastVariant.INFO,
          },
        };
  }

  if (res.code === ActivityMutationErrorCode.IN_FLIGHT) {
    return {};
  }

  if (res.code === ActivityMutationErrorCode.AUTH_REQUIRED) {
    return {
      authPromptReason: AuthPromptReason.GENERAL,
      toast: {
        title: 'Registration Required 🛡️',
        message: res.error,
        variant: ToastVariant.WARNING,
      },
    };
  }

  return {
    toast: {
      title: 'Could not remove plan',
      message: res.error,
      variant: ToastVariant.ERROR,
    },
  };
}

export function resolveMoveSlotFeedback(res: MoveSlotResult): ActivityMutationFeedback {
  if (res.ok) {
    return {};
  }

  if (res.code === ActivityMutationErrorCode.IN_FLIGHT) {
    return {};
  }

  if (res.code === ActivityMutationErrorCode.AUTH_REQUIRED) {
    return {
      authPromptReason: AuthPromptReason.GENERAL,
      toast: {
        title: 'Registration Required 🛡️',
        message: res.error,
        variant: ToastVariant.WARNING,
      },
    };
  }

  return {
    toast: {
      title: 'Could not reorder plan',
      message: res.error,
      variant: ToastVariant.ERROR,
    },
  };
}
