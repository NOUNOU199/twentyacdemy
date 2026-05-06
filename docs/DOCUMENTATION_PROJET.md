# Documentation complete du projet Twenty Academy

Ce document explique le projet de A a Z: objectif, architecture, outils, base de donnees, routes, fonctions, flux metier et commandes.

## 1. Objectif du projet

Twenty Academy est une application web de gestion pour une ecole de cours de soutien scolaire. Elle aide la secretaire et l'administrateur a gerer:

- les etudiants;
- les parents;
- les enseignants;
- les modules;
- les niveaux scolaires;
- les classes;
- les inscriptions sur place;
- les demandes d'inscription en ligne;
- les abonnements et seances restantes;
- les presences par classe;
- le planning hebdomadaire;
- les paiements des eleves;
- les recus PDF;
- les paiements enseignants.

## 2. Stack technique

Le projet utilise:

- Next.js `16.2.4` avec App Router.
- React `19.2.4`.
- TypeScript.
- Tailwind CSS v4.
- Prisma ORM v7 avec PostgreSQL.
- `@prisma/adapter-pg` pour connecter Prisma a PostgreSQL.
- NextAuth v4 pour l'authentification.
- `bcryptjs` pour verifier les mots de passe.
- `date-fns` pour les calculs de dates.
- `lucide-react` pour les icones.
- `pdfkit` pour generer les recus PDF.
- Docker Compose pour lancer PostgreSQL localement.

## 3. Commandes principales

```bash
npm install
docker compose up -d
npm run db:migrate
npm run db:seed
npm run dev
```

Commandes de verification:

```bash
npx prisma validate
npx tsc --noEmit
npm run lint
npm run build
```

Commande dev recommandee si Turbopack consomme trop de memoire:

```bash
NODE_OPTIONS=--max-old-space-size=6144 npm run dev
```

## 4. Variables d'environnement

Le fichier `.env` contient les valeurs locales.

Variables importantes:

- `DATABASE_URL`: URL PostgreSQL utilisee par Prisma.
- `NEXTAUTH_SECRET`: secret JWT NextAuth.
- `NEXTAUTH_URL`: URL locale de l'application.
- `CRON_SECRET`: secret optionnel pour proteger le cron d'expiration.

## 5. Structure des dossiers

```text
src/app
  (admin)                       pages protegees admin
  api                           routes API
  inscription                   formulaire public
  login                         page connexion

src/components                  composants reutilisables
src/lib                         helpers metier et techniques
src/generated/prisma            client Prisma genere
prisma/schema.prisma            schema base de donnees
prisma/seed.ts                  donnees de test
prisma/migrations               migrations SQL
docs                            documentation projet
```

## 6. Architecture Next.js

Le projet utilise App Router:

- `page.tsx`: page d'une route.
- `layout.tsx`: layout partage.
- `actions.ts`: Server Actions appelees par les formulaires.
- `route.ts`: route API.
- `(admin)`: groupe de routes qui ne change pas l'URL.

Les pages admin utilisent souvent:

```ts
export const dynamic = "force-dynamic";
```

Cela force Next.js a lire les donnees a chaque requete au lieu de figer la page au build.

## 7. Authentification

Fichiers:

- `src/lib/auth.ts`
- `src/app/api/auth/[...nextauth]/route.ts`
- `src/app/login/page.tsx`
- `src/app/login/login-form.tsx`
- `proxy.ts`

Fonctionnement:

1. L'utilisateur va sur `/login`.
2. Le formulaire appelle `signIn("credentials")`.
3. NextAuth lit l'utilisateur dans PostgreSQL via Prisma.
4. `bcrypt.compare` verifie le mot de passe.
5. Le role est ajoute au JWT puis a la session.
6. `proxy.ts` bloque les routes admin sans token.

Routes protegees:

- `/dashboard`
- `/etudiants`
- `/classes`
- `/enseignants`
- `/inscriptions`
- `/presences`
- `/planning`
- `/paiements-enseignants`

Comptes de test:

- `admin@twentyacademy.local`
- `secretaire@twentyacademy.local`
- mot de passe: `twentyacademy2026`

## 8. Connexion Prisma

Fichier:

- `src/lib/prisma.ts`

Fonction:

- `getPrisma()`: cree un singleton Prisma Client avec `PrismaPg`.

Pourquoi:

- eviter de recreer plusieurs clients pendant le hot reload Next.js;
- centraliser la connexion base de donnees;
- garder le build plus stable.

## 9. Schema de base de donnees

Fichier:

- `prisma/schema.prisma`

### User

Stocke les comptes admin/secretaire.

Champs importants:

- `email`
- `passwordHash`
- `role`
- `status`

### Student

Stocke l'etudiant.

Champs importants:

- `firstName`
- `lastName`
- `birthDate`
- `schoolLevel`
- `parentName`
- `parentPhone`
- `parentEmail`
- `notes`
- `isActive`

`isActive=false` signifie suppression logique. L'historique reste conserve.

### Teacher

Stocke l'enseignant.

Champs importants:

- `firstName`
- `lastName`
- `phone`
- `email`
- `isActive`

### Module

Exemples: Mathematiques, Anglais, Physique.

Champs:

- `name`
- `color`
- `isActive`

### Level

Exemples: `1AP`, `2AM`, `3eme Lycee BAC`.

Champs:

- `name`
- `order`
- `isActive`

### Class

Modele central du projet.

Une classe relie:

- un module;
- un niveau;
- un enseignant;
- un prix mensuel eleve;
- un tarif enseignant par eleve;
- un nombre de seances par defaut.

Contrainte:

- `@@unique([moduleId, levelId, teacherId])`

### ClassSchedule

Planning hebdomadaire.

Champs:

- `classId`
- `dayOfWeek`
- `startTime`
- `endTime`
- `room`
- `notes`
- `isActive`

Le systeme empeche deux creneaux actifs qui se chevauchent dans la meme salle.

### Subscription

Abonnement d'un etudiant a une classe.

Champs:

- `studentId`
- `classId`
- `startDate`
- `expirationDate`
- `durationMonths`
- `totalSessions`
- `remainingSessions`
- `amountPaid`
- `status`

Statuts:

- `ACTIVE`
- `EXPIRES_SOON`
- `EXPIRED`
- `CANCELLED`

### StudentPayment

Paiement effectue par l'etudiant/parent.

Champs:

- `studentId`
- `subscriptionId`
- `amount`
- `method`
- `paidAt`
- `reference`
- `notes`

### SessionAttendance

Presence par etudiant et par seance.

Champs:

- `studentId`
- `subscriptionId`
- `sessionDate`
- `attendedAt`
- `status`
- `notes`

Contrainte importante:

- `@@unique([subscriptionId, sessionDate])`

Cela empeche d'enregistrer deux fois la meme seance pour le meme abonnement.

### OnlineRegistration

Demande d'inscription publique.

Champs:

- informations etudiant;
- niveau;
- modules demandes en JSON;
- informations parent;
- statut;
- note de refus;
- id etudiant valide.

### TeacherPayrollPeriod

Snapshot mensuel de paie enseignant.

Champs:

- `teacherId`
- `year`
- `month`
- `grossDue`
- `amountPaid`
- `status`
- `lockedAt`

Contrainte:

- `@@unique([teacherId, year, month])`

### TeacherPayrollLine

Detail du calcul pour une classe.

Formule:

```text
activeStudents * ratePerStudent = subtotal
```

### TeacherPayment

Paiement reel donne a l'enseignant.

### Receipt

Recu PDF lie a un paiement eleve.

### AuditLog

Journal technique prevu pour tracer des actions.

## 10. Seed de test

Fichier:

- `prisma/seed.ts`

La seed cree:

- 300 eleves;
- 10 enseignants;
- 8 modules;
- 12 niveaux;
- 39 classes;
- 450 abonnements;
- 1644 presences;
- 36 periodes de paie;
- 18 paiements enseignants;
- 24 inscriptions en ligne;
- comptes admin et secretaire.

Commande:

```bash
npm run db:seed
```

La seed efface les donnees existantes puis recree une base coherente.

## 11. Dashboard

Fichier:

- `src/app/(admin)/dashboard/page.tsx`

Role:

- afficher les indicateurs principaux;
- montrer les abonnements recents;
- montrer les inscriptions en ligne en attente;
- donner un apercu des paiements enseignants.

Optimisation:

- utilise `_count` Prisma pour eviter de charger trop de lignes.

## 12. Etudiants

Fichiers:

- `src/app/(admin)/etudiants/page.tsx`
- `src/app/(admin)/etudiants/[id]/page.tsx`
- `src/app/(admin)/etudiants/nouveau/page.tsx`
- `src/app/(admin)/etudiants/actions.ts`

Fonctions principales:

- `createStudentWithSubscription`: cree etudiant, abonnement, paiement, recu.
- `updateStudent`: modifie infos etudiant/parent/niveau.
- `archiveStudent`: supprime logiquement un etudiant.
- `renewSubscription`: ajoute ou renouvelle une classe.
- `cancelStudentSubscription`: retire une classe en annulant l'abonnement.
- `recordAttendance`: ancienne action de presence individuelle; elle reste dans le code pour compatibilite, mais l'interface de presence est maintenant dans `/presences`.

Regles:

- un etudiant archive n'apparait plus dans les listes actives;
- ses historiques restent en base;
- le niveau etudiant doit exister;
- la classe ajoutee doit avoir le meme niveau que l'etudiant;
- la presence ne se saisit plus depuis la fiche etudiant.

## 13. Presences

Fichiers:

- `src/app/(admin)/presences/page.tsx`
- `src/app/(admin)/presences/actions.ts`

Fonction principale:

- `saveClassAttendance`

Flux:

1. La secretaire choisit une classe et une date.
2. Le systeme charge les abonnements actifs de cette classe.
3. La secretaire coche present ou absent pour chaque eleve.
4. L'action cree ou corrige `SessionAttendance`.
5. Le systeme recompte les presences `PRESENT`.
6. `remainingSessions` est recalcule.
7. Le statut abonnement est mis a jour.

Regle:

- une seance par date et abonnement;
- une correction remplace l'ancien statut;
- les seances restantes suivent les presences reelles.

## 14. Planning

Fichiers:

- `src/app/(admin)/planning/page.tsx`
- `src/app/(admin)/planning/planning-board.tsx`
- `src/app/(admin)/planning/actions.ts`
- `src/lib/planning.ts`

Fonctions:

- `createScheduleSlot`
- `updateScheduleSlot`
- `deleteScheduleSlot`
- `validateScheduleTime`
- `getOverlapGroups`

Regles:

- heure debut < heure fin;
- classe active obligatoire;
- les creneaux d'une meme salle ne peuvent pas se chevaucher;
- suppression logique par `isActive=false`;
- clic sur une seance ouvre une popup;
- chaque jour est une carte expandable.

## 15. Classes, modules et niveaux

Fichiers:

- `src/app/(admin)/classes/page.tsx`
- `src/app/(admin)/classes/actions.ts`
- `src/lib/school-levels.ts`
- `src/components/level-picker.tsx`

Fonctions:

- `createModule`
- `createLevel`
- `createStandardLevels`
- `createClass`
- `archiveModule`
- `archiveLevel`

Regles:

- module unique par nom;
- si le module existe, sa couleur peut etre mise a jour;
- niveau unique par nom;
- suppression module/niveau = archive logique;
- archiver module/niveau desactive aussi les classes et plannings lies.

## 16. Enseignants

Fichiers:

- `src/app/(admin)/enseignants/page.tsx`
- `src/app/(admin)/enseignants/actions.ts`

Fonctions:

- `createTeacher`
- `archiveTeacher`

Regle:

- suppression enseignant = archive logique;
- ses anciennes classes et historiques restent en base.

## 17. Inscriptions en ligne

Fichiers:

- `src/app/inscription/page.tsx`
- `src/app/inscription/actions.ts`
- `src/app/inscription/merci/page.tsx`
- `src/app/(admin)/inscriptions/page.tsx`
- `src/app/(admin)/inscriptions/actions.ts`

Fonctions:

- `submitOnlineRegistration`
- `validateOnlineRegistration`
- `refuseOnlineRegistration`

Flux:

1. Le parent remplit `/inscription`.
2. Une ligne `OnlineRegistration` est creee.
3. La secretaire voit la demande dans `/inscriptions`.
4. Elle choisit une classe compatible.
5. Validation: creation etudiant, abonnement, paiement, recu.
6. Refus: statut `REFUSEE` avec note.

## 18. Paiements enseignants

Fichiers:

- `src/app/(admin)/paiements-enseignants/page.tsx`
- `src/app/(admin)/paiements-enseignants/actions.ts`

Fonctions:

- `generateTeacherPayroll`
- `updatePayrollLine`
- `recordTeacherPayment`
- `syncTeacherPayrollPeriod`
- `payrollStatus`

Calcul:

```text
Pour chaque classe de l'enseignant:
nombre d'abonnements actifs qui chevauchent le mois
* tarif enseignant par eleve
= sous-total classe

Somme des sous-totaux = montant du mois
```

La page affiche:

- un enseignant a la fois;
- mois/annee;
- montant trouve;
- montant deja paye;
- reste;
- tableau de calcul par classe;
- correction des lignes;
- paiement;
- historique mensuel;
- derniers paiements.

Regles:

- impossible de payer plus que le reste;
- paiement partiel = statut `PARTIAL`;
- paiement complet = statut `PAID`;
- les lignes peuvent etre corrigees pour ajuster une erreur.

## 19. Recus PDF

Fichier:

- `src/app/api/receipts/[id]/route.ts`

Fonction:

- `GET`

Flux:

1. Verifie la session.
2. Charge le recu avec etudiant et abonnement.
3. Genere un PDF avec `pdfkit`.
4. Retourne le PDF au navigateur.

## 20. Cron abonnements

Fichier:

- `src/app/api/cron/expire-subscriptions/route.ts`

Fonctions:

- `GET`
- `POST`

Role:

- mettre `EXPIRED` si expiration passee ou plus de seances;
- mettre `EXPIRES_SOON` si expiration dans 7 jours.

Protection:

- si `CRON_SECRET` existe, il faut envoyer `Authorization: Bearer <secret>`.

## 21. Composants reutilisables

### AdminShell

Fichier:

- `src/components/admin-shell.tsx`

Role:

- sidebar admin;
- navigation mobile;
- bouton deconnexion;
- lien accessibilite vers contenu;
- session utilisateur.

### ConfirmSubmitButton

Fichier:

- `src/components/confirm-submit-button.tsx`

Role:

- popup de confirmation avant submit;
- utilise pour suppressions/archives;
- conserve accessibilite avec dialog.

### LevelPicker

Fichier:

- `src/components/level-picker.tsx`

Role:

- selection rapide des niveaux standards.

## 22. Helpers

### `src/lib/format.ts`

- `formatDa`: formate les montants en dinars.
- `formatDate`: formate les dates.
- `fullName`: combine prenom et nom.

### `src/lib/status.ts`

- `getSubscriptionStatus`: calcule `ACTIVE`, `EXPIRES_SOON` ou `EXPIRED`.
- `statusLabel`: libelle lisible.
- `statusClasses`: classes Tailwind selon statut.

### `src/lib/dates.ts`

- `getTodayInputValue`: date au format input HTML.
- `parseInputDate`: transforme un input date en `Date`.
- `nextUtcDay`: calcule le jour suivant.
- `formatDayMonth`: affiche jour/mois.

### `src/lib/planning.ts`

- `weekDays`: jours de la semaine.
- `dayLabel`: libelle depuis numero.
- `classLabel`: nom complet d'une classe.

### `src/lib/school-levels.ts`

- `schoolLevelOptions`: niveaux standards.
- `normalizeSchoolLevel`: nettoie le niveau.
- `resolveSchoolLevelOrder`: donne l'ordre d'affichage.

## 23. UI et UX

Fichier:

- `src/app/globals.css`

Principes:

- palette Twenty Academy conservee;
- fond plus doux;
- cartes plus lisibles;
- focus visibles;
- transitions legeres;
- sidebar compacte;
- pages plus denses pour usage administratif.

## 24. Suppression logique

Le projet evite de supprimer definitivement les donnees importantes.

Champs `isActive`:

- `Student`
- `Teacher`
- `Module`
- `Level`
- `Class`
- `ClassSchedule`

But:

- conserver historique de paiement;
- conserver historique de presence;
- eviter de casser les rapports;
- masquer seulement dans les listes actives.

## 25. Flux metier principaux

### Inscription sur place

```text
/etudiants/nouveau
-> createStudentWithSubscription
-> Student
-> Subscription
-> StudentPayment
-> Receipt
-> fiche etudiant
```

### Inscription en ligne

```text
/inscription
-> OnlineRegistration
-> /inscriptions
-> validateOnlineRegistration
-> Student + Subscription + Payment + Receipt
```

### Presence

```text
/presences
-> classe + date
-> saveClassAttendance
-> SessionAttendance
-> recalcul remainingSessions
-> historique
```

### Planning

```text
/planning
-> ClassSchedule
-> create/update/delete logical
-> verification chevauchement salle
```

### Paie enseignant

```text
/paiements-enseignants
-> choisir enseignant + mois
-> generateTeacherPayroll
-> TeacherPayrollPeriod + TeacherPayrollLine
-> recordTeacherPayment
```

## 26. Migrations

Migrations presentes:

- `202605021_initial`
- `20260503005000_add_attendance_status_session_date`
- `20260503011000_add_class_schedule`
- `20260505182000_add_student_is_active`

Commande:

```bash
npm run db:migrate
```

## 27. Verification qualite

Avant de considerer une modification terminee:

```bash
npx prisma validate
npx tsc --noEmit
npm run lint
npm run build
```

Pour tester les donnees:

```bash
npm run db:seed
```

Pour lancer:

```bash
NODE_OPTIONS=--max-old-space-size=6144 npm run dev
```

## 28. Decisions importantes

- La presence est centralisee dans `/presences`, pas dans la fiche etudiant.
- La fiche etudiant sert a consulter, modifier les infos, ajouter/retirer une classe, voir historique.
- Les suppressions sont logiques.
- Les niveaux doivent exister dans la base.
- Les classes doivent etre actives pour etre utilisees.
- Les paiements enseignants sont des snapshots mensuels pour eviter que l'historique change apres modification de tarifs.

## 29. Points d'attention futurs

- Ajouter des tests automatises pour les Server Actions critiques.
- Ajouter pagination sur `/etudiants` si la base grossit.
- Ajouter export Excel/PDF pour paies enseignants.
- Ajouter audit logs reels dans les actions importantes.
- Ajouter roles plus fins si l'admin veut limiter certaines actions.
- Ajouter restauration des elements archives si besoin.
