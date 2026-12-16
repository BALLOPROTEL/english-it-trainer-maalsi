# LOT-07 — Refonte UX/UI

Prérequis LOT-05 certifié : main 090f00bc1c917fcb2d59658be4a9ad02e86f4d19, CI 49812885304 et Pages 49812882575.

Interface sobre : palette vert profond et gris, thèmes clair/sombre, surfaces plates, rayons cohérents, pictogrammes SVG intégrés. Navigation par sections (accueil, plan, entraînements, bibliothèque, données), cachée en session pour ne pas interrompre un examen. Sections et contrôles historiques préservés ; aucune nouvelle dépendance. Focus visible, lien d'évitement, libellés, état actif, retour de correction annoncé et barre de progression sémantique. Responsive à partir de 320 px ; mouvement réduit. Les moteurs, catalogues, configurations et services de stockage restent inchangés.

Les tests de structure vérifient désormais la conservation de tous les IDs du LOT-05, plutôt que l'identité visuelle du HTML de 2026 (volontairement refondu). Les tests fonctionnels historiques restent obligatoires. Les tests de contraste et de navigation responsive sont ajoutés séparément. La conformité WCAG complète et la recette visuelle humaine ne sont pas revendiquées.

## Contrôles automatisés ajoutés
Chromium sur les deux artefacts à 320, 390, 768 et 1280 px ; absence de débordement horizontal sur les parcours vérifiés, contrastes de cinq éléments textuels (4,5:1) en clair et sombre, navigation et focus, filtres ARIA, changement de programme, cible tactile et raccourcis QCU. Ces contrôles ciblés ne remplacent pas un audit complet WCAG ni une recette sur appareils physiques.
