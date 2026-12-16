# English IT Trainer — MAALSI 2026–2027

[Ouvrir l'application](https://balloprotel.github.io/english-it-trainer-maalsi/) · [Archive A4 2026](https://github.com/BALLOPROTEL/english-it-trainer-maalsi/tree/archive/maalsi-a4-2026)

Application autonome de révision du vocabulaire anglais métier, sans compte ni serveur applicatif. La V2.0 couvre MAALSI 1 et MAALSI 2. La version 2.0.0 est préparée ; la publication stable reste conditionnelle aux validations de livraison.

| Programme | Mots | Expressions | Définitions | Total | Simulation |
|---|---:|---:|---:|---:|---:|
| MAALSI 1 (2026) | 50 | 51 | 25 | 126 | 125 |
| MAALSI 2 (2027) | 50 | 51 | 50 | 151 | 150 (provisoire) |

Le document A5 contient une contradiction sur le nombre de définitions évaluées ; format et date à confirmer avec CESI. A4 est préservé à l'identique du catalogue historique, sans certification du PDF A4 original.

## Utilisation
Sélectionner son programme, réviser les échéances, utiliser QCU, flashcards, traduction, dictée, examens et bibliothèque. Les données restent propres à l'origine et au profil du navigateur. Une première visite en ligne prépare le cache ; installer via le navigateur si disponible. L'audio dépend des voix locales ou réseau. Ne jamais effacer les données du site sans export JSON.

- [Guide utilisateur](docs/USER_GUIDE.md)
- [Architecture réelle](docs/ARCHITECTURE.md)
- [Recette finale et réserves](docs/LOT-10.md)
- [Notes de release](docs/RELEASE_V2.0.0.md)
- [Sauvegarde / rollback](docs/RECOVERY.md)
- [Backlog](docs/ROADMAP.md) · [Cadrage](docs/PROJECT_SCOPE.md) · [Audit initial](docs/AUDIT.md)

## Développement (Node.js 22)
```sh
npm ci
npm run dev
npm run lint
npm test
npm run build:standalone
npm run check:standalone
npm run audit:deps
npm run build
npx playwright install --with-deps chromium firefox webkit
npm run test:browser
npm run test:compat
```
Cloner l'historique complet pour les tests de parité. Modifier les sources, puis régénérer index.html et sw.js ; ne pas éditer les artefacts générés. GitHub Pages publie main racine ; dist/ est un artefact de vérification. Fichier index.html autonome : service worker indisponible en file:// ; stockage selon le navigateur.

## Contribution
Branche et PR, contrôles exacts obligatoires, main protégée, aucun contournement. Pas de modification des formulations officielles sans preuve source ; variantes pédagogiques séparées. Pas de publication du PDF pédagogique ni de données personnelles dans Git. Droits de diffusion du contenu à confirmer.

Mes données permet de télécharger un rapport PDF local, sans serveur ; la sauvegarde restaurable JSON reste disponible dans la section technique.

En cas d’ancienne interface mise en cache, utiliser [la page de dépannage](https://balloprotel.github.io/english-it-trainer-maalsi/refresh.html) sans supprimer les données du site. Voir [la checklist de recette](docs/ACCEPTANCE_CHECKLIST.md) et [les réserves de livraison](docs/LOT-10.md).
