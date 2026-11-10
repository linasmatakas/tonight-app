import { expect, userEvent, within } from '@storybook/test';
import type { StoryPlayContext } from '../storybookDocs';

export async function playSegmentedControl({
  canvasElement,
  step,
}: StoryPlayContext): Promise<void> {
  const canvas = within(canvasElement);
  await step('Switches radio selection across segments with aria-checked', async () => {
    const allRadio = canvas.getByRole('radio', { name: /all plans/i });
    const friendsRadio = canvas.getByRole('radio', { name: /friends/i });
    await expect(allRadio).toHaveAttribute('aria-checked', 'true');
    await userEvent.click(friendsRadio);
    await expect(friendsRadio).toHaveAttribute('aria-checked', 'true');
    await userEvent.click(allRadio);
    await expect(allRadio).toHaveAttribute('aria-checked', 'true');
  });
}
