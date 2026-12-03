import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEVICE_POLL_FREQUENCIES } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { DEVICE_BLUEPRINTS, buildDiscoveredDevices, createPoller } from '../src/devices/index.js';
import {
  FAVORITE_ADDED_TRIGGER,
  FEATURE,
  SUBSCRIPTION_CHANGED_TRIGGER,
  account,
  getSnapshot,
  refreshAccount,
  resetSnapshot,
} from '../src/devices/account.js';
import { normalizeConfig } from '../src/config.js';
import { CREDENTIALS, fakeQobuz } from './helpers.js';

const config = normalizeConfig(CREDENTIALS);

test('every blueprint exposes the required shape', () => {
  for (const bp of DEVICE_BLUEPRINTS) {
    assert.equal(typeof bp.key, 'string');
    assert.equal(typeof bp.deviceExternalId, 'function');
    assert.equal(typeof bp.buildDevice, 'function');
  }
});

test('Gladys accepts the discovery payload', async () => {
  const gladys = createFakeGladys();
  await gladys.publishDiscoveredDevices(buildDiscoveredDevices(gladys, config));
  assert.equal(gladys.fake.discoveredDevices.length, DEVICE_BLUEPRINTS.length);
});

test('every feature carries the columns Gladys needs to create it', () => {
  const gladys = createFakeGladys();
  for (const device of buildDiscoveredDevices(gladys, config)) {
    for (const feature of device.features) {
      const where = `${device.name} / ${feature.name}`;
      assert.ok(typeof feature.name === 'string' && feature.name.length > 0, `${where}: name`);
      assert.ok(Number.isFinite(feature.min) && Number.isFinite(feature.max), `${where}: range`);
      assert.ok(feature.min <= feature.max, `${where}: min <= max`);
      assert.equal(typeof feature.read_only, 'boolean', `${where}: read_only`);
      assert.equal(typeof feature.has_feedback, 'boolean', `${where}: has_feedback`);
    }
  }
});

test('the account is polled once a minute at most', () => {
  const gladys = createFakeGladys();
  const device = account.buildDevice(gladys, config);
  assert.equal(device.should_poll, true);
  assert.equal(device.poll_frequency, DEVICE_POLL_FREQUENCIES.EVERY_MINUTES);
});

test('refreshAccount publishes every state', async () => {
  resetSnapshot();
  const gladys = createFakeGladys();
  await refreshAccount(gladys, config, { fetchImpl: fakeQobuz().fetchImpl });
  const id = (key) => account.featureExternalId(gladys, key);
  assert.equal(gladys.fake.lastState(id(FEATURE.SUBSCRIPTION)), 1);
  assert.equal(gladys.fake.lastState(id(FEATURE.TRACKS)), 12);
  assert.equal(gladys.fake.lastState(id(FEATURE.ALBUMS)), 5);
  assert.equal(gladys.fake.lastState(id(FEATURE.ARTISTS)), 3);
  assert.equal(gladys.fake.lastState(id(FEATURE.PLAYLISTS)), 2);
  assert.equal(getSnapshot().displayName, 'Ada');
});

test('the polled reads fire the triggers on a change, not on the first read', async () => {
  resetSnapshot();
  const gladys = createFakeGladys();
  const poll = (options) => refreshAccount(gladys, config, { events: true, ...options });

  await poll({ fetchImpl: fakeQobuz().fetchImpl });
  assert.equal(gladys.fake.sceneEvents.length, 0, 'the first read is the baseline');

  await poll({ fetchImpl: fakeQobuz({ tracks: 15 }).fetchImpl });
  assert.equal(gladys.fake.sceneEvents.length, 1);
  assert.equal(gladys.fake.sceneEvents[0].key, FAVORITE_ADDED_TRIGGER);
  assert.deepEqual(gladys.fake.sceneEvents[0].data, {
    device: account.deviceExternalId(gladys),
    kind: 'tracks',
    count: 15,
    added: 3,
  });

  await poll({ fetchImpl: fakeQobuz({ tracks: 15, plan: '' }).fetchImpl });
  const last = gladys.fake.sceneEvents.at(-1);
  assert.equal(last.key, SUBSCRIPTION_CHANGED_TRIGGER);
  assert.equal(last.data.active, false);

  const before = gladys.fake.sceneEvents.length;
  await poll({ fetchImpl: fakeQobuz({ tracks: 10, plan: '' }).fetchImpl });
  assert.equal(gladys.fake.sceneEvents.length, before, 'a removal fires nothing');
});

test('a read that is not polled never fires a trigger', async () => {
  resetSnapshot();
  const gladys = createFakeGladys();
  await refreshAccount(gladys, config, { events: true, fetchImpl: fakeQobuz().fetchImpl });
  await refreshAccount(gladys, config, { fetchImpl: fakeQobuz({ tracks: 99 }).fetchImpl });
  assert.equal(gladys.fake.sceneEvents.length, 0);
  // The manual read did not eat the change: the next poll still reports it.
  await refreshAccount(gladys, config, {
    events: true,
    fetchImpl: fakeQobuz({ tracks: 99 }).fetchImpl,
  });
  assert.equal(gladys.fake.sceneEvents.length, 1);
});

test('the poller reads at the refresh interval of the config', async (t) => {
  t.mock.timers.enable({ apis: ['Date'] });
  const gladys = createFakeGladys();
  const pollDevice = createPoller();
  const device = { external_id: account.deviceExternalId(gladys) };
  const fifteenMinutes = normalizeConfig({ ...CREDENTIALS, poll_frequency: 900 });
  t.mock.method(globalThis, 'fetch', fakeQobuz().fetchImpl);

  assert.equal(await pollDevice(gladys, device, fifteenMinutes), true);
  for (let minute = 1; minute < 15; minute += 1) {
    t.mock.timers.tick(DEVICE_POLL_FREQUENCIES.EVERY_MINUTES);
    assert.equal(await pollDevice(gladys, device, fifteenMinutes), false, `skipped at ${minute}`);
  }
  t.mock.timers.tick(DEVICE_POLL_FREQUENCIES.EVERY_MINUTES - 50);
  assert.equal(await pollDevice(gladys, device, fifteenMinutes), true);
});

test('a failed read is retried at the next poll', async (t) => {
  t.mock.timers.enable({ apis: ['Date'] });
  const gladys = createFakeGladys();
  const pollDevice = createPoller();
  const device = { external_id: account.deviceExternalId(gladys) };
  t.mock.method(globalThis, 'fetch', fakeQobuz({ status: 500 }).fetchImpl);
  await assert.rejects(pollDevice(gladys, device, config), { code: 'api' });

  globalThis.fetch.mock.mockImplementation(fakeQobuz().fetchImpl);
  t.mock.timers.tick(DEVICE_POLL_FREQUENCIES.EVERY_MINUTES);
  assert.equal(await pollDevice(gladys, device, config), true);
});
