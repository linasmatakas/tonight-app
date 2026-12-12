import React, { useMemo } from 'react';
import { useNavigate, useParams } from '@tanstack/react-router';
import { AlertTriangle, Compass, RotateCcw } from 'lucide-react';
import { ActivityCardMode, AppRoutePath, IconSize, IconTone, ModalMaxWidth, PlusOneAction } from '#shared/types';
import { useModal } from '#shared/store/ui';
import { useAuth } from '#domains/auth';
import { EmptyState, Icon, Modal, Row, Skeleton, Stack } from '#shared/ui';
import { useActivityDetail } from '../state/useActivityDetail';
import { useTonightItinerary } from '../store/useTonightItinerary';
import { buildTonightItineraryLookup, isActivityInTonightItinerary } from '../utils/itinerarySlots';
import { ActivityCard } from './ActivityCard';
import { useActivityActions } from './useActivityActions';

export interface ActivityDetailModalProps {
  activityId?: number;
  onClose?: () => void;
}

/**
 * Route-driven detail modal for `/activities/:id`, rendering `ActivityCard`
 * directly inside the standard dialog shell.
 */
export function ActivityDetailModal({
  activityId: activityIdProp,
  onClose: onCloseProp,
}: ActivityDetailModalProps = {}): React.ReactElement {
  const { activityId: paramId } = useParams({ strict: false }) as {
    activityId?: string;
  };
  const navigate = useNavigate();
  const isGlobalModalOpen = useModal((s) => s.isDialogOpen);
  const resolvedActivityId = activityIdProp ?? Number(paramId);

  const onClose = () => {
    if (onCloseProp) {
      onCloseProp();
      return;
    }
    void navigate({
      to: AppRoutePath.HOME,
      search: true,
      resetScroll: false,
    });
  };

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

  return (
    <Modal
      isOpen={!isGlobalModalOpen}
      onClose={onClose}
      maxWidth={ModalMaxWidth.XL}
      title={loading ? 'Loading plan...' : !hasActivity ? 'Plan unavailable' : undefined}
    >
      {loading ? (
        <Stack md>
          <Row sm>
            <Skeleton className="h-6 w-28 rounded-full" />
            <Skeleton className="h-6 w-20 rounded-full" />
          </Row>
          <Skeleton className="h-20 w-full rounded-control" />
          <Skeleton className="h-12 w-full rounded-control" />
        </Stack>
      ) : isNotFound ? (
        <EmptyState
          icon={<Icon icon={Compass} size={IconSize.XL} tone={IconTone.ACCENT} />}
          title="We couldn't find this tonight plan"
          description="It may have been removed by its author or the link may be invalid."
          action={{
            label: 'Back to Tonight Feed',
            onClick: onClose,
          }}
        />
      ) : loadError || !activity ? (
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
      ) : (
        <ActivityCard
          activity={activity}
          mode={ActivityCardMode.DETAIL}
          isDoingThis={isActivityInTonightItinerary(activity, itineraryLookup)}
          canPlanMore={mySlotsRemaining > 0}
          isAuthenticated={Boolean(user)}
          onTogglePlusOne={actionTogglePlusOne}
        />
      )}
    </Modal>
  );
}
