# README-13 - Presences par classe et planning hebdomadaire

## Objectif

Ajouter deux fonctions importantes pour la secretaire:

- prendre la presence d'une classe entiere pour une date de seance;
- gerer le planning hebdomadaire des seances.

## Ce qui a ete fait

- Ajout de la route admin `/presences`.
- Ajout de la route admin `/planning`.
- Ajout des deux entrees dans le sidebar.
- Ajout du modele `ClassSchedule`.
- Ajout d'une grille hebdomadaire avec les jours de la semaine.
- Ajout de formulaires pour:
  - ajouter une seance au planning;
  - modifier une seance;
  - supprimer une seance.
- Ajout d'une page d'appel par classe:
  - date par defaut = date actuelle;
  - choix de la classe;
  - liste des eleves actifs de cette classe;
  - choix present/absent par eleve;
  - sauvegarde en lot.

## Regle de presence

Une seule presence est gardee par etudiant, abonnement et date de seance.

Si la secretaire revient sur la meme date, le systeme met a jour la fiche existante au lieu de creer un doublon.

## Comment cela a ete fait

- Le planning est stocke dans `ClassSchedule`.
- Les actions planning sont dans `src/app/(admin)/planning/actions.ts`.
- La page planning est dans `src/app/(admin)/planning/page.tsx`.
- Les actions presence classe sont dans `src/app/(admin)/presences/actions.ts`.
- La page presence classe est dans `src/app/(admin)/presences/page.tsx`.
- Les helpers dates sont dans `src/lib/dates.ts`.
- Les helpers planning sont dans `src/lib/planning.ts`.

## Etat actuel

Les pages sont implementees et branchees dans l'administration.
