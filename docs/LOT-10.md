# LOT-10 — Audit final et registre de recette

Date : 16 décembre 2026. Candidat 2.0.0-rc.1. Référence certifiée LOT-09 : 5925ed716f800b9c296637dd48cace7c148db63a. La release stable reste conditionnelle.

## Preuves acquises sur main LOT-09
- CI https://github.com/BALLOPROTEL/english-it-trainer-maalsi/actions/runs/49822317270 : 35/35 tests Node, 16/16 Chromium, contrôles statiques 24 fichiers, npm audit 0 vulnérabilité détectée, build ~70 ms en CI (pas une mesure terrain), CodeQL analyse téléversée.
- Pages https://github.com/BALLOPROTEL/english-it-trainer-maalsi/actions/runs/49822315077 : succès ; lecture externe de l'URL publique réussie, sections plan, traduction et cache présentes. Pas de preuve d'installation native par cette lecture.
- Règle https://github.com/BALLOPROTEL/english-it-trainer-maalsi/rules/29706332 active sur branche par défaut, protected=true, PR obligatoire, checks exacts stricts, interdiction force push/suppression, aucun bypass. Issue #10 clôturée avec preuve.
- Archive A4 : 7558841368f79a7e31bcef267627a3c087abaa32. Les catalogues A4/A5 et moteurs sont vérifiés par parité et empreintes. A5 vérifiée par extraction indépendante lors du LOT-02 : SHA-256 canonique c0f01696d128d58ef9f5b90d6bed7df153b99ec539c99c18c23816d2bca52208.
- Taille index autonome : 176915 octets (~173 KiB), budget 300 KiB. Aucun runtime dependency. Pas d'affirmation de score Lighthouse ou de temps réel sur mobile.

## Matrice de recette
| Domaine | Preuve / résultat de référence | Candidat |
|---|---|---|
| A4 catalogue 126, A5 catalogue 151, 25 nouveautés | tests catalogue/parité PASS | à rejouer |
| Examens, quotas, seuils, reprise, correction exhaustive | tests examen/programmes et Chromium PASS | test A5 complet ajouté |
| QCU, flashcards, plan quotidien, erreurs, bibliothèque | tests learning et Chromium PASS | à rejouer |
| Traduction et dictée, variantes et repli audio | tests language et Chromium PASS, audio simulé | à rejouer |
| Stockage, migration, isolation, export/import, restauration | tests progress et Chromium PASS | à rejouer |
| PWA, offline, mise à jour, cache isolé | tests pwa et Chromium PASS, installation simulée | à rejouer |
| Responsive et accessibilité ciblée | Chromium 320/390/768/1280, contrastes et clavier PASS | à rejouer |
| Compatibilité Firefox/WebKit | non vérifiée à la référence | smoke tests ajoutés |
| Sécurité npm / CodeQL | npm 0 ; job CodeQL PASS, alertes individuelles non accessibles | résumé SARIF ajouté, high/critical bloquants |
| Déploiement et rollback | Pages PASS ; procédure documentée | post-fusion à vérifier ; rollback réel non exécuté |

## Risques et limites à conserver ouverts
1. Pédagogique : format A5 contradictoire (25 ou 50 définitions), date inconnue ; confirmation du pilote CESI nécessaire. A4 historique exact au code, PDF A4 original absent. Droits de diffusion des contenus pédagogiques à confirmer ; aucun PDF original committé. Variantes et distracteurs non certifiés par un enseignant.
2. Sécurité : listes CodeQL, Dependabot et secret scanning non accessibles via le connecteur (endpoints refusés). Un job CodeQL vert ne signifie pas zéro alerte. Résumé SARIF du candidat à vérifier ; consulter les alertes dans Security et traiter selon gravité, sans fermer fictivement.
3. Recette réelle : installation native, écoute physique, ergonomie sur smartphone réel, vérification des données personnelles et accessibilité complète non signées. Tests Chromium et Firefox/WebKit automatisés ne remplacent pas Safari iOS réel. Pas de mesure Lighthouse ou test de charge terrain.
4. Stockage : pas de cloud, quota/éviction, concurrence stricte entre onglets et transaction distribuée non garantis. Export recommandé. Examen client non anti-triche.
5. Gouvernance : trois PR Dependabot de maintenance majeure (#22 checkout, #23 setup-node, #24 Playwright) vertes sur leurs SHA respectifs, non fusionnées afin de ne pas changer les dépendances au moment de la clôture ; aucune n'est identifiée comme correctif de sécurité par son descriptif. À traiter séparément, sans masquer les alertes réelles.
6. Livraison : PR candidate, CI exacte puis Pages post-fusion à confirmer. Tag/release stable non créés ; nettoyage physique des branches nécessite une action autorisée. Checklist humaine non signée.

## Décision de livraison
GO pour la recette automatisée du candidat, NO GO pour une release stable déclarée entièrement validée tant que les preuves manquantes ne sont pas obtenues ou les limitations non bloquantes explicitement acceptées. Ne pas fermer #11 avant cette décision. Voir RELEASE_V2.0.0.md et GITHUB_CLEANUP.md.

## Retouches finales demandées avant certification
Interface aplatie, icônes SVG, badges décoratifs retirés, arrondis harmonisés, aucune animation répétitive ; cinq pages à fragments (accueil, apprendre, examens, bibliothèque, données), noms MAALSI 1/2 uniquement à l'affichage, génération PDF locale, sauvegarde JSON technique conservée. Tests ajoutés : navigation, historique navigateur, reload, isolation, export PDF et structure PDF. Rejouer toutes les CI avant fusion. Les réserves de recette humaine restent ouvertes.

## Vérification post-fusion PR #25 et remédiation ciblée
Main 402e35dc52a87fb80a59b3e0969a4947f33e3a8a : CI 49832048283 et Pages 49832045306 success, 40 tests Node, 20 Chromium, 4 Firefox/WebKit, npm audit 0. Protection main active. Les trois résultats SARIF js/insecure-randomness concernent newSessionId, non l'authentification. Remplacement du fallback Math.random par UUID v4 construit avec crypto.getRandomValues, conservation de randomUUID natif, refus explicite en l'absence de source cryptographique. Les anciens IDs restent valides ; test de parité du service limité à cette modification exacte. Résultats de la nouvelle CI à vérifier avant fusion. Les autres réserves et la checklist humaine restent ouvertes.

## Remédiation du cache mobile — 16/12/2026
La capture utilisateur montre la version LOT-09 encore servie par un service worker cache-first. Main 7e436c10b4ce9b659139114c302c269bc083593b : CI 49834441280 et Pages 49834434754 success, SARIF zéro résultat, npm audit zéro. Le correctif ajoute une notification en haut des pages (hors session), un contrôle manuel et une page de secours en ligne hors précache. Test de migration depuis le véritable artefact LOT-09 (SHA 5925ed7), session A5 suspendue et données A4/A5 préservées, cache étranger conservé. Ne pas déclarer la recette sur téléphone réel résolue avant confirmation utilisateur.

## FINAL RELEASE — bilan actualisé du 16/12/2026
Référence de production : 4b6fabcaa72d07e14c6f494b015211c7925e6841. CI [49874267766](https://github.com/BALLOPROTEL/english-it-trainer-maalsi/actions/runs/49874267766), Pages [49874266009](https://github.com/BALLOPROTEL/english-it-trainer-maalsi/actions/runs/49874266009), tous contrôles réussis. Logs vérifiés : 43 tests unitaires, 21 Chromium, 4 Firefox/WebKit ; npm audit 0 ; SARIF {codeqlResults:0,highOrCritical:0,unclassified:0,runs:1}. Main protégée. Confirmation utilisateur de la nouvelle interface sur les deux appareils : réserve d'affichage levée, recette exhaustive non signée. PR #25, #26, #27 fusionnées.

Dépôt : 13 branches fusionnées éligibles et encore présentes, archive A4 préservée, trois PR Dependabot ouvertes, issue #11 ouverte. Tentative de nettoyage navigateur bloquée avant exécution par solde insuffisant. Les listes d'alertes individuelles ne sont pas validées. Version 2.0.0 et lockfile préparés dans une PR dédiée ; seules les métadonnées et la documentation changent. Réexécuter la CI complète ; ne publier aucun tag ni release avant validations nécessaires et décision documentée. Ne pas déclarer la clôture définitive.
