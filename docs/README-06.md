# README-06 - Inscription publique en ligne

## Objectif

Permettre aux parents ou etudiants d'envoyer une demande d'inscription sans compte admin.

## Ce qui a ete fait

- Creation de la page publique `/inscription`.
- Affichage dynamique des modules actifs depuis la base.
- Formulaire public:
  - nom et prenom eleve;
  - date de naissance;
  - niveau scolaire;
  - modules souhaites;
  - parent;
  - telephone;
  - email optionnel;
  - message optionnel.
- Creation de la page de confirmation `/inscription/merci`.
- Creation de la page admin `/inscriptions`.
- Ajout des actions admin:
  - valider une demande;
  - refuser une demande.

## Comment cela a ete fait

- L'action serveur est `submitOnlineRegistration`.
- Elle cree une ligne `OnlineRegistration`.
- Les modules demandes sont stockes en JSON sous forme de tableau.
- Aucune connexion n'est necessaire pour acceder a `/inscription`.
- La validation admin cree automatiquement l'etudiant, l'abonnement, le paiement et le recu.

## Etat actuel

Les demandes publiques sont sauvegardees avec le statut `EN_ATTENTE`, puis peuvent passer a `VALIDEE` ou `REFUSEE`.

## Prochaine etape

Etape 7: construire la gestion des enseignants, modules, niveaux et classes.
