import React, { useEffect, useMemo, useRef } from 'react';
import { useNavigate, useParams } from '@tanstack/react-router';
import { AlertTriangle, Compass, RotateCcw } from 'lucide-react';
import {
  ActivityCardMode,
  ActivityDetailModalPayload,
  AppRoutePath,
  BaseModalProps,
  IconSize,
  IconTone,
  ModalMaxWidth,
  ModalType,
  PlusOneAction,
} from '#shared/types';
import { useModal } from '#shared/store/ui';
import { useAuth } from '#domains/auth';
import { EmptyState, Icon, Modal, Row, Skeleton, Stack } from '#shared/ui';
import { useActivityDetail } from '../state/useActivityDetail';
import { useTonightItinerary } from '../store/useTonightItinerary';
import { buildTonightItineraryLookup, isActivityInTonightItinerary } from '../utils/itinerarySlots';
import { ActivityCard } from './ActivityCard';
import { useActivityActions } from './useActivityActions';

export type ActivityDetailModalDialogProps = BaseModalProps<ActivityDetailModalPayload>;

/**
 * Dialog presentation for `/activities/:id`, hosted inside the shared `ModalContainer`
 * overlay stack so stacked modals (Auth, Venue Map, City Switch) share one backdrop and focus host.
 */
export function ActivityDetailModalDialog({
  isOpen,
  onClose,
  payload,
  onExitComplete,
}: ActivityDetailModalDialogProps): React.ReactElement {
  const resolvedActivityId = payload?.activityId ?? Number.NaN;
  const user = useAuth((s) => s.user);
  const authLoading = useAuth((s) => s.loading);
  const { myTonightActivities, mySlotsRemaining } = useTonightItinerary();
  const { runTogglePlusOne } = useActivityActions();

  const actionTogglePlusOne = async (id: number, action: PlusOneAction) => {
    const res = await runTogglePlusOne(id, action);
    if (res.ok && res.deleted) {
      onClose();
    }
  };

  const itineraryLookup = useMemo(() => buildTonightItineraryLookup(myTonightActivities), [myTonightActivities]);

  const { activity, loading, isFetching, isNotFound, loadError, refetch } = useActivityDetail({
    activityId: resolvedActivityId,
    authLoading,
  });

  const actionRetryDetail = () => {
    void refetch();
  };

  const hasActivity = !loading && !isNotFound && !loadError && Boolean(activity);
  let modalTitle: string | undefined;
  if (loading) {
    modalTitle = 'Loading plan...';
  } else if (!hasActivity) {
    modalTitle = 'Plan unavailable';
  }

  const renderBody = (): React.ReactNode => {
    if (loading) {
      return (
        <Stack md>
          <Row sm>
            <Skeleton className="h-6 w-28 rounded-full" />
            <Skeleton className="h-6 w-20 rounded-full" />
          </Row>
          <Skeleton className="h-20 w-full rounded-control" />
          <Skeleton className="h-12 w-full rounded-control" />
        </Stack>
      );
    }

    if (isNotFound) {
      return (
        <EmptyState
          icon={<Icon icon={Compass} size={IconSize.XL} tone={IconTone.ACCENT} />}
          title="We couldn't find this tonight plan"
          description="It may have been removed by its author or the link may be invalid."
          action={{
            label: 'Back to Tonight Feed',
            onClick: onClose,
          }}
        />
      );
    }

    if (loadError || !activity) {
      return (
        <EmptyState
          icon={<Icon icon={AlertTriangle} size={IconSize.XL} tone={IconTone.DANGER} />}
          title="Couldn’t load this tonight plan"
          description={loadError ?? 'Please try again in a moment.'}
          action={{
            label: isFetching ? 'Retrying...' : 'Try Again',
            icon: <Icon icon={RotateCcw} size={IconSize.SM} />,
            onClick: actionRetryDetail,
            isLoading: isFetching,
          }}
          secondaryAction={{
            label: 'Back to Tonight Feed',
            onClick: onClose,
          }}
        />
      );
    }

    return (
      <ActivityCard
        activity={activity}
        mode={ActivityCardMode.DETAIL}
        isDoingThis={isActivityInTonightItinerary(activity, itineraryLookup)}
        canPlanMore={mySlotsRemaining > 0}
        isAuthenticated={Boolean(user)}
        onTogglePlusOne={actionTogglePlusOne}
      />
    );
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      onExitComplete={onExitComplete}
      maxWidth={ModalMaxWidth.XL}
      title={modalTitle}
    >
      {renderBody()}
    </Modal>
  );
}

/**
 * Route-driven bridge for `/activities/:id` that registers `ActivityDetailModalDialog`
 * as the base overlay under the shared `ModalContainer` host.
 */
export function ActivityDetailModal(): undefined {
  const { activityId: paramId } = useParams({ strict: false }) as {
    activityId?: string;
  };
  const navigate = useNavigate();
  const resolvedActivityId = Number(paramId);
  const navigateRef = useRef(navigate);

  useEffect(() => {
    navigateRef.current = navigate;
  }, [navigate]);

  useEffect(() => {
    const actionDismissRoute = () => {
      void navigateRef.current({
        to: AppRoutePath.HOME,
        search: true,
        resetScroll: false,
      });
    };

    const entryId = useModal
      .getState()
      .registerRouteModal(ModalType.ACTIVITY_DETAIL, { activityId: resolvedActivityId }, actionDismissRoute);

    return () => {
      useModal.getState().unregisterRouteModal(entryId);
    };
  }, [resolvedActivityId]);

  return undefined;
}
