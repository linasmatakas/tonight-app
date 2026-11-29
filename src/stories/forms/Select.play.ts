import { expect, userEvent, waitFor, within } from '@storybook/test';
import type { StoryPlayContext } from '../storybookDocs';

export async function playSelect({ canvasElement, step }: StoryPlayContext): Promise<void> {
  const canvas = within(canvasElement);
  await step('Renders combobox trigger with selected city and toggles listbox', async () => {
    const combobox = canvas.getByRole('combobox', { name: /active city/i });
    await expect(combobox).toHaveAttribute('aria-expanded', 'false');
    await expect(canvas.getByText('Tokyo')).toBeVisible();
    await userEvent.click(combobox);
    await expect(combobox).toHaveAttribute('aria-expanded', 'true');
    const bodyScope = within(document.body);
    const listbox = await bodyScope.findByRole('listbox');
    await waitFor(() => expect(listbox).toBeVisible());
    await userEvent.keyboard('{Escape}');
    await expect(combobox).toHaveAttribute('aria-expanded', 'false');
    await expect(bodyScope.queryByRole('listbox')).not.toBeInTheDocument();
  });
}
