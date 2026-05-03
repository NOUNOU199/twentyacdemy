# README-08 - Paiements enseignants

## Objectif

Calculer automatiquement combien l'ecole doit payer a chaque enseignant pour un mois donne.

## Ce qui a ete fait

- Creation de `/paiements-enseignants`.
- Ajout d'un selecteur mois/annee.
- Ajout de l'action "Generer / recalculer".
- Creation des fiches mensuelles `TeacherPayrollPeriod`.
- Creation des lignes detaillees `TeacherPayrollLine`.
- Ajout de l'enregistrement des paiements enseignants.
- Calcul du total du, deja paye et reste a payer.

## Comment cela a ete fait

- Pour chaque enseignant, le systeme parcourt ses classes.
- Pour chaque classe, il compte les abonnements actifs qui chevauchent le mois choisi.
- La formule appliquee est:

```text
nombre d'eleves actifs dans la classe x tarif enseignant par eleve
```

- Les resultats sont sauvegardes comme snapshot mensuel.
- Les paiements partiels mettent a jour `amountPaid` et le statut:
  - `DRAFT`;
  - `PARTIAL`;
  - `PAID`.

## Etat actuel

Le calcul mensuel de paie enseignant fonctionne comme MVP.

## Prochaine etape

Etape 9: generer les recus PDF.
