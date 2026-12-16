# Sauvegarde et restauration

## Code 2026
Référence immuable par contenu : commit 7558841368f79a7e31bcef267627a3c087abaa32.
Branche de conservation : archive/maalsi-a4-2026. Ne pas y pousser de modification. Blob index.html : dcaecb7b1c2afdaa3946efb275c8a697618d95e4 ; .nojekyll : e69de29bb2d1d6434b8b29ae775ad8c2e48c5391.

Pour consulter la version, cloner le dépôt puis git switch --detach 7558841368f79a7e31bcef267627a3c087abaa32. Pour restaurer en production, créer une branche de restauration à partir de main, rétablir les fichiers nécessaires depuis le SHA de référence, ouvrir une PR et vérifier CI et Pages. Pas de force-push. Une release/tag v1.0.0 reste à créer si l'outil disponible le permet.

## Progression personnelle
Git ne sauvegarde pas le localStorage de l'utilisateur. Conserver l'origine actuelle et ne pas réinitialiser ni effacer les données du navigateur. Avant refonte du stockage, effectuer une sauvegarde locale de la valeur maalsi-english-qcm-v1 (DevTools > Application > Local Storage sur le site existant) ; ne pas publier cette valeur dans le dépôt. LOT-06 ajoutera export/import et migration testée. L'archive de code ne prouve pas une sauvegarde de la progression individuelle.

## Retour arrière
Si une migration échoue, conserver l'ancien état intact, signaler l'échec, ne pas supprimer la clé historique. Si le déploiement échoue, restaurer le dernier état validé via PR et vérifier l'URL.

## LOT-06 — Récupération des progressions
Avant toute restauration, exporter les deux programmes depuis « Mes données ». L'import exige IndexedDB et conserve l'état précédent dans un point de récupération exportable. La migration ne modifie pas les valeurs historiques à la première lecture. Les clés locales sont maintenues à chaque sauvegarde pour permettre le retour au LOT-04. En cas de retour à une version ancienne, les modifications de cette version sont reprises à la prochaine initialisation et l'ancien enregistrement IndexedDB est conservé en récupération interne. Ne jamais effacer les données du navigateur avant export. En cas de conflit, recharger l'onglet ; en cas d'erreur persistante, exporter avant toute manipulation. Les données restent propres à l'origine et au profil du navigateur.

## LOT-09 — Cache PWA et retour arrière
Le cache `english-it-static:<scope>:<revision>` ne contient que les ressources publiques. Une mise à jour ou un rollback des fichiers applicatifs ne doit jamais utiliser « Effacer les données du site », ni supprimer IndexedDB/localStorage. Exporter d'abord la progression. Pour un rollback, publier un artefact complet cohérent (index, manifeste, icônes, service worker généré), vérifier le nouveau cache, puis appliquer la mise à jour depuis l'accueil. Les caches des autres scopes sont conservés. Une ancienne version peut rester visible jusqu'à activation du nouveau worker ; fermer les onglets inutilisés ou appliquer la mise à jour explicitement. Les navigateurs peuvent évincer leurs données locales : l'export reste indispensable.

## LOT-10 — Référence de retour arrière
Le dernier état de référence avant la release candidate est main 5925ed716f800b9c296637dd48cace7c148db63a (CI 49822317270 et Pages 49822315077). En cas de défaut, exporter d'abord les données personnelles, puis créer une PR de restauration du code et des artefacts depuis cette référence, sans force-push ni suppression de la base locale. La branche archive/maalsi-a4-2026 reste conservée. Le retour arrière réel en production n'a pas été exécuté volontairement.

## Mise à jour bloquée sur l’ancienne interface
Une navigation cache-first peut continuer à afficher une ancienne interface tant que le worker précédent contrôle le navigateur. Ouvrir https://balloprotel.github.io/english-it-trainer-maalsi/refresh.html depuis le même navigateur et profil, en ligne, après avoir terminé ou suspendu les examens et fermé les autres clients. Cliquer Actualiser l’application. Cette page volontairement non précachée déclenche une recherche, attend l’activation du worker et retourne à index.html. Elle n’efface ni les caches d’autres applications ni les données utilisateur. Dans la nouvelle interface, le bouton d’activation apparaît en haut de toutes les pages de navigation, hors session ; une vérification manuelle est disponible à l’accueil. Aucun rechargement forcé d’une session active.
