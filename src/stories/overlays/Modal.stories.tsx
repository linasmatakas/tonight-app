import React, { useEffect, useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Sparkles } from 'lucide-react';
import { Modal, Button, Badge, type ModalProps } from '#shared/ui';
import { ModalMaxWidth, ButtonVariant, ButtonSize, BadgeVariant } from '#shared/types';
import type { DocVariantItem } from '../storybookDocs';
import { playModal } from './Modal.play';

// ============================================================================
// Shared Story Harnesses & Fixtures
// ============================================================================

const InteractiveModalPreview: React.FC<Partial<ModalProps>> = (args) => {
  const [open, setOpen] = useState<boolean>(Boolean(args.isOpen));

  useEffect(() => {
    setOpen(Boolean(args.isOpen));
  }, [args.isOpen]);

  const actionOpen = () => {
    setOpen(true);
  };

  const actionClose = () => {
    setOpen(false);
  };

  return (
    <div>
      <Button variant={ButtonVariant.PRIMARY} size={ButtonSize.SM} onClick={actionOpen}>
        Open Modal Dialog
      </Button>
      <Modal
        {...args}
        isOpen={open}
        title={args.title ?? 'Join Evening Plan'}
        subtitle={args.subtitle ?? 'Ebisu, Tokyo · Starts at 9:30 PM'}
        maxWidth={args.maxWidth ?? ModalMaxWidth.MD}
        closeOnOverlayClick={args.closeOnOverlayClick ?? true}
        onClose={actionClose}
        icon={<Sparkles className="h-4 w-4" />}
        badge={<Badge variant={BadgeVariant.ACCENT}>Tonight</Badge>}
        footer={
          <div className="flex justify-end gap-2">
            <Button variant={ButtonVariant.GHOST} size={ButtonSize.SM} onClick={actionClose}>
              Cancel
            </Button>
            <Button variant={ButtonVariant.PRIMARY} size={ButtonSize.SM} onClick={actionClose}>
              Confirm RSVP
            </Button>
          </div>
        }
      >
        <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
          You are joining the 9:30 PM listening session at Bar Trench in Ebisu. Focus is trapped inside this dialog
          while open and restored to the trigger button when dismissed.
        </p>
      </Modal>
    </div>
  );
};
InteractiveModalPreview.displayName = 'Modal';

// ============================================================================
// Docs Variants (Component Examples & Variants)
// ============================================================================

const modalVariants: DocVariantItem[] = [
  {
    title: 'Confirmation Dialog with Header Icon, Badge & Footer Actions',
    description:
      'Click "Open Modal Dialog" to launch the focus-trapped WAI-ARIA `role="dialog"` overlay with `Escape` key dismissal.',
    render: () => (
      <InteractiveModalPreview
        isOpen={false}
        title="Join Evening Plan"
        subtitle="Ebisu, Tokyo · Starts at 9:30 PM"
        maxWidth={ModalMaxWidth.MD}
        closeOnOverlayClick
      />
    ),
    code: `<Button variant={ButtonVariant.PRIMARY} size={ButtonSize.SM} onClick={actionOpen}>
  Open Modal Dialog
</Button>
<Modal
  isOpen={open}
  onClose={actionClose}
  title="Join Evening Plan"
  subtitle="Ebisu, Tokyo · Starts at 9:30 PM"
  maxWidth={ModalMaxWidth.MD}
  closeOnOverlayClick
  icon={<Sparkles className="h-4 w-4" />}
  badge={<Badge variant={BadgeVariant.ACCENT}>Tonight</Badge>}
  footer={
    <div className="flex justify-end gap-2">
      <Button variant={ButtonVariant.GHOST} size={ButtonSize.SM} onClick={actionClose}>
        Cancel
      </Button>
      <Button variant={ButtonVariant.PRIMARY} size={ButtonSize.SM} onClick={actionClose}>
        Confirm RSVP
      </Button>
    </div>
  }
>
  <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
    You are joining the 9:30 PM listening session at Bar Trench in Ebisu. Focus is trapped
    inside this dialog while open and restored to the trigger button when dismissed.
  </p>
</Modal>`,
  },
];

// ============================================================================
// Playground & Storybook Meta
// ============================================================================

const actionClose = () => undefined;

const playgroundArgs: Partial<ModalProps> = {
  isOpen: false,
  title: 'Join Evening Plan',
  subtitle: 'Ebisu, Tokyo · Starts at 9:30 PM',
  maxWidth: ModalMaxWidth.MD,
  closeOnOverlayClick: true,
  icon: <Sparkles className="h-4 w-4" />,
  badge: <Badge variant={BadgeVariant.ACCENT}>Tonight</Badge>,
  footer: (
    <div className="flex justify-end gap-2">
      <Button variant={ButtonVariant.GHOST} size={ButtonSize.SM} onClick={actionClose}>
        Cancel
      </Button>
      <Button variant={ButtonVariant.PRIMARY} size={ButtonSize.SM} onClick={actionClose}>
        Confirm RSVP
      </Button>
    </div>
  ),
  children: (
    <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
      You are joining the 9:30 PM listening session at Bar Trench in Ebisu. Focus is trapped inside this dialog while
      open and restored to the trigger button when dismissed.
    </p>
  ),
};

const meta: Meta<typeof Modal> = {
  title: 'Overlays/Modal',
  component: Modal,
  tags: ['autodocs'],
  parameters: {
    docs: {
      variants: modalVariants,
    },
  },
  argTypes: {
    children: { control: false },
    footer: { control: false },
    icon: { control: false },
    badge: { control: false },
    onClose: { control: false },
    onExitComplete: { control: false },
    title: { control: 'text' },
    subtitle: { control: 'text' },
  },
};

export default meta;
type Story = StoryObj<typeof Modal>;

export const Playground: Story = {
  render: (args) => <InteractiveModalPreview {...args} />,
  args: playgroundArgs,
  play: playModal,
};
