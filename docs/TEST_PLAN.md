# Stratégie de validation

## LOT-00 (sans changement fonctionnel)
Node test runner sans dépendance : empreinte Git du fichier HTML et .nojekyll ; JSON DATA valide, comptages 50/51/25, IDs uniques et schéma minimal, JavaScript analysable, clé historique et modes existants. Vérifier présence de la documentation et backlog. Ces tests sont statiques : ils ne constituent pas une recette navigateur ni une certification de conformité A4.

## Lots suivants
- Catalogue : nombre exact, unicité IDs, champs requis, pages par programme, comparaison des textes source, doublons et variantes.
- QCU : 4 choix distincts, exactement une réponse, quotas stratifiés, tirage sans doublon, gestion de pool insuffisant, masquage d'indices en entraînement.
- Barèmes : frontières A4 49/50/74/75/99/100/125 ; A5 59/60/89/90/119/120/150 ; score invalide rejeté ; exhaustif sans faux barème officiel.
- Stockage : migration d'un état historique, données corrompues, échec transactionnel, répétition de migration, export/import, isolation A4/A5, préservation de l'ancienne clé.
- Révision : horloge simulée, réussite/échec et échéances ; révisions sans oubli.
- E2E : bibliothèque, démarrer/répondre/quitter/reprendre/terminer examen, corrections complètes, thème, clavier, mobile, rechargement, mode offline et mise à jour PWA.
- Sécurité : rendu des textes sans injection, validation import, permissions CI minimales, dépendances auditées.
- Production : URL Pages, assets sous-chemin, aucune erreur console, parcours A4/A5, rollback.

CI obligatoire avant fusion sur SHA exact. À partir de LOT-01, remplacer le verrou binaire du HTML par une référence catalogue A4 immuable et tests de parité ; ne pas supprimer la protection sans équivalent.
