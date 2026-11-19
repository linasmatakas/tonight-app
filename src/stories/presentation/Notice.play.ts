import { expect, within } from '@storybook/test';
import type { StoryPlayContext } from '../storybookDocs';

export async function playNotice({ canvasElement, step }: StoryPlayContext): Promise<void> {
  const canvas = within(canvasElement);
  await step('Renders notice title and message content', async () => {
    await expect(canvas.getByText('Email Delivery Note')).toBeVisible();
    await expect(
      canvas.getByText(/check your spam folder if the 6-digit code/i)
    ).toBeVisible();
  });
}
