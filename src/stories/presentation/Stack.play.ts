import { expect, within } from '@storybook/test';
import type { StoryPlayContext } from '../storybookDocs';

export async function playStack({ canvasElement, step }: StoryPlayContext): Promise<void> {
  const canvas = within(canvasElement);
  await step('Renders vertical Stack container with semantic spacing classes', async () => {
    const stack = canvas.getByTestId('stack-playground');
    await expect(stack).toBeVisible();
    await expect(stack).toHaveClass('flex', 'flex-col', 'gap-3');
    await expect(canvas.getByText('Primary Field')).toBeVisible();
    await expect(canvas.getByText('Secondary Field')).toBeVisible();
  });
}
