---
plan:
  id: '27'
  name: 27-inventaire-licences.md
  link: https://github.com/Exe64/ultimate-ntnx-asbuilt/blob/main/doc/roadmap/done/27-inventaire-licences.md
status: done
date: 2026-12-18
description: >
  Licences appliquées absentes de l'as-built : collecter « List applied license inventory »
  (licensing /config/licenses) et l'afficher au Prism Central et par cluster.
priority: high
complexity: S
intent: null
scope:
  modules:
    - server/prism/
    - engine/asbuilt/
    - tests/
issue:
  id: 27
  url: https://github.com/Exe64/ultimate-ntnx-asbuilt/issues/27
---

# [🪪] Plan #27 - Inventaire des licences appliquées

## Objectif

Les licences ne remontent pas dans le document. La collecte ne lit que `license-keys` (vide quand les
licences viennent du portail : la section « Licences » du PC disparaît), `entitlements` et `compliances`.
L'inventaire des licences appliquées vient de « List applied license inventory »
(`GET /licensing/{v}/config/licenses`, `listLicenses`), jamais appelé.

## Périmètre

### Inclus
- Collecte `v4_license_inventory` (licensing `/config/licenses`, v4.0 ; 200 de v4.0 à v4.4 sur pc.7.6.0.10).
  Champs de la spec v4.0 : `name`, `type`, `category`, `subCategory`, `expiryDate`, `meter`, `scope`,
  `quantity`, `consumptionDetails[{clusterExtId, quantityUsed}]`. `salesforceLicenseId` non gardé.
- Section « Licences » du PC : l'inventaire d'abord (licence, catégorie, métrique, quantité, échéance,
  clusters consommateurs), les license keys en complément.
- « Licences du cluster » : ligne « Licences appliquées » depuis `consumptionDetails` du cluster.
- Faux Prism et tests.

### Hors scope
- Allowances et features (`/config/allowances`, `/config/features`).

## Étapes

- [x] Étape 1 — Collecte et projection de `v4_license_inventory` (XS · standard → Sonnet)
- [x] Étape 2 — Sections « Licences » (PC) et « Licences du cluster », libellés fr/en (S · standard → Sonnet)
- [x] Étape 3 — Faux Prism (forme de la spec) et tests des deux sections (S · standard → Sonnet)
- [x] 🧪 Tests — Rédiger et exécuter la procédure de test
- [x] ✅ Validation — Générer un as-built sur un vrai PC et vérifier les deux sections, puis clôturer

## Tests

### Procédure de test

1. `npx bun test` : le faux Prism sert `/config/licenses` (forme de la spec v4.0 : une licence NCI Pro de
   64 cœurs dont 32 consommés par `c-1`, une licence NCM Starter sans consommateur, un `salesforceLicenseId`).
   - Attendu : `pc.licensing` = `['NCI Pro', 'PRO', '64 cœurs', 'Gondor (32 cœurs)', '2030-01-01']` et
     `['NCM STARTER', 'STARTER', '16 cœurs', null, null]` ; `cfg.licensing` « Licences appliquées » =
     `NCI Pro : 32 cœurs` ; aucune erreur de collecte sur `license_inventory` ; `LIC-SF-1` absent du bundle.
2. Relecture par un vérificateur indépendant (agent séparé, sans accès en écriture) : diff contre la spec,
   rattachement au cluster, cas vides, raison « non collecté », export .docx.
3. Validation sur le terrain : générer un as-built sur un PC réel ; la section « Licences » du PC et la ligne
   « Licences appliquées » de chaque cluster doivent lister les licences visibles dans Prism Central › Licensing.

### Résultats joués et vérifiés

| Date | Test | Attendu | Observé | Verdict |
|------|------|---------|---------|---------|
| 2026-12-18 | `npx bun test` | 61/61, assertions du point 1 | 61 pass, 0 fail, 848 expect() | PASS |
| 2026-12-18 | Vérificateur indépendant (5 attendus) | Champs conformes à la spec, clé au niveau PC, section non vide sans clés, pas de fuite entre clusters, tests verts | 5/5 PASS. Remarques non bloquantes : métrique `VI` affichée brute ; quantités décimales non arrondies (corrigé : 2 décimales, tests relancés 61/61) | PASS |
| 2026-12-18 | Release v0.5.1, CI 50322702395 | test, release, desktop-windows verts ; exécutables attachés | Conformes (dont .msi, .exe, Setup.zip) | PASS |
| 2026-12-18 | PC réel, as-built v0.5.1 | Licences affichées au PC et par cluster | Validé par l'opérateur | PASS |

## Journal de session

### 2026-12-18
- ✅ Diagnostic : `/config/licenses` jamais appelé ; issue #27 et plan créés.
- ✅ Étapes 1 à 3 : collecte (`pick` sans `salesforceLicenseId`), section PC (inventaire puis clés), ligne
  « Licences appliquées » par cluster, faux Prism et tests. Vérificateur : PASS. Reste la validation sur PC réel.
- ✅ Commit 7188f4f, release v0.5.1 publiée.
- ✅ Validé sur PC réel (v0.5.1) ; plan clos, issue #27 fermée.
