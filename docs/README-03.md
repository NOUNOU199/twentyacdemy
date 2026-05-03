# README-03 - Authentification et roles

## Objectif

Proteger l'espace administration avec un login email et mot de passe.

## Ce qui a ete fait

- Ajout de NextAuth avec provider credentials.
- Connexion via les utilisateurs seedes dans PostgreSQL.
- Ajout des roles `ADMIN` et `SECRETAIRE` dans la session.
- Protection des routes admin avec le Proxy Next.js.
- Creation de la page `/login`.

## Comment cela a ete fait

- La configuration auth est dans `src/lib/auth.ts`.
- La route API NextAuth est dans `src/app/api/auth/[...nextauth]/route.ts`.
- La protection des routes est dans `src/proxy.ts`.
- Le formulaire client de login est dans `src/app/login/login-form.tsx`.

## Comptes de test

- `admin@twentyacademy.local`
- `secretaire@twentyacademy.local`
- Mot de passe: `twentyacademy2026`

## Etat actuel

Les pages admin redirigent vers `/login` si l'utilisateur n'est pas connecte.

## Prochaine etape

Etape 4: construire la gestion des etudiants.
