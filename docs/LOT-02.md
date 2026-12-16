# LOT-02 — Catalogue A5 2027

Prérequis LOT-01 certifié : main 9ead6d78af9a6349566f3432dd5304ef75dd9cdc, CI 49805502282 et Pages 49805501878 success.

## Source et extraction
Fiche CESI « Consignes - Vocabulaire anglais - MAALSI A5 », datée 01.09.2021, 11 pages, fournie pour la préparation 2027. SHA-256 PDF : 338015ae46c687c95946349643f3af52f7c72e3cc3b6cb257d6b0041d454bf37. Extraction indépendante des tableaux via pdfplumber, reconstitution des cellules réparties sur les pages et normalisation des retours à la ligne/espaces (forward-looking conservé avec trait d'union). Le digest de la sérialisation JSON UTF-8 compacte, ordre des champs et des notions conservé, est c0f01696d128d58ef9f5b90d6bed7df153b99ec539c99c18c23816d2bca52208. Le test CI compare le catalogue versionné à cette empreinte indépendante. Le PDF n'est pas ajouté au dépôt. Droits de diffusion publique du support à vérifier avec CESI ; le catalogue dérivé est préparé à la demande du propriétaire du projet.

## Résultat
A4 : 126 entrées inchangées dans leur fichier historique. A5 : 151 entrées, 50 mots, 51 expressions, 50 définitions. Les 126 notions communes ont le même texte de question/réponse ; A5 ajoute la définition française et ses propres références de pages. 25 nouvelles définitions d26–d50. Les identifiants sont stables mais la progression devra être isolée par programme (LOT-03/06).

| Pages A5 | Contenu |
|---|---|
| 1–3 | 50 mots |
| 3–4 | 51 expressions |
| 5–11 | 50 définitions |
| 5–6, 6–7, 8–9, 9–10, 10–11 | d08, d15, d29, d38, d46 reconstituées intégralement |

Les pages de certaines entrées communes diffèrent de A4 : ne pas écraser la provenance A4. Les termes identiques dans des catégories différentes sont conservés (ex. Mock-up). Les formulations du document ne sont pas corrigées silencieusement.

## Paramètres et décisions
Le fichier programme A5 fixe les effectifs réels, la simulation provisoire 150 questions (50/50/50), seuils 120/90/60, date non fixée. La fiche mentionne aussi 25 définitions dans la section évaluation ; confirmation du pilote nécessaire. Le moteur d'examen sera adapté au LOT-04. Le catalogue A5 est un instantané sourcé indépendant jusqu'à la gestion multi-programmes LOT-03. Les sources communes pourront être mutualisées sans perdre les variantes et la provenance.

## Non-régression
Aucun changement de index.html, src/main.js, catalogue A4, stockage ou interface. Le programme A5 n'est pas encore sélectionnable ; LOT-03 activera le sélecteur. Tests A4 existants maintenus ; tests A5 vérifient empreinte, schéma, IDs, intégralité, pages, paramètres et compatibilité QCU.
