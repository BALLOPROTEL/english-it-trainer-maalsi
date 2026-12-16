# Architecture cible V2.0

Décision : frontend statique modulaire HTML/CSS/JavaScript ES modules + Vite, catalogue JSON, IndexedDB, GitHub Pages, Vitest/Playwright, ESLint/Prettier, CI GitHub Actions. Pas de backend, microservices ni compte requis. PWA après validation du cache et des mises à jour.

```mermaid
flowchart TD
    U[Apprenant] --> UI[Interface responsive]
    UI --> Q[Moteur QCU et examens]
    UI --> L[Moteur de révision]
    UI --> S[Statistiques]
    Q --> C[Catalogue et programmes JSON]
    L --> C
    Q --> D[Stockage local versionné]
    L --> D
    S --> D
    D --> B[Export et restauration]
```

## Modules
src/data/catalogue : mots, expressions, définitions ; src/data/programs : A4/A5, références, paramètres. src/core : quiz, examen, barème, apprentissage et statistiques en fonctions pures. src/services : stockage, migration, audio, sauvegarde. src/views, components, styles : interface. tests/unit, data, e2e. Aucune dépendance au DOM dans les moteurs.

## Contrats de données
ID stable par notion (les IDs A4 restent migrables), type, texte source FR/EN, variantes acceptables et éventuellement question d'entraînement distincte. Programme : id, année, niveau, références (notion, page, variante), quotas, barème, statut de confirmation et date facultative. Mutualiser uniquement après comparaison ; conserver variantes et provenance par année. Ne pas modifier les formulations officielles pour corriger l'anglais : annotations séparées.

Progression : clé composée programme/notion, tentatives, réussites, erreurs, échéance, historique des sessions. Migration versionnée depuis maalsi-english-qcm-v1, conserver source, thème, meilleur score, stats et IDs ; idempotence, validation, transaction, export et rollback. Aucun transfert silencieux A4 vers A5.

## Déploiement
Base Vite compatible sous-chemin GitHub Pages ; conserver la même origine et l'URL. Ne changer le mode de déploiement qu'après contrôle du build. Cache PWA versionné ; aucun effacement de stockage lors d'une mise à jour. Pas de données personnelles dans Git. CI en lecture seule sur PR, publication séparée après validation.
