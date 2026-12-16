# Nettoyage GitHub — état vérifié le 16/12/2026

Les issues #1 à #10 sont clôturées. #11 reste ouverte pour la recette finale et les réserves. Les PR #12 à #21 et #25 à #27 sont effectivement fusionnées. Les trois PR Dependabot #22–24 sont ouvertes, indépendantes du candidat. Ne pas les fermer pour obtenir artificiellement zéro issue/PR.

## Branches éligibles
Les têtes ci-dessous correspondent aux têtes exactes des PR fusionnées. Les merges squash ne garantissent pas une relation d'ancêtre Git ; le contrôle de la PR fusionnée et de son SHA est donc obligatoire avant suppression.

| Branche | PR fusionnée | SHA contrôlé |
|---|---|---|
| chore/lot-00-foundation | #12 | 1572d7759f0efcfb1a9ee7ca5286809b3434cbf9 |
| refactor/lot-01-modular-a4 | #13 | 243668e3f1b571bcb5eb2bdf5295997d2149ed3a |
| feat/lot-02-a5-catalogue | #14 | 38530c539b1e71af0c69f5678fe9a74b70c9a9f1 |
| feat/lot-03-multi-programmes | #15 | eb443c39047cf37a5931a19ce841815d716feb03 |
| feat/lot-04-exam-engine | #16 | decb077e3f992d901f01c8a690a8fff69af3cf10 |
| feat/lot-06-progress-storage | #17 | a52257a2a37abafd6c15eb03f8512727b400242c |
| feat/lot-05-spaced-learning | #18 | 533a86863db6777d2ff1d4fe21ecf73329daf29e |
| feat/lot-07-ux-ui | #19 | 183d53cdbe2df32fa6d0e3146ae6811c6352fbd4 |
| feat/lot-08-language-practice | #20 | 6f6a46bf290cf0bf3250c885e4d9f0dfed4af1d6 |
| feat/lot-09-quality-pwa | #21 | 15bc6bbc37db9debce9dc667e486a9ec039459cc |

| chore/lot-10-release-candidate | #25 | 4589029f5e1d69e8da595e691fe9ca6f3574566c |
| fix/lot-10-secure-session-ids | #26 | a870e7bd8eadaf2c011072c1bf9214bde958006b |
| fix/lot-10-pwa-refresh | #27 | 1bd235d898d8eadd40587414e4263a76c20c05c9 |

Inventaire actualisé : 18 branches avant création de la branche de release, 13 candidates au nettoyage dont les SHA ont été comparés aux PR fusionnées vers main. Conserver main, archive/maalsi-a4-2026, les trois branches Dependabot ouvertes et chore/release-v2.0.0 jusqu'à fusion. Le connecteur ne permet pas la suppression de branches ; la tentative de nettoyage via navigateur n'a pas démarré (solde du service insuffisant). Aucune branche supprimée lors de cette intervention. L'inventaire est une preuve d'éligibilité, non d'exécution.

Dans GitHub, ouvrir chaque PR fusionnée et utiliser Delete branch si le SHA de la branche n'a pas changé. Si une nouvelle modification existe, ne pas supprimer. Aucun force push, aucune suppression de tag, aucune modification de l'archive.
