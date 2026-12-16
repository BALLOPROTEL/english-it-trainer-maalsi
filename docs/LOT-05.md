# LOT-05 — Apprentissage intelligent

Prérequis LOT-06 certifié : main 39d6bf00969387718627ea619edd735d2e7339c5, CI 49811294117 et Pages 49811289521.

## Algorithme
Répétition espacée déterministe, non basée sur une API externe. Les rappels réussis à échéance progressent sur 1, 3, 7, 14, 30, 60, 120 jours (plafond). Facile avance de deux niveaux ; difficile revient au niveau 1 et à une échéance maximale d'un jour ; oublié revient au niveau 0 et à 10 minutes. Un rappel réussi trop tôt ne prolonge pas l'échéance. Le niveau 3+ non échu est un indicateur heuristique de consolidation, pas une mesure scientifique de la mémoire. Échéances en millisecondes absolues, objectif quotidien selon la date locale. Pas de notification système en arrière-plan.

## Plan et modes
Révisions intelligentes de 15 notions, plan quotidien configurable 5/10/15/20/30/50, flashcards sur échéances/nouveautés ou catalogue intégral. Les anciennes statistiques sans dates sont à replanifier, sans inventer de rappels historiques. Les échéances sont triées et une part des nouvelles notions est réservée en cas de backlog. Quand le planning est à jour, les modes libres restent disponibles. Les questions QCU alimentent le planning avec bien/oublié ; les flashcards demandent de retrouver la réponse puis de la révéler et de s'autoévaluer (oublié/difficile/bien/facile). Elles ne changent pas les statistiques QCU ni le meilleur score d'examen. Les sessions flashcards terminées figurent dans l'historique avec le titre autoévaluation.

## Données
Champ facultatif learning version 1 par programme : goal, cards par ID, niveau, échéance, dernière révision, dernière évaluation, nombre de rappels et d'oublis. Aucun champ historique supprimé ou réécrit à l'initialisation. Réinitialisation par programme et export/import LOT-06 compatibles ; validation stricte des IDs et types. Pas de copie entre A4 et A5. La planification est locale à l'appareil et dépend de son horloge.

## Validation
Tests de tous les intervalles, rappels précoces, erreurs, limite, couverture sans doublon A4/A5, replanification, objectifs et restauration. Tests Chromium sur index.html et dist : flashcards sans révélation prématurée, séparation des scores, plan quotidien, persistance, changement de programme, catalogue exhaustif. Catalogue source inchangé.
