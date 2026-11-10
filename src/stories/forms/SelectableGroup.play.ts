import { expect, userEvent, within } from '@storybook/test';
import type { StoryPlayContext } from '../storybookDocs';

export async function playSelectableGroup({
  canvasElement,
  step,
}: StoryPlayContext): Promise<void> {
  const canvas = within(canvasElement);
  await step('Renders WAI-ARIA radiogroup and updates selected radio item', async () => {
    const radiogroup = canvas.getByRole('radiogroup', { name: /activity category/i });
    await expect(radiogroup).toBeVisible();
    const musicOption = canvas.getByRole('radio', { name: /live music/i });
    const diningOption = canvas.getByRole('radio', { name: /late dining/i });
    await expect(musicOption).toHaveAttribute('aria-checked', 'true');
    await userEvent.click(diningOption);
    await expect(diningOption).toHaveAttribute('aria-checked', 'true');
    await userEvent.click(musicOption);
    await expect(musicOption).toHaveAttribute('aria-checked', 'true');
  });
}
