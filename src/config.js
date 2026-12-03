// -----------------------------------------------------------------------------
// Integration configuration.
//
// Filled in by the user in Gladys from the `config_schema` of the manifest.
// The SDK fetches it (`gladys.getConfig()`) and notifies every change through
// `gladys.onConfigUpdated()`. This module provides the defaults and normalizes
// the received object, so the rest of the code never deals with `undefined`.
// -----------------------------------------------------------------------------

// Defaults: they MUST stay consistent with the `default` values declared in
// the `config_schema` of the manifest. Credentials have none (empty = not
// configured yet).
export const DEFAULT_CONFIG = {
  app_id: '',
  username: '',
  password: '',
  // Seconds between two reads of the account. Gladys polls at most once a
  // minute: slower intervals are applied by skipping polls (see createPoller
  // in src/devices/index.js).
  poll_frequency: 900,
};

const text = (value) => (typeof value === 'string' ? value.trim() : '');

/**
 * Merge the user config with the defaults.
 * @param {Record<string, unknown>} raw config returned by the SDK
 */
export function normalizeConfig(raw = {}) {
  const frequency = Number(raw.poll_frequency ?? DEFAULT_CONFIG.poll_frequency);
  return {
    app_id: text(raw.app_id),
    username: text(raw.username),
    // Never trimmed: a password may legitimately start or end with a space.
    password: typeof raw.password === 'string' ? raw.password : '',
    poll_frequency: Number.isFinite(frequency) ? frequency : DEFAULT_CONFIG.poll_frequency,
  };
}

/** True when the three values needed to sign in to Qobuz are filled in. */
export function isConfigured(config) {
  return Boolean(config.app_id && config.username && config.password);
}
