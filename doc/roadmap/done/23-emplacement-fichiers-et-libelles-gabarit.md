---
plan:
  id: '23'
  name: 23-emplacement-fichiers-et-libelles-gabarit.md
  link: https://github.com/Exe64/ultimate-ntnx-asbuilt/blob/main/doc/roadmap/done/23-emplacement-fichiers-et-libelles-gabarit.md
status: done
date: 2026-12-01
description: >
  Indiquer où un fichier généré est enregistré, avec un lien vers le dossier, et supprimer les
  libellés français du gabarit par défaut dans un as-built anglais.
priority: medium
complexity: M
intent: null
scope:
  modules:
    - assets/asbuilt-default.docx
    - engine/asbuilt/exportAsBuiltDocx.js
    - web/templateCheck.js
    - server/app.js
    - web/app.js
    - web/index.html
    - web/i18n.js
issue:
  id: 23
  url: https://github.com/Exe64/ultimate-ntnx-asbuilt/issues/23
---

# [📂] Plan #23 - Emplacement des fichiers générés et as-built anglais

## Objectif

Après une génération, l'utilisateur sait où est le fichier et ouvre le dossier d'un clic. Un as-built
généré en anglais ne contient plus de français venu du gabarit par défaut.

## Périmètre

### Inclus
- Serveur : `POST /save` écrit dans Téléchargements (nom non écrasant, suffixe ` (2)`), renvoie le chemin ;
  `POST /reveal` ouvre l'Explorateur sur le fichier, seulement pour un chemin rendu par `/save`.
  L'ouverture passe par la commande du système, dans `server/app.js` (révisé, voir Décisions).
- Page : `download()` (partagé par as-built, export de collecte, rapport d'écarts) passe par `/save` quand
  il est disponible ; statut avec le chemin et un lien « Ouvrir le dossier » (fr/en).
- Mode navigateur (exécutable portable) : même comportement, le serveur local étant sur la même machine.
  Si `/api/save` échoue, la page retombe sur le téléchargement par le navigateur, sans lien.
- Ajout du 2026-12-01 (après la v0.4.3) : sélecteurs de fichier de la page, dont WebView2 affiche le bouton
  et « Aucun fichier sélectionné » dans la langue de Windows ; remplacés par un bouton et un nom traduits.
- Gabarit par défaut : placeholders `date_label`, `toc_title`, `toc_hint` remplis selon la langue, et
  documentés comme facultatifs pour les gabarits personnalisés.

### Hors scope
- Traduction des gabarits personnalisés (leur texte appartient à leur auteur).
- Boîte « Enregistrer sous ».
- Format de la date (déjà localisé).

## Étapes

- [x] Étape 1 — Placeholders traduits dans le gabarit par défaut et le moteur (S · standard → Sonnet)
- [x] Étape 2 — Routes serveur `/save` et `/reveal`, ouverture par la commande du système (M · standard → Sonnet)
- [x] Étape 3 — `download()` via `/save`, statut avec chemin et lien (S · standard → Sonnet)
- [x] Étape 4 — Sélecteurs de fichier traduits (natif masqué, bouton et nom du fichier à nous) (S · standard → Sonnet)
- [x] 🧪 Tests — Rédiger et exécuter la procédure de test
- [x] ✅ Validation — Vérifier les résultats des tests et clôturer

## Décisions techniques

| Décision | Choix retenu | Justification |
|----------|-------------|---------------|
| Emplacement | Téléchargements, écrit par l'application | Comportement actuel conservé, mais chemin connu |
| Périmètre | Les trois fichiers, via `download()` | Une seule fonction partagée |
| Gabarits | Gabarit par défaut seulement | Les personnalisés restent sous contrôle de leur auteur |
| Ouverture du dossier | `explorer /select,<fichier>` (Windows), `open -R` (macOS), `xdg-open <dossier>` (Linux), lancé par `server/app.js` | Révisé à l'implémentation : le serveur local tourne toujours sur la machine de l'utilisateur (application et exécutable portable), comme l'ouverture du navigateur dans `server/main.js`. Plus simple que l'injection depuis `desktop/main.js` et le mode navigateur y gagne le lien |
| Sécurité de `/api/reveal` | Jeton + seuls les chemins rendus par `/api/save` | Le serveur n'ouvre pas un chemin quelconque |
| Dossier Téléchargements | `~/Downloads` (`ponytail:` dans le code) | Un dossier déplacé par l'utilisateur n'est pas suivi |
| Champ de sommaire | `{{toc_hint}}` dans le résultat du champ TOC | Structure du champ conservée (begin / separate / end), vérifiée sur le .docx produit |

## Tests

### Prérequis pour les tests

```bash
cd /srv/dev/ultimate-ntnx-asbuilt
npm ci
```

### Procédure de test

```bash
npx bun test
npm run build:web
```

Parcours navigateur (conteneur `mcr.microsoft.com/playwright:v1.65.1-noble`, `--network host`) :
serveur lancé avec `HOME=<dossier temporaire> NO_OPEN=1 bun server/main.js`, page en anglais, import d'une
collecte (fixture middleEarth), génération de l'as-built, clic sur « Open folder », puis « Exporter la collecte ».

Contrôle manuel sur Windows (application) : générer un document, cliquer « Ouvrir le dossier » → l'Explorateur
s'ouvre sur Téléchargements avec le fichier sélectionné.

**Résultats attendus :** tous les tests verts ; as-built anglais sans « Date du document », « Sommaire » ni
« Mettre à jour » ; fichiers écrits dans Téléchargements sans écrasement ; chemin et lien affichés, traduits.

### Résultats joués et vérifiés

Vérification faite dans la même session, sans agent vérificateur indépendant.

| Date | Test | Attendu | Observé | Verdict |
|------|------|---------|---------|---------|
| 2026-12-01 | Gabarit en anglais (`tests/asbuilt.test.js`) | « Document date: », « Contents — right-click… », aucun libellé français ; libellés français en `fr` | Conforme | PASS |
| 2026-12-01 | Champ TOC du .docx produit | begin / instrText / separate / texte / end intacts | Conforme | PASS |
| 2026-12-01 | `/api/save` (`tests/save.test.js`) | 403 sans jeton ; `x.docx` puis `x (2).docx` ; `../../evil.docx` reste dans le dossier | Conforme | PASS |
| 2026-12-01 | `/api/reveal` | 200 pour un fichier enregistré, 404 pour `/etc/passwd` | Conforme | PASS |
| 2026-12-01 | Suite complète + build web | Tout vert | 45/45, build OK | PASS |
| 2026-12-01 | Parcours navigateur (Playwright) | « Document generated. Saved to: …/Downloads/as-built_Orbis_2026-08-16.docx » + « Open folder » (200) ; idem pour l'export de collecte ; aucune erreur de page | Conforme, 2 fichiers dans Downloads, 0 erreur | PASS |
| 2026-12-01 | .docx téléchargé, en anglais | « Document date: 8/16/2026… », pas de « Sommaire » | Conforme | PASS |
| 2026-12-01 | Étape 4 — sélecteurs en anglais (Playwright) | « Choose a file » / « No file selected » sur les 4 sélecteurs, aucun texte français | Conforme | PASS |
| 2026-12-01 | Étape 4 — choix d'un fichier | Nom affiché ; import : retour à « No file selected » après lecture | `collecte.json` affiché ; import remis à zéro | PASS |
| 2026-12-01 | Étape 4 — clavier et retour en français | Anneau de focus sur le bouton ; libellés français en `fr` ; aucune erreur de page | `box-shadow` 3px ; « Choisir un fichier » ; 0 erreur ; `bun test` 45/45 | PASS |
| 2026-12-01 | Contrôle opérateur sur Windows (v0.4.4) | Explorateur ouvert sur le fichier ; as-built anglais sans français ; sélecteurs en anglais | Conforme (retour opérateur) | PASS |

## Journal de session

### 2026-12-01
- ✅ Issue #23 et plan créés.
- ✅ Étapes 1 à 3 et 🧪 Tests (mode one-shot) ; ouverture du dossier déplacée dans `server/app.js`.
- ✅ v0.4.3 publiée.
- ✅ Étape 4 ajoutée (retour opérateur : sélecteurs de fichier en français dans l'interface anglaise), v0.4.4.
- ✅ Validé sur Windows par l'opérateur (v0.4.4) ; plan clôturé.
- 🔥 Correctif post-clôture (retour opérateur) : le lien « ouvrir le dossier » ouvrait Documents au lieu de Téléchargements. Cause : `explorer "/select,C:\…"` — Bun met l'argument unique entre guillemets dès qu'il y a un espace dans le chemin, Explorer ne reconnaît plus `/select` et ouvre son dossier par défaut. Fix : `/select,` et le chemin passés en deux arguments (`server/app.js`, `revealCmd`), test unitaire dans `tests/save.test.js`. v0.4.5 publiée, validée sur Windows par l'opérateur.
