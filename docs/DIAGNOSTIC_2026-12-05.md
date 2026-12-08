# Diagnostic Gabriel — 5 décembre 2026

Dossier vérifié : `Gabriel V2`, branche `integration/gabriel-v3-rc`, serveur local port 5050.
Aucun code n'a été modifié.

## 1. Réponse courte

Les analyses n'ont pas disparu. Sur l'analyse du 5 décembre (David Lisnard, 150 commentaires, 40 analysés),
vérifiée à l'écran sur ordinateur, les 5 onglets sont présents : Synthèse, Tableau de bord, Psychologie
(lecture psychologique et socio-culturelle, grille, aspirations, codes culturels), Stratégie, Personas (3).

Ce qui est vrai : **l'affichage change d'une analyse à l'autre**, **les « Groupes détectés dans l'audience » ont disparu**
depuis la panne décrite en partie 3, et **les courants de pensée ne sont pas affichés sur ordinateur**.

## 2. Pourquoi l'affichage varie

| Cause | Constat | Preuve |
|---|---|---|
| L'IA (Mistral) ne livre pas tout | Réponse coupée à 5 000 jetons, puis rafales de refus (429/503). Des blocs reviennent vides. | Journal du 5/12 : `LLM_TRUNCATION main_a`, `PSYCHO_COMPLETENESS`, `LLM_RETRY` |
| Un bloc vide disparaît sans message | L'onglet ou la section n'est tout simplement pas affiché. | Règle du code de l'écran |
| Affichage progressif (ajouté le 11/11 pendant nos retouches) | Pendant une analyse, le rapport s'ouvre sur le Tableau de bord, les onglets apparaissent ensuite, et si vous n'avez cliqué sur aucun onglet l'écran **saute tout seul sur la Synthèse** quand elle arrive. La lecture principale a pris 243 s le 5/12. | `PsychologueView.jsx` lignes 1193 et 1281, présent dans l'application construite |

### Les 9 dernières analyses enregistrées

| Date | Interp. psycho | Interp. socio-culturelle | Recommandations | Personas |
|---|---|---|---|---|
| 05/12 | oui | oui | oui | 3 |
| 18/11 14:43 | **non** | oui | oui | 2 |
| 18/11 14:32 | **non** | oui | partielles | **0** |
| 11/11 | **non** | **non** | **non** | 3 |
| 10/11 19:54 | **non** | **non** | **non** | 2 |
| 10/11 19:30 | **non** | **non** | oui | 1 |
| 10/11 19:21 | oui | **non** | **non** | 3 |
| 09/11 19:47 | **non** | **non** | oui | 3 |
| 09/11 19:14 | **non** | **non** | oui | 2 |

Les deux lectures ensemble : 1 analyse sur 9. Le code contient désormais une seconde tentative pour chaque
bloc vide ; la seule analyse faite depuis est complète (une seule mesure, insuffisant pour conclure).

## 3. La base de connaissances (RAG) est coupée sur ce Mac

- Le fichier `torch/lib/libtorch_cpu.dylib` (213 Mo) manque, dans l'environnement Python de `Gabriel V2` **et** de `Gabriel`.
- Il figure dans la liste d'installation : il a donc été supprimé après coup (cause inconnue).
- Conséquences : l'analyse psychologique et socio-culturelle se fait **sans la base de connaissances**,
  et le regroupement des audiences passe en mode simplifié (0 groupe sémantique le 5/12).
- Le serveur ne le signale qu'au journal. Cela fonctionnait le 10/11.

Avant / après, mesuré sur les analyses enregistrées :

| Analyses | Groupes détectés | Pertinence moyenne |
|---|---|---|
| 9 au 11 novembre (6 analyses) | 5 à chaque fois | 0,09 à 0,27 |
| 18 novembre et 5 décembre (3 analyses) | **0** | 0,04 à 0,06 |

La panne se situe donc très probablement entre le 11 et le 18 novembre (les vidéos analysées diffèrent, la pertinence
n'est donnée qu'à titre indicatif).
- Réparation proposée : réinstaller `torch==2.8.0` dans les deux environnements. Résultat attendu, à vérifier : plus de message « sentence-transformers indisponible » et des groupes de nouveau présents sur une analyse test. Le modèle téléchargé peut lui aussi avoir été supprimé.
- **La version en ligne (Render) n'a pas été vérifiée.**

## 4. Version 1 / version 2

| Bloc | Version 1 | Version 2 ordinateur |
|---|---|---|
| Synthèse | oui | oui |
| Chiffres, positions, émotions, métriques | oui | oui |
| Données démographiques | oui | oui (Tableau de bord) |
| Lecture psychologique et socio-culturelle | oui | oui, quand l'IA la produit |
| Groupes détectés dans l'audience | oui | prévu, mais **vide depuis la panne** (partie 3) |
| Grille psychologique | oui | oui |
| Personas | oui | oui |
| Courants de pensée | non trouvé | **absent** (produit par le serveur, utilisé par le mobile seulement) |

La comparaison avec la version 1 repose sur les titres présents dans son code, pas sur un affichage côte à côte.
Aucun bloc nommé « politique » n'a été trouvé dans la version 1 ni dans la version 2. Les courants de pensée sont le
candidat le plus proche d'une « analyse politique » : à confirmer.

### Défaut trouvé dans les courants de pensée
Les exemples de commentaires sont du code illisible (`({'text': ..., 'author': ...`). `core/analyzer.py`
(lignes 2948 et 3037) envoie des paires (commentaire, score), que `_texts` dans `core/thought_currents.py`
(ligne 45) transforme en texte tel quel. L'IA classe donc ces chaînes brutes, et la version mobile reçoit ces exemples.

## 5. Tests

| Ensemble | Résultat |
|---|---|
| Écrans ordinateur (un fichier à la fois) | 269 / 280. Les 11 échecs visent l'ancien écran de saisie (blocs « Récentes », textes, message d'erreur à confirmer à l'écran) |
| Écrans ordinateur (en parallèle) | 29 échecs : les 18 de plus sont dus à la lenteur de la machine |
| Mobile + contrôle des types | 120 / 120, aucune erreur |
| Serveur (copie complète, sans les clés) | 1 325 / 1 329. Les 4 échecs : le dossier `validation/supabase_preproduction/` n'existe pas dans le dépôt |

## 6. Autres constats

- **Sécurité** : le serveur lancé aujourd'hui est visible sur le réseau Wi-Fi, connexion désactivée. Les fichiers de clés ne sont pas dans git.
- **Crédits** : l'écran affiche 0 crédit sur ce compte local ; une erreur « registre de crédits indisponible » (503) est apparue une fois. Offre d'inscription dans le code : 1 500.
- **Bibliothèques** : ordinateur, aucune faille connue (production) ; mobile, 1 alerte élevée (`zod`).
- **Travail non enregistré** : 16 fichiers modifiés ou nouveaux dans le dépôt.
- **Machine** : disque à 89 % (48 Go libres) ; Python 3.9 n'est plus maintenu.

## 7. Plan proposé (dans l'ordre)

1. Réinstaller torch → la base de connaissances revient.
2. Affichage fixe : toujours les mêmes onglets et sections, dans le même ordre ; un bloc manquant affiche « non généré » avec un bouton « Relancer ce bloc ». (Cela remplace la règle actuelle « un bloc sans donnée disparaît ».)
3. Fiabiliser l'IA : réponse principale découpée ou plafond relevé, moins d'appels simultanés, ou offre Mistral supérieure.
4. Corriger les exemples des courants de pensée, puis les afficher sur ordinateur.
5. Mettre à jour les 11 tests, enregistrer le travail, traiter `zod` et le dossier de validation manquant.

Pour l'affichage pendant l'analyse, le point 2 supprime aussi le saut automatique vers la Synthèse.

## 8. Non vérifié

Version en ligne (Render), Supabase, Stripe, écrans Stratège et Créateur, écran mobile, nouvelle analyse de bout en bout,
ce que voit l'utilisateur quand une analyse échoue (deux tests disent que le message n'apparaît pas), failles des
bibliothèques Python, présence d'anciennes clés dans l'historique git.
