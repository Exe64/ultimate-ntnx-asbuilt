---
plan:
  id: '28'
  name: 28-chapitre-files-et-defauts.md
  link: https://github.com/Exe64/ultimate-ntnx-asbuilt/blob/main/doc/roadmap/28-chapitre-files-et-defauts.md
status: active
date: 2026-12-18
description: >
  Chapitre « Nutanix Files » dédié (avant NDB) ; Files et NDB décochés par défaut, Configuration Nutanix
  et Sécurité et accès entièrement cochés.
priority: medium
complexity: S
intent: null
scope:
  modules:
    - engine/asbuilt/
    - web/
    - tests/
issue:
  id: 28
  url: https://github.com/Exe64/ultimate-ntnx-asbuilt/issues/28
---

# [🗂️] Plan #28 - Chapitre Nutanix Files et sections cochées par défaut

## Objectif

Dans la liste des sections, NDB a son chapitre mais Files est noyé dans « Prism Central ». Donner à Files
son chapitre, et revoir ce qui est coché par défaut.

## Périmètre

### Inclus
- Chapitre `files` (« Nutanix Files »), niveau document, placé juste avant `ndb` : `pc.files`, `pc.filesnet`,
  `pc.filesshares`, `pc.filessnapshots`, `pc.filesreplication`, `pc.filesquotas`. Identifiants inchangés
  (listes enregistrées et comparaison de collectes continuent de les reconnaître).
- Files (6) et NDB (8) : `defaultEnabled: false`.
- Configuration Nutanix (`cfg.vmnetworks`, `cfg.diskcapacity`, `cfg.snmp`, `cfg.snmptraps`,
  `cfg.remotesupport`, `cfg.unprotected`) et Sécurité et accès (`sec.authz`, `sec.stig`, `sec.stigfailed`) :
  cochées par défaut.
- Modèle, comparaison (libellé de chapitre), sommaire, interface et tests suivent le nouveau chapitre.

### Hors scope
- Listes de sections déjà enregistrées : leurs choix sont gardés (décision du 2026-12-18), les nouvelles
  valeurs par défaut ne valent que pour une nouvelle liste.

## Étapes

- [x] Étape 1 — Chapitre `files` et valeurs par défaut dans le catalogue ; modèle, comparaison, sommaire et interface (S · standard → Sonnet)
- [x] Étape 2 — Tests : ordre des chapitres, sections Files sous leur chapitre, valeurs par défaut (S · standard → Sonnet)
- [x] 🧪 Tests — Rédiger et exécuter la procédure de test
- [ ] ✅ Validation — Vérifier dans l'application la liste des sections, puis clôturer

## Tests

### Procédure de test

1. `npx bun test` : ordre des chapitres (`intro, pc, sec, files, ndb, env, host, cfg, annex`), six sections
   Files sous `files` et absentes du document par défaut, NDB absent par défaut et complet toutes sections
   cochées, test « sections cochées par défaut, chapitre par chapitre » (Files et NDB 100 % décochées, cfg et
   sec 0 %), page du site (nombre de sections facultatives = catalogue).
2. Vérificateur indépendant : traitements propres à un chapitre (modèle, comparaison, sommaire, export,
   interface), liste enregistrée à l'ancienne (Files dans `pc`) relue sans perte de choix, page du site.
3. Validation opérateur : dans l'application, la liste des sections montre « Nutanix Files » avant NDB, tout
   décoché ; « Configuration Nutanix » et « Sécurité et accès » tout cochés (liste neuve).

### Résultats joués et vérifiés

| Date | Test | Attendu | Observé | Verdict |
|------|------|---------|---------|---------|
| 2026-12-18 | `npx bun test` | Tout vert, point 1 | 62 pass, 0 fail, 858 expect() | PASS |
| 2026-12-18 | Vérificateur indépendant | 5 exigences tenues | 5/5 PASS ; liste enregistrée : choix gardés, chapitres non entrelacés ; site : 26/6, 6/0, 6/6, 8/8, 5/0, 9/0, 28/0, 2/0 | PASS |
| 2026-12-18 | Release v0.6.0, CI 50333806762 | test, release, desktop-windows verts ; exécutables attachés | Conformes (11 fichiers) | PASS |
| — | Application, liste neuve | Point 3 | À jouer | ⏳ |

## Journal de session

### 2026-12-18
- ✅ Cadrage : nouveau plan, Files avant NDB, listes enregistrées inchangées ; issue #28 et plan créés.
- ✅ Étapes 1-2 : chapitre `files` avant NDB, défauts revus, compare/site/README suivent ; 62 tests verts, vérificateur PASS. Reste la vérification dans l'application.
- ✅ Commit e4ef42e, release v0.6.0 publiée.
