---
plan:
  id: '25'
  name: 25-faisabilite-nkp.md
  link: https://github.com/Exe64/ultimate-ntnx-asbuilt/blob/main/doc/roadmap/25-faisabilite-nkp.md
status: blocked
date: 2026-12-17
description: >
  Étude de faisabilité : remonter la configuration de Nutanix Kubernetes Platform (NKP) dans l'as-built.
priority: low
complexity: L
intent: null
depends_on: ['24']
issue:
  id: 25
  url: https://github.com/Exe64/ultimate-ntnx-asbuilt/issues/25
---

# [☸️] Plan #25 - Faisabilité NKP dans l'as-built

## Objectif

Savoir si et comment l'as-built peut décrire NKP, avant d'en planifier l'implémentation.

## Périmètre

### Inclus
- Accès : API Kubernetes et Kommander du cluster de management (kubeconfig ou jeton), ce que le PC en sait déjà.
- Contenu possible : clusters, versions, nœuds, workspaces, applications.

### Hors scope
- Implémentation : un plan suivra si l'étude conclut que c'est faisable.

## Étapes

> À cadrer. Ce plan attend la fin du plan #24, qui pose le modèle d'une source facultative hors Prism.

- [ ] 🧪 Tests — Rédiger et exécuter la procédure de test (avant-dernière étape, obligatoire)
- [ ] ✅ Validation — Vérifier les résultats des tests et clôturer (dernière étape, obligatoire)

## Décisions techniques

| Décision | Choix retenu | Justification |
|----------|-------------|---------------|

## Tests

### Résultats joués et vérifiés

| Date | Test | Attendu | Observé | Verdict |
|------|------|---------|---------|---------|

## Journal de session

### Session 2026-12-17
- ✅ Fait : issue #25 créée, plan à cadrer.
- 🚧 Blocages : attend le plan #24.
