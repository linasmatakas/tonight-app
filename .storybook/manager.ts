import { addons } from 'storybook/internal/manager-api';
import { STORY_MISSING, STORY_PREPARED } from 'storybook/internal/core-events';

const OVERVIEW_STORY_PREFIX = 'overview-';
const CONTROLS_PANEL_ID = 'storybook/controls/panel';

addons.setConfig({
  panelPosition: 'bottom',
  bottomPanelHeight: 280,
  rightPanelWidth: 400,
  selectedPanel: CONTROLS_PANEL_ID,
});

addons.register('storybook-overview-panel-visibility', (api) => {
  api.on(STORY_PREPARED, (payload?: { id?: string }) => {
    const storyId = payload?.id;
    if (!storyId) {
      return;
    }

    const shouldShowPanel = !storyId.startsWith(OVERVIEW_STORY_PREFIX);
    if (api.getIsPanelShown() !== shouldShowPanel) {
      api.togglePanel(shouldShowPanel);
    }
  });

  api.on(STORY_MISSING, (id?: string) => {
    if (id === 'overview-ui-health--status') {
      api.selectStory('overview-ui-health--ui-health');
      return;
    }
    api.selectStory('overview-dependency-map--dependency-map');
  });
});
