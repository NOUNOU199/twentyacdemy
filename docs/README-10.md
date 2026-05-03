# README-10 - Cron expirations abonnements

## Objectif

Automatiser la mise a jour des abonnements selon leur date d'expiration et leurs seances restantes.

## Ce qui a ete fait

- Creation de la route `/api/cron/expire-subscriptions`.
- Ajout d'un secret `CRON_SECRET`.
- Mise a jour automatique des abonnements:
  - `EXPIRED` si la date est depassee;
  - `EXPIRED` si les seances restantes sont a 0;
  - `EXPIRES_SOON` si l'expiration arrive sous 7 jours.

## Comment cela a ete fait

- La route accepte `GET` et `POST`.
- Si `CRON_SECRET` est defini, il faut appeler la route avec:

```text
Authorization: Bearer <CRON_SECRET>
```

- Les mises a jour sont faites avec `updateMany` Prisma.

## Test local

```bash
curl -H "Authorization: Bearer local-cron-secret" http://localhost:3000/api/cron/expire-subscriptions
```

## Etat actuel

Le cron est pret a etre appele par un service externe, un cron VPS ou une tache planifiee.

## Prochaine etape

Stabiliser le MVP: tester les flux, ameliorer les validations, ajouter des messages utilisateur et preparer le deploiement.
