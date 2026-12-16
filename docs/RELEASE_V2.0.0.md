# English IT Trainer — notes de release v2.0.0 (préparation)

Statut : version 2.0.0 préparée dans la PR de livraison, publication et tag non effectués. La production de référence reste le SHA `4b6fabcaa72d07e14c6f494b015211c7925e6841` jusqu'à fusion et nouvelle certification. Le GO FINAL RELEASE autorise la préparation, sans considérer les réserves non vérifiées comme résolues.

## Fonctionnalités
- MAALSI 1 (2026) : 126 notions, simulation 125 questions.
- MAALSI 2 (2027) : 151 notions, dont 25 définitions supplémentaires ; simulation provisoire 150 questions.
- Cinq pages distinctes : Accueil, Apprendre, Examens et QCU, Bibliothèque, Mes données.
- QCU, examens suspendables, corrections exhaustives, plan quotidien, flashcards, traduction libre et dictée.
- Progressions séparées, migration historique, historique, rapport PDF, sauvegarde technique JSON restaurable.
- PWA hors connexion, contrôle de mise à jour et page de dépannage, thèmes clair/sombre et navigation clavier.
- Identifiants de session générés exclusivement par Web Crypto ; anciennes sauvegardes compatibles.

## Preuves de référence
CI [49874267766](https://github.com/BALLOPROTEL/english-it-trainer-maalsi/actions/runs/49874267766) et [Pages 49874266009](https://github.com/BALLOPROTEL/english-it-trainer-maalsi/actions/runs/49874266009) réussies sur 4b6fabcaa72d07e14c6f494b015211c7925e6841. 43 tests Node, 21 Chromium, 4 Firefox/WebKit : 68/68. Audit npm : zéro vulnérabilité détectée. SARIF CodeQL : zéro résultat sur l'analyse exécutée. Main protégée. L'utilisateur a confirmé l'affichage correct sur téléphone et ordinateur après correction du cache. Ce retour n'est pas une signature de la recette fonctionnelle complète.

## Réserves ouvertes
- Format/date MAALSI 2 et droits de diffusion CESI à confirmer ; pas de certification du PDF original MAALSI 1.
- Installation native, écoute, export PDF, restauration des données personnelles et parcours fonctionnels sur appareils réels non confirmés exhaustivement. Pas de certification WCAG complète.
- Pas de cloud ; stockage local soumis à quota/éviction, sauvegarde restaurable recommandée.
- Listes individuelles Security non consultées : zéro résultat SARIF et zéro vulnérabilité npm ne signifient pas zéro alerte GitHub.
- 13 branches fusionnées éligibles au nettoyage, non supprimées ; trois PR Dependabot de maintenance majeure restent ouvertes et à traiter séparément.
- Tag et release GitHub non créés, accès administratifs incomplets. Voir LOT-10 et GITHUB_CLEANUP.

## Publication conditionnelle
1. Examiner et accepter explicitement les réserves non bloquantes, obtenir les validations manquantes nécessaires (dont droits de diffusion), exporter la progression.
2. Valider la CI Push et PR de la version 2.0.0 au SHA exact, puis fusionner via la protection main sans contournement.
3. Vérifier la CI et Pages du SHA final. Vérifier qu'aucun tag v2.0.0 n'existe déjà ; créer le tag et la release à partir de ce SHA exact seulement. Ne pas déplacer un tag publié.
4. Joindre ces notes (avec statut et résultats actualisés). L'archive hors ligne doit inclure index.html, sw.js, manifest.webmanifest, icons/ et refresh.html/js/css (le dépannage requiert Internet).
5. Vérifier les liens de publication, conserver l'archive historique et clôturer #11 seulement après décision documentée. Ne jamais effacer les données du navigateur pour mettre à jour.

La publication stable reste en attente ; aucun tag ni release n'est revendiqué dans cette PR.
