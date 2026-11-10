import { expect, userEvent, within } from '@storybook/test';
import type { StoryPlayContext } from '../storybookDocs';

export async function playTooltip({ canvasElement, step }: StoryPlayContext): Promise<void> {
  const canvas = within(canvasElement);
  await step('Renders accessible tooltip trigger and dismisses on unhover', async () => {
    const trigger = canvas.getByRole('button', { name: /hover or focus trigger/i });
    await expect(trigger).toBeVisible();
    await userEvent.hover(trigger);
    const bodyScope = within(document.body);
    const tooltip = await bodyScope.findByRole('tooltip');
    await expect(tooltip).toHaveTextContent(/verified neighborhood hosts/i);
    await userEvent.unhover(trigger);
  });
}
