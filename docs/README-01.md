# README-01 - Dashboard connecte a Prisma

## Objectif

Remplacer l'ancien dashboard statique par un dashboard qui lit les vraies donnees depuis PostgreSQL via Prisma.

## Ce qui a ete fait

- Creation de la route protegee `/dashboard`.
- Redirection de `/` vers `/dashboard`.
- Lecture des donnees depuis Prisma:
  - etudiants actifs;
  - abonnements qui expirent sous 7 jours;
  - abonnements expires;
  - inscriptions en ligne en attente;
  - paiements du mois;
  - classes actives;
  - enseignants actifs;
  - abonnements recents.
- Ajout de liens utiles depuis le dashboard vers les pages suivantes.

## Comment cela a ete fait

- La page `src/app/(admin)/dashboard/page.tsx` est un Server Component.
- Elle appelle `getPrisma()` pour lire la base.
- La page est marquee `dynamic = "force-dynamic"` pour eviter que Next.js essaye de figer les donnees au build.
- Les helpers de formatage sont dans `src/lib/format.ts`.
- Les helpers de statut d'abonnement sont dans `src/lib/status.ts`.

## Etat actuel

Le dashboard utilise maintenant la base de donnees locale. Les autres pages doivent encore etre creees ou completees.

## Prochaine etape

Etape 2: creer les vraies routes principales de l'application.
