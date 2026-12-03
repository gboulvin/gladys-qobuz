import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeConfig, DEFAULT_CONFIG, isConfigured } from '../src/config.js';

test('normalizeConfig returns the defaults when called with no argument', () => {
  assert.deepEqual(normalizeConfig(), DEFAULT_CONFIG);
});

test('normalizeConfig trims identifiers but keeps the password as typed', () => {
  const config = normalizeConfig({ app_id: ' 1 ', username: ' a@b.c ', password: ' p ' });
  assert.equal(config.app_id, '1');
  assert.equal(config.username, 'a@b.c');
  assert.equal(config.password, ' p ');
});

test('normalizeConfig coerces the refresh interval and falls back when invalid', () => {
  assert.equal(normalizeConfig({ poll_frequency: '600' }).poll_frequency, 600);
  assert.equal(normalizeConfig({ poll_frequency: 'abc' }).poll_frequency, 900);
});

test('isConfigured needs the app id, the username and the password', () => {
  assert.equal(isConfigured(normalizeConfig()), false);
  assert.equal(isConfigured(normalizeConfig({ app_id: '1', username: 'a' })), false);
  assert.equal(isConfigured(normalizeConfig({ app_id: '1', username: 'a', password: 'p' })), true);
});
