# README-09 - Recus PDF

## Objectif

Generer un recu PDF pour les paiements etudiants.

## Ce qui a ete fait

- Installation de `pdfkit`.
- Creation de la route `/api/receipts/[id]`.
- Generation d'un fichier PDF a partir d'un recu existant.
- Ajout du lien "Dernier recu" depuis la fiche etudiant.
- Protection de la route: seul un utilisateur connecte peut ouvrir un recu.

## Comment cela a ete fait

- La route API lit le recu avec Prisma.
- Elle recupere:
  - l'etudiant;
  - l'abonnement;
  - la classe;
  - le module;
  - le niveau;
  - l'enseignant.
- `pdfkit` genere le PDF en memoire.
- `getServerSession` verifie la session admin avant de renvoyer le PDF.
- La reponse HTTP renvoie `Content-Type: application/pdf`.

## Etat actuel

Les recus sont generes a la demande. Ils ne sont pas encore stockes comme fichiers persistants.

## Prochaine etape

Etape 10: ajouter le cron automatique pour les expirations d'abonnements.
