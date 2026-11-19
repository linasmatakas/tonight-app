import React from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { Bell } from 'lucide-react';
import { Toast, Button } from '#shared/ui';
import { ToastVariant, ButtonVariant, ButtonSize, type ToastItem } from '#shared/types';
import { useToast } from '#shared/hooks';
import { ToastProvider } from '#context/ToastContext';
import { ToastContainer } from '#shell';
import { SnippetBox, type DocVariantItem } from '../storybookDocs';
import { playToast } from './Toast.play';

// ============================================================================
// Shared Story Harnesses & Fixtures
// ============================================================================

const actionNoopCta = () => undefined;
const actionNoopDismiss = () => undefined;

interface ToastPlaygroundProps {
  variant: ToastVariant;
  message: string;
  subtext?: string;
  actionLabel?: string;
}

/**
 * Imperative notification banner dispatched via `useToast()` with pause-on-hover
 * progress bar, optional CTA button, and automatic `status` vs `alert` ARIA roles.
 */
const ToastTriggerDemo: React.FC<ToastPlaygroundProps> = ({
  variant = ToastVariant.SUCCESS,
  message = 'Evening Plan Published',
  subtext = 'Your plan is now visible to nearby members in Tokyo.',
  actionLabel = 'View Plan',
}) => {
  const { triggerToast } = useToast();

  const actionFireToast = () => {
    triggerToast(message, subtext, variant, {
      action: actionLabel
        ? {
            label: actionLabel,
            onClick: actionNoopCta,
          }
        : undefined,
    });
  };

  const previewToast: ToastItem = {
    id: `preview-${variant}`,
    variant,
    message,
    subtext,
    duration: 100000,
    dismissible: true,
    createdAt: 1700000000000,
    action: actionLabel ? { label: actionLabel, onClick: actionNoopCta } : undefined,
  };

  return (
    <div className="space-y-5 max-w-md">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-4 rounded-xl border border-zinc-800 bg-zinc-900/60">
        <div>
          <p className="text-xs font-semibold text-zinc-100">Live In-App Toast Dispatcher</p>
          <p className="text-[11px] text-zinc-400 mt-0.5">
            Click to dispatch notification via <code>triggerToast()</code>
          </p>
        </div>
        <Button
          variant={ButtonVariant.PRIMARY}
          size={ButtonSize.SM}
          onClick={actionFireToast}
          leftIcon={<Bell className="h-3.5 w-3.5" />}
        >
          Trigger Toast
        </Button>
      </div>

      <div>
        <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400 mb-2">
          Rendered Toast Card Preview
        </p>
        <Toast toast={previewToast} onDismiss={actionNoopDismiss} />
      </div>
    </div>
  );
};

const ToastDocsVariantItem: React.FC<ToastPlaygroundProps> = ({
  variant,
  message,
  subtext,
  actionLabel,
}) => {
  const { triggerToast } = useToast();

  const actionFire = () => {
    triggerToast(message, subtext, variant, {
      action: actionLabel ? { label: actionLabel, onClick: actionNoopCta } : undefined,
    });
  };

  const sampleToast: ToastItem = {
    id: `doc-${variant}`,
    variant,
    message,
    subtext,
    duration: 100000,
    dismissible: true,
    createdAt: 1700000000000,
    action: actionLabel ? { label: actionLabel, onClick: actionNoopCta } : undefined,
  };

  return (
    <div className="space-y-3 max-w-md">
      <div className="flex items-center justify-between gap-3">
        <Button
          variant={ButtonVariant.SECONDARY}
          size={ButtonSize.XS}
          onClick={actionFire}
          leftIcon={<Bell className="h-3 w-3" />}
        >
          Dispatch Live Toast
        </Button>
        <span className="text-[11px] text-zinc-400">Click to preview animated banner</span>
      </div>
      <Toast toast={sampleToast} onDismiss={actionNoopDismiss} />
    </div>
  );
};

// ============================================================================
// Docs Variants (Component Examples & Variants)
// ============================================================================

const toastVariants: DocVariantItem[] = [
  {
    title: 'Imperative Toast Dispatcher (useToast)',
    description:
      'Call `triggerToast(message, subtext, variant, options)` from `useToast()` to enqueue notifications with pause-on-hover countdown bars.',
    render: () => (
      <ToastDocsVariantItem
        variant={ToastVariant.SUCCESS}
        message="Evening Plan Published"
        subtext="Your plan is now visible to nearby members in Tokyo."
        actionLabel="View Plan"
      />
    ),
    code: `const { triggerToast } = useToast();

triggerToast(
  'Evening Plan Published',
  'Your plan is now visible to nearby members in Tokyo.',
  ToastVariant.SUCCESS,
  { action: { label: 'View Plan', onClick: actionNoopCta } }
);`,
  },
  {
    title: 'Semantic Variants Showcase (SUCCESS, INFO, WARNING, ERROR)',
    description:
      '`SUCCESS` and `INFO` announce politely via `role="status"`, while `WARNING` and `ERROR` escalate to `role="alert"` (`aria-live="assertive"`).',
    render: () => (
      <SnippetBox className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Toast
          toast={{
            id: 'showcase-success',
            variant: ToastVariant.SUCCESS,
            message: 'Evening Plan Published',
            subtext: 'Your plan is now live on the Tokyo tonight board.',
            duration: 100000,
            dismissible: true,
            createdAt: 1700000000000,
            action: { label: 'View Plan', onClick: actionNoopCta },
          }}
          onDismiss={actionNoopDismiss}
        />
        <Toast
          toast={{
            id: 'showcase-info',
            variant: ToastVariant.INFO,
            message: '3 New Nooks Nearby',
            subtext: 'Late-night jazz spots in Ebisu matched your preferences.',
            duration: 100000,
            dismissible: true,
            createdAt: 1700000000000,
          }}
          onDismiss={actionNoopDismiss}
        />
        <Toast
          toast={{
            id: 'showcase-warning',
            variant: ToastVariant.WARNING,
            message: 'Venue Closing Soon',
            subtext: 'Bar Trench closes in 45 minutes — consider an earlier meetup.',
            duration: 100000,
            dismissible: true,
            createdAt: 1700000000000,
          }}
          onDismiss={actionNoopDismiss}
        />
        <Toast
          toast={{
            id: 'showcase-error',
            variant: ToastVariant.ERROR,
            message: 'Connection Interrupted',
            subtext: 'Unable to sync RSVP status. Retrying automatically.',
            duration: 100000,
            dismissible: true,
            createdAt: 1700000000000,
          }}
          onDismiss={actionNoopDismiss}
        />
      </SnippetBox>
    ),
  },
];

// ============================================================================
// Playground & Storybook Meta
// ============================================================================

const playgroundArgs: ToastPlaygroundProps = {
  variant: ToastVariant.SUCCESS,
  message: 'Evening Plan Published',
  subtext: 'Your plan is now visible to nearby members in Tokyo.',
  actionLabel: 'View Plan',
};

const renderPlaygroundCode = (args: Record<string, unknown>): string => {
  const variant = (args.variant as ToastVariant) ?? playgroundArgs.variant;
  const message = String(args.message ?? playgroundArgs.message);
  const subtext = args.subtext ? String(args.subtext) : undefined;
  const actionLabel = args.actionLabel ? String(args.actionLabel) : undefined;
  const variantKey =
    Object.entries(ToastVariant).find(([, v]) => v === variant)?.[0] ?? 'SUCCESS';

  const actionSnippet = actionLabel
    ? `,\n  { action: { label: '${actionLabel}', onClick: actionOpenPlan } }`
    : '';

  return `const { triggerToast } = useToast();

triggerToast(
  '${message}',
  ${subtext ? `'${subtext}'` : 'undefined'},
  ToastVariant.${variantKey}${actionSnippet}
);`;
};

const meta: Meta<typeof ToastTriggerDemo> = {
  title: 'Overlays/Toast',
  component: ToastTriggerDemo,
  tags: ['autodocs'],
  decorators: [
    (Story) => (
      <ToastProvider>
        <ToastContainer />
        <Story />
      </ToastProvider>
    ),
  ],
  parameters: {
    docs: {
      variants: toastVariants,
      source: {
        type: 'dynamic',
        transform: (_code: string, storyContext: { args: Record<string, unknown> }) =>
          renderPlaygroundCode(storyContext.args),
      },
    },
  },
  argTypes: {
    variant: {
      description: 'Semantic toast color palette and ARIA live region role.',
      table: {
        type: { summary: 'ToastVariant' },
        defaultValue: { summary: 'ToastVariant.SUCCESS' },
      },
    },
    message: {
      control: 'text',
      description: 'Primary headline string passed to `triggerToast(message, ...)`.',
    },
    subtext: {
      control: 'text',
      description: 'Optional supporting description text beneath the headline.',
    },
    actionLabel: {
      control: 'text',
      description: 'Optional CTA button label (e.g. `"View Plan"`). Leave empty to omit action.',
    },
  },
};

export default meta;
type Story = StoryObj<typeof ToastTriggerDemo>;

export const Playground: Story = {
  render: (args) => <ToastTriggerDemo {...args} />,
  args: playgroundArgs,
  play: playToast,
};
