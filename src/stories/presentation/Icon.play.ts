import { expect, within } from '@storybook/test';
import type { StoryPlayContext } from '../storybookDocs';

export async function playIcon({ canvasElement, step }: StoryPlayContext): Promise<void> {
  const canvas = within(canvasElement);
  await step('Renders Icon with standardized size, tone, and accessible role', async () => {
    const icon = canvas.getByTestId('icon-playground');
    await expect(icon).toBeVisible();
    await expect(icon).toHaveAttribute('role', 'img');
    await expect(icon).toHaveAttribute('aria-label', 'Featured plan');
    await expect(icon).toHaveClass('shrink-0', 'h-4', 'w-4', 'text-accent-content');
  });
}
