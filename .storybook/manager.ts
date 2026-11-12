import { addons } from 'storybook/internal/manager-api';
import {
  SET_CURRENT_STORY,
  STORY_CHANGED,
  STORY_MISSING,
  STORY_PREPARED,
} from 'storybook/internal/core-events';

const OVERVIEW_STORY_PREFIX = 'overview-';
const CONTROLS_PANEL_ID = 'storybook/controls/panel';
const DEFAULT_BOTTOM_PANEL_HEIGHT = 280;
const DEFAULT_RIGHT_PANEL_WIDTH = 400;

addons.setConfig({
  panelPosition: 'bottom',
  bottomPanelHeight: DEFAULT_BOTTOM_PANEL_HEIGHT,
  rightPanelWidth: DEFAULT_RIGHT_PANEL_WIDTH,
  selectedPanel: CONTROLS_PANEL_ID,
});

addons.register('storybook-overview-panel-visibility', (api) => {
  const syncPanelForStory = (storyId?: string) => {
    const resolvedStoryId = storyId ?? api.getCurrentStoryData()?.id;
    if (!resolvedStoryId) {
      return;
    }

    const isOverviewStory = resolvedStoryId.startsWith(OVERVIEW_STORY_PREFIX);

    if (isOverviewStory) {
      if (api.getIsPanelShown()) {
        api.togglePanel(false);
      }
      return;
    }

    if (!api.getIsPanelShown()) {
      api.togglePanel(true);
    }

    if (!api.getIsPanelShown()) {
      api.setSizes({
        bottomPanelHeight: DEFAULT_BOTTOM_PANEL_HEIGHT,
        rightPanelWidth: DEFAULT_RIGHT_PANEL_WIDTH,
      });
    }

    const currentPanel = api.getSelectedPanel();
    if (!currentPanel || !currentPanel.includes('controls')) {
      api.setSelectedPanel(CONTROLS_PANEL_ID);
    }
  };

  const channel = addons.getChannel();
  if (!channel) {
    return;
  }

  channel.on(SET_CURRENT_STORY, (payload?: { storyId?: string }) => {
    syncPanelForStory(payload?.storyId);
  });

  channel.on(STORY_CHANGED, (storyId?: string) => {
    syncPanelForStory(storyId);
  });

  channel.on(STORY_PREPARED, (payload?: { id?: string }) => {
    syncPanelForStory(payload?.id);
  });

  channel.on(STORY_MISSING, (id?: string) => {
    if (id === 'overview-ui-health--status') {
      api.selectStory('overview-ui-health--ui-health');
      return;
    }
    api.selectStory('overview-dependency-map--dependency-map');
  });
});
