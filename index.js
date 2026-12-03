// -----------------------------------------------------------------------------
// Entry point of the Gladys external integration.
//
// Role of this file: wire the SDK to the Qobuz account device (src/devices/).
// It holds no business logic. This file only:
//   1. instantiates the SDK (connection, auth, reconnection: handled for you);
//   2. registers the event handlers BEFORE connect();
//   3. connects and publishes the discovered devices.
//
// Environment variables provided by the Gladys supervisor to the container:
//   - GLADYS_HOST_API_URL         (host API URL)
//   - GLADYS_INTEGRATION_TOKEN    (integration-scoped JWT)
//   - GLADYS_INTEGRATION_SELECTOR (integration identifier)
// The SDK reads them automatically: `new GladysIntegration()` is enough.
// -----------------------------------------------------------------------------

import { GladysIntegration, logger } from '@gladysassistant/integration-sdk';
import { isConfigured, normalizeConfig } from './src/config.js';
import { buildDiscoveredDevices, createPoller } from './src/devices/index.js';
import { refreshAccount } from './src/devices/account.js';
import { QobuzError, describeError } from './src/qobuz.js';
import { SCENE_ACTIONS } from './src/scenes.js';
import { WIDGETS, refreshWidgets } from './src/widgets.js';

const gladys = new GladysIntegration();

// Current configuration (hot-reloaded via onConfigUpdated).
let config = normalizeConfig();

// --- Discovery: Gladys asks for the list of devices --------------------------
gladys.onScanRequest(async () => {
  logger.info('onScanRequest -> publishing discovered devices');
  await gladys.publishDiscoveredDevices(buildDiscoveredDevices(gladys, config));
});

// --- Polling: Gladys asks to refresh a device --------------------------------
// Gladys polls once a minute; the poller reads the account at the interval
// the user chose in the config. A failure is logged and reflected in the
// connection status, then retried at the next poll.
const pollDevice = createPoller();
gladys.onPoll(async (device) => {
  if (!isConfigured(config)) {
    return;
  }
  try {
    if (await pollDevice(gladys, device, config)) {
      await gladys.setConnectionStatus(true);
      refreshWidgets(gladys);
    }
  } catch (err) {
    await reportFailure(err);
    throw err;
  }
});

// --- Manifest actions: buttons in the Configuration screen -------------------
gladys.onAction('test_login', async () => {
  try {
    const read = await refreshAccount(gladys, config);
    await gladys.setConnectionStatus(true);
    refreshWidgets(gladys);
    return {
      en: `Connected as ${read.displayName || 'your account'}.`,
      fr: `Connecté en tant que ${read.displayName || 'votre compte'}.`,
      de: `Verbunden als ${read.displayName || 'Ihr Konto'}.`,
      es: `Conectado como ${read.displayName || 'su cuenta'}.`,
    };
  } catch (err) {
    await reportFailure(err);
    if (err instanceof QobuzError) {
      return describeError(err);
    }
    throw err;
  }
});

// --- Scene actions -----------------------------------------------------------
for (const [actionKey, handler] of Object.entries(SCENE_ACTIONS)) {
  gladys.onSceneAction(actionKey, (fields) => handler(gladys, { fields, config }));
}

// --- Dashboard widgets -------------------------------------------------------
for (const [widgetKey, widget] of Object.entries(WIDGETS)) {
  gladys.onWidgetGet(widgetKey, (request) => widget.get(gladys, { ...request, config }));
  if (typeof widget.action === 'function') {
    gladys.onWidgetAction(widgetKey, (actionKey, params, { settings }) =>
      widget.action(gladys, { actionKey, params, settings, config }),
    );
  }
}

// --- Configuration updated by the user ---------------------------------------
gladys.onConfigUpdated(async (newConfig) => {
  logger.info('onConfigUpdated -> new configuration received');
  config = normalizeConfig(newConfig);
  await gladys.publishDiscoveredDevices(buildDiscoveredDevices(gladys, config));
  await checkConnection();
});

// --- Connection lifecycle ----------------------------------------------------
gladys.on('connected', async () => {
  try {
    config = normalizeConfig(await gladys.getConfig());
    await gladys.publishDiscoveredDevices(buildDiscoveredDevices(gladys, config));
    await checkConnection();
  } catch (err) {
    logger.error('Post-connection initialization failed', err);
    await gladys
      .setConnectionStatus(false, {
        en: 'Initialization failed, check the integration logs.',
        fr: "L'initialisation a échoué, consultez les logs de l'intégration.",
        de: 'Die Initialisierung ist fehlgeschlagen, siehe die Logs der Integration.',
        es: 'La inicialización falló, consulte los registros de la integración.',
      })
      .catch(() => {});
  }
});

// Reflect the real state of the Qobuz account in the Configuration screen.
// Without credentials there is nothing to read yet: say so, and wait.
async function checkConnection() {
  if (!isConfigured(config)) {
    await gladys.setConnectionStatus(false, {
      en: 'Fill in the app id, username and password.',
      fr: "Renseignez l'identifiant d'application, l'utilisateur et le mot de passe.",
      de: 'Tragen Sie App-ID, Benutzername und Passwort ein.',
      es: 'Introduzca el ID de aplicación, el usuario y la contraseña.',
    });
    return;
  }
  try {
    await refreshAccount(gladys, config);
    await gladys.setConnectionStatus(true);
    refreshWidgets(gladys);
  } catch (err) {
    await reportFailure(err);
  }
}

async function reportFailure(err) {
  // Only the error class and a fixed message are logged: never a URL, which
  // carries the credentials.
  logger.warn(`Qobuz read failed: ${err instanceof QobuzError ? err.code : 'unexpected error'}`);
  await gladys
    .setConnectionStatus(false, err instanceof QobuzError ? describeError(err) : undefined)
    .catch(() => {});
}

// --- Graceful shutdown -------------------------------------------------------
gladys.handleShutdown((signal) => {
  logger.info(`Received ${signal} -> graceful shutdown`);
});

// --- Startup -----------------------------------------------------------------
logger.info('Starting the Qobuz integration...');
gladys.connect().catch((err) => {
  logger.error('Initial connection failed', err);
  process.exit(1);
});
