// -----------------------------------------------------------------------------
// Qobuz cloud client.
//
// Reads the account of the user from the Qobuz web API (api.json/0.2): the
// subscription and the sizes of the favorites and playlists. Read-only: the
// integration never changes anything on the account.
//
// Secrets: the password and the session token only travel in the request.
// They are never logged, and error messages never echo a response body.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';

const logger = createLogger({ name: 'qobuz' });

export const API_BASE = 'https://www.qobuz.com/api.json/0.2';
const TIMEOUT_MS = 10_000;

/** Failure with a message safe to show to the user. */
export class QobuzError extends Error {
  constructor(code, message) {
    super(message);
    this.name = 'QobuzError';
    this.code = code; // 'config' | 'auth' | 'network' | 'api'
  }
}

async function call(fetchImpl, path, params, { appId, token } = {}) {
  const url = new URL(`${API_BASE}/${path}`);
  for (const [key, value] of Object.entries(params)) {
    url.searchParams.set(key, String(value));
  }
  const headers = { 'X-App-Id': appId };
  if (token) {
    headers['X-User-Auth-Token'] = token;
  }
  logger.debug(`Qobuz request -> ${path}`);
  let response;
  try {
    response = await fetchImpl(url, { headers, signal: AbortSignal.timeout(TIMEOUT_MS) });
  } catch {
    throw new QobuzError('network', 'Qobuz is unreachable.');
  }
  if (response.status === 400 || response.status === 401 || response.status === 403) {
    throw new QobuzError('auth', 'Qobuz refused the credentials.');
  }
  if (!response.ok) {
    throw new QobuzError('api', `Qobuz answered HTTP ${response.status}.`);
  }
  return response.json();
}

const total = (payload, key) => Number(payload?.[key]?.total ?? 0);

/**
 * Read the account: subscription, favorites and playlists.
 * @param {{ app_id: string, username: string, password: string }} config
 * @param {typeof fetch} [fetchImpl] injected by the tests (no network)
 * @returns {Promise<{ displayName: string, plan: string, subscribed: boolean,
 *   tracks: number, albums: number, artists: number, playlists: number }>}
 */
export async function fetchAccount(config, fetchImpl = fetch) {
  if (!config.app_id || !config.username || !config.password) {
    throw new QobuzError('config', 'Fill in the Qobuz credentials first.');
  }
  const appId = config.app_id;
  const login = await call(
    fetchImpl,
    'user/login',
    { username: config.username, password: config.password, app_id: appId },
    { appId },
  );
  const token = login?.user_auth_token;
  if (!token) {
    throw new QobuzError('auth', 'Qobuz refused the credentials.');
  }
  const session = { appId, token };
  const favorite = (type) =>
    call(fetchImpl, 'favorite/getUserFavorites', { type, limit: 1 }, session);
  const [tracks, albums, artists, playlists] = await Promise.all([
    favorite('tracks'),
    favorite('albums'),
    favorite('artists'),
    call(fetchImpl, 'playlist/getUserPlaylists', { limit: 1 }, session),
  ]);

  // A free account has an empty `credential`: no plan, no streaming.
  const plan = String(login.user?.credential?.label ?? '');
  return {
    displayName: String(login.user?.display_name ?? login.user?.login ?? ''),
    plan,
    subscribed: plan !== '',
    tracks: total(tracks, 'tracks'),
    albums: total(albums, 'albums'),
    artists: total(artists, 'artists'),
    playlists: total(playlists, 'playlists'),
  };
}

const ERROR_TEXTS = {
  config: {
    en: 'Fill in the Qobuz app id, username and password first.',
    fr: "Renseignez d'abord l'identifiant d'application, l'utilisateur et le mot de passe Qobuz.",
    de: 'Tragen Sie zuerst App-ID, Benutzername und Passwort von Qobuz ein.',
    es: 'Introduzca primero el ID de aplicación, el usuario y la contraseña de Qobuz.',
  },
  auth: {
    en: 'Qobuz refused the credentials: check the app id, username and password.',
    fr: "Qobuz a refusé les identifiants : vérifiez l'identifiant d'application, l'utilisateur et le mot de passe.",
    de: 'Qobuz hat die Zugangsdaten abgelehnt: prüfen Sie App-ID, Benutzername und Passwort.',
    es: 'Qobuz rechazó las credenciales: compruebe el ID de aplicación, el usuario y la contraseña.',
  },
  network: {
    en: 'Qobuz is unreachable, try again later.',
    fr: 'Qobuz est injoignable, réessayez plus tard.',
    de: 'Qobuz ist nicht erreichbar, versuchen Sie es später erneut.',
    es: 'Qobuz no está disponible, inténtelo de nuevo más tarde.',
  },
  api: {
    en: 'Qobuz answered with an error, try again later.',
    fr: 'Qobuz a répondu par une erreur, réessayez plus tard.',
    de: 'Qobuz hat mit einem Fehler geantwortet, versuchen Sie es später erneut.',
    es: 'Qobuz respondió con un error, inténtelo de nuevo más tarde.',
  },
};

/** Multi-language message (en, fr, de, es) for a failure of the client. */
export function describeError(err) {
  return ERROR_TEXTS[err?.code] ?? ERROR_TEXTS.api;
}
