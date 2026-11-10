import { expect, waitFor, within } from '@storybook/test';
import type { StoryPlayContext } from '../storybookDocs';

export async function playToast({ canvasElement, step }: StoryPlayContext): Promise<void> {
  const canvas = within(canvasElement);
  await step('Renders toast notification card with status role and CTA action', async () => {
    const toastCard = canvas.getByRole('status');
    await waitFor(() => expect(toastCard).toBeVisible());
    await expect(canvas.getByText('Evening Plan Published')).toBeVisible();
    await expect(canvas.getByRole('button', { name: 'View Plan' })).toBeEnabled();
  });
}
