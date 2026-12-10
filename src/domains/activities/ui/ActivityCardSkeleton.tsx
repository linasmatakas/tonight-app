import React from 'react';
import { Card, Divider, Skeleton, Stack, Row } from '#shared/ui';
import { SkeletonVariant } from '#shared/types';

export function ActivityCardSkeleton(): React.ReactElement {
  return (
    <Card padded>
      <Stack lg between className="h-full">
        <Stack md>
          <Row between>
            <Row sm>
              <Skeleton variant={SkeletonVariant.CIRCULAR} width={28} height={28} />
              <Skeleton width={90} height={14} />
            </Row>
            <Skeleton width={60} height={20} className="rounded-full" />
          </Row>
          <Skeleton width="85%" height={22} />
          <Skeleton width="95%" height={16} />
        </Stack>
        <Stack md>
          <Divider decorative />
          <Row between>
            <Skeleton width={110} height={20} className="rounded-compact" />
            <Row sm>
              <Skeleton width={32} height={32} className="rounded-compact" />
              <Skeleton width={80} height={32} className="rounded-control" />
            </Row>
          </Row>
        </Stack>
      </Stack>
    </Card>
  );
}
