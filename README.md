# English IT Trainer — MAALSI A4 & A5

Application web de révision en anglais métier. Version A4 2026 publiée ; V2.0 A4/A5 en préparation.

- [Application](https://balloprotel.github.io/english-it-trainer-maalsi/)
- [Archive 2026](https://github.com/BALLOPROTEL/english-it-trainer-maalsi/tree/archive/maalsi-a4-2026)
- [Audit](docs/AUDIT.md) · [Cadrage](docs/PROJECT_SCOPE.md) · [Architecture](docs/ARCHITECTURE.md) · [Feuille de route](docs/ROADMAP.md) · [Tests](docs/TEST_PLAN.md) · [Sauvegarde](docs/RECOVERY.md) · [LOT-01](docs/LOT-01.md)

## Utilisation
Ouvrir index.html à la racine dans un navigateur, ou utiliser GitHub Pages. L'artefact autonome est généré depuis les sources, sans dépendance à l'exécution. La progression reste propre au navigateur et à l'origine.

## Développement (Node.js 22 récent)
```sh
npm install
npm run dev
npm test
npm run build
npm run build:standalone
npm run check:standalone
npx playwright install chromium
npm run test:browser
```
Le test de parité exige un clone complet avec l'historique A4. Ne pas modifier index.html directement : modifier src puis régénérer l'artefact et le committer. GitHub Pages reste publié depuis main racine. Vite génère dist/ pour vérification.

## Contribution
Une branche et une PR par lot, avec contrôles sur le SHA exact avant fusion. Les règles A5 restent provisoires tant que le pilote CESI n'a pas confirmé le format. Ne jamais ouvrir l'évaluation Moodle avant la date officielle.
