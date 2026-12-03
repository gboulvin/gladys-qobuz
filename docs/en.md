# Qobuz

Qobuz is a French hi-fi streaming service. This integration reads your Qobuz account from the cloud and brings it into Gladys: subscription status, number of favorite tracks, albums and artists, and number of playlists. It only reads the account, it never changes anything on it.

## Installation

1. In Gladys, open **Integrations**, then the external integrations store.
2. Search for **Qobuz** and click **Install**.
3. Wait for the container to start: the integration shows up in the list.

## Configuration

Open the **Configuration** tab and fill in:

- **Application id**: the `app_id` you use with the Qobuz API;
- **Username or e-mail** and **Password** of your Qobuz account (the password is stored as a secret);
- **Refresh interval**: how often the account is read (900 s by default, one minute minimum).

Save, then click **Test the connection**: the integration signs in and shows the account name. The connection status of the integration follows the result.

## Usage

The **Qobuz** device appears in the Discovery tab. Add it: it carries the sensors _Subscription active_, _Favorite tracks_, _Favorite albums_, _Favorite artists_ and _Playlists_, with their history.

## Scenes and dashboards

- **Trigger "Favorite added"**: fires when tracks, albums or artists were added to the favorites (filter by kind). Variables: `kind`, `count`, `added`.
- **Trigger "Subscription changed"**: fires when the subscription starts or ends. Variables: `active`, `plan`.
- **Action "Refresh the Qobuz account"**: reads the account now and updates the sensors. Outputs: `subscribed`, `favorite_tracks`, `favorite_albums`.
- **Widget "Qobuz"**: favorites and playlists counts, subscription and account name, and a refresh button.

Triggers follow the periodic read: a change is reported at the next refresh, never by a manual refresh.

## Help

A question or a problem? Ask on the [Gladys community forum](https://community.gladysassistant.com) or open an issue on the [GitHub repository](https://github.com/gboulvin/gladys-qobuz/issues).
