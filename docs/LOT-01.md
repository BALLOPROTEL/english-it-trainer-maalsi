# LOT-01 — Refactorisation A4 sans changement fonctionnel

Référence A4 : 7558841368f79a7e31bcef267627a3c087abaa32. LOT-00 certifié : main edef4cc9a69fb8483299e7bf7237dc959ed7b9fc, CI 49802905064, Pages 49802900719 success.

## Organisation
- src/data/catalogue/maalsi-a4-2026.json : 126 objets extraits sans réécriture, IDs et pages d'origine.
- src/core/quiz-engine.js : tirage, distracteurs, prompts, difficulté, barème A4.
- src/services/storage.js : clé historique et comportement de lecture/écriture identiques.
- src/services/speech.js : synthèse vocale inchangée.
- src/views/app.js : contrôleur d'interface et événements historiques.
- src/index.html et src/styles/app.css : structure et styles inchangés.
- src/main.js : entrée ES modules Vite.
- index.html racine : artefact autonome généré, conserve GitHub Pages et l'ouverture file:// sans dépendance. Modifier les sources, puis npm run build:standalone. Ne jamais modifier l'artefact à la main.

## Validation
npm test compare toutes les données, CSS et structure HTML au commit historique (git clone complet requis), vérifie l'artefact, 4 choix, barème, contrat stockage. npm run build vérifie Vite (base relative) ; npm run test:browser vérifie les parcours Chromium sur l'artefact autonome et dist/index.html sous le sous-chemin Pages.

## Décisions et limites
Aucun changement des quotas A4 historiques, date, définition ni limitation d'affichage : traiter aux lots prévus. Aucun changement de clé, d'origine ni migration ; la progression personnelle reste locale. Le déploiement Pages reste depuis main racine, pas de changement de configuration administrative. Vite est un outil de développement et de build, l'artefact autonome reste la livraison effective à ce stade. Le verrouillage binaire LOT-00 est remplacé par la parité catalogue/CSS/markup et tests fonctionnels. Aucun PDF original ajouté.

CI : lockfile issu de npm, installation reproductible npm ci ; Ubuntu 24.04 explicitement fixé pour Playwright 1.57.0 (ubuntu-latest 26.04 incompatible lors du premier run).

Correctif ciblé après CI navigateur : empêcher l'activation native d'un bouton par Entrée lorsque le raccourci de passage à la question suivante est traité. Les tests vérifient le raccourci avec focus neutre et avec le bouton Suivant focalisé, sans retirer le contrôle de progression. Aucune modification du catalogue ni du stockage.
