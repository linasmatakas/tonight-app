import { expect, userEvent, within } from '@storybook/test';
import type { StoryPlayContext } from '../storybookDocs';

export async function playAutocomplete({ canvasElement, step }: StoryPlayContext): Promise<void> {
  const canvas = within(canvasElement);
  await step('Renders accessible typeahead combobox and opens suggestions on focus', async () => {
    const combobox = canvas.getByRole('combobox', { name: /venue search/i });
    await expect(combobox).toHaveAttribute('aria-expanded', 'false');
    await userEvent.click(combobox);
    await expect(combobox).toHaveAttribute('aria-expanded', 'true');
    await userEvent.keyboard('{Escape}');
    await expect(combobox).toHaveAttribute('aria-expanded', 'false');
  });
}
