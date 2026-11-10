import { expect } from '@storybook/test';
import type { StoryPlayContext } from '../storybookDocs';

export async function playSkeleton({ canvasElement, step }: StoryPlayContext): Promise<void> {
  await step('Renders aria-hidden loading shimmer with explicit dimensions', async () => {
    const shimmer = canvasElement.querySelector('[aria-hidden="true"]');
    await expect(shimmer).toBeInTheDocument();
    await expect(shimmer).toHaveStyle({ width: '280px', height: '88px' });
  });
}
