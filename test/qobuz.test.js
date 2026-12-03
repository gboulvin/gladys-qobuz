import { test } from 'node:test';
import assert from 'node:assert/strict';
import { QobuzError, describeError, fetchAccount } from '../src/qobuz.js';
import { CREDENTIALS, fakeQobuz } from './helpers.js';

test('fetchAccount reads the subscription, the favorites and the playlists', async () => {
  const { fetchImpl, calls } = fakeQobuz();
  assert.deepEqual(await fetchAccount(CREDENTIALS, fetchImpl), {
    displayName: 'Ada',
    plan: 'Studio Premier',
    subscribed: true,
    tracks: 12,
    albums: 5,
    artists: 3,
    playlists: 2,
  });
  assert.equal(calls[0], 'user/login');
  assert.equal(calls.length, 5);
});

test('an account without a plan is not subscribed', async () => {
  const read = await fetchAccount(CREDENTIALS, fakeQobuz({ plan: '' }).fetchImpl);
  assert.equal(read.subscribed, false);
});

test('missing credentials fail before any request', async () => {
  const { fetchImpl, calls } = fakeQobuz();
  await assert.rejects(fetchAccount({ ...CREDENTIALS, password: '' }, fetchImpl), {
    code: 'config',
  });
  assert.equal(calls.length, 0);
});

test('refused credentials, API errors and network failures are told apart', async () => {
  await assert.rejects(fetchAccount(CREDENTIALS, fakeQobuz({ status: 401 }).fetchImpl), {
    code: 'auth',
  });
  await assert.rejects(fetchAccount(CREDENTIALS, fakeQobuz({ status: 500 }).fetchImpl), {
    code: 'api',
  });
  const down = async () => {
    throw new Error('ECONNRESET https://secret-url');
  };
  await assert.rejects(fetchAccount(CREDENTIALS, down), (err) => {
    assert.ok(err instanceof QobuzError);
    assert.equal(err.code, 'network');
    assert.ok(!err.message.includes('secret'), 'the message never echoes the cause');
    return true;
  });
});

test('every failure has a message in the four languages', () => {
  for (const code of ['config', 'auth', 'network', 'api', 'other']) {
    const message = describeError({ code });
    for (const lang of ['en', 'fr', 'de', 'es']) {
      assert.ok(message[lang], `${code}.${lang}`);
    }
  }
});
