# Audit statique A4 — 2026-12-16

Référence : 7558841368f79a7e31bcef267627a3c087abaa32. Dépôt public, main non protégée d'après la liste des branches, 3 fichiers au départ, aucun workflow de test versionné, aucun release observé. Déploiement Pages du 08/12/2026 réussi (run 29023637468). Le déploiement ne constitue pas un test fonctionnel.

## Inventaire
index.html : HTML/CSS/JS monolithique, 912 lignes, 61 261 octets ; README minimal ; .nojekyll vide. DATA : 126 objets (50/51/25), IDs w01–w50, e01–e51, d01–d25. État local : maalsi-english-qcm-v1, stats par id, bestExam, theme. Modes : révision intelligente, erreurs, examen, bibliothèque, personnalisation, synthèse vocale en-US, thème, clavier.

| ID | Constat (lignes du fichier de référence) | Priorité | Lot |
|---|---|---|---|
| AUD-01 | Monolithe et données embarquées (504) | P0 | 01 |
| AUD-02 | Examen shuffle(DATA).slice(0,125) (605–607) : omission non stratifiée | P0 | 04 |
| AUD-03 | Score 125 et seuils 100/75/50 codés en dur (703–725) | P0 | 04 |
| AUD-04 | Date 17/07/2026 codée en dur (797–803) | P1 | 03 |
| AUD-05 | Définitions contenant leur réponse (504, 545) | P0 | 02/04 |
| AUD-06 | Stockage local sans schéma, export ou migration ; erreurs silencieuses (515–528) | P0 | 06 |
| AUD-07 | Meilleur score seul, pas d'historique ni reprise (581–598, 703–711) | P1 | 04/06 |
| AUD-08 | Difficulté heuristique sans répétition espacée (574–603) | P1 | 05 |
| AUD-09 | Seulement 30 erreurs affichées (736–754) | P1 | 04 |
| AUD-10 | Aucun test ni CI de qualité au départ | P0 | 00/09 |
| AUD-11 | Main non protégée ; aucune release constatée | P1 | 09/10 |
| AUD-12 | Références de pages liées à A4 ; divergence de pagination A5 | P0 | 02 |
| AUD-13 | Navigation accueil ne confirme pas toujours la sortie ; timer de transition non annulé (673–675, 760–766, 870) | P1 | 04 |
| AUD-14 | Distracteurs distincts textuellement mais ambiguïtés sémantiques possibles (551–568) | P0 | 04 |
| AUD-15 | Compteurs 126/125 fixes et libellé 50 expressions malgré 51 entrées (789–790, formulaire) | P0 | 03 |
| AUD-16 | Les comparaisons de réponses sont textuelles ; pas de variantes ni normalisation hors QCU | P1 | 08 |

## Risques
Perte de progression lors de changement d'origine/clé ; quotas erronés ; régression A4 ; exposition publique de contenu pédagogique ; interruption Pages ; accès hors ligne incomplet ; formats CESI contradictoires. Mitigations : archive SHA, tests de parité, migration idempotente et export, validation des données, CI avant fusion, confirmation du pilote, contrôle des droits.

Limites : audit statique, pas de recette navigateur ni mesure d'accessibilité, pas de PDF A4 original. Les anomalies de logique sont des constats de code ou risques à reproduire, non des incidents utilisateur confirmés.
