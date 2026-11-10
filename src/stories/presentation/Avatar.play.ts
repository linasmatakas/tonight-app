import { expect, within } from '@storybook/test';
import type { StoryPlayContext } from '../storybookDocs';

export async function playAvatar({ canvasElement, step }: StoryPlayContext): Promise<void> {
  const canvas = within(canvasElement);
  await step('Extracts 2-character uppercase initials and sets accessible title', async () => {
    const initials = canvas.getByText('ER');
    await expect(initials).toBeVisible();
    await expect(canvas.getByTitle('Elena Rostova')).toBeInTheDocument();
  });
}
