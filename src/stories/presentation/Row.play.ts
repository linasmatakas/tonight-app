import { expect, within } from '@storybook/test';
import type { StoryPlayContext } from '../storybookDocs';

export async function playRow({ canvasElement, step }: StoryPlayContext): Promise<void> {
  const canvas = within(canvasElement);
  await step('Renders horizontal Row container with semantic spacing and justification', async () => {
    const row = canvas.getByTestId('row-playground');
    await expect(row).toBeVisible();
    await expect(row).toHaveClass('flex', 'flex-row', 'items-center', 'justify-between', 'gap-2');
    await expect(canvas.getByText('Left Title')).toBeVisible();
    await expect(canvas.getByText('Right Action')).toBeVisible();
  });
}
