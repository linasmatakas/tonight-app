import { expect, userEvent, within } from '@storybook/test';
import type { StoryPlayContext } from '../storybookDocs';

export async function playModal({ canvasElement, step }: StoryPlayContext): Promise<void> {
  const canvas = within(canvasElement);
  await step('Renders modal trigger button and opens/closes dialog cleanly', async () => {
    const triggerButton = canvas.getByRole('button', { name: /open modal dialog/i });
    await expect(triggerButton).toBeVisible();
    await userEvent.click(triggerButton);
    const bodyScope = within(document.body);
    const dialog = await bodyScope.findByRole('dialog');
    await expect(dialog).toHaveAttribute('aria-modal', 'true');
    const closeButton = within(dialog).getByRole('button', { name: /close dialog/i });
    await userEvent.click(closeButton);
  });
}
