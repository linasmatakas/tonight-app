import { expect } from '@storybook/test';
import type { StoryPlayContext } from '../storybookDocs';

export async function playDot({ canvasElement, step }: StoryPlayContext): Promise<void> {
  await step('Renders aria-hidden circular indicator dot with semantic size and tone', async () => {
    const dot = canvasElement.querySelector('[aria-hidden="true"]');
    await expect(dot).toBeInTheDocument();
    await expect(dot).toHaveClass('rounded-full');
    await expect(dot).toHaveClass('h-2');
    await expect(dot).toHaveClass('w-2');
    await expect(dot).toHaveClass('bg-accent-fill');
  });
}
