// -----------------------------------------------------------------------------
// Scene actions, declared in the manifest `scene_actions` and registered by
// index.js with `gladys.onSceneAction(key, ...)`. The triggers are fired by the
// account device (src/devices/account.js).
//
// A scene action never fires a scene event as a consequence of being run:
// that could loop through a scene bound to the event. So the refresh reads the
// account and publishes the states, but the triggers only follow the poll.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';
import { refreshAccount } from './devices/account.js';

const logger = createLogger({ name: 'scenes' });

export const SCENE_ACTIONS = {
  async refresh_account(gladys, { config }) {
    logger.info('Scene action refresh_account');
    const read = await refreshAccount(gladys, config);
    return {
      subscribed: read.subscribed,
      favorite_tracks: read.tracks,
      favorite_albums: read.albums,
    };
  },
};
