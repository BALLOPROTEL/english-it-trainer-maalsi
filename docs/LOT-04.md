# LOT-04 — Examens et moteur QCU

Prérequis LOT-03 : main ed888f6710371eaee3446fba28f12f438648ffee, CI 49807713343 et Pages 49807710346 success.

## Formats
A4 : 50 mots, 50 expressions et 25 définitions, 125 questions, seuils 100/75/50. Le meilleur score historique reste conservé mais peut provenir de l'ancien tirage non stratifié. A5 : 50/50/50, 150, seuils 120/90/60, format explicitement provisoire. Les 51 expressions restent disponibles ; entraînement exhaustif 126/151, sans note A à D. Aucun catalogue source modifié.

## QCU
Quatre choix uniques après normalisation, une réponse attendue exacte, exclusion de variantes identiques et de quelques paires volontairement trop confusables. Les termes figurant dans les définitions sont masqués dans les questions (nom, acronymes et variantes connues), jamais dans la bibliothèque ni dans la correction. Les règles sont déterministes ; elles ne garantissent pas une validation sémantique humaine de toutes les combinaisons. L'application est un outil de préparation client, pas un système d'évaluation sécurisé contre l'inspection du code.

## Reprise
Un examen actif par programme : instantané versionné stocké dans le même objet localStorage que les statistiques (champ facultatif activeExam). Les questions, l'ordre des choix et les réponses sont enregistrés avec les statistiques par une seule écriture par réponse. La reprise recalcule les bonnes réponses depuis le catalogue, contrôle IDs, quotas, options et cohérence. L'index est déduit du nombre de réponses. La dernière réponse est persistée avant le calcul final, puis la session est supprimée et le meilleur score enregistré. Reprise explicite depuis l'accueil ; nouveau départ avec confirmation, pause sans perte, réinitialisation limitée au programme. En cas d'échec d'écriture, message de vigilance : aucun stockage garanti. L'historique complet, export, IndexedDB et conflits multi-onglets restent LOT-06 ; ce mécanisme vise une utilisation mono-onglet.

## Corrections
Résultat exact calculé à partir des réponses et du catalogue, note réservée aux examens, aucun indice de correction affiché pendant l'examen. Toutes les erreurs et toutes les réponses sont consultables, avec réponse donnée, réponse attendue et provenance. Le catalogue A4/A5 et les anciennes clés restent inchangés.

## Validation
Tests de quotas, seuils, variantes, options distinctes, restauration invalide, score, exhaustivité ; parcours Chromium A4/A5 et reprise, toutes les erreurs après 125 questions. Contrôles sur artefact autonome et dist Vite. Pas de test sur la progression personnelle réelle.
