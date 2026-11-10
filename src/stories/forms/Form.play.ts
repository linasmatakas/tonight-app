import { expect, userEvent, within } from '@storybook/test';
import type { StoryPlayContext } from '../storybookDocs';

export async function playForm({ canvasElement, step }: StoryPlayContext): Promise<void> {
  const canvas = within(canvasElement);
  await step('Wires Zod schema constraints and submits validated form payload', async () => {
    const titleInput = canvas.getByLabelText(/evening plan title/i);
    await expect(titleInput).toHaveAttribute('maxlength', '35');
    await expect(titleInput).toBeRequired();
    const submitBtn = canvas.getByRole('button', { name: /publish plan/i });
    await userEvent.click(submitBtn);
    await expect(canvas.getByText('Validated')).toBeVisible();
    const resetBtn = canvas.getByRole('button', { name: /reset/i });
    await userEvent.click(resetBtn);
  });
}
