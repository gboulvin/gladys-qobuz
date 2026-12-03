import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { SCENE_ACTIONS } from '../src/scenes.js';
import { resetSnapshot } from '../src/devices/account.js';
import { normalizeConfig } from '../src/config.js';
import { CREDENTIALS, fakeQobuz } from './helpers.js';

const config = normalizeConfig(CREDENTIALS);

test('refresh_account reads the account and returns the declared outputs', async (t) => {
  resetSnapshot();
  t.mock.method(globalThis, 'fetch', fakeQobuz().fetchImpl);
  const gladys = createFakeGladys();
  const outputs = await SCENE_ACTIONS.refresh_account(gladys, { fields: {}, config });
  assert.deepEqual(outputs, { subscribed: true, favorite_tracks: 12, favorite_albums: 5 });
  assert.equal(gladys.fake.sceneEvents.length, 0, 'a scene action never fires a trigger');
});

test('refresh_account fails when Qobuz refuses the credentials', async (t) => {
  t.mock.method(globalThis, 'fetch', fakeQobuz({ status: 401 }).fetchImpl);
  await assert.rejects(SCENE_ACTIONS.refresh_account(createFakeGladys(), { fields: {}, config }), {
    code: 'auth',
  });
});
