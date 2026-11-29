---
plan:
  id: '20'
  name: 20-preparation-signpath.md
  link: https://github.com/Exe64/ultimate-ntnx-asbuilt/blob/main/doc/roadmap/done/20-preparation-signpath.md
status: done
date: 2026-11-29
description: >
  Rendre le dépôt conforme aux conditions vérifiables de SignPath Foundation avant la candidature.
priority: medium
complexity: S
intent: null
scope:
  modules:
    - README.md
    - SECURITY.md
    - .github/workflows/ci.yml
    - doc/screenshots/
issue:
  id: 20
  url: https://github.com/Exe64/ultimate-ntnx-asbuilt/issues/20
---

# [✍️] Plan #20 - Préparation du dépôt à la candidature SignPath

## Objectif

Les binaires non signés déclenchent SmartScreen et sont bloqués par Smart App Control (#13). Avant de candidater chez SignPath Foundation, le dépôt doit remplir leurs conditions vérifiables (https://signpath.org/terms).

## Périmètre

### Inclus
- README : « Code signing policy » (attribution, rôles, statut) et « Privacy », en anglais.
- README : désinstallation de l'application et de l'exe portable.
- `SECURITY.md`.
- CI : nom du produit et version dans les métadonnées de l'exe portable.
- README : captures d'écran fournies par l'utilisateur.

### Hors scope
- Signature en CI (plan séparé, après acceptation).
- Envoi du formulaire et actions de réputation.
- Signature de l'application installée (Electrobun).

## Étapes

- [x] Étape 1 — README : sections « Code signing policy » et « Privacy » (S · standard → Sonnet)
- [x] Étape 2 — README : désinstallation (XS · standard → Sonnet)
- [x] Étape 3 — `SECURITY.md` : signalement d'une faille (XS · standard → Sonnet)
- [x] Étape 4 — CI : métadonnées de l'exe portable, avec contrôle bloquant (S · standard → Sonnet)
- [x] Étape 5 — README : captures d'écran (XS · standard → Sonnet)
- [x] 🧪 Tests — Rédiger et exécuter la procédure de test
- [x] ✅ Validation — Vérifier les résultats des tests et clôturer

## Actions utilisateur

- Activer la double authentification sur GitHub.
- Activer « Private vulnerability reporting » (Settings → Advanced Security) : désactivé au 2026-11-29, le lien de `SECURITY.md` en dépend.
- Déposer des captures anonymisées dans `doc/screenshots/` : `app.png`, `collect.png`, `document.png`, `diagram.png`.
- Ajouter un lien vers la « Code signing policy » dans les notes de release.

## Décisions techniques

| Décision | Choix retenu | Justification |
|----------|-------------|---------------|
| Mention SignPath | Phrase d'attribution précédée du statut « candidature en cours, binaires non signés » | Exigée sur la page de téléchargement, sans faire croire que les binaires sont signés |
| Confidentialité | Section « Privacy » du README | URL unique pour le formulaire : `#privacy` |
| Captures | Fournies par l'utilisateur | Données réelles à anonymiser par leur propriétaire |

## Tests

### Procédure de test

```text
T1 — Ancres internes du README résolues ; liens externes en HTTP 200.
T2 — ci.yml se lit en YAML ; npx bun test.
T3 — CI lancée à la demande (workflow_dispatch) : job desktop-windows, contrôle des métadonnées de l'exe portable.
T4 — Windows : après installation, uninstall.exe est présent dans %LOCALAPPDATA%\fr.juliendumur.ultimate-asbuilt\stable\ et désinstalle l'application.
```

**Résultats attendus :** T1 aucune ancre manquante, 200 ; T2 0 fail ; T3 job vert, `metadata: Ultimate As-Built Generator 0.4.1…` ; T4 application retirée.

### Résultats joués et vérifiés

Auto-check (même contexte, garantie moindre).

| Date | Test | Attendu | Observé | Verdict |
|------|------|---------|---------|---------|
| 2026-11-29 | T1 | Aucune ancre manquante, liens 200 | 3 ancres résolues ; 4 liens externes ajoutés en 200 | ✅ |
| 2026-11-29 | T2 | YAML lisible, 0 fail | YAML lu ; 40 pass, 0 fail | ✅ |
| 2026-11-29 | T3 | Job vert, métadonnées présentes | Run 46255269808 (cc1b4b5) : success ; `metadata: Ultimate As-Built Generator 0.4.1.0` ; exe portable HTTP 200 | ✅ |
| 2026-11-29 | T4 | Application retirée | Confirmé par l'utilisateur sur Windows | ✅ |

## Journal de session

### 2026-11-29
- ✅ Issue #20 et plan créés.
- 🔨 Étapes 1 à 3 faites. Étape 4 codée dans `ci.yml`, cochée seulement après T3. Étape 5 en attente des captures.
- 🔨 Étape 5 : captures de lab recadrées dans `doc/screenshots/` (IP privées, UUID et numéro de série de lab visibles), intégrées au README. Document en français : version anglaise à décider.
- ✅ Signalement privé activé (vérifié par l'API), désinstallation et double authentification confirmées par l'utilisateur.
- ✅ v0.4.2 publiée (run 46256083116) avec le lien vers la Code signing policy ; plan clôturé. Restent hors plan : réputation et envoi du formulaire.
