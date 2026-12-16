# Changelog

## 2.0.0 — préparation de livraison (non publié)
- Métadonnées de version et documentation consolidées après la validation de la PR #27 sur ordinateur et téléphone.
- Production de référence : 68/68 tests, npm audit 0, rapport CodeQL 0. Réserves explicites dans LOT-10 et notes de release.
- Aucun changement des catalogues, des moteurs pédagogiques, de la progression, du cache ou des dépendances.

## 2.0.0-rc.1 — LOT-10 (candidat, non tagué)
- Recette finale A4/A5 et contrôles de compatibilité supplémentaires.
- Guide utilisateur, architecture réelle, notes de release, registre des réserves et procédure de nettoyage.
- Rapport SARIF lisible en CI et blocage des résultats de sévérité sécurité haute/critique.

## LOT-09
- PWA hors connexion, manifeste et icônes PNG, cache statique isolé et versionné, mises à jour explicites.
- CSP par hash sur l’artefact autonome, audit npm, contrôles statiques, CodeQL et Dependabot.
- Tests Chromium de cache, reprise hors ligne, mise à jour et préservation de la progression.

## LOT-08
- Traduction libre et dictée anglaise, écoute normale/lente, variantes pédagogiques séparées du support.
- Correction expliquée, historique des saisies, repli sans audio et tests dédiés.

## LOT-07
- Interface sobre, navigation par sections, pictogrammes SVG, responsive et accessibilité.
- Contrôles historiques conservés, aucun changement des catalogues ou moteurs pédagogiques.

## LOT-05
- Répétition espacée locale et déterministe, plan quotidien et objectifs configurables.
- Flashcards avec rappel actif et autoévaluation indépendante des scores QCU.
- Échéances par notion, inclusion dans les sauvegardes et tests de couverture.

## LOT-06
- IndexedDB versionné, migration sans réécriture initiale, journal local compatible A4/A5.
- Historique des sessions terminées, export JSON, import validé et point de récupération.
- Détection des modifications concurrentes et repli explicite en cas d'indisponibilité.

## LOT-04
- Examens stratifiés A4/A5, mode exhaustif, masquage de termes et distracteurs contrôlés.
- Reprise des examens par programme, correction de toutes les réponses et barèmes exacts.
- Catalogue et clés de progression préservés.

## LOT-03
- Sélecteur A4/A5, bibliothèque et révisions propres au programme, filtre 25 nouveautés.
- Stockage A4 historique inchangé, nouvelle clé A5 et préférence de programme indépendante.
- Paramètres d'examen et barèmes par programme ; simulation A5 provisoire.
- Tests unitaires et Chromium de bascule, persistance et isolation.

## LOT-02
- Catalogue A5 complet (151 notions), 50 définitions bilingues, références de pages et 25 nouveautés.
- Contrôle SHA-256 de l'extraction PDF, parité avec le catalogue A4, paramètres d'examen provisoires.
- Aucun changement de l'interface, de la livraison autonome ni de la progression A4.

## LOT-01
- Catalogue A4 JSON extrait à l'identique, moteurs et services modulaires, CSS et interface séparés.
- Vite, artefact autonome généré et tests de parité/Chromium ; aucune modification de clé de stockage.

## LOT-00
- Cadrage A4/A5, documentation d'architecture, audit et stratégie de tests.
- Référence A4 2026 conservée sur archive/maalsi-a4-2026.
- Backlog LOT-00 à LOT-10.
- Contrôles de non-régression statique A4. Aucun changement de fonctionnalité.

## Référence A4 2026
- Commit 7558841368f79a7e31bcef267627a3c087abaa32, 126 entrées, application statique publiée sur GitHub Pages.

### Correctif de sécurité de la release candidate
- Remplace le fallback Math.random des identifiants de session par Web Crypto ; anciens identifiants conservés, tests ciblés ajoutés.

### Correction de mise à jour PWA
- Notification visible en haut des pages, recherche manuelle et page de dépannage en ligne hors cache ancien. Aucun effacement de la progression.
