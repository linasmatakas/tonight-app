import React from 'react';
import { ArrowUp } from 'lucide-react';
import { useScrollUpIntent } from '#shared/hooks/ui';
import { Icon, IconButton, Tooltip } from '#shared/ui';
import { ButtonSize, ButtonVariant, IconSize, TooltipPlacement } from '#shared/types';
import { cn } from '#shared/utils/classNames';
import { BACK_TO_TOP_SCROLL_CONFIG } from '../utils/feedWaveConfig';

/**
 * Floating corner back-to-top trigger that reveals only on sustained upward
 * scroll intent past the initial viewport threshold.
 */
export function BackToTopButton() {
  const { visible, scrollToTop } = useScrollUpIntent({
    minScrollPx: BACK_TO_TOP_SCROLL_CONFIG.MIN_SCROLL_PX,
    upDeltaPx: BACK_TO_TOP_SCROLL_CONFIG.UP_DELTA_PX,
    downDeltaPx: BACK_TO_TOP_SCROLL_CONFIG.DOWN_DELTA_PX,
  });

  const actionScrollTop = () => {
    scrollToTop();
  };

  return (
    <div
      className={cn(
        'fixed bottom-5 right-5 z-header transition-all duration-200 motion-reduce:transition-none',
        visible ? 'opacity-100 translate-y-0 pointer-events-auto' : 'opacity-0 translate-y-3 pointer-events-none',
      )}
    >
      <Tooltip placement={TooltipPlacement.LEFT} content="Back to top" disabled={!visible}>
        <IconButton
          variant={ButtonVariant.GHOST}
          size={ButtonSize.LG}
          tabIndex={visible ? 0 : -1}
          onClick={actionScrollTop}
          aria-label="Back to top"
          className="rounded-full border border-line-default bg-surface-secondary text-accent-content hover:border-accent-line hover:bg-surface-tertiary neon-surface-sheen"
          icon={<Icon icon={ArrowUp} size={IconSize.MD} />}
        />
      </Tooltip>
    </div>
  );
}
