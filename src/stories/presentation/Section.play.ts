import { expect, userEvent, within } from 'storybook/test';
import type { StoryPlayContext } from '../storybookDocs';

export async function playSection({ canvasElement, step }: StoryPlayContext): Promise<void> {
  const canvas = within(canvasElement);

  await step('Starts collapsed and toggles open on click', async () => {
    const trigger = canvas.getByRole('button', { name: 'Account & Access' });
    await expect(trigger).toHaveAttribute('aria-expanded', 'false');
    await expect(canvas.queryByText('Secondary account email and deletion controls.')).toBeNull();

    await userEvent.click(trigger);
    await expect(trigger).toHaveAttribute('aria-expanded', 'true');
    await expect(canvas.getByText('Secondary account email and deletion controls.')).toBeVisible();
  });
}
