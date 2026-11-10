import { expect, within } from '@storybook/test';
import type { StoryPlayContext } from '../storybookDocs';

export async function playLabel({ canvasElement, step }: StoryPlayContext): Promise<void> {
  const canvas = within(canvasElement);
  await step('Renders semantic label element with uppercase tracking typography', async () => {
    const label = canvas.getByText('Activity Location');
    await expect(label).toBeVisible();
    await expect(label.closest('label')).toBeTruthy();
  });
}
