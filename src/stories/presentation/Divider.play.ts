import { expect, within } from '@storybook/test';
import type { StoryPlayContext } from '../storybookDocs';

export async function playDivider({ canvasElement, step }: StoryPlayContext): Promise<void> {
  const canvas = within(canvasElement);

  await step('Renders accessible separator element with full width', async () => {
    const separator = canvas.getByRole('separator');
    await expect(separator).toBeInTheDocument();
    await expect(separator).toHaveClass('w-full');
    await expect(separator).toHaveClass('border-line-default');
  });
}
