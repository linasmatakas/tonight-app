import { expect, userEvent, within } from '@storybook/test';
import type { StoryPlayContext } from '../storybookDocs';

export async function playInputField({ canvasElement, step }: StoryPlayContext): Promise<void> {
  const canvas = within(canvasElement);
  await step('Links label to input and updates controlled text value', async () => {
    const input = canvas.getByLabelText(/plan title/i);
    await expect(input).toHaveValue('Midnight Vinyl Session');
    await userEvent.clear(input);
    await userEvent.type(input, 'Midnight Vinyl Session');
    await expect(input).toHaveValue('Midnight Vinyl Session');
  });
}
