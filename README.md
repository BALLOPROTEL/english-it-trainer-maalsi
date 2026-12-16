# English IT Trainer — MAALSI A4 & A5

Application web de révision en anglais métier. Version 2026 A4 actuellement publiée ; V2.0 A4/A5 en préparation.

- [Application actuelle](https://balloprotel.github.io/english-it-trainer-maalsi/)
- [Archive 2026](https://github.com/BALLOPROTEL/english-it-trainer-maalsi/tree/archive/maalsi-a4-2026) — commit 7558841368f79a7e31bcef267627a3c087abaa32
- [Audit](docs/AUDIT.md) · [Cadrage](docs/PROJECT_SCOPE.md) · [Architecture](docs/ARCHITECTURE.md) · [Feuille de route](docs/ROADMAP.md) · [Tests](docs/TEST_PLAN.md) · [Sauvegarde](docs/RECOVERY.md)

## Utilisation actuelle
Ouvrir index.html dans un navigateur, ou utiliser GitHub Pages depuis main. Aucune installation ni dépendance. Le stockage de la progression reste propre au navigateur et à l'origine du site.

## Contribution
Une branche et une PR par lot, avec preuve des contrôles sur le SHA exact avant fusion. Ne pas modifier le contenu pédagogique sans comparaison avec le support correspondant. Les règles A5 restent provisoires tant que le pilote CESI n'a pas confirmé le format. Ne jamais ouvrir l'évaluation Moodle avant la date officielle.

## Vérification LOT-00
`node --test tests/baseline.test.cjs` (Node.js 22). Ce contrôle garantit la référence A4 ; il devra évoluer lors du LOT-01 en tests de parité du nouveau catalogue et du moteur.
