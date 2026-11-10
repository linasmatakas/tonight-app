import { expect, userEvent, waitFor, within } from '@storybook/test';
import type { StoryPlayContext } from '../storybookDocs';

export async function playEmptyState({ canvasElement, step }: StoryPlayContext): Promise<void> {
  const canvas = within(canvasElement);
  await step('Renders headline, description, and interactive CTA buttons', async () => {
    await waitFor(() =>
      expect(canvas.getByText('No evening plans match your filters')).toBeVisible()
    );
    const createBtn = canvas.getByRole('button', { name: /create plan/i });
    const resetBtn = canvas.getByRole('button', { name: /reset filters/i });
    await expect(createBtn).toBeEnabled();
    await expect(resetBtn).toBeEnabled();
    await userEvent.click(createBtn);
  });
}
