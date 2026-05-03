# README-02 - Routes principales

## Objectif

Transformer l'application en vraie application navigable au lieu d'avoir une seule page statique.

## Ce qui a ete fait

- Creation d'un layout admin partage.
- Creation d'une sidebar avec liens reels.
- Redirection de `/` vers `/dashboard`.
- Preparation des routes metier:
  - `/dashboard`;
  - `/etudiants`;
  - `/etudiants/nouveau`;
  - `/classes`;
  - `/enseignants`;
  - `/inscriptions`;
  - `/paiements-enseignants`.

## Comment cela a ete fait

- Le layout admin est dans `src/app/(admin)/layout.tsx`.
- Le composant de navigation est dans `src/components/admin-shell.tsx`.
- Les routes sont organisees avec un groupe App Router `(admin)` pour garder les URLs propres.

## Etat actuel

La structure de navigation existe. Les pages metier sont ensuite remplies dans les etapes suivantes.

## Prochaine etape

Etape 3: ajouter l'authentification, les roles et la protection des pages.
