// -----------------------------------------------------------------------------
// The Qobuz account, published as ONE device with read-only sensors: the
// subscription and the sizes of the favorites and playlists.
//
// It is also where the account is read (`refreshAccount`): the poll, the
// "refresh" scene action, the widget button and the configuration test all go
// through it, so the states, the scene triggers and the widget stay in step.
// -----------------------------------------------------------------------------

import {
  createLogger,
  DEVICE_FEATURE_CATEGORIES,
  DEVICE_FEATURE_TYPES,
  DEVICE_POLL_FREQUENCIES,
} from '@gladysassistant/integration-sdk';
import { fetchAccount } from '../qobuz.js';

const DEVICE_TYPE = 'account';
const logger = createLogger({ name: DEVICE_TYPE });

// One Qobuz account per integration: the id is fixed, never the user's
// login (which can change, and must not leak into an identifier).
const PLATFORM_DEVICE_ID = 'main';

export const FEATURE = {
  SUBSCRIPTION: 'subscription',
  TRACKS: 'favorite-tracks',
  ALBUMS: 'favorite-albums',
  ARTISTS: 'favorite-artists',
  PLAYLISTS: 'playlists',
};

export const FAVORITE_ADDED_TRIGGER = 'favorite_added';
export const SUBSCRIPTION_CHANGED_TRIGGER = 'subscription_changed';

// Favorite kinds: snapshot key, feature key and the `kind` value of the trigger.
const FAVORITES = [
  { kind: 'tracks', feature: FEATURE.TRACKS },
  { kind: 'albums', feature: FEATURE.ALBUMS },
  { kind: 'artists', feature: FEATURE.ARTISTS },
];

// Last account read, whoever asked for it: what the widget shows.
let snapshot = null;
// Last read made by the poll: what the triggers compare the next poll with.
// In memory only: a restart starts with a silent read.
let baseline = null;

export function getSnapshot() {
  return snapshot;
}

export function resetSnapshot() {
  snapshot = null;
  baseline = null;
}

const counter = (ids, key, name) => ({
  name,
  external_id: ids.feature(key),
  category: DEVICE_FEATURE_CATEGORIES.COUNTER_SENSOR,
  type: DEVICE_FEATURE_TYPES.SENSOR.INTEGER,
  min: 0,
  max: 1_000_000,
  read_only: true,
  has_feedback: false,
  keep_history: true,
});

export const account = {
  key: DEVICE_TYPE,

  sceneTriggers: [FAVORITE_ADDED_TRIGGER, SUBSCRIPTION_CHANGED_TRIGGER],

  deviceExternalId(gladys) {
    return gladys.externalIds(DEVICE_TYPE, PLATFORM_DEVICE_ID).device;
  },

  featureExternalId(gladys, key) {
    return gladys.externalIds(DEVICE_TYPE, PLATFORM_DEVICE_ID).feature(key);
  },

  buildDevice(gladys) {
    const ids = gladys.externalIds(DEVICE_TYPE, PLATFORM_DEVICE_ID);
    return {
      name: 'Qobuz',
      external_id: ids.device,
      // Gladys polls once a minute at most; the slower interval chosen in
      // the config is applied by skipping polls (see createPoller).
      should_poll: true,
      poll_frequency: DEVICE_POLL_FREQUENCIES.EVERY_MINUTES,
      features: [
        {
          name: 'Subscription active',
          external_id: ids.feature(FEATURE.SUBSCRIPTION),
          category: DEVICE_FEATURE_CATEGORIES.UNKNOWN,
          type: DEVICE_FEATURE_TYPES.SENSOR.BINARY,
          min: 0,
          max: 1,
          read_only: true,
          has_feedback: false,
          keep_history: true,
        },
        counter(ids, FEATURE.TRACKS, 'Favorite tracks'),
        counter(ids, FEATURE.ALBUMS, 'Favorite albums'),
        counter(ids, FEATURE.ARTISTS, 'Favorite artists'),
        counter(ids, FEATURE.PLAYLISTS, 'Playlists'),
      ],
    };
  },

  async onPoll(gladys, config) {
    await refreshAccount(gladys, config, { events: true });
  },
};

/**
 * Read the account and publish the states. With `events`, also fire the scene
 * triggers for what changed since the previous polled read: only the poll asks
 * for it, so a scene action or a widget button can never loop through a scene
 * bound to a trigger. Throws a QobuzError when the read fails.
 */
export async function refreshAccount(gladys, config, { events = false, fetchImpl } = {}) {
  const read = await fetchAccount(config, fetchImpl);
  snapshot = read;

  const states = [
    [FEATURE.SUBSCRIPTION, read.subscribed ? 1 : 0],
    [FEATURE.TRACKS, read.tracks],
    [FEATURE.ALBUMS, read.albums],
    [FEATURE.ARTISTS, read.artists],
    [FEATURE.PLAYLISTS, read.playlists],
  ];
  for (const [key, value] of states) {
    await gladys.publishState(account.featureExternalId(gladys, key), value);
  }

  // The first polled read of a run only sets the baseline: no event for a
  // change nobody witnessed.
  if (!events) {
    return read;
  }
  const previous = baseline;
  baseline = read;
  if (previous) {
    const device = account.deviceExternalId(gladys);
    for (const { kind } of FAVORITES) {
      if (read[kind] > previous[kind]) {
        logger.info(`Favorite ${kind}: ${previous[kind]} -> ${read[kind]}`);
        await gladys.publishSceneEvent(FAVORITE_ADDED_TRIGGER, {
          device,
          kind,
          count: read[kind],
          added: read[kind] - previous[kind],
        });
      }
    }
    if (read.subscribed !== previous.subscribed) {
      await gladys.publishSceneEvent(SUBSCRIPTION_CHANGED_TRIGGER, {
        device,
        active: read.subscribed,
        plan: read.plan,
      });
    }
  }
  return read;
}
