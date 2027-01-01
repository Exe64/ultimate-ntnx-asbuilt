---
plan:
  id: '31'
  name: 31-sections-nouvelles-decochees.md
  link: https://github.com/Exe64/ultimate-ntnx-asbuilt/blob/main/doc/roadmap/done/31-sections-nouvelles-decochees.md
status: done
date: 2027-01-01
description: >
  Une collecte relue (import ou reprise après mise à jour) ne décoche plus les sections ajoutées
  depuis son enregistrement : une case qu'elle ne connaissait pas garde son réglage par défaut.
priority: medium
complexity: S
intent: null
scope:
  modules:
    - web/exportFile.js
    - web/app.js
    - tests/
issue:
  id: 31
  url: https://github.com/Exe64/ultimate-ntnx-asbuilt/issues/31
---

# [🩹] Plan #31 - Sections nouvelles décochées à la relecture d'une collecte

## Objectif

Quand on recharge une collecte enregistrée avec une version plus ancienne, les sections ajoutées depuis
reviennent décochées, même celles qui sont cochées par défaut : le document généré les omet sans rien
signaler. Ce plan fait suivre à une section nouvelle son réglage par défaut, comme le veut déjà la règle 1
de `engine/asbuilt/template.js`.

## Cause

La collecte n'enregistre que la liste des cases cochées (`readInputs`, `web/app.js`). À la relecture,
`writeInputs` décoche toute case absente de cette liste : rien ne distingue une section que l'utilisateur a
décochée d'une section qui n'existait pas encore.

Deux chemins passent par `writeInputs` avec une liste venue d'une autre version :

| Chemin | Qui a écrit la liste | Qui la relit |
|--------|----------------------|--------------|
| Import d'un fichier de collecte | La version qui a exporté | La version courante |
| Reprise après une mise à jour (plan #15) | L'ancienne version, juste avant le redémarrage | La nouvelle version |

Le redessin de l'étape 3 dans la même session (nouvel essai d'un Prism Element) relit une liste de la
version courante : il n'est pas touché.

Sections ajoutées par version, relevées sur les tags (toutes les versions publiées écrivent `appVersion`
dans le fichier) :

| Version | Sections ajoutées |
|---------|-------------------|
| v0.4.0 | 22 (dont `cfg.bonds`, retirée en v0.6.1) |
| v0.4.6 | 13 |
| v0.7.0 | 3 (`pc.flowrules`, `pc.syslog`, `pc.vpcsubnets`) |

## Périmètre

### Inclus
- La collecte enregistrée porte la liste des cases qu'elle connaissait. Le format reste lisible par les
  versions précédentes (champ en plus, version de format inchangée).
- La décision « cochée, décochée ou réglage par défaut » devient une fonction testable, utilisée par
  l'import et par la reprise.
- Collectes déjà enregistrées (jusqu'à la v0.7.0) : reconnues par leur `appVersion` et une table figée des
  sections ajoutées en v0.4.0, v0.4.6 et v0.7.0.
- La même règle vaut pour l'option « Retirer les sections et les lignes non collectées », qui passe par le
  même code.
- Release corrective 0.7.1.

### Hors scope
- Signaler à l'écran les sections ajoutées depuis la version de la collecte.
- Réécrire les fichiers de collecte existants.
- Le rapport d'écarts : il ne lit pas la liste des cases.

## Étapes

- [x] Étape 1 — Règle de relecture (`web/exportFile.js`, `web/app.js`), table figée et tests qui échouent avant la correction (S · standard → Sonnet)
- [x] Étape 2 — Release 0.7.1, sur accord explicite (XS · standard → Sonnet)
- [x] 🧪 Tests — Rédiger et exécuter la procédure de test
- [x] ✅ Validation — Vérifier les résultats des tests et clôturer

## Décisions techniques

| Décision | Choix retenu | Justification |
|----------|-------------|---------------|
| Collectes déjà enregistrées | Table figée par version, comparée à `appVersion` | Décision du 2027-01-01. La correction vaut pour tous les fichiers existants ; la table n'aura jamais à être complétée, les collectes futures portant leur propre liste |
| Contenu de la table | Toutes les cases du formulaire jusqu'à la v0.7.0, par version d'apparition (et non les seuls ajouts) | Constat du vérificateur : avec les seuls ajouts, une section ajoutée après la v0.7.0 serait réputée connue d'une collecte ancienne et reviendrait décochée. Une case absente de la table est donc inconnue de toute collecte sans liste |
| Collecte sans `appVersion` lisible | Comportement actuel conservé | Aucune supposition. Le cas ne concerne que des fichiers retouchés à la main. Lisible = commence par `x.y.z` |
| Fichier retouché à la main dont `known` contredit `checked` | Non traité | `readInputs` écrit toujours `checked` comme une partie de `known` ; la liste des cases connues l'emporte |
| Message à l'écran | Aucun | Décision du 2027-01-01. Les sections nouvelles sont cochées comme pour une collecte neuve |
| Livraison | Release 0.7.1 dédiée | Décision du 2027-01-01. Elle joue aussi le contrôle réel du plan #30 (fichier `.patch`) |
| Emplacement du code | `readInputs` et `writeInputs` passent de `web/app.js` à `web/exportFile.js` | Fonctions sans dépendance à la page : les tests exercent le vrai code avec un formulaire simulé, au lieu d'une copie de la règle |
| Forme enregistrée | `inputs.known` : toutes les cases du formulaire, cochées ou non | Champ en plus, version de format inchangée : une version précédente l'ignore. La liste l'emporte sur la version du fichier |
| Table figée | `KNOWN_SINCE` dans `web/exportFile.js` : 58 cases d'origine (dont l'option `hideEmpty`) et 37 sections ajoutées sur trois versions ; `cfg.bonds` omise | Vérifiée contre le catalogue des tags. Une section décochée par défaut y figure aussi : son réglage par défaut peut changer plus tard |
| Comparaison des versions | `localeCompare` numérique | Suffit pour les versions publiées `x.y.z` ; une version illisible (`dev`, absente) ne fait rien deviner |
| Preuve sur la mise à jour réelle | Par la relecture d'une collecte plus ancienne | La 0.7.1 n'ajoute aucune section : le défaut ne s'observe pas sur le passage 0.7.0 → 0.7.1 lui-même |

## Tests

### Prérequis pour les tests

```bash
cd /srv/dev/ultimate-ntnx-asbuilt
npx bun --version
```

### Procédure de test

```bash
# T1 — la suite complète reste verte (65 tests avant le changement)
npx bun test
# T2 — les tests nouveaux échouent quand la règle est neutralisée (`knewBox` rendu toujours vrai, puis rétabli)
npx bun test tests/inputs.test.js
# T7 — la page se construit toujours
npx bun build web/index.html --target=browser --minify --outdir=<dossier temporaire>
# T8 — la table contre le catalogue de huit tags (v0.2.2 à v0.7.0), et T5
#      (script et catalogues extraits : /tmp/claude-1000/s/470633875751/scratchpad/t31.js, non versionnés)
```

Tests ajoutés : `tests/inputs.test.js` (3 tests : T3, T4, table avec une section ajoutée après la v0.7.0 et versions illisibles).

- T9 — collecte sans liste (v0.6.0, v0.7.0) relue par un formulaire qui porte une section absente de la
  table : la section garde son réglage par défaut.

- T3 — collecte de type v0.6.0 (`appVersion: 0.6.0`, liste sans `pc.syslog` ni `pc.vpcsubnets`) relue :
  les deux sections sont cochées, `pc.flowrules` reste décochée (décochée par défaut), une section
  décochée par l'utilisateur et connue en v0.6.0 reste décochée.
- T4 — collecte enregistrée par la version corrigée puis relue : l'état de chaque case est rendu tel
  quel ; une case retirée de la liste des cases connues prend son réglage par défaut.
- T5 — une version précédente relit une collecte de la version corrigée sans erreur (champ ignoré).
- T6 — après la release 0.7.1 : CI verte, fichiers attachés, et contrôle T5 du plan #30.

**Résultats attendus :**

| Test | Attendu |
|------|---------|
| T1 | 0 échec |
| T2 | Au moins un échec sur le code d'avant |
| T3 | `pc.syslog` et `pc.vpcsubnets` cochées ; `pc.flowrules` décochée ; le choix de l'utilisateur conservé |
| T4 | Aller-retour fidèle ; case inconnue = réglage par défaut |
| T5 | Import accepté, cases cochées selon la liste |
| T6 | Release 0.7.1 publiée et « Latest » ; voir T5 du plan #30 |
| T7 | Build sans erreur |
| T8 | Pour chaque tag, les cases laissées à leur défaut sont exactement les sections absentes du catalogue de ce tag |
| T9 | La section absente de la table reste à son défaut ; les cases connues absentes de la liste sont décochées |

### Résultats joués et vérifiés

| Date | Test | Attendu | Observé | Verdict |
|------|------|---------|---------|---------|
| 2027-01-01 | T1 (exécuteur) | 0 échec | 68 pass, 0 fail, 955 expect() (65 tests avant, 3 ajoutés) | ✅ PASS |
| 2027-01-01 | T2 (exécuteur), règle neutralisée puis rétablie | Au moins un échec | 0 pass, 3 fail sur `tests/inputs.test.js` | ✅ PASS |
| 2027-01-01 | T3 (exécuteur), `tests/inputs.test.js` | Voir T3 | `pc.syslog` et `pc.vpcsubnets` cochées, `pc.flowrules` décochée, choix de l'utilisateur conservés ; même liste en `0.7.0` : `pc.syslog` décochée | ✅ PASS |
| 2027-01-01 | T4 (exécuteur), `tests/inputs.test.js` | Voir T4 | Aller-retour identique ; cases retirées de `known` à leur défaut | ✅ PASS |
| 2027-01-01 | T5 (exécuteur), `parseExport` de la v0.7.0 sur un fichier du code corrigé | Import accepté | Accepté, 93 cases cochées sur 94 rendues, `known` ignoré | ✅ PASS |
| 2027-01-01 | T7 (exécuteur) | Build sans erreur | `index.html` et son script produits | ✅ PASS |
| 2027-01-01 | T8 (exécuteur) | Voir T8 | v0.2.2 et v0.3.3 : 37 ; v0.4.0 et v0.4.5 : 16 ; v0.4.6, v0.6.0 et v0.6.1 : 3 ; v0.7.0 : 0, identiques à l'attendu | ✅ PASS |
| 2027-01-01 | Vérificateur indépendant, itération 1 : suite rejouée, table contre 17 tags, six mutations, versions et fichiers malformés, build | Aucun défaut | Contrôles rejoués conformes (68 pass ; table exacte sur 17 tags ; 6 mutations détectées). 1 défaut bloquant : une section ajoutée après la v0.7.0 reviendrait décochée pour toute collecte sans liste. 2 remarques mineures : versions mal formées (`''`, `0.6`) prises pour anciennes ; `known` contredisant `checked` dans un fichier retouché | ❌ FAIL → corrigé |
| 2027-01-01 | Itération 2 (exécuteur) : table complète jusqu'à la v0.7.0, version lisible exigée, T9 ajouté ; T1, T8, T5, T7 rejoués | 0 échec | 68 pass, 0 fail, 964 expect() ; T8 identique sur 8 tags ; T5 accepté ; build sans erreur ; T9 échoue avec la règle d'avant (2 pass, 1 fail), puis passe | ✅ PASS |
| 2027-01-01 | Vérificateur indépendant, itération 2 : suite, table (95 cases, réparties 58 / 21 / 13 / 3) contre 17 tags, fichier ancien de chaque tag avec une section future, versions et fichiers malformés, 10 mutations, build | Aucun défaut de comportement | Conforme : 68 pass ; table égale au formulaire de la v0.7.0 ; 0 écart sur 17 tags ; section future laissée à son défaut. 1 faiblesse de test : 3 erreurs de table (ligne perdue, deux fautes de frappe) non détectées. 2 remarques sans effet sur une version publiée (build entre deux tags ; `known` contredisant `checked`) | ✅ PASS |
| 2027-01-01 | Durcissement du test (exécuteur) : le nombre de cases inconnues est comparé aux 95 cases de la table | Les 3 erreurs de table détectées | Chacune : 2 pass, 1 fail ; table rétablie : 68 pass, 0 fail, 965 expect() | ✅ PASS |
| — | Page réelle dans un navigateur | Import d'une collecte ancienne à l'écran | Non joué : aucun navigateur piloté dans cette session | ⏳ |
| 2027-01-01 | T6 (exécuteur), release v0.7.1 (`ce74ffb`), run 53159510837 | Release publiée et « Latest » | `test`, `release`, `desktop-windows` success ; 11 fichiers attachés ; v0.7.1 « Latest » ; T5 du plan #30 PASS | ✅ PASS |

## Journal de session

### Session 2027-01-01
- ✅ Fait : cause lue dans `web/app.js` (`readInputs`, `writeInputs`), sections ajoutées par version
  relevées sur les tags ; cadrage, issue #31 et plan créés.
- ✅ Fait : étape 1. Règle dans `web/exportFile.js`, `web/app.js` branché, `tests/inputs.test.js`.
- ✅ Fait : vérificateur indépendant, itération 1 FAIL sur un défaut réel (section ajoutée après la v0.7.0) ;
  table complétée, test T9 ajouté.
- ✅ Fait : itération 2 du vérificateur PASS ; test de la table durci sur sa remarque.
- ✅ Fait : commits `2992bee` (correctif) et `1eddd11` (plan) poussés sur `main`.
- ✅ Fait : étape 2. Commit `ce74ffb`, tag `v0.7.1` poussé, release publiée par la CI, T6 PASS.
- ⚠️ Non joué : la page réelle dans un navigateur et le redémarrage réel d'une mise à jour.
- ✅ Validé le 2027-01-01 sur les tests et la release v0.7.1, sans contrôle à l'écran ni mise à jour réelle
  (voir ci-dessus) ; plan clos, issue #31 fermée.
