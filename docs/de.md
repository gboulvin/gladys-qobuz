# Qobuz

Qobuz ist ein französischer Hi-Fi-Streamingdienst. Diese Integration liest Ihr Qobuz-Konto aus der Cloud und stellt es in Gladys bereit: Abonnementstatus, Anzahl der Lieblingstitel, -alben und -künstler sowie Anzahl der Playlists. Das Konto wird nur gelesen, nie verändert.

## Installation

1. Öffnen Sie in Gladys **Integrationen** und dann den Store für externe Integrationen.
2. Suchen Sie **Qobuz** und klicken Sie auf **Installieren**.
3. Warten Sie, bis der Container gestartet ist: Die Integration erscheint in der Liste.

## Konfiguration

Öffnen Sie den Tab **Konfiguration** und tragen Sie ein:

- **Anwendungs-ID**: die `app_id`, die Sie mit der Qobuz-API verwenden;
- **Benutzername oder E-Mail** und **Passwort** Ihres Qobuz-Kontos (das Passwort wird als Geheimnis gespeichert);
- **Aktualisierungsintervall**: wie oft das Konto gelesen wird (standardmäßig 900 s, mindestens eine Minute).

Speichern Sie und klicken Sie auf **Verbindung testen**: Die Integration meldet sich an und zeigt den Kontonamen. Der Verbindungsstatus der Integration folgt dem Ergebnis.

## Verwendung

Das Gerät **Qobuz** erscheint im Tab Entdeckung. Fügen Sie es hinzu: Es enthält die Sensoren _Abonnement aktiv_, _Lieblingstitel_, _Lieblingsalben_, _Lieblingskünstler_ und _Playlists_ samt Verlauf.

## Szenen und Dashboards

- **Auslöser „Favorit hinzugefügt“**: wird ausgelöst, wenn Titel, Alben oder Künstler zu den Favoriten hinzukommen (Filter nach Art). Variablen: `kind`, `count`, `added`.
- **Auslöser „Abonnement geändert“**: wird ausgelöst, wenn das Abonnement beginnt oder endet. Variablen: `active`, `plan`.
- **Aktion „Qobuz-Konto aktualisieren“**: liest das Konto sofort und aktualisiert die Sensoren. Ausgaben: `subscribed`, `favorite_tracks`, `favorite_albums`.
- **Widget „Qobuz“**: Anzahl der Favoriten und Playlists, Abonnement und Kontoname sowie eine Schaltfläche zum Aktualisieren.

Die Auslöser folgen dem regelmäßigen Lesen: Eine Änderung wird bei der nächsten Aktualisierung gemeldet, nie durch eine manuelle Aktualisierung.

## Hilfe

Eine Frage oder ein Problem? Fragen Sie im [Gladys-Community-Forum](https://community.gladysassistant.com) oder eröffnen Sie ein Ticket im [GitHub-Repository](https://github.com/gboulvin/gladys-qobuz/issues).
