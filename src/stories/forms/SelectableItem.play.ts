import { expect, userEvent, within } from '@storybook/test';
import type { StoryPlayContext } from '../storybookDocs';

export async function playSelectableItem({
  canvasElement,
  step,
}: StoryPlayContext): Promise<void> {
  const canvas = within(canvasElement);
  await step('Toggles selection state on click and updates aria-checked', async () => {
    const item = canvas.getByRole('radio', { name: /rooftop lounge/i });
    await expect(item).toHaveAttribute('aria-checked', 'true');
    await userEvent.click(item);
    await expect(item).toHaveAttribute('aria-checked', 'false');
    await userEvent.click(item);
    await expect(item).toHaveAttribute('aria-checked', 'true');
  });
}
