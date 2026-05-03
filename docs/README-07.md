# README-07 - Enseignants et classes

## Objectif

Construire les donnees de base qui permettent de gerer les abonnements et de calculer les paiements enseignants.

## Ce qui a ete fait

- Creation de `/enseignants`.
- Creation d'un formulaire pour ajouter un enseignant.
- Creation de `/classes`.
- Affichage des classes existantes.
- Creation des formulaires:
  - ajouter module;
  - ajouter niveau;
  - creer classe.

## Comment cela a ete fait

- Les actions enseignants sont dans `src/app/(admin)/enseignants/actions.ts`.
- Les actions classes sont dans `src/app/(admin)/classes/actions.ts`.
- Une classe associe:
  - un module;
  - un niveau;
  - un enseignant;
  - un prix mensuel paye par l'etudiant;
  - un tarif par eleve pour l'enseignant.

## Etat actuel

Le personnel peut maintenant creer les enseignants, modules, niveaux et classes depuis l'interface.

## Prochaine etape

Etape 8: ajouter le calcul des paiements enseignants.
