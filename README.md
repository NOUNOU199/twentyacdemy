# Twenty Academy KAIS

Application web de gestion pour une ecole de cours de soutien scolaire.

## Stack

- Next.js App Router, TypeScript, Tailwind CSS
- PostgreSQL avec Prisma ORM
- NextAuth credentials pour les roles `ADMIN` et `SECRETAIRE`
- Docker Compose pour la base locale

## Demarrage local

```bash
npm install
docker compose up -d
npm run db:migrate
npm run db:seed
npm run dev
```

Ouvrir ensuite `http://localhost:3000`.

## Comptes de seed

- `admin@twentyacademy.local`
- `secretaire@twentyacademy.local`
- Mot de passe: `twentyacademy2026`

## Domaine metier

Le modele central est `Class`: une classe lie un module, un niveau, un enseignant, le prix mensuel eleve et le tarif enseignant par eleve. Les abonnements se rattachent a une classe precise, ce qui permet de gerer deux enseignants differents pour le meme module et le meme niveau.

Les paiements enseignants sont prevus comme des snapshots mensuels avec lignes detaillees. Une fois valide, un mois de paie reste stable meme si les tarifs ou les inscriptions changent plus tard.

## Prochaines etapes recommandees

1. Ajouter l'authentification NextAuth et le middleware de protection.
2. Brancher le dashboard sur Prisma au lieu des donnees statiques.
3. Construire les CRUD: etudiants, enseignants, modules, niveaux et classes.
4. Implementer inscription sur place, inscription publique et validation admin.
5. Ajouter le calcul de paie enseignant et la generation de recus PDF.
