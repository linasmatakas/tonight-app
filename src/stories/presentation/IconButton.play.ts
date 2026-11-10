import { expect, userEvent, within } from '@storybook/test';
import type { StoryPlayContext } from '../storybookDocs';

export async function playIconButton({ canvasElement, step }: StoryPlayContext): Promise<void> {
  const canvas = within(canvasElement);
  await step('Exposes mandatory aria-label and handles click activation', async () => {
    const iconButton = canvas.getByRole('button', { name: 'Notifications' });
    await expect(iconButton).toBeVisible();
    await expect(iconButton).toHaveAttribute('aria-label', 'Notifications');
    await userEvent.click(iconButton);
  });
}
