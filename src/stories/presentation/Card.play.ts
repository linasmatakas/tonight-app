import { expect, within } from '@storybook/test';
import type { StoryPlayContext } from '../storybookDocs';

export async function playCard({ canvasElement, step }: StoryPlayContext): Promise<void> {
  const canvas = within(canvasElement);
  await step('Renders card surface content and nested status badge', async () => {
    await expect(canvas.getByText('Midnight Vinyl Listening')).toBeVisible();
    await expect(canvas.getByText('Tonight')).toBeVisible();
  });
}
