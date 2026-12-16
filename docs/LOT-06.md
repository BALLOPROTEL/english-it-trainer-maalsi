# LOT-06 — Progression et sauvegarde

Prérequis LOT-04 certifié : main db4eedcded4485e8ba28273e0b35c3684c780363, CI 49809618204 et Pages 49809615379.

## Stockage
Base IndexedDB maalsi-english-progress, version 1, store records, un enregistrement par programme. Initialisation transactionnelle, validation des données locales, migration idempotente et conservation des octets sources. Les clés A4/A5 restent les journaux de compatibilité : écritures synchrones puis synchronisation IndexedDB sérialisée. Si IndexedDB est indisponible, le journal reste utilisable et l'interface indique le repli. Les données ne sont ni envoyées à un serveur ni partagées entre appareils. Les modifications d'un autre onglet détectées avant écriture bloquent l'écriture et demandent un rechargement ; une simultanéité stricte inter-onglets ne constitue pas un verrou distribué. Les archives de divergence IndexedDB sont conservées en interne.

## Historique et reprise
Les sessions terminées après cette version sont enregistrées par programme avec ID, date, titre, score, total et réponses. Les anciennes statistiques et anciens meilleurs scores ne permettent pas de reconstruire les sessions passées ; aucune donnée fictive. Les examens en cours du LOT-04 restent lisibles. Un ID de session est attribué au démarrage ou à la reprise d'un ancien examen. L'historique et les scores sont enregistrés avec les autres champs de progression. Pas de purge automatique.

## Export / import
Format maalsi-english-backup version 1 : deux programmes, préférence, statistiques, thème, meilleur score, examen actif, historique, champs additionnels. Export local JSON. Validation de l'intégralité avant toute écriture ; contrôle du schéma, IDs, limites, scores, réponses et examen actif ; rejet des clés dangereuses. Confirmation explicite avant restauration. Transaction IndexedDB unique pour les deux programmes et le point de récupération avant import ; ensuite journal local mis à jour. Si le miroir ne peut être actualisé, avertissement et réparation au rechargement à partir du marqueur previousRaw. Les deux technologies ne partagent pas de transaction native : le journal reste un mécanisme de reprise, non une garantie de transaction distribuée. Import limité à 20 Mio, aucune troncature silencieuse ; quota local du navigateur applicable.

## Recette
Tests Node de validation, stockage de secours, refus et conflits. Tests Chromium sur les deux artefacts : migration initiale intacte, idempotence, historique, téléchargement, import refusé, restauration, point avant import et rechargement. Catalogues et ancienne API de stockage conservés. Une recette utilisateur reste nécessaire sur son navigateur et les cas extrêmes de quota/concurrence doivent être approfondis au LOT-09.
