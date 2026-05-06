# Twenty Academy - Historique fusionne des etapes

Ce fichier remplace les anciens `README-01.md` a `README-19.md`. Il garde le contenu important de chaque etape: objectif, changements faits, implementation, regles metier et validations.

## README-01 - Dashboard connecte a Prisma

Objectif: creer le tableau de bord principal et le brancher sur la base PostgreSQL via Prisma.

Ce qui a ete fait:

- Creation de la route protegee `/dashboard`.
- Redirection de `/` vers `/dashboard`.
- Lecture des donnees depuis Prisma: etudiants actifs, abonnements qui expirent, abonnements expires, inscriptions en attente, paiements du mois, classes, enseignants, abonnements recents, apercu paie enseignants.
- Ajout de liens utiles depuis le dashboard vers les pages admin.
- La page `src/app/(admin)/dashboard/page.tsx` est un Server Component.
- La page est `dynamic = "force-dynamic"` pour eviter de figer les donnees au build.
- Les helpers de formatage sont dans `src/lib/format.ts`.
- Les helpers de statut abonnement sont dans `src/lib/status.ts`.

## README-02 - Routes principales

Objectif: mettre en place la structure admin.

Ce qui a ete fait:

- Creation d'un layout admin partage.
- Creation d'une sidebar avec liens reels.
- Preparation des routes: `/dashboard`, `/etudiants`, `/classes`, `/enseignants`, `/paiements-enseignants`, `/inscriptions`.
- Le layout admin est dans `src/app/(admin)/layout.tsx`.
- La navigation est dans `src/components/admin-shell.tsx`.
- Les routes admin sont organisees avec le groupe App Router `(admin)` pour garder des URLs propres.

## README-03 - Authentification et roles

Objectif: proteger l'espace admin.

Ce qui a ete fait:

- Ajout de NextAuth avec provider credentials.
- Connexion via utilisateurs seedes dans PostgreSQL.
- Ajout des roles `ADMIN` et `SECRETAIRE` dans la session.
- Protection des routes admin avec `proxy.ts`.
- Creation de la page `/login`.
- Configuration auth dans `src/lib/auth.ts`.
- Route NextAuth dans `src/app/api/auth/[...nextauth]/route.ts`.
- Formulaire client dans `src/app/login/login-form.tsx`.

Comptes de test:

- `admin@twentyacademy.local`
- `secretaire@twentyacademy.local`
- Mot de passe: `twentyacademy2026`

## README-04 - Gestion des etudiants

Objectif: creer les pages de consultation des etudiants.

Ce qui a ete fait:

- Creation de `/etudiants`.
- Recherche par nom, parent ou telephone.
- Creation de `/etudiants/[id]`.
- Affichage des abonnements, paiements, recus et historiques.
- Actions dans `src/app/(admin)/etudiants/actions.ts`.
- Les lectures sont faites dans des Server Components avec Prisma.
- Les mutations utilisent des Server Actions.

Etat final important: la presence n'est plus saisie depuis la fiche etudiant; elle se fait uniquement depuis `/presences`.

## README-05 - Inscription sur place

Objectif: permettre a la secretaire de creer un etudiant directement depuis l'admin.

Ce qui a ete fait:

- Creation de `/etudiants/nouveau`.
- Formulaire complet: eleve, parent, niveau, classe, dates, duree, seances, montant, methode de paiement.
- Creation automatique de l'etudiant, abonnement, paiement et recu.
- Action `createStudentWithSubscription`.
- Expiration calculee avec `date-fns/addMonths`.
- Statut abonnement calcule avec `getSubscriptionStatus`.
- Apres creation, redirection vers la fiche etudiant.

## README-06 - Inscription publique en ligne

Objectif: permettre aux parents d'envoyer une demande publique.

Ce qui a ete fait:

- Creation de `/inscription`.
- Affichage dynamique des modules actifs.
- Formulaire public: informations eleve, niveau, modules demandes, parent, telephone, email, message.
- Creation de `/inscription/merci`.
- Creation de `/inscriptions` cote admin.
- Actions admin: valider ou refuser une demande.
- `submitOnlineRegistration` cree une ligne `OnlineRegistration`.
- Les modules demandes sont stockes en JSON.
- La validation admin cree automatiquement l'etudiant, l'abonnement, le paiement et le recu.

## README-07 - Enseignants et classes

Objectif: gerer les enseignants, modules, niveaux et classes.

Ce qui a ete fait:

- Creation de `/enseignants`.
- Formulaire d'ajout enseignant.
- Creation de `/classes`.
- Affichage des classes existantes.
- Formulaires pour ajouter module, niveau, classe.
- Actions enseignants dans `src/app/(admin)/enseignants/actions.ts`.
- Actions classes dans `src/app/(admin)/classes/actions.ts`.
- Une classe associe un module, un niveau, un enseignant, un prix mensuel eleve, un tarif enseignant par eleve et un nombre de seances par defaut.

## README-08 - Paiements enseignants

Objectif: calculer et suivre les paiements enseignants.

Ce qui a ete fait:

- Creation de `/paiements-enseignants`, renomme visuellement `Paiements` dans la sidebar.
- Selection d'un enseignant, mois et annee.
- Action de generation/recalcul.
- Creation des snapshots mensuels `TeacherPayrollPeriod`.
- Creation des lignes `TeacherPayrollLine`.
- Enregistrement de paiements enseignants `TeacherPayment`.
- Calcul du total du, deja paye et reste a payer.
- Formule: `nombre d'eleves inscrits dans la classe sur le mois * tarif enseignant par eleve`.
- Les resultats sont sauvegardes comme snapshots mensuels.
- Les lignes calculees peuvent etre corrigees.

Etat final important: la page affiche un seul enseignant a la fois et explique le calcul par classe.

## README-09 - Recus PDF

Objectif: generer un recu PDF depuis un paiement eleve.

Ce qui a ete fait:

- Installation de `pdfkit`.
- Creation de `/api/receipts/[id]`.
- Generation d'un PDF en memoire.
- Lien `Dernier recu` depuis la fiche etudiant.
- Protection par session admin.
- La route renvoie `Content-Type: application/pdf`.

## README-10 - Cron expirations abonnements

Objectif: mettre a jour automatiquement les statuts d'abonnements.

Ce qui a ete fait:

- Creation de `/api/cron/expire-subscriptions`.
- Ajout du secret `CRON_SECRET`.
- La route accepte `GET` et `POST`.
- Si `CRON_SECRET` existe, l'appel doit fournir `Authorization: Bearer <secret>`.
- Mise a jour des abonnements expires et qui expirent bientot avec `updateMany`.

## README-11 - Corrections inscriptions, niveaux, seances et paie

Objectif: ameliorer les niveaux, les modules, les demandes en ligne, les seances et la paie.

Ce qui a ete fait:

- Ajout d'un carrousel de niveaux scolaires reutilisable.
- Ajout des niveaux standards: primaire, CEM, lycee/BAC.
- Possibilite de saisir un autre niveau au depart, puis passage a des niveaux stricts plus tard.
- Correction ajout module: si le module existe deja, sa couleur est mise a jour au lieu de provoquer une erreur.
- Affichage des modules et niveaux dans `/classes`.
- Affichage detaille des demandes d'inscription en ligne: niveau, modules, parent, telephone, email, message.
- Vue detaillee des seances par abonnement etudiant.
- Ajout d'une date et d'une note lors de l'enregistrement d'une presence.
- Amelioration du calcul de paie enseignants.
- `src/components/level-picker.tsx` contient le carrousel.
- `src/lib/school-levels.ts` contient les niveaux standards.

## README-12 - Presence ou absence par seance unique

Objectif: eviter les doublons de presence par etudiant et par date.

Ce qui a ete fait:

- Ajout du statut `AttendanceStatus`: `PRESENT` ou `ABSENT`.
- Ajout de `sessionDate`.
- Ajout d'une contrainte unique PostgreSQL sur `(subscriptionId, sessionDate)`.
- Controle serveur contre les doublons.
- Remplacement du bouton unique par tick/cross au moment de cette etape.
- Migration: `20260503005000_add_attendance_status_session_date`.
- Logique anti-doublon dans `src/app/(admin)/etudiants/actions.ts`.

Etat final important: la saisie de presence est maintenant centralisee dans `/presences`.

## README-13 - Presences par classe et planning hebdomadaire

Objectif: prendre la presence d'une classe entiere et gerer le planning.

Ce qui a ete fait:

- Ajout de `/presences`.
- Ajout de `/planning`.
- Ajout des entrees dans la sidebar.
- Ajout du modele `ClassSchedule`.
- Ajout d'une grille hebdomadaire.
- Formulaires pour ajouter, modifier et supprimer des creneaux.
- Page d'appel par classe avec liste d'etudiants.
- La presence d'une date precise est unique par abonnement.
- Les helpers dates sont dans `src/lib/dates.ts`.
- Les helpers planning sont dans `src/lib/planning.ts`.

## README-14 - Planning cliquable et historique des presences

Objectif: modifier ou supprimer une seance depuis le planning et garder un historique lisible.

Ce qui a ete fait:

- Suppression de la grande rubrique separee `Modifier / supprimer`.
- Chaque seance du planning devient cliquable.
- Au clic, ouverture d'une interface de modification/suppression.
- Ajout d'un historique dans `/presences`.
- Chaque seance validee affiche presents et absents.
- Les presences sont regroupees par classe et date.
- `saveClassAttendance` revalide les pages concernees.

## README-15 - Optimisation vitesse et experience admin

Objectif: rendre le site plus rapide.

Cause trouvee:

- Le layout admin etait trop client.
- Le navigateur demandait souvent `/api/auth/session`.
- Les liens prefetchaient trop de pages lourdes.
- Le dashboard chargeait trop de donnees pour calculer de simples totaux.

Ce qui a ete fait:

- Le layout admin lit la session cote serveur avec `getServerSession`.
- `AdminShell` recoit la session en propriete.
- Suppression du besoin de `SessionProvider` global.
- Desactivation du prefetch sur les liens admin visibles.
- Optimisation du dashboard avec `_count` Prisma.
- Ajout d'un `loading.tsx` admin.
- Ajout d'etats focus et transitions globaux.

Mesures observees apres optimisation:

- `/dashboard`: environ 99 ms a chaud.
- `/planning`: environ 73 ms a chaud.
- `/presences`: environ 116 ms a chaud.
- `/etudiants`: environ 70 ms a chaud.
- `/inscriptions`: environ 56 ms a chaud.
- `/paiements-enseignants`: environ 98 ms a chaud.

## README-16 - Suppressions logiques, niveaux stricts, presences et planning

Objectif: ajouter les suppressions sans perdre l'historique, fiabiliser les niveaux, clarifier les presences et rendre le planning plus propre.

Skills utilises:

- `tailwindcss`
- `accessibility-auditor`
- `Frontend Responsive Design Standards`
- `vercel:nextjs`
- `prisma-client-api`
- `prisma-cli`
- `prisma-upgrade-v7`

Ce qui a ete fait:

- Enseignants: suppression logique avec `isActive=false`.
- Modules et niveaux: suppression logique avec desactivation des classes et plannings lies.
- Nouvel etudiant: niveau choisi depuis les niveaux actifs.
- Inscription publique: meme regle de niveau existant.
- Presences: historique replie par defaut.
- Correction presence: recalcule `remainingSessions`.
- Planning: modification/suppression en popup.
- Planning: les chevauchements restent visibles.
- Planning: une salle ne peut pas avoir deux creneaux actifs qui se chevauchent.

## README-17 - Edition et suppression etudiant, confirmations et UI compacte

Objectif: modifier et supprimer logiquement les etudiants, confirmer les suppressions, afficher les classes d'un etudiant et compacter l'UI.

Ce qui a ete fait:

- Ajout de `Student.isActive`.
- Migration `20260505182000_add_student_is_active`.
- Ajout de `ConfirmSubmitButton`.
- Confirmations pour etudiant, enseignant, module, niveau, classe d'un etudiant et creneau planning.
- Fiche etudiant: formulaire de modification.
- Fiche etudiant: classes, abonnements, statuts, seances, paiements, historique.
- Ajout/retrait d'une classe sans supprimer l'historique.
- Liste etudiants: etudiants archives masques et version mobile en cartes.
- Dashboard, presences et paiements ne comptent plus les etudiants archives.
- UI plus compacte.

Regles metier:

- Supprimer un etudiant le rend inactif et annule ses abonnements actifs.
- Retirer une classe annule l'abonnement actif concerne.
- Ajouter une classe exige etudiant actif, classe active, meme niveau et pas de doublon actif.

## README-18 - Seed riche et refonte paiements enseignants

Objectif: remplir la base avec des donnees de test realistes et ameliorer la page paiements.

Donnees ajoutees:

- 300 eleves.
- 10 enseignants.
- 8 modules.
- 12 niveaux.
- 39 classes.
- 450 abonnements.
- 1644 presences.
- 36 periodes de paie.
- 18 paiements enseignants.
- 24 inscriptions en ligne.

UI globale:

- Fond global plus doux.
- Cartes plus lisibles.
- Sidebar plus propre et compacte.
- Lien d'accessibilite vers le contenu.
- Ombres et focus harmonises dans `globals.css`.

## README-19 - Ergonomie et simplification des pages

Objectif: rendre les pages du quotidien plus rapides a utiliser.

Etudiants:

- Filtre par niveau.
- Bouton suppression rapide sur chaque ligne et carte mobile.
- Suppression logique avec confirmation.

Profil etudiant:

- Formulaire cache derriere `Modifier info etudiant`.
- Bouton `Absent` retire.
- Presence retiree totalement de la fiche etudiant dans l'etape suivante; elle se fait uniquement dans `/presences`.

Planning:

- Les colonnes trop etroites sont remplacees par des cartes par jour.
- Les jours charges proposent expand/reduire.
- Les chevauchements restent visibles sans casser la lisibilite.

Paiements:

- Sidebar: `Paiements`.
- Un seul enseignant a la fois.
- Calcul explicite: classe, eleves inscrits, tarif par eleve, sous-total, somme.
- Correction directe des lignes.
- Paiement et historique sur la meme page.

## Verification generale

Commandes utilisees au fil du projet:

```bash
npm install
docker compose up -d
npm run db:migrate
npm run db:seed
npx prisma validate
npx tsc --noEmit
npm run lint
npm run build
NODE_OPTIONS=--max-old-space-size=6144 npm run dev
```

Note: `next dev` a parfois besoin de plus de memoire avec Turbopack sur cette machine; utiliser `NODE_OPTIONS=--max-old-space-size=6144 npm run dev` si necessaire.
