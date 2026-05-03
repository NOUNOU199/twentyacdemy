# README-12 - Presence ou absence par seance unique

## Objectif

Empêcher l'enregistrement de la meme seance plusieurs fois pour le meme abonnement etudiant, et permettre de marquer l'etudiant comme present ou absent.

## Ce qui a ete fait

- Ajout du statut de seance:
  - `PRESENT`;
  - `ABSENT`.
- Ajout d'une date de seance normalisee `sessionDate`.
- Ajout d'une contrainte unique PostgreSQL sur:

```text
subscriptionId + sessionDate
```

- Ajout d'un controle serveur qui bloque aussi les anciennes seances enregistrees avec `attendedAt` seulement.
- Remplacement du bouton unique par deux boutons:
  - ✓ `Present`;
  - ✕ `Absent`.
- Affichage du statut present/absent dans:
  - les dates des seances de l'abonnement;
  - l'historique recent des seances.

## Comment cela a ete fait

- Le schema Prisma est modifie dans `prisma/schema.prisma`.
- La migration est dans `prisma/migrations/20260503005000_add_attendance_status_session_date/migration.sql`.
- La logique anti-doublon est dans `src/app/(admin)/etudiants/actions.ts`.
- L'interface tick/cross est dans `src/app/(admin)/etudiants/[id]/page.tsx`.

## Remarque metier

Une seance marquee absente consomme aussi une seance restante, car la seance a eu lieu et l'absence doit etre suivie sans pouvoir la compter deux fois.

## Tests effectues

- Migration appliquee avec `npx prisma migrate deploy`.
- Client Prisma regenere avec `npm run db:generate`.
- Verification de la contrainte unique dans PostgreSQL.
- Verification navigateur de la fiche etudiant.
