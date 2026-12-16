# LOT-03 — Gestion multi-programmes

Prérequis LOT-02 certifié : main 780bc0025a0e310312cc1d6a309c748ba18999f7, CI 49806544890 et Pages 49806543151 success.

## Architecture
Les deux catalogues sourcés sont inchangés. Le registre assemble les configurations JSON et catalogues dans src/main.js et le générateur autonome. Le moteur générique program-engine.js valide les effectifs et identifiants, filtre les catégories/nouveautés, sélectionne les questions et lit les seuils de barème. Un nouveau programme nécessite un fichier de configuration, un catalogue et une entrée au registre (ainsi qu'au générateur), pas de réécriture du moteur. Les deux instantanés sourcés restent séparés afin de préserver les pages et champs A4/A5 ; déduplication physique non nécessaire à ce lot.

## Utilisation
Sélecteur accessible depuis l'accueil et la bibliothèque, désactivé pendant une session de QCU. La préférence est enregistrée séparément ; premier démarrage A4, bascule manuelle A5 puis préférence restaurée au rechargement. Statistiques, questions, bibliothèque, provenance, barème et date dérivent du programme actif. Filtre nouveautés : 25 définitions A5, bibliothèque et entraînement personnalisé. Les définitions A5 présentent aussi le texte français. La date A4 historique est configurée en JSON, date A5 non renseignée.

## Protection de la progression
A4 conserve la clé maalsi-english-qcm-v1 et la structure exacte. A5 utilise maalsi-english-qcm-v1:maalsi-a5-2027 ; aucune copie implicite, aucune suppression de l'ancienne clé. La préférence maalsi-english-selected-program-v1 est distincte. La bascule lit le stockage du programme sans réécrire ses données. Réinitialisation explicitement limitée au programme actif ; thème et meilleur score propres à chaque programme. Le stockage reste local, migration IndexedDB/export au LOT-06. L'ancienne archive continue d'être compatible avec la clé A4. Les tests comparent les octets de la progression A4 de référence après bascule, entraînement et reset A5.

## Examens
A4 garde le tirage historique 125 (non stratifié jusqu'au LOT-04). A5 propose une simulation provisoire 150 (50/50/50), seuils 120/90/60, date à confirmer. Ce n'est pas une confirmation du format Moodle. Les corrections avancées, reprise et historique sont hors périmètre et restent aux LOT-04/06. Une session quittée ne doit pas modifier l'état d'un autre programme ; les transitions différées sont liées à l'objet session.

## Validation
Tests de parité du catalogue A4, empreinte A5, HTML/CSS A4 identiques hors ajouts documentés, artefact autonome reproductible, build Vite, tests Chromium sur les deux artefacts. Parcours A4 existant maintenu ; parcours A5 : bascule, 151/25 notions, recherche bilingue, progression indépendante, préférence après rechargement, reset isolé, démarrage examen et sortie. Aucun test sur données personnelles réelles. CI avant fusion.
