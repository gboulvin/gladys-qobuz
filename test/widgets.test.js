import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { buildDiscoveredDevices } from '../src/devices/index.js';
import { refreshAccount, resetSnapshot } from '../src/devices/account.js';
import { QOBUZ_STATUS_WIDGET, WIDGETS, refreshWidgets } from '../src/widgets.js';
import { normalizeConfig } from '../src/config.js';
import { CREDENTIALS, fakeQobuz } from './helpers.js';

const gladys = createFakeGladys();
const config = normalizeConfig(CREDENTIALS);
const widget = WIDGETS[QOBUZ_STATUS_WIDGET];
const getContent = () =>
  widget.get(gladys, { settings: {}, language: 'en', units: 'metric', config });

test('the content is valid before any read and after one', async () => {
  resetSnapshot();
  assert.deepEqual(validateWidgetContent(await getContent()), []);
  await refreshAccount(gladys, config, { fetchImpl: fakeQobuz().fetchImpl });
  const content = await getContent();
  assert.deepEqual(validateWidgetContent(content), []);
  const status = content.components.find((c) => c.type === 'status');
  assert.equal(status.items[0].value, 'Studio Premier');
});

test('an account without a plan shows a warning', async () => {
  resetSnapshot();
  await refreshAccount(gladys, config, { fetchImpl: fakeQobuz({ plan: '' }).fetchImpl });
  const status = (await getContent()).components.find((c) => c.type === 'status');
  assert.equal(status.items[0].color, 'warning');
});

test('the live tiles reference features the integration publishes', async () => {
  const featureIds = new Set(
    buildDiscoveredDevices(gladys, config).flatMap((d) => d.features.map((f) => f.external_id)),
  );
  const tiles = (await getContent()).components.filter((c) => c.device_feature);
  assert.ok(tiles.length > 0);
  for (const tile of tiles) {
    assert.ok(featureIds.has(tile.device_feature), `unknown feature ${tile.device_feature}`);
  }
});

test('the refresh button reads the account and answers a short toast', async (t) => {
  t.mock.method(globalThis, 'fetch', fakeQobuz().fetchImpl);
  const buttons = (await getContent()).components.filter((c) => c.type === 'button');
  assert.ok(buttons.length > 0);
  for (const { action } of buttons) {
    const message = await widget.action(gladys, { actionKey: action.key, params: {}, config });
    assert.ok(message.en && message.en.length <= 200);
  }
});

test('a refused refresh surfaces the reason, an unknown action fails', async (t) => {
  t.mock.method(globalThis, 'fetch', fakeQobuz({ status: 401 }).fetchImpl);
  await assert.rejects(
    widget.action(gladys, { actionKey: 'refresh', params: {}, config }),
    /refused the credentials/,
  );
  await assert.rejects(
    widget.action(gladys, { actionKey: 'nope', params: {}, config }),
    /Unknown widget action/,
  );
});

test('refreshWidgets nudges every widget', () => {
  const fresh = createFakeGladys();
  refreshWidgets(fresh);
  assert.deepEqual(fresh.fake.widgetRefreshes, Object.keys(WIDGETS));
});
