# Psychologue — architecture analytique v2 (première tranche : sujets et douleurs)

Date : 6/12/2026 · Statut : en place, rien n'est enregistré dans git · Coupure d'urgence : `GABRIEL_ONTOLOGY=off`

## 1. Audit — ce qui existe aujourd'hui

| Étape | Où | Ce qu'elle fait | Verdict |
|---|---|---|---|
| Collecte | `app.py` (/analyze, cross) | YouTube / Instagram / TikTok / texte → liste `{text, likes, author}` | **Garder** |
| Nettoyage, pertinence | `core/nlp_engine.py run_nlp_pipeline` | embeddings (MiniLM multilingue), pertinence par cosinus, TF-IDF, KMeans 2-5 groupes | **Garder** |
| Scoring par commentaire | `core/analyzer.py score_comments_math` | sentiment, émotion (lexiques), position, signaux par mots-clés, spam — zéro IA | **Garder** (sert de base aux distributions d'émotions par objet) |
| Tableau de bord | `_compute_dashboard` | distributions, `signaux_frequents`, `sujets_recurrents`, groupes | **Corriger** (voir « ont ») |
| Lecture IA | `_analyze_main`, livrables, personas, interprétations, courants | 8 à 10 appels Mistral, en parallèle | **Enrichir plus tard** (posture, champs preuve/limites) |
| Enregistrement | `api/db.py save_analysis` | tout le résultat en JSON (`result_data`) | **Garder** ; ajout de l'index des commentaires |
| Affichage | `PsychoResultDesk.jsx` (ordinateur), `PsychologueView.jsx` (téléphone), `services/gen_pdf.py` | lit le JSON | **Adapter** (ordinateur fait ; téléphone et PDF inchangés) |
| Stratège / Orchestrateur | `_psycho_cache`, `/strategize` | relisent le résultat complet | **Inchangé** (le bloc nouveau est ignoré par eux) |
| Cross Analyse | `core/cross_*.py` | relie plusieurs analyses ; a déjà de vrais identifiants de commentaires | La synthèse croisée est inchangée, **mais** chaque source passe par l'analyse simple : **un appel IA de plus par source**, et chaque source reçoit ses objets 2.0 |

### Défauts trouvés (preuves dans le code)
1. **« ont » sujet n°1** — deux causes : `ont` absent des mots vides (`nlp_engine.STOPWORDS_FR`) **et** comptage par sous-chaîne (`"ont" in texte` comptait « sont », « montrer »…). Les deux sont corrigées.
2. **Sujets = mots isolés** (TF-IDF), pas des thèmes.
3. **Douleurs = 3 catégories génériques** (frustration / méfiance / rejet détectées par mots-clés), pas des douleurs nommées.
4. **Aucun identifiant de commentaire** pour une analyse simple ; seuls 10 commentaires (les plus aimés) étaient conservés → aucune preuve vérifiable.
5. **Aucun champ « autres explications » ni « limites »** dans les sorties IA.
6. `core/cross_analysis.py:378` attend `theme`/`score` dans `sujets_recurrents` alors que l'analyse produit `mot`/`score_tfidf` (incohérence existante, non touchée).

## 2. Décisions d'architecture (et leurs conséquences)

| # | Décision | Pourquoi | Conséquence |
|---|---|---|---|
| D1 | **Ajout pur** : un bloc `ontology` (schéma 2.0) et un `comment_index` s'ajoutent au résultat. Rien n'est supprimé ni renommé. | Non destructif, réversible | Les anciennes analyses s'affichent comme avant ; aucune migration de base. |
| D2 | **L'IA propose, le code compte.** L'IA nomme sujets/douleurs et cite des identifiants ; le code écarte les identifiants inventés, les doublons, les libellés d'un seul mot, les objets portés par < 2 commentaires, puis calcule tous les chiffres. | Même méthode déjà validée pour les « courants de pensée » | Aucun pourcentage vient de l'IA. Jamais de remplissage pour atteindre 5. |
| D3 | **Un seul appel IA en plus**, soumis **après** la lecture principale, en dernier dans le bloc parallèle ; attente bornée à 60 s après ce bloc. Plafond : 200 commentaires classés (les plus aimés si plus). | Gabriel n'a que **2 appels Mistral simultanés pour toute l'app** (`MISTRAL_MAX_CONCURRENCY=2`). Lancé à côté de la lecture principale, il lui prenait un créneau ; or l'échec de cette lecture fait échouer toute l'analyse. | **Coût honnête : le temps de chargement total augmente** d'environ la moitié de la durée de cet appel (un appel de plus réparti sur 2 créneaux). L'écran des premiers chiffres, lui, n'est pas retardé. Non mesuré (§6). Le plafond est affiché comme limite quand il s'applique. |
| D4 | **Identifiants stables** `c1, c2…` attribués sur la liste brute avant tout filtrage. | Une seule numérotation du calcul jusqu'à l'écran | Le texte des commentaires (400 caractères max) est enregistré avec le résultat. |
| D5 | **Ouvrir un objet ne relance rien** : l'explorateur relit le résultat déjà chargé. Une route en lecture seule existe pour les autres usages. | Coût IA maîtrisé | Zéro appel réseau au clic (vérifié par test). |
| D6 | **Échec = dit à l'écran.** Si l'IA échoue, le bloc vaut `status: "unavailable"` avec sa raison ; l'affichage d'avant reprend. | Principe « pas de panne silencieuse » | — |
| D7 | **Le prompt système global n'est pas modifié dans cette tranche.** La nouvelle posture (chercheur ; observation ≠ hypothèse ; pas de diagnostic ; pas de référence inventée) est appliquée au seul nouveau prompt. | `GABRIEL_SYSTEM` alimente tous les appels : le changer modifie toutes les sorties | **Décision à prendre par vous** (voir §7). |
| D8 | **Pas de rétroactivité** : aucune métrique n'est fabriquée pour les analyses passées. | Règle du brief | Une ancienne analyse doit être relancée pour avoir des objets 2.0. |

## 3. Contrat JSON (schéma 2.0)

Bloc ajouté au résultat :
```json
"ontology": {
  "schema_version": "2.0", "status": "complete | unavailable", "reason": null,
  "method": "llm_proposition_code_validation",
  "eligible_comments": 142, "classified_comments": 142, "coverage_pct": 100.0,
  "objects": [ … ], "top_topics": ["topic_…"], "top_pains": ["pain_…"],
  "rejected": [{"type": "topic", "label": "ont", "reason": "libellé trop pauvre"}],
  "limits": ["…"]
},
"comment_index": [{"id": "c1", "text": "…", "likes": 447, "emotion": "Colère", "sentiment": "negatif", "eligible": true}]
```
Un objet (validé par Pydantic, `core/ontology.py AnalyticalObject`) :
```json
{
  "schema_version": "2.0", "object_id": "pain_1748387835", "type": "pain",
  "canonical_label": "Peur de se faire arnaquer",
  "metrics": {"eligible_comments": 7, "classified_comments": 7, "count": 2, "prevalence_pct": 28.6,
              "explicit_count": 1, "explicit_prevalence_pct": 14.3, "implicit_count": 1,
              "coverage_pct": 100.0, "rank_by_prevalence": 1,
              "emotion_distribution": {"Peur": 1, "Colère": 1}, "emotional_intensity": null},
  "evidence": {"comment_ids": ["c3","c1"], "explicit_comment_ids": ["c3"], "implicit_comment_ids": ["c1"],
               "counterevidence_comment_ids": null, "evidence_status": "limited"},
  "relations": [{"target_id": "topic_…", "type": "co_occurs_with", "basis": {"shared_comments": 2, "pct_of_source": 100.0}}],
  "interpretation": {"observation": "…", "psychological_hypothesis": "…", "plain_language_explanation": "…",
                     "scientific_reference_ids": null, "alternative_explanations": ["…"], "limitations": ["…"]},
  "presentation": {"headline": "…", "short_description": "…"}
}
```
Formules (code seul) :
- **prévalence** = commentaires distincts portant l'objet ÷ commentaires classés × 100
- **couverture** = commentaires classés ÷ commentaires éligibles (hors spam) × 100
- **co-occurrence** = commentaires en commun (≥ 2) ; part = communs ÷ commentaires de l'objet source
- **appui** : « suffisant » si ≥ 5 commentaires et ≥ 3 % ; sinon « limité » (affiché « Appui limité »)
- Champs non mesurés : `null` explicite (`emotional_intensity`, `counterevidence_comment_ids`, `scientific_reference_ids`).

## 4. Correspondance ancien → nouveau

| Ancien | Nouveau | Sort de l'ancien |
|---|---|---|
| `dashboard.sujets_recurrents` (mots TF-IDF) | `ontology.objects[type=topic]` | Conservé, corrigé (mots vides + mot entier) ; toujours affiché pour les anciennes analyses |
| `signaux_frequents.frustrations` (3 catégories) | `ontology.objects[type=pain]` | Conservé tel quel |
| `psychologie.frustrations` (phrases IA sans preuve) | douleurs avec preuves | Conservé dans l'espace Psychologie |
| `top_comments` (10 plus aimés) | `comment_index` (tous) | Conservé |

## 5. Ce qui a été construit

**Serveur**
- `core/ontology.py` (nouveau) — index des commentaires, prompt, validation, calculs, contrat Pydantic.
- `core/analyzer.py` — lance le classement après la lecture principale (attente bornée, même contrôle des montants inventés que les autres textes IA) ; ajoute `ontology` et `comment_index` ; corrige le comptage des sujets récurrents (mot entier).
- `core/nlp_engine.py` — auxiliaires (« ont », « avait », « suis »…) ajoutés aux mots vides.
- `core/text_hygiene.py` — le texte des commentaires n'est jamais réécrit par le nettoyeur de phrases.
- `app.py` — route en lecture seule `GET /api/psychologue/<analysis_id>/objets/<object_id>?page=&per_page=` (utilisateur connecté uniquement, 404 sinon, aucun appel IA).

**Écran (ordinateur, clair et sombre)**
- `PsychoResultDesk.jsx` — Synthèse : Top sujets et Top douleurs côte à côte (rang, nom, barre, %, nombre, clic). Dashboard › Thématiques : tous les sujets et douleurs. Psychologie › Émotions et douleurs : douleurs mesurées. **Explorateur** à droite, 4 vues : Aperçu, Données associées (émotions, objets liés), Interprétation (hypothèse, autres explications, limites), Sources (commentaires paginés, explicite/implicite). États : objet introuvable, appui limité, classement indisponible, commentaire non conservé.
- `psy-desk.css` — styles des classements cliquables et de l'explorateur.
- Les 4 espaces, les 6 vues du Dashboard, les 7 chapitres sont inchangés. Téléphone et PDF inchangés.

**Tests** — `tests/test_ontology.py` (12) ; `PsychoResultDesk.test.jsx` (+6). Vérifient notamment : « ont » jamais sujet ; identifiant inventé écarté ; dénominateur = commentaires classés ; pas de remplissage à 5 ; échec IA → bloc « indisponible » ; ancienne analyse → affichage d'avant ; analyse d'un autre utilisateur → refusée ; zéro appel réseau au clic.

## 6. Mesure du temps de chargement

**Mesure non obtenue le 6/12/2026, et l'appel IA réel n'a jamais abouti.** Mistral a renvoyé « trop de requêtes » (erreur 429) sur toutes les grosses demandes, y compris l'analyse principale **avec la nouvelle étape coupée**. Une petite demande de test, elle, passait. Ce n'est donc pas la nouvelle étape qui provoque le blocage, mais la comparaison avant/après reste à faire.

Ce qui est mesuré :
- **Non testé sur une vraie réponse de l'IA** : même une demande de 30 commentaires a été refusée (429). Les tests utilisent des réponses écrites à la main. Deux protections ont été ajoutées pour les écarts prévisibles : identifiants sans « c » acceptés, et au plus 6 sujets + 6 douleurs pour que la réponse ne soit pas coupée. La première vraie analyse doit être relue (libellés, objets rejetés).
- **Échec propre** : l'étape a abandonné après 7 nouveaux essais, en environ 99 s. Le bloc indiquait alors « indisponible », avec la raison, et l'écran a repris l'affichage d'avant. Dans une vraie analyse, l'attente est désormais plafonnée à 60 s après le bloc parallèle ; au-delà, le bloc dit « temps alloué dépassé ».
- **Poids ajouté** au résultat enregistré : 37 Ko pour 150 commentaires (index), plus quelques Ko pour les objets.
- **Correction de « ont »** sur les 150 vrais commentaires du jeu de test Lisnard : les mots en tête sont désormais « lisnard, macron, merci, système, pays, français, politique… ».
- **Écran** : vérifié dans le navigateur, en clair et en sombre (`docs/apercu-objets-v2/`), sur une vraie analyse à laquelle on a ajouté des objets de test **dans le navigateur seulement** (rien n'a été modifié en base).

À refaire dès que Mistral accepte de nouveau les grosses demandes :
```bash
NLP_PRELOAD=false ./venv/bin/python3 scripts/mesure_ontologie.py off on
```
Le script compare le temps total sans l'étape (`off`) et avec (`on`).

## 7. Décisions qui restent à prendre (par vous)

1. **Réécrire le prompt système global** (`GABRIEL_SYSTEM`) selon la posture chercheur. Il influence toutes les sorties. Il contient aujourd'hui Munroe, des principes bibliques, Jung et du marketing, placés au même niveau. Proposition : les garder comme **grilles de lecture nommées**, jamais comme preuves, et les signaler à l'écran comme telles.
2. **Références scientifiques** : `scientific_reference_ids` vaut `null`. Il faudrait un catalogue de références vérifiées (les cartes de connaissance du RAG peuvent servir de base) dans lequel l'IA aurait seulement le droit de choisir.
3. **Étendre aux autres objets** (désirs, peurs, objections, valeurs), au téléphone, au PDF, à la Cross Analyse et aux personas (relier chaque persona aux douleurs qu'il porte).
4. **Protocole de restitution A–J complet** : cette tranche couvre observation, quantitatif, qualitatif (sources), interprétation, vulgarisation, autres hypothèses, limites. Il manque la base théorique (dépend du point 2) et la « signification ».

## 8. Limites connues
- Au-delà de 200 commentaires éligibles, seuls les 200 plus aimés sont classés (dit à l'écran). Raison : le temps de chargement.
- Les libellés viennent de l'IA : deux analyses du même corpus peuvent nommer différemment un même sujet. Les chiffres, eux, sont toujours recalculés sur les commentaires cités.
- La distinction explicite/implicite est une lecture de l'IA ; elle est montrée commentaire par commentaire pour être vérifiable.
- Le résultat enregistré grossit (texte des commentaires) : voir la taille mesurée au §6.
- L'ancien champ « sujets récurrents » reste fragile sur les vidéos en anglais : les mots vides anglais ne sont pas filtrés (« this », « years » sortent en tête sur *Me at the zoo*). Les nouveaux sujets 2.0 ne dépendent pas de ce champ.
- Retour arrière : `GABRIEL_ONTOLOGY=off` coupe l'étape ; l'écran reprend l'affichage d'avant.

---

# Phase de stabilisation (6/12/2026, soir)

## 9. Les erreurs 429 de Mistral — cause trouvée
- **Cause mesurée** : le compte est limité à **2 demandes par minute** (en-tête `x-ratelimit-limit-req-minute: 2`) et 40 000 jetons par minute. Pas de quota mensuel signalé, pas d'en-tête `Retry-After`.
- Une analyse fait 12 à 15 demandes : elle dure donc **au minimum 6 à 8 minutes** sur ce compte, quoi qu'on optimise.
- `core/llm_client.py` lit désormais cette limite dans la réponse d'erreur et espace les lancements (31,5 s). Avec `MISTRAL_REQ_PER_MIN=2`, l'espacement est appliqué dès le premier appel : **zéro 429** sur les essais réels.
- Fournisseur et modèle inchangés (`ministral-14b-latest`).
- **Décision pour vous** : passer à une offre Mistral plus haute (supprime l'attente) ou ajouter `MISTRAL_REQ_PER_MIN=2` dans `.env` (évite les erreurs, garde la lenteur).

## 10. Le classement n'attend plus — affichage progressif
- L'analyse principale s'affiche **sans attendre** le classement des sujets et douleurs. Le bloc arrive marqué « en cours » ; l'écran affiche « classement en cours… se mettra à jour seul » et interroge le serveur toutes les 8 s (au plus 6 min).
- Quand le classement finit, le serveur l'ajoute à l'analyse déjà enregistrée (`api/db.merge_analysis_result`, réservé au propriétaire) ; l'écran se met à jour seul.
- États affichés : en cours · disponible · indisponible (avec la raison). Si le serveur redémarre pendant le classement, la route `GET /api/psychologue/<id>/ontologie` répond « interrompu » au lieu de laisser « en cours » pour toujours.
- La Cross Analyse et les scripts n'ont pas d'écran : ils gardent une attente plafonnée à 60 s.
- Avec l'écran, le classement n'est lancé **qu'une fois l'analyse principale terminée** : il ne lui prend aucun créneau Mistral (2 appels simultanés, 2 par minute). Sans écran (Cross, scripts), il est lancé en dernier dans le bloc parallèle.

## 11. Validation avec de vraies réponses de l'IA
Trois versions du prompt ont été essayées sur de vraies réponses Mistral (Lisnard, 30 et 150 commentaires ; corpus « formation », 40 commentaires).

| Version | Changement | Précision estimée des sujets | Précision estimée des douleurs |
|---|---|---|---|
| 2.0 | listes d'identifiants par objet | 72–87 % | 40–67 % |
| 2.1 | « un commentaire, une ligne » | ~87 % | ~78 % |
| 2.2 | critère « dite / suggérée » + nettoyage des libellés | à juger (grille ci-dessous) | à juger |

**Attention** : ces précisions sont une **relecture par Claude**, pas par un humain. Aucune annotation humaine n'existe dans le projet.
→ **Grille à remplir par vous** : `docs/annotation-ontologie-v2.2.csv` (40 rattachements tirés au hasard ; colonne « juste / faux / discutable »).

**Défaut constaté, atténué (pas résolu)** — l'IA marquait « dite » des accusations (« Lisnard est un opportuniste »). Le **code** applique désormais une règle prudente : une douleur n'est « dite » que si l'auteur parle de lui au singulier (je, j', moi, me, mon, ma, mes, I, my) ; sinon elle passe en « suggérée ». « nous » et « on » ne comptent pas (« ils nous saoulent » accompagne une accusation).
Sur les vraies réponses : douleur principale Lisnard 30 → 7 « dites » ; corpus formation : restent « dites » « Je suis très déçu et en colère », « J'ai peur de me lancer »…
**Limites, non évaluées** : une accusation contenant « je » passe encore (c10 Lisnard) ; une douleur vraiment dite sans « je » est rétrogradée (« Triste de voir que personne ne répond »). La grille d'annotation donne, pour chaque douleur, ce que disait l'IA et ce que retient le code : c'est elle qui dira si la règle aide.

**Taille des réponses** : 150 commentaires → 5 001 jetons de réponse pour un plafond de 7 000. À 200 commentaires, le risque de réponse coupée existe ; le client relance alors avec un plafond ×1,6.

## 12. Règles de sélection
- Un sujet d'un seul mot est accepté s'il a du sens (« Inflation », « Solitude ») ; seuls les mots vides sont refusés.
- Un objet appuyé par un seul commentaire est **gardé** comme signal faible.
- Force calculée par le code : **tendance dominante** (≥ 5 commentaires et ≥ 10 %), **phénomène secondaire**, **signal faible** (1 commentaire ou < 2 %). Douleur jamais dite : « suggérée, jamais dite ».
- Les signaux faibles ne prennent pas de place dans les Top 5 ; ils ont leur propre rubrique.

## 13. Chaîne des chiffres (chaque % a son numérateur et son dénominateur)
Collectés → vides → exclus (spam) → éligibles → non envoyés (au-delà de 200) → classés → rattachés à au moins un objet / non rattachés. Chaque objet donne `nombre / classés`. L'explorateur montre cette chaîne dans l'onglet Sources.

## 14. Identité du Psychologue (phase 7) — préparée, pas activée
- **Carte d'influence** : le prompt commun (≈ 1 300 jetons) est envoyé dans 8 appels sur ~13 : analyse principale A et B, 3 personas, recommandations, brief, livrables. Il n'est **pas** dans : lecture par commentaire, interprétations psycho et socio, courants de pensée, classement 2.0.
- **Version 2** écrite (`GABRIEL_SYSTEM_V2`) : les 15 références sont **toutes gardées**, rangées par solidité — recherche solide (Kahneman, Cialdini, Haidt), modèles théoriques (Maslow, Frankl, Durkheim, Bourdieu), cadres d'interprétation (Jung, Freud), méthodes marketing (Godin, Miller, Sinek, Sutherland), lecture philosophique (Girard), lectures spirituelles (Munroe, principes bibliques). Ajouts : aucun diagnostic, conditionnel obligatoire pour les hypothèses, pas de nom d'auteur dans le texte client.
- **Activée seulement avec** `GABRIEL_PROMPT_IDENTITE=v2`. La version actuelle reste en place tant que la comparaison avant/après n'a pas été faite : `scripts/comparer_identite.py` (≈ 15 min sur ce compte).

## 15. Catalogue des références (phase 8)
`core/references_psychologue.json` : identifiant stable, nom, discipline, définition, bibliographie, conditions d'usage, limites, statut. **Aucune bibliographie n'a été vérifiée par un humain** (champ `verifie_par` vide) : elles viennent de la mémoire du modèle. Aucune référence n'est obligatoire. Pas encore branché sur les analyses.

## 16. Étendre sans multiplier les appels (phase 9 — plan, rien de codé)
- **Un seul appel de classement** reste la règle : on ajoute des familles dans la même étape 1 (clés `A1` aspirations, `B1` besoins, `O1` objections, `F1` peurs…) et dans la même ligne par commentaire (`c12: "T1 P2E O1"`). Coût : quelques centaines de jetons de plus, pas un appel de plus.
- Limite : la réponse grossit (≈ 5 000 jetons pour 150 commentaires avec 2 familles). Au-delà de 3–4 familles, il faudra **deux appels** (sujets + douleurs + objections / aspirations + besoins + peurs), lancés l'un après l'autre pour ne pas bloquer l'analyse principale.
- Émotions : déjà lues commentaire par commentaire (couche 1) — on les relie aux objets, sans nouvel appel.
- Personas : relier chaque persona aux objets portés par ses commentaires (calcul, pas d'appel).
- Croyances, valeurs, mécanismes : ce sont des **interprétations** ; elles restent dans l'onglet Interprétation au conditionnel, pas comptées comme des faits.

## 17. Mesures réelles (6/12/2026, Mistral réel, Lisnard 150 commentaires, `MISTRAL_REQ_PER_MIN=2`)
Une exécution par colonne (n = 1) : des écarts de quelques dizaines de secondes peuvent venir du hasard (réponses ratées puis relancées).

| | Classement coupé (off) | Activé, lancé pendant l'analyse (version abandonnée) | **Activé, lancé après l'analyse (version actuelle)** |
|---|---|---|---|
| Premiers résultats à l'écran | 53 s | 6 s | 11 s |
| Analyse principale terminée | 461 s (7 min 41) | 540 s (9 min 00) | **446 s (7 min 26)** |
| Sujets et douleurs disponibles | — | 540 s | **507 s (61 s après l'analyse)** |
| Demandes à Mistral (dont ratées) | 12 (1) | 16 (4) | 15 (3) |
| Jetons envoyés / reçus | 61 727 / 30 561 | 83 401 / 37 185 | 80 227 / 36 454 |
| Erreurs 429 | 0 | 0 | 0 |

- **Premiers résultats** : non comparables entre colonnes (la première exécution chargeait les modèles locaux ; la cause exacte n'est pas mesurée).
- **Version abandonnée** : +79 s sur l'analyse principale, cause non isolée (le classement y prenait un créneau Mistral ; il y a aussi eu plus de personas ratées). C'est pour cela que le classement est maintenant lancé après.
- **Version actuelle** : l'analyse principale n'est pas plus lente que sans classement (446 s contre 461 s, écart dans le bruit). Les sujets et douleurs arrivent environ 1 minute plus tard.
- **Ce que coûte le classement** : 1 demande, 6 175 jetons envoyés, ≈ 5 000 reçus. Les demandes ratées (« finish_reason=error », surtout des personas) existent aussi sans le classement : défaut préexistant.
- **Coût en euros** : non calculé, le tarif de votre offre n'est pas connu ici.
- **Couverture (version actuelle)** : 150 éligibles, 150 classés, 140 rattachés à au moins un objet, 12 objets, 0 rejeté.
- **Cross Analyse** : non mesurée. Elle attend le classement 60 s au plus par source.

## 18. Tests (6/12/2026)
- Backend complet : **1 362 réussis, 36 échecs — exactement les 36 d'avant ces travaux, aucun nouveau.** Les 36 : `tests/prospect/test_api.py` (27, module Prospect), `test_preproduction_security_contract.py` (4, fichiers `validation/supabase_preproduction/*` absents), `test_context_builder_orchestrator_boucle.py` (3), `security/test_security.py` (1), `test_llm_client.py` OpenAI (1). Aucun ne touche au Psychologue.
- `tests/test_ontology.py` : 23 réussis (dont : « dite » exige la première personne ; l'analyse rend la main avant le classement ; fusion réservée au propriétaire ; route « en cours » → « interrompu » après redémarrage ; autre utilisateur → 404).
- `tests/test_references_psychologue.py` : 3 réussis (catalogue complet ; v2 garde les 15 références ; v1 reste par défaut).
- Frontend : 327 tests ; 3 échecs par dépassement de temps quand la machine était surchargée, réussis une fois relancés seuls (62/62).

## 19. Ce qui n'est PAS encore vérifié
- **Le parcours différé avec le vrai modèle** (classement lancé après l'analyse → enregistrement → fusion → écran qui se met à jour) : testé seulement avec des réponses simulées. La vraie exécution n'est pas passée par le serveur web (`app.py`), seulement par le moteur.
- **L'écran** avec une vraie analyse : non regardé. Le paquet de l'écran (`static/gabriel-v2`) n'a pas été reconstruit, car il est partagé avec l'autre session.
- La précision jugée par un humain (grille à remplir) ; un corpus de plus de 150 commentaires ; l'effet sur la Cross Analyse ; la comparaison identité v1/v2 (script prêt, ≈ 15 min).
- Les bibliographies du catalogue (§15) : écrites de mémoire, jamais vérifiées. La phase 8 n'a livré que la **structure**.
- `GABRIEL_PROMPT_IDENTITE=v2` ne change que les prompts des analyses ; le registre de compétences (`agents/catalog.py`) continue d'exposer la v1.
