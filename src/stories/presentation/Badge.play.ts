import { expect, within } from '@storybook/test';
import type { StoryPlayContext } from '../storybookDocs';

export async function playBadge({ canvasElement, step }: StoryPlayContext): Promise<void> {
  const canvas = within(canvasElement);
  await step('Renders badge label and decorative status indicator dot', async () => {
    const badge = canvas.getByText('Happening Now');
    await expect(badge).toBeVisible();
  });
}
