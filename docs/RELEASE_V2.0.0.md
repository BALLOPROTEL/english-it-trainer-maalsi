# Notes de release préparées — v2.0.0

Statut : brouillon, aucun tag ni release GitHub créé. Métadonnées du candidat : 2.0.0-rc.1. Après recette et acceptation des réserves, passer package.json et package-lock.json à 2.0.0 via une PR, revalider tous les contrôles et Pages, puis taguer uniquement le SHA final certifié.

## Nouveautés
- Programme A5 2027 complet : 151 notions (50 mots, 51 expressions, 50 définitions), dont 25 définitions supplémentaires. A4 2026 conservé avec ses 126 notions.
- QCU stratifiés, examens avec reprise et correction exhaustive, bibliothèque sourcée.
- Répétition espacée, objectifs quotidiens, flashcards, traduction libre et dictée.
- Progressions séparées, migration réversible, historique, export/import JSON.
- Interface responsive, thèmes clair/sombre, navigation clavier.
- PWA hors ligne, mise à jour contrôlée, CSP, CI, audit npm, CodeQL et Dependabot.

## Limites
Format A5 provisoire, pas de date officielle, pas de compte cloud ni synchronisation, synthèse vocale dépendante du navigateur, installation et écoute physique à confirmer. Les données personnelles restent locales. Droits de diffusion à confirmer. Voir registre LOT-10.

## Publication après validation
1. Vérifier la checklist humaine, les alertes et la CI du SHA final, Pages, protection main ; exporter la progression.
2. Créer le tag v2.0.0 et la release à partir du SHA exact validé (jamais une branche mutable sans contrôle). Ne pas créer un tag déjà existant ; ne pas déplacer un tag publié.
3. Joindre les notes de release ; le dépôt source complet permet les tests de parité. Pour archive autonome, inclure index.html, sw.js, manifest.webmanifest et icons/ dans le même dossier.
4. Vérifier le tag et la release ; garder l'archive A4. Clôturer #11 seulement après preuve et décision.

Le connecteur GitHub utilisé ne propose ni création de tag/release ni suppression de branche ; la publication pourra être faite dans Releases → Draft a new release, ou via gh CLI. Ne pas publier v2.0.0 sur le candidat rc.1.

## Dernières finitions
Les cinq pages indépendantes, les noms MAALSI 1/2 et le rapport PDF sont intégrés à la RC. Remédiation ciblée de la génération des IDs de session en cours de validation. Les données existantes et la sauvegarde technique restaurable sont conservées. Pas de release stable avant décision explicite et preuves requises.
