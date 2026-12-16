# Backlog V2.0

| Lot | Issue | Priorité | Prérequis | Livrable |
|---|---|---|---|---|
| 00 | [#1](https://github.com/BALLOPROTEL/english-it-trainer-maalsi/issues/1) | P0 | — | Archive, cadrage, audit, CI initiale |
| 01 | [#2](https://github.com/BALLOPROTEL/english-it-trainer-maalsi/issues/2) | P0 | 00 | Refactorisation avec parité A4 |
| 02 | [#3](https://github.com/BALLOPROTEL/english-it-trainer-maalsi/issues/3) | P0 | 01 | Catalogue A5 complet et contrôlé |
| 03 | [#4](https://github.com/BALLOPROTEL/english-it-trainer-maalsi/issues/4) | P0 | 01,02 | Multi-programmes |
| 04 | [#5](https://github.com/BALLOPROTEL/english-it-trainer-maalsi/issues/5) | P0 | 03 | Examens et barèmes |
| 05 | [#6](https://github.com/BALLOPROTEL/english-it-trainer-maalsi/issues/6) | P1 | 03,06 | Révision espacée |
| 06 | [#7](https://github.com/BALLOPROTEL/english-it-trainer-maalsi/issues/7) | P0 | 01,03 | Migration, historique, export |
| 07 | [#8](https://github.com/BALLOPROTEL/english-it-trainer-maalsi/issues/8) | P1 | 03 | UX/UI |
| 08 | [#9](https://github.com/BALLOPROTEL/english-it-trainer-maalsi/issues/9) | P1 | 03 | Écoute et traduction |
| 09 | [#10](https://github.com/BALLOPROTEL/english-it-trainer-maalsi/issues/10) | P1 | 04–08 | Tests, sécurité, PWA |
| 10 | [#11](https://github.com/BALLOPROTEL/english-it-trainer-maalsi/issues/11) | P0 | 09 | Recette, release et déploiement |

Ordre recommandé : 00 → 01 → 02 → 03 → 04 et 06 → 05,07,08 → 09 → 10. Les travaux indépendants peuvent être parallélisés après les prérequis. Le LOT-06 doit précéder toute publication de changement de stockage.

Definition of Done : critères d'issue remplis, PR revue, CI verte au SHA exact, absence de régression A4, documentation à jour, plan de rollback. Ne fermer les issues qu'après fusion et vérification. Pas de date d'examen inventée.
