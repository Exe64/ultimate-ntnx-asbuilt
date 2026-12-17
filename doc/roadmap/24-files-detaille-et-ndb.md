---
plan:
  id: '24'
  name: 24-files-detaille-et-ndb.md
  link: https://github.com/Exe64/ultimate-ntnx-asbuilt/blob/main/doc/roadmap/24-files-detaille-et-ndb.md
status: active
date: 2026-12-17
description: >
  Nutanix Files détaillé (serveurs, partages, protection, quotas) depuis le PC v4, et configuration
  NDB (plateforme, profils, SLA, time machines, bases) depuis son API, par une étape facultative.
priority: medium
complexity: L
intent: null
scope:
  modules:
    - server/prism/collect.js
    - server/prism/projection.js
    - server/
    - engine/asbuilt/sections.js
    - web/
    - tests/
issue:
  id: 24
  url: https://github.com/Exe64/ultimate-ntnx-asbuilt/issues/24
---

# [🗄️] Plan #24 - Nutanix Files détaillé et NDB dans l'as-built

## Objectif

Le document ne dit aujourd'hui de Nutanix Files que le nom, la version et le cluster des serveurs de
fichiers, et rien de Nutanix Database Service (NDB). Ce plan donne la configuration de Files, lue sur
le Prism Central, et celle de NDB, lue sur l'appliance NDB que l'utilisateur renseigne s'il en a une.

## Périmètre

### Inclus
- Files, depuis le PC v4 (namespace `files`) et avec les identifiants du PC :
  - serveur de fichiers : version, nœuds, vCPU et mémoire, réseaux client et stockage, DNS, domaine AD, protocoles ;
  - partages et exports : nom, protocole, type (standard ou distribué), quota, ABE, compression ;
  - protection : politiques de snapshot et de réplication ;
  - quotas utilisateurs, section décochée par défaut.
- Le tableau actuel `pc.files` est remplacé par ces sections.
- NDB, depuis son API REST `/era/v0.9` :
  - étape facultative de l'interface après le Prism Element : URL, identifiants, test de connexion, bouton Passer. Rien n'est mémorisé et l'export de la collecte ne contient aucun identifiant ;
  - plateforme : version, clusters Nutanix rattachés, réseaux gérés, HA ;
  - profils : logiciel, compute, réseau, paramètres de base de données ;
  - SLA et time machines ;
  - bases et serveurs de bases, section décochée par défaut.
- Nouveau chapitre « Nutanix Database Service », avec « Non configuré » quand l'étape est passée.
- Faux Prism étendu à Files, faux NDB, tests.

### Hors scope
- NKP : étude de faisabilité séparée, issue #25.
- Nutanix Objects et Volumes : déjà couverts par le plan #6.
- Toute écriture vers Files ou NDB : la collecte reste en lecture seule.

## Étapes

- [ ] Étape 1 — Inventaire sur les specs officielles : Files v4 (file-servers, mount-targets, politiques de snapshot, de réplication et de quota) et NDB `/era/v0.9` (clusters, profils, SLA, time machines, bases, serveurs de bases). Pour chacune : chemins, champs utiles, champs sensibles à écarter avec `pick`. Repli par l'API du Files Manager si le PC ne sert pas une sous-ressource (M · reasoning → Opus)
- [ ] Étape 2 — Files : collecteurs PC, dont les appels par serveur de fichiers pour ses sous-ressources ; sections « Serveur de fichiers », « Partages », « Protection » et « Quotas » (décochée), qui remplacent `pc.files` (M · standard → Sonnet)
- [ ] Étape 3 — NDB côté serveur : client REST (auth basique, certificat auto-signé accepté comme pour le PC, délai et erreurs isolées par appel), collecteurs, aucun secret dans le bundle ni dans l'export (M · reasoning → Opus)
- [ ] Étape 4 — Interface : étape facultative « NDB » après le PE (URL, identifiants, test de connexion, Passer), en français et en anglais (M · standard → Sonnet)
- [ ] Étape 5 — Sections NDB dans le chapitre « Nutanix Database Service » : plateforme, profils, SLA et time machines, bases et serveurs (décochée) (M · standard → Sonnet)
- [ ] Étape 6 — Faux Prism étendu à Files, faux NDB ; tests du bundle, du document et de l'absence de secrets (S · standard → Sonnet)
- [ ] 🧪 Tests — Rédiger et exécuter la procédure de test (avant-dernière étape, obligatoire)
- [ ] ✅ Validation — Vérifier les résultats des tests et clôturer (dernière étape, obligatoire)

## Décisions techniques

| Décision | Choix retenu | Justification |
|----------|-------------|---------------|
| Périmètre | Files et NDB ; NKP à part (#25) | NKP passe par l'API Kubernetes avec un kubeconfig : autre source, autre risque |
| Source Files | PC v4, mêmes identifiants | Règle #17 : la v4 du PC fait foi |
| Accès NDB | Étape facultative, rien n'est mémorisé | Même modèle que l'étape Prism Element |
| Sections volumineuses | Quotas Files et bases NDB décochés par défaut | Même règle que les droits d'accès et les STIG (#18, #19) |
| Formes de réponse | Relevées sur le lab (Files déployé, NDB réel) | CONTEXT : la spec ne suffit pas |

## Tests

> Renseignée à l'étape 🧪 Tests.

### Résultats joués et vérifiés

| Date | Test | Attendu | Observé | Verdict |
|------|------|---------|---------|---------|

## Journal de session

### Session 2026-12-17
- ✅ Fait : cadrage (Q1 à Q7), création de l'issue #24, du plan et de l'issue NKP #25.
- 📋 Prochain : Phase 6 (risques d'implémentation), puis étape 1.
