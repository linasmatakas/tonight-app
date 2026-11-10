import { expect, userEvent, within } from '@storybook/test';
import type { StoryPlayContext } from '../storybookDocs';

export async function playToggle({ canvasElement, step }: StoryPlayContext): Promise<void> {
  const canvas = within(canvasElement);
  await step('Toggles switch aria-checked state and restores initial state', async () => {
    const toggle = canvas.getByRole('switch', { name: /host anonymously/i });
    await expect(toggle).toHaveAttribute('aria-checked', 'true');
    await userEvent.click(toggle);
    await expect(toggle).toHaveAttribute('aria-checked', 'false');
    await userEvent.click(toggle);
    await expect(toggle).toHaveAttribute('aria-checked', 'true');
  });
}
