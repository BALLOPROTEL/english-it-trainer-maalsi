# LOT-09 — Qualité, sécurité, CI/CD et PWA

Prérequis LOT-08 certifié : main ff25ac3973283a85bba74b475fa9af3136271cc8, CI 49820464512, Pages 49820462054.

## PWA
Manifest et icônes PNG 192/512, scope relatif compatible Pages et dist. Précache exhaustif des ressources publiques requises ; empreinte SHA-256 du template et de chaque fichier, tronquée à 24 hex pour la version du cache. Cache isolé par scope, pas de requête non GET ni de cache arbitraire, navigation limitée au point d'entrée de l'application. Installation avec confirmation native quand supportée ; instructions manuelles sinon. En ligne : le worker vérifie les mises à jour selon le navigateur ; l'utilisateur déclenche l'activation depuis l'accueil après synchronisation de la progression, sans rechargement imposé d'une session active. Les autres onglets ne sont pas rechargés automatiquement. Hors ligne après cache initial, aucune promesse concernant les voix réseau, les installations sur file:// ou l'éviction par le navigateur.

## Qualité et sécurité
Contrôles syntaxiques JavaScript et statiques ciblés, budget artefact autonome 300 KiB, aucune dépendance d'exécution. CSP dans les HTML finaux : hash SHA-256 exact du script autonome, scripts locaux pour dist, pas d'eval ni scripts distants ; styles inline nécessaires au rendu dynamique. Meta CSP ne remplace pas des en-têtes HTTP (frame-ancestors/HSTS gérés par l'hébergeur). CodeQL JavaScript sur sources, audit npm bloquant high/critical (les alertes de niveau inférieur restent affichées), Dependabot hebdomadaire npm/actions sans auto-fusion. Analyse et audit ne prouvent pas absence totale de vulnérabilité.

## CI / protection main
CI push et PR, SHA exact, droits minimaux, annulation des exécutions obsolètes, tests unitaires et Chromium existants + PWA. La branche main n'est pas protégée au dernier contrôle ; le connecteur ne permet pas de modifier les règles. Après fusion et validation : Settings → Branches → Add branch protection rule (main) ; exiger une PR, les checks A4/A5 parity and build et CodeQL JavaScript, branche à jour, pas de force push ni suppression. Ne pas imposer une approbation par une autre personne si le mainteneur est seul. Vérifier ensuite réellement le statut via l'API. Cette configuration reste une réserve et ne doit pas être déclarée réalisée avant vérification.

## Recette
Tests Node : manifeste, dimensions PNG, hash du cache, CSP exacte, taille. Chromium : chargement des deux artefacts, contrôle du worker, validation des icônes, simulation du prompt d'installation, mode offline et reprise A4/A5, simulation d'une mise à jour avec cache précédent supprimé mais cache d'un autre projet conservé, progression inchangée. L'installation native sur un vrai appareil, performances terrain, audit WCAG complet et recette acoustique restent LOT-10. Aucun catalogue/moteur pédagogique modifié.

## Validation post-fusion — 16/12/2026
Main 5925ed716f800b9c296637dd48cace7c148db63a : CI 49822317270 et Pages 49822315077 success. npm audit : 0 vulnérabilité détectée ; CodeQL analyse téléversée. Règle 29706332 active sur branche par défaut, protected=true, PR requise, checks A4/A5 parity and build et CodeQL JavaScript stricts, interdiction force push/suppression, aucun bypass. Issue #10 clôturée avec preuve. Les réserves d'installation réelle, sécurité détaillée et recette utilisateur sont suivies dans #11.
