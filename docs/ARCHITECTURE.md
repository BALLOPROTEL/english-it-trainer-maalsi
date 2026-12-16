# Architecture réelle V2.0

Frontend statique HTML/CSS/JavaScript ES modules, Vite pour développement/build, catalogue et configurations JSON, IndexedDB et journal localStorage, GitHub Pages HTTPS. Aucun backend, compte, dépendance runtime ou API IA.

```mermaid
flowchart TD
    U[Apprenant] --> UI[Interface responsive]
    UI --> Q[QCU et examens]
    UI --> L[Répétition espacée et flashcards]
    UI --> T[Traduction et dictée]
    Q --> C[Catalogues et programmes]
    L --> C
    T --> C
    Q --> D[Progression locale versionnée]
    L --> D
    T --> D
    D --> B[Export et restauration JSON]
    UI --> A[Web Speech API]
    P[Service worker] --> K[Cache statique isolé]
```

- src/core : quiz, programme, examen, apprentissage et langue (fonctions pures).
- src/data : catalogues distincts préservant provenance et paramètres ; IDs stables.
- src/services : storage, progress-repository, speech, pwa ; migration, historique, récupération.
- src/views/app.js, src/index.html et src/styles : interface, rendu et événements.
- scripts : génération autonome, PWA, contrôles statiques, résumé SARIF.
- tests : Node test runner, assertions, Playwright ; Chromium intégral et tests de compatibilité Firefox/WebKit.
- CI : npm ci, contrôles statiques, tests, audit npm, CodeQL, build reproductible ; Dependabot hebdomadaire. Règle main active.

## Données et livraison
Clés distinctes par programme ; conservation de la clé historique A4. IndexedDB v1, miroir localStorage, récupération d'import et sauvegarde JSON version 1. Les scores QCU et le meilleur examen restent indépendants des autoévaluations et des réponses libres. La répétition espacée est une heuristique locale, pas une mesure scientifique de la mémoire. Pas de synchronisation cloud ni de transaction native entre deux technologies de stockage.

Le générateur intègre les modules et données dans index.html autonome, avec CSP par hash. Vite produit dist/ et un worker propre. Le cache PWA contient uniquement les ressources publiques ; aucun effacement de la progression. Pages publie main racine. Le moteur de synthèse dépend du navigateur.
