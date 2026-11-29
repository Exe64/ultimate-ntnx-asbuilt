---
plan:
  id: '22'
  name: 22-barre-collee-haut-de-page.md
  link: https://github.com/Exe64/ultimate-ntnx-asbuilt/blob/main/doc/roadmap/22-barre-collee-haut-de-page.md
status: active
date: 2026-11-29
description: >
  Barre de menu collée et affinée au défilement, bouton de retour en haut sur la page web.
priority: low
complexity: S
intent: null
scope:
  modules:
    - site/
issue:
  id: 22
  url: https://github.com/Exe64/ultimate-ntnx-asbuilt/issues/22
---

# [🧭] Plan #22 - Barre collée et retour en haut

## Objectif

Garder la navigation à portée sur la page de présentation (suite du plan #21).

## Périmètre

### Inclus
- Barre collée en haut, plus fine au défilement ; sur mobile, une ligne (logo, Télécharger, Ko-fi, langue).
- Bouton « Haut de page » après le premier écran.
- Ajout du 2026-11-29 : bandeau flou (`banner.jpg`, 1024 px étirés) remplacé par un dessin vectoriel, `site/racks.svg` (généré par `site/racks.py`).

### Hors scope
- Menu latéral (écarté : pas assez de marge, doublon du menu).

## Étapes

- [x] Étape 1 — Barre collée et bouton (S · standard → Sonnet)
- [x] Étape 2 — Bandeau vectoriel à la place de l'image (XS · standard → Sonnet)
- [x] 🧪 Tests — Rédiger et exécuter la procédure de test
- [ ] ✅ Validation — Vérifier les résultats des tests et clôturer

## Tests

### Procédure de test

Image `site/Dockerfile` servie en local, script Playwright à 1440, 390 et 320 px ; `npx bun test`.

### Résultats joués et vérifiés

Vérification faite dans la même session, sans agent vérificateur indépendant.

| Date | Test | Attendu | Observé | Verdict |
|------|------|---------|---------|---------|
| 2026-11-29 | Barre au défilement | Collée en haut, affinée | 88 → 56 px (bureau), 160/164 → 56 px (mobile) | PASS |
| 2026-11-29 | Seuil | Un seul changement d'état, pas de clignotement | 1 | PASS |
| 2026-11-29 | Lien « Télécharger » | Titre visible sous la barre | Conforme | PASS |
| 2026-11-29 | Bouton haut de page | Caché en haut, visible plus bas, ramène à 0 | Conforme | PASS |
| 2026-11-29 | Bandeau à 2560, 1440, 390 px | Net, baies entières, aucune erreur HTTP | Conforme | PASS |
| 2026-11-29 | Débordement, erreurs, `bun test` | Aucun, 42/42 | Conforme | PASS |

## Journal de session

### 2026-11-29
- ✅ Issue #22 et plan créés.
