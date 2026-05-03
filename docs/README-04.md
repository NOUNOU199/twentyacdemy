# README-04 - Gestion des etudiants

## Objectif

Construire la partie qui permet a l'administration de voir les etudiants, ouvrir une fiche et gerer les seances.

## Ce qui a ete fait

- Creation de `/etudiants`.
- Ajout d'une recherche par nom, parent ou telephone.
- Creation de `/etudiants/[id]`.
- Affichage des abonnements de l'etudiant.
- Affichage des paiements et des recus.
- Ajout de l'action "Enregistrer seance".
- Ajout de l'action "Renouveler abonnement".

## Comment cela a ete fait

- Les lectures sont faites dans des Server Components avec Prisma.
- Les mutations sont dans `src/app/(admin)/etudiants/actions.ts`.
- Quand une seance est enregistree:
  - une ligne `SessionAttendance` est creee;
  - `remainingSessions` diminue de 1;
  - le statut de l'abonnement est recalcule.
- Quand un abonnement est renouvele:
  - un nouvel abonnement est cree;
  - un paiement et un recu sont crees.

## Etat actuel

La gestion des etudiants fonctionne comme MVP. Il manque encore les validations avancees et les messages de succes/erreur visibles.

## Prochaine etape

Etape 5: ajouter l'inscription sur place pour la secretaire.
