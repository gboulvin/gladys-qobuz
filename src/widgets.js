// -----------------------------------------------------------------------------
// Dashboard widgets, declared in the manifest `widgets` and registered by
// index.js (`onWidgetGet` / `onWidgetAction`).
//
// `qobuz_status`: the favorites as LIVE tiles (bound to the published
// features), the subscription as a computed row, and a refresh button. The
// button `params` are declared here and sent back as-is: a handler never
// receives user input (a dashboard can hang on a public wall).
// -----------------------------------------------------------------------------

import { createLogger, WIDGET_COLORS } from '@gladysassistant/integration-sdk';
import { FEATURE, account, getSnapshot, refreshAccount } from './devices/account.js';
import { QobuzError, describeError } from './qobuz.js';

const logger = createLogger({ name: 'widgets' });

export const QOBUZ_STATUS_WIDGET = 'qobuz_status';
const ACTIONS = { REFRESH: 'refresh' };

const TEXTS = {
  subscription: { en: 'Subscription', fr: 'Abonnement', de: 'Abonnement', es: 'Suscripción' },
  account: { en: 'Account', fr: 'Compte', de: 'Konto', es: 'Cuenta' },
  none: {
    en: 'No active plan',
    fr: 'Aucune formule active',
    de: 'Kein aktives Abo',
    es: 'Sin plan activo',
  },
  unknown: {
    en: 'Not read yet',
    fr: 'Pas encore lu',
    de: 'Noch nicht gelesen',
    es: 'Aún sin leer',
  },
  tracks: {
    en: 'Favorite tracks',
    fr: 'Titres favoris',
    de: 'Lieblingstitel',
    es: 'Pistas favoritas',
  },
  albums: {
    en: 'Favorite albums',
    fr: 'Albums favoris',
    de: 'Lieblingsalben',
    es: 'Álbumes favoritos',
  },
  playlists: { en: 'Playlists', fr: 'Playlists', de: 'Playlists', es: 'Listas' },
  refresh: { en: 'Refresh', fr: 'Rafraîchir', de: 'Aktualisieren', es: 'Actualizar' },
  refreshed: {
    en: 'Qobuz account refreshed.',
    fr: 'Compte Qobuz rafraîchi.',
    de: 'Qobuz-Konto aktualisiert.',
    es: 'Cuenta de Qobuz actualizada.',
  },
};

function subscriptionRow(read) {
  if (!read) {
    return { value: TEXTS.unknown, color: WIDGET_COLORS.NEUTRAL };
  }
  return read.subscribed
    ? { value: read.plan, color: WIDGET_COLORS.SUCCESS }
    : { value: TEXTS.none, color: WIDGET_COLORS.WARNING };
}

export const WIDGETS = {
  [QOBUZ_STATUS_WIDGET]: {
    async get(gladys) {
      logger.debug(`onWidgetGet <- ${QOBUZ_STATUS_WIDGET}`);
      const read = getSnapshot();
      const items = [{ label: TEXTS.subscription, icon: 'music', ...subscriptionRow(read) }];
      if (read?.displayName) {
        items.push({
          label: TEXTS.account,
          icon: 'user',
          value: read.displayName,
          color: WIDGET_COLORS.NEUTRAL,
        });
      }
      return {
        // The computed rows change on a read: index.js nudges the widget
        // after each one, the TTL is only a safety net.
        ttl_seconds: 300,
        components: [
          {
            type: 'value',
            label: TEXTS.tracks,
            icon: 'heart',
            device_feature: account.featureExternalId(gladys, FEATURE.TRACKS),
          },
          {
            type: 'value',
            label: TEXTS.albums,
            icon: 'disc',
            device_feature: account.featureExternalId(gladys, FEATURE.ALBUMS),
          },
          {
            type: 'value',
            label: TEXTS.playlists,
            icon: 'list-music',
            device_feature: account.featureExternalId(gladys, FEATURE.PLAYLISTS),
          },
          { type: 'status', items },
          {
            type: 'button',
            label: TEXTS.refresh,
            icon: 'refresh-cw',
            style: 'secondary',
            action: { key: ACTIONS.REFRESH },
          },
        ],
      };
    },

    async action(gladys, { actionKey, config }) {
      logger.info(`onWidgetAction <- ${QOBUZ_STATUS_WIDGET}.${actionKey}`);
      if (actionKey !== ACTIONS.REFRESH) {
        throw new Error(`Unknown widget action: ${actionKey}`);
      }
      try {
        await refreshAccount(gladys, config);
      } catch (err) {
        if (err instanceof QobuzError) {
          // The message reaches the user as the toast of the failed action.
          throw new Error(describeError(err).en, { cause: err });
        }
        throw err;
      }
      return TEXTS.refreshed;
    },
  },
};

/** Ask the core to re-pull every widget now instead of waiting for the TTL. */
export function refreshWidgets(gladys) {
  for (const key of Object.keys(WIDGETS)) {
    gladys.requestWidgetRefresh(key);
  }
}
