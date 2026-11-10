import { expect, within } from '@storybook/test';
import type { StoryPlayContext } from '../storybookDocs';

export async function playFormErrorBanner({
  canvasElement,
  step,
}: StoryPlayContext): Promise<void> {
  const canvas = within(canvasElement);
  await step('Renders polite alert banner with error message', async () => {
    const alertBanner = canvas.getByRole('alert');
    await expect(alertBanner).toBeVisible();
    await expect(alertBanner).toHaveTextContent(/rate limit exceeded/i);
  });
}
