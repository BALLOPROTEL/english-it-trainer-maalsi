# Checklist de recette utilisateur — à signer

Date : __________  Testeur : __________  Appareil / navigateur : __________

- [ ] Ouvrir la production, vérifier A4 126 / A5 151 et le filtre des nouvelles définitions.
- [ ] Vérifier la progression réelle A4 et A5 et exporter le JSON en privé.
- [ ] Réaliser QCU, flashcards, traduction et dictée avec écoute réelle.
- [ ] Suspendre et reprendre un examen, vérifier score et correction ; vérifier l'isolation des programmes.
- [ ] Installer sur smartphone réel, passer en mode avion, recharger et poursuivre une révision.
- [ ] Vérifier le thème clair/sombre et la navigation au clavier ; relever les anomalies.
- [ ] Tester restauration dans un profil de navigateur distinct à partir d'une sauvegarde, sans toucher à la progression originale.
- [ ] Vérifier alertes CodeQL, Dependabot et secret scanning dans Security ; documenter les alertes restantes.
- [ ] Confirmer format/date A5 et droits de diffusion avec CESI ou accepter explicitement les limites de la simulation.
- [ ] Vérifier CI finale, Pages, règle main, version stable et tag exact.

Décision : GO / NO GO / GO sous réserves explicites : __________

Signature : __________

La checklist n'est pas signée par l'assistant ; les résultats humains restent à produire.

## Preuves partielles recueillies — 16/12/2026
- [x] Nouvelle interface affichée sur ordinateur et téléphone : confirmation utilisateur après correction PWA (« c'est bon, c'est ok sur telephone et sur ordni »).
- [x] CI 49874267766 et Pages 49874266009 vertes sur 4b6fabcaa72d07e14c6f494b015211c7925e6841 : 68/68 tests, audit npm 0, SARIF 0, main protégée.
- [x] Récupération du vrai cache précédent et intégrité des données simulées : test Chromium réussi.
- [ ] PDF réel, dictée réelle, installation native et hors connexion sur appareil, restauration de données personnelles : validation complémentaire.
- [ ] Consultation Security individuelle ; accès connecteur indisponible, navigateur bloqué.
- [ ] Confirmation CESI et droits de diffusion.
- [ ] Nettoyage physique, validation de la PR version 2.0.0, CI/Pages post-fusion, tag et release.

La confirmation d'affichage ne signe pas les autres parcours. Les cases de la checklist originale restent ouvertes tant que leur périmètre complet n'est pas vérifié. Le GO FINAL RELEASE reçu autorise la préparation uniquement, sans lever les réserves.
