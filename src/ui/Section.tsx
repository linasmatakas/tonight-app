import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { ButtonSize, ButtonVariant, IconSize, IconTone } from '#shared/types';
import { cn } from '#shared/utils/classNames';
import { Button } from './Button';
import { Divider } from './Divider';
import { Icon } from './Icon';
import { Stack } from './layout/Stack';

export interface SectionProps {
  /** Uppercase muted section heading label. */
  title: string;
  /** Section body content. */
  children: React.ReactNode;
  /** Renders the section header as an interactive disclosure button with a chevron. */
  collapsible?: boolean;
  /** Controlled expanded state for collapsible sections. */
  open?: boolean;
  /** Callback fired when a collapsible section toggles open or closed. */
  onOpenChange?: (open: boolean) => void;
  /** Renders a subtle horizontal divider above the section. */
  divided?: boolean;
  /** Additional CSS classes for the outer section wrapper. */
  className?: string;
}

/**
 * Titled content section with optional top divider and collapsible disclosure behavior.
 */
export function Section({
  title,
  children,
  collapsible = false,
  open,
  onOpenChange,
  divided = false,
  className,
}: SectionProps): React.ReactElement {
  const [internalOpen, setInternalOpen] = useState(false);
  const isControlled = open !== undefined;
  const isExpanded = !collapsible || (isControlled ? open : internalOpen);

  const actionToggle = () => {
    const next = !isExpanded;
    if (!isControlled) {
      setInternalOpen(next);
    }
    onOpenChange?.(next);
  };

  return (
    <section className={className}>
      <Stack sm>
        {divided && <Divider />}

        {collapsible ? (
          <Button
            type="button"
            variant={ButtonVariant.GHOST}
            size={ButtonSize.XS}
            fullWidth
            aria-expanded={isExpanded}
            onClick={actionToggle}
            rightIcon={
              <Icon
                icon={ChevronDown}
                size={IconSize.SM}
                tone={IconTone.MUTED}
                className={cn('transition-transform', isExpanded && 'rotate-180')}
              />
            }
            className="justify-between px-1 py-1 text-caption uppercase tracking-wider font-semibold hover:bg-transparent"
          >
            {title}
          </Button>
        ) : (
          <h4 className="text-caption uppercase tracking-wider font-semibold text-content-muted">{title}</h4>
        )}

        {isExpanded && children}
      </Stack>
    </section>
  );
}
