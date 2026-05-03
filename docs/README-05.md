# README-05 - Inscription sur place

## Objectif

Permettre a la secretaire d'inscrire un etudiant directement depuis l'administration.

## Ce qui a ete fait

- Creation de la page `/etudiants/nouveau`.
- Formulaire complet:
  - informations eleve;
  - informations parent;
  - choix de la classe;
  - date de debut;
  - duree;
  - nombre de seances;
  - montant paye;
  - mode de paiement.
- Creation automatique:
  - de l'etudiant;
  - de l'abonnement;
  - du paiement;
  - du recu.

## Comment cela a ete fait

- Le formulaire appelle `createStudentWithSubscription`.
- L'action est dans `src/app/(admin)/etudiants/actions.ts`.
- L'expiration est calculee avec `date-fns/addMonths`.
- Le statut de l'abonnement est calcule avec `getSubscriptionStatus`.
- Apres creation, l'utilisateur est redirige vers la fiche etudiant.

## Etat actuel

Le flux d'inscription sur place est fonctionnel comme MVP.

## Prochaine etape

Etape 6: ajouter l'inscription publique en ligne.
