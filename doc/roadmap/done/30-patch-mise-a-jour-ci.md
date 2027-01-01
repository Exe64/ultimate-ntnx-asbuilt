---
plan:
  id: '30'
  name: 30-patch-mise-a-jour-ci.md
  link: https://github.com/Exe64/ultimate-ntnx-asbuilt/blob/main/doc/roadmap/done/30-patch-mise-a-jour-ci.md
status: done
date: 2026-12-31
description: >
  CI : une release n'est marquée « latest » qu'une fois ses fichiers Windows attachés, pour que le
  différentiel de mise à jour (.patch) soit produit à chaque release.
priority: medium
complexity: XS
intent: null
scope:
  modules:
    - .github/workflows/ci.yml
issue:
  id: 30
  url: https://github.com/Exe64/ultimate-ntnx-asbuilt/issues/30
---

# [🩹] Plan #30 - Différentiel de mise à jour produit à chaque release

## Objectif

Le fichier différentiel (`.patch`) qui allège la mise à jour de l'application Windows manque sur presque
toutes les releases : seule la v0.6.0 en porte un. L'application se met à jour quand même, par l'archive
complète (environ 48 Mo). Ce plan corrige la CI pour que le différentiel soit produit à chaque release.

## Cause

Sur un tag, deux jobs partent en parallèle. `release` crée la release, qui devient aussitôt « latest ».
`desktop-windows` cherche la version précédente sous `releases/latest/download` (`release.baseUrl` de
`electrobun.config.ts`). Si la release est publiée avant cette recherche, « latest » désigne la nouvelle
release, qui n'a pas encore son `update.json` : le build écrit
`no previous release found; skipping delta patch`.

| Release | Release publiée | Recherche de la version précédente | Patch |
|---------|-----------------|------------------------------------|-------|
| v0.5.0 | 20:26:20 | 20:26:25 | non |
| v0.5.1 | 15:07:40 | 15:07:55 | non |
| v0.6.0 | 16:06:19,8 | avant 16:06:19,6 | oui |
| v0.6.1 | 10:31:46 | 10:31:52 | non |
| v0.7.0 | 10:36:53 | 10:37:03 | non |

Le mécanisme est déduit des horaires des journaux de CI et de l'adresse configurée ; le code de l'outil de
build d'Electrobun (téléchargé pendant la CI) n'a pas été lu. Le plan #13 notait déjà, hors plan, l'absence
de patch pour les v0.3.1 et v0.3.2.

## Périmètre

### Inclus
- `.github/workflows/ci.yml`, job `release` : la release est créée sans être marquée « latest ».
- `.github/workflows/ci.yml`, job `desktop-windows`, étape « Attach to release » : la release est marquée
  « latest » en dernier, une fois tous ses fichiers attachés, et seulement si son tag est la version la plus
  haute publiée.
- Effet attendu en plus : les liens de téléchargement Windows du site (`releases/latest/download/…`) ne
  pointent plus, pendant environ trois minutes, vers une release qui n'a pas encore ces fichiers.

### Hors scope
- Rattraper les patchs des v0.6.1 et v0.7.0 : un rebuild comparerait la release à elle-même.
- Publier une release pour la seule vérification (décision du 2026-12-31).

## Étapes

- [x] Étape 1 — `ci.yml` : release créée sans « latest », marquée par le job Windows une fois complète si elle est la plus récente (XS · standard → Sonnet)
- [x] 🧪 Tests — Rédiger et exécuter la procédure de test
- [x] ✅ Validation — Vérifier les résultats des tests et clôturer

## Décisions techniques

| Décision | Choix retenu | Justification |
|----------|-------------|---------------|
| Moment où la release devient « latest » | À la fin du job Windows, après l'envoi de `update.json` | Tant que les fichiers de mise à jour manquent, « latest » doit rester la version précédente : le build y trouve de quoi faire le différentiel, et les applications installées un manifeste complet |
| Rebuild manuel (`workflow_dispatch` avec `release_tag`) | Marquée « latest » seulement si son tag est la version la plus haute publiée | Décision du 2026-12-31. Un rebuild après un job en échec marque bien la nouvelle release ; reconstruire une ancienne release ne détrône pas la dernière |
| Échec du job Windows | La release reste publiée sans être « latest » jusqu'à la relance du job | Contrepartie acceptée : téléchargements et mises à jour restent sur la version précédente, complète |
| Constat de « latest » avant marquage | Une ligne du journal du job Windows dit quelle release est « latest » juste avant le marquage | Un rapport ouvert chez GitHub CLI (cli/cli#10695) décrit des dépôts où `--latest=false` est ignoré quand aucune release n'a jamais été marquée explicitement. La vérification contradictoire l'écarte pour ce dépôt (documentation de l'API et trois dépôts publics dans la même configuration), sans preuve directe ici : la ligne tranchera à la prochaine release. Par précaution, la v0.7.0 a été marquée explicitement le 2026-12-31 (`gh release edit v0.7.0 --latest`), ce qui sort le dépôt du cas décrit par ce rapport |
| Sauts de ligne Windows | `tr -d '\r'` avant le tri des tags | Si `gh` rendait des fins de ligne CRLF sur le runner Windows, la comparaison ne serait jamais vraie et aucune release ne serait marquée |
| Validation | À la prochaine release | Décision du 2026-12-31. L'effet ne s'observe que sur une vraie release ; pas de release sans changement fonctionnel |

## Tests

### Prérequis pour les tests

```bash
cd /srv/dev/ultimate-ntnx-asbuilt
gh auth status          # lecture des releases du dépôt
python3 -c "import yaml" # lecture du workflow
```

### Procédure de test

Contrôles statiques, jouables sans release (T1 à T4) :

```bash
# T1 — le workflow se lit et garde ses trois jobs
python3 -c "import yaml; print(list(yaml.safe_load(open('.github/workflows/ci.yml'))['jobs']))"
# T2 — les options utilisées existent dans gh
gh release create --help | grep -- "--latest"
gh release edit --help | grep -- "--latest"
gh release list --help | grep -- "exclude\|--json"
# T3 — la version la plus haute publiée, et la décision pour deux tags
for TAG in v0.7.0 v0.6.1; do
  newest=$(gh release list --exclude-drafts --exclude-pre-releases --json tagName -q '.[].tagName' | sort -V | tail -1)
  if [ "$TAG" = "$newest" ]; then echo "$TAG: latest"; else echo "$TAG: inchangée"; fi
done
printf 'v0.9.0\nv0.10.0\nv0.7.0\n' | sort -V | tail -1
# T6 — les lignes ajoutées à « Attach to release », rejouées sous `bash -eo pipefail` avec un faux `gh`
#      (script et faux `gh` : /tmp/claude-1000/s/470633875751/scratchpad/plan30b/, non versionnés)
# T4 — après le push sur main : la CI (job test) est verte, aucun job de release ne part
gh run list --branch main --limit 1
```

Contrôle réel, à la prochaine release `vX.Y.Z` (T5) :

```bash
TAG=vX.Y.Z   # le tag de la release
gh release view "$TAG" --json assets -q '[.assets[].name | select(endswith(".patch"))]'
gh run view "$(gh run list --branch "$TAG" --limit 1 --json databaseId -q '.[0].databaseId')" --log | grep -i "Generating Patch\|no previous release"
gh release list --limit 3
# la ligne « latest so far » du job Windows doit nommer la release précédente
gh run view "$(gh run list --branch "$TAG" --limit 1 --json databaseId -q '.[0].databaseId')" --log | grep "latest so far"
```

**Résultats attendus :**

| Test | Attendu |
|------|---------|
| T1 | `['test', 'release', 'desktop-windows']` |
| T2 | `--latest` présent pour `create` et `edit` ; `--exclude-drafts`, `--exclude-pre-releases` et `--json` pour `list` |
| T3 | `v0.7.0: latest`, `v0.6.1: inchangée`, puis `v0.10.0` (tri par version, pas alphabétique) |
| T4 | Dernier run de `main` : `completed success` |
| T5 | Un fichier `.patch` dans la release ; le journal contient « Generating Patch file » et pas « no previous release found » ; la ligne « latest so far » nomme la release précédente ; la nouvelle release est marquée `Latest` une fois le job Windows terminé |
| T6 | Tag le plus haut : `gh release edit <tag> --latest` appelé une fois ; tag plus ancien : pas d'appel et message « not marked latest » ; liste en CRLF : même résultat qu'en LF ; liste vide : pas d'appel, pas d'arrêt ; `gh release list` en échec : l'étape échoue |

### Résultats joués et vérifiés

| Date | Test | Attendu | Observé | Verdict |
|------|------|---------|---------|---------|
| 2026-12-31 | T1 (exécuteur) | Trois jobs | `['test', 'release', 'desktop-windows']` | ✅ PASS |
| 2026-12-31 | T2 (exécuteur), gh 2.108.0 | Options présentes | `--latest[=true\|false]` pour `create` et `edit` ; `--exclude-drafts`, `--exclude-pre-releases`, `--json` pour `list` | ✅ PASS |
| 2026-12-31 | T3 (exécuteur), sur la liste réelle des releases | `v0.7.0: latest`, `v0.6.1: inchangée`, `v0.10.0` | Identique | ✅ PASS |
| 2026-12-31 | Vérificateur indépendant : T1 à T3 rejoués, syntaxe bash des deux scripts modifiés, lignes ajoutées sous `bash -eo pipefail` avec un faux `gh` | T1 à T3 ; un seul appel à `edit --latest` pour le tag le plus haut, aucun sinon, pas d'arrêt | T1 à T3 PASS ; `bash -n` 0 ; tag le plus haut : un appel ; tag ancien, liste vide, tag absent : aucun appel, code 0. T4 et T5 non jouables | ✅ PASS |
| 2026-12-31 | Relecture contradictoire du changement, puis vérification des constats | Aucun défaut | 2 constats. Réfuté : `--latest=false` ignoré faute de marque explicite sur la v0.7.0 (documentation et trois dépôts publics disent l'inverse ; non prouvé sur ce dépôt). Confirmé (mineur) : une release non marquée ne laissait aucune trace dans le journal | ❌ → corrigé |
| 2026-12-31 | T6 (exécuteur), après ajout du message, de la ligne « latest so far » et de `tr -d '\r'` | Voir T6 | Tag le plus haut : 1 appel, LF comme CRLF ; tag ancien : 0 appel et message ; liste vide : 0 appel, code 0 ; `gh release list` en échec : code 1 | ✅ PASS |
| 2026-12-31 | T4 (exécuteur), après le push de `9ff2c57` et `9a69e2d` | Run de `main` vert | Run 53008215439 : `test` success, `release` et `desktop-windows` skipped | ✅ PASS |
| 2027-01-01 | T5 (exécuteur), release v0.7.1, run 53159510837 | Voir T5 | `stable-win-x64-283utixr4ln5d.patch` attaché (19 330 octets, 11 fichiers en tout) ; `283utixr4ln5d` est l'empreinte du build de la v0.7.0 ; journal : « Generating Patch file », aucun « no previous release found », `latest so far: v0.7.0, newest published: v0.7.1` ; v0.7.1 marquée « Latest » après le job Windows | ✅ PASS |

## Journal de session

### Session 2026-12-31
- ✅ Fait : cause établie sur les journaux de CI de cinq releases ; cadrage, issue #30 et plan créés.
- ✅ Fait : étape 1 (`ci.yml`, deux endroits). Contrôles statiques, vérificateur indépendant PASS, relecture
  contradictoire : un constat mineur corrigé, un risque écarté mais non prouvé sur ce dépôt (voir décisions).
- ✅ Fait : commits `9ff2c57` (ci) et `9a69e2d` (plan) poussés sur `main`, T4 PASS. v0.7.0 marquée « latest »
  explicitement (elle l'était déjà de fait).
- 📋 Prochain : T5 à la prochaine release, puis ✅ Validation. Le plan reste ouvert d'ici là.

### Session 2027-01-01
- ✅ Fait : T5 joué sur la release v0.7.1 (plan #31) : différentiel produit et attaché, « latest » posé par le
  job Windows. Toute la procédure est PASS.
- ✅ Validé le 2027-01-01 sur la release v0.7.1 ; plan clos, issue #30 fermée.
