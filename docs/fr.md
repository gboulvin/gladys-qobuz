# Qobuz

Qobuz est un service français de streaming hi-fi. Cette intégration lit votre compte Qobuz dans le cloud et l'amène dans Gladys : état de l'abonnement, nombre de titres, albums et artistes favoris, nombre de playlists. Elle ne fait que lire le compte, elle n'y modifie jamais rien.

## Installation

1. Dans Gladys, ouvrez **Intégrations**, puis le store des intégrations externes.
2. Cherchez **Qobuz** et cliquez sur **Installer**.
3. Attendez le démarrage du conteneur : l'intégration apparaît dans la liste.

## Configuration

Ouvrez l'onglet **Configuration** et renseignez :

- **Identifiant d'application** : l'`app_id` que vous utilisez avec l'API Qobuz ;
- **Identifiant ou e-mail** et **Mot de passe** de votre compte Qobuz (le mot de passe est stocké comme un secret) ;
- **Intervalle de rafraîchissement** : fréquence de lecture du compte (900 s par défaut, une minute minimum).

Enregistrez, puis cliquez sur **Tester la connexion** : l'intégration se connecte et affiche le nom du compte. Le statut de connexion de l'intégration suit le résultat.

## Utilisation

L'appareil **Qobuz** apparaît dans l'onglet Découverte. Ajoutez-le : il porte les capteurs _Abonnement actif_, _Titres favoris_, _Albums favoris_, _Artistes favoris_ et _Playlists_, avec leur historique.

## Scènes et tableaux de bord

- **Déclencheur « Favori ajouté »** : se déclenche quand des titres, albums ou artistes sont ajoutés aux favoris (filtre par type). Variables : `kind`, `count`, `added`.
- **Déclencheur « Abonnement modifié »** : se déclenche quand l'abonnement commence ou se termine. Variables : `active`, `plan`.
- **Action « Rafraîchir le compte Qobuz »** : lit le compte maintenant et met à jour les capteurs. Sorties : `subscribed`, `favorite_tracks`, `favorite_albums`.
- **Widget « Qobuz »** : nombre de favoris et de playlists, abonnement et nom du compte, avec un bouton de rafraîchissement.

Les déclencheurs suivent la lecture périodique : un changement est signalé au prochain rafraîchissement, jamais par un rafraîchissement manuel.

## Aide

Une question ou un problème ? Demandez sur le [forum de la communauté Gladys](https://community.gladysassistant.com) ou ouvrez un ticket sur le [dépôt GitHub](https://github.com/gboulvin/gladys-qobuz/issues).
