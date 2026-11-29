---
plan:
  id: '21'
  name: 21-page-web-presentation.md
  link: https://github.com/Exe64/ultimate-ntnx-asbuilt/blob/main/doc/roadmap/done/21-page-web-presentation.md
status: done
date: 2026-11-29
description: >
  Page web bilingue de présentation de l'outil sur ultimate-asbuilt.hci-toolbox.fr.
priority: medium
complexity: M
intent: null
scope:
  modules:
    - site/
    - doc/screenshots/
issue:
  id: 21
  url: https://github.com/Exe64/ultimate-ntnx-asbuilt/issues/21
---

# [🌐] Plan #21 - Page web de présentation

## Objectif

Présenter Ultimate As-Built Generator et mener au téléchargement, sur https://ultimate-asbuilt.hci-toolbox.fr.

## Périmètre

### Inclus
- `site/` : une page HTML/CSS statique, sans framework ni build, EN + FR (langue du navigateur, bascule mémorisée).
- Contenu tiré du README : intérêt, fonctions, aperçu, téléchargement (releases GitHub), sécurité, licence, Ko-fi, non-affiliation Nutanix.
- Charte de l'outil : `assets/logo.png`, `assets/banner.jpg`, palette violet et vert.
- Captures de `doc/screenshots/`.
- `site/docker-compose.yml` (nginx, labels Traefik) et procédure de déploiement.

### Hors scope
- Blog, formulaire, mesure d'audience, cookies.
- Démo en ligne de l'outil.
- Déploiement automatique depuis la CI.

## Étapes

- [x] Étape 1 — Page `site/index.html` bilingue, responsive, thèmes accessibles (M · standard → Sonnet)
- [x] Étape 2 — Intégration des captures (XS · standard → Sonnet)
- [x] Étape 3 — Conteneur nginx et routage Traefik, sur le modèle de cvm-sizer (S · standard → Sonnet)
- [x] Étape 4 — DNS et mise en ligne sur vps-ovh-apps (S · standard → Sonnet)
- [x] 🧪 Tests — Rédiger et exécuter la procédure de test
- [x] ✅ Validation — Vérifier les résultats des tests et clôturer

## Actions utilisateur

- Déposer des captures anonymisées dans `doc/screenshots/` : `app.png`, `collect.png`, `document.png`, `diagram.png` (communes au plan #20).
- Créer l'enregistrement DNS `ultimate-asbuilt` dans la zone hci-toolbox.fr, vers 137.74.116.210.
- Confirmer avant toute action sur vps-ovh-apps.

## Décisions techniques

| Décision | Choix retenu | Justification |
|----------|-------------|---------------|
| Domaine | ultimate-asbuilt.hci-toolbox.fr | Avec les autres outils Nutanix |
| Source | `site/` dans ce dépôt | Logo, bannière et captures partagés |
| Langues | EN + FR | Comme l'outil |
| Captures | Fournies par l'utilisateur | Anonymisation par leur propriétaire |
| Direction visuelle | Signalétique de salle (impeccable) | Choisie par l'utilisateur ; voir `DESIGN.md` |
| Sommaire affiché | Sections réelles de `sections.js` | `tests/site.test.js` échoue en cas d'écart |
| Image | `site/Dockerfile` construit depuis la racine | Logo et bannière partagés avec l'outil |
| Lien avec #20 | La page pourra porter la « Code signing policy » | SignPath l'attend là où l'on télécharge |

## Tests

### Procédure de test

```bash
npx bun test
docker compose -f site/docker-compose.yml config -q
docker build -f site/Dockerfile -t asbuilt-site:test .
docker run -d --name asbuilt-site-test -p 127.0.0.1:8099:80 asbuilt-site:test
```

Puis captures et contrôles Playwright (conteneur `mcr.microsoft.com/playwright`).

### Résultats joués et vérifiés

Vérification faite dans la même session, sans agent vérificateur indépendant.

| Date | Test | Attendu | Observé | Verdict |
|------|------|---------|---------|---------|
| 2026-11-29 | `bun test` (avant le dernier correctif de texte) | Tout passe | 42/42 | PASS |
| 2026-11-29 | `tests/site.test.js` (final) | Tout passe | 2/2 | PASS |
| 2026-11-29 | Compose | Configuration valide | Valide | PASS |
| 2026-11-29 | 1440, 1024, 390 px | Ni débordement ni erreur console ou HTTP | Aucun | PASS |
| 2026-11-29 | Langue | Bascule mémorisée après rechargement | OK | PASS |
| 2026-11-29 | Bouton selon le système | Windows, Mac, Linux ARM, iPhone, sans JS | Conforme (Linux x64 vu aux captures) | PASS |
| 2026-11-29 | Galerie de captures | Visibles, sans erreur à 1440, 1024, 390 px | Conforme | PASS |
| 2026-11-29 | DNS public | Résout vers 137.74.116.210 | CNAME hci-toolbox.fr, 137.74.116.210 | PASS |
| 2026-11-29 | Mise en ligne HTTPS | 200, certificat valide | 200, Let's Encrypt jusqu'au 2027-02-27 (actif après deux essais) | PASS |
| 2026-11-29 | Redirection HTTP | 301 vers HTTPS | Conforme | PASS |
| 2026-11-29 | Fichiers en ligne | 200 pour styles, script, images, captures, police | Conforme | PASS |
| 2026-11-29 | Page en ligne à 1440, 1024, 390 px | Ni débordement ni erreur | Conforme | PASS |

## Journal de session

### 2026-11-29
- ✅ Issue #21 et plan créés.
- ✅ Étapes 1 et 3 : page `site/`, conteneur, test de cohérence.
- ✅ Étape 2 : captures intégrées. DNS créé.
- ✅ Étape 4 : commit f086d55 déployé dans `/opt/apps/ultimate-asbuilt` (vps-ovh-apps).
- Mise à jour : `cd /opt/apps/ultimate-asbuilt && git pull && docker compose -f site/docker-compose.yml up -d --build`.
- ✅ Retours intégrés : Ko-fi dans la barre, logo et titre agrandis, nouvelle capture du document, galerie alignée, captures ouvertes par-dessus la page (2bfd73b).
- ✅ Validé par l'utilisateur, plan clos.
