---
plan:
  id: '26'
  name: 26-deploiement-windows-edr.md
  link: https://github.com/Exe64/ultimate-ntnx-asbuilt/blob/main/doc/roadmap/26-deploiement-windows-edr.md
status: active
date: 2026-12-17
description: >
  Installer et utiliser l'application sur un poste protégé par un EDR : exe portable mis en avant,
  puis MSI WiX par utilisateur, sans powershell.exe, reg.exe ni schtasks.exe.
priority: high
complexity: L
intent: null
scope:
  modules:
    - README.md
    - site/
    - server/update.js
    - desktop/main.js
    - installer/
    - .github/workflows/ci.yml
issue:
  id: 26
  url: https://github.com/Exe64/ultimate-ntnx-asbuilt/issues/26
---

# [🛡️] Plan #26 - Déploiement Windows compatible EDR

## Objectif

Les EDR d'entreprise bloquent le Setup Electrobun (constaté sur le VDI `emfrbslvdi99010`) : il lance
`powershell.exe -Command` pour créer les raccourcis (`WScript.Shell`) et `reg.exe` pour la clé
`HKCU\...\Uninstall`. La mise à jour en un clic lance `powershell.exe -EncodedCommand`,
`Register-ScheduledTask` et `schtasks /run`. Objectif : installer et utiliser l'application sur un poste
protégé sans qu'aucun de ces processus ne soit lancé.

## Périmètre

### Inclus
- Lot 1 : mention « Poste protégé par un EDR » (README, site, notes de release), lien de mise à jour direct vers le fichier.
- Lot 2 : MSI WiX v7 par utilisateur sans action personnalisée, variante « MSI » de l'app de bureau (lien seul), publication par la CI, bascule du site.

### Hors scope
- Signature de code (dépend de SignPath, plan #20) — noté comme risque.
- Installation par machine, GPO, Intune.
- Retrait du Setup.zip et de ses fichiers de mise à jour.
- Mise à jour en un clic de l'exe portable ou du MSI.

## Étapes

*Lot 1 — exe portable*
- [x] Étape 1 — Mention « Poste protégé par un EDR ? Prenez l'exe portable » : README (tableau de téléchargement), `site/index.html`, `site/site.js`, notes de release dans `ci.yml` (S · standard → Sonnet)
- [x] Étape 2 — Lien du bandeau de mise à jour direct vers `releases/latest/download/<fichier>` selon la version, tests compris (`server/update.js`) (S · standard → Sonnet)

*Lot 2 — MSI*
- [x] Étape 3 — Variante « MSI » de l'app de bureau, détectée à l'exécution : hors du dossier géré par Electrobun (`Updater.appDataFolder()` lève), `desktop/main.js` passe sur le lien seul (`checkGithub`, sans `Updater.download`/`apply`) ; même paquet pour le Setup et le MSI (S · standard → Sonnet)
- [x] Étape 4 — Source WiX `installer/app.wxs` : par utilisateur, `%LocalAppData%\Programs\Ultimate As-Built Generator\`, fichiers de l'app sans `Resources\uninstall`, `bspatch.exe`, `zig-zstd.exe` ; raccourcis menu Démarrer et Bureau (KeyPath HKCU, ICE38) ; icône et entrée « Applications installées » ; MajorUpgrade avec `Package Id` stable ; refus si la clé Uninstall du Setup existe (RegistrySearch + condition) (L · reasoning → Opus)
- [x] Étape 5 — CI Windows : WiX 7.0.1 via `dotnet tool`, `-acceptEula wix7`, version `x.y.z` ; test automatique (installation silencieuse, journal `/l*v`, démarrage, la page répond, désinstallation) avec garde-fou : audit de création de processus (`auditpol`, événement 4688), échec si `powershell.exe`, `reg.exe`, `schtasks.exe` ou un `cmd.exe` lancé par l'app apparaît ; publication du MSI dans la release (M · standard → Sonnet)
- [x] Étape 6 — Site et README basculés sur le MSI : bouton principal Windows, désinstallation, mention EDR (S · standard → Sonnet)
- [ ] 🧪 Tests — Lot 1 : tests automatiques et contrôle des liens. Lot 2 : test manuel sur le VDI protégé (journal `msiexec /l*v`, capture de l'arbre de processus EDR, génération d'un document)
- [ ] ✅ Validation — Vérifier les résultats des tests et clôturer

## Décisions techniques

| Décision | Choix retenu | Justification |
|----------|-------------|---------------|
| Voie immédiate | Exe portable (`bun --compile`) | Ne lance que `cmd /c start <url>` et `explorer /select,` ; aucun installeur |
| Contenu du MSI | App Electrobun sans `Resources\uninstall` | `launcher.exe` lance `Resources\uninstall --bootstrap-install` (via `cmd.exe`) s'il ne trouve pas `.electrobun-uninstall.json`, ce qui relancerait l'intégration PowerShell/reg.exe. Repli si le lanceur refuse de démarrer : MSI de l'exe portable |
| Portée | Par utilisateur seulement | Choix utilisateur : jamais d'élévation |
| Dossier | `%LocalAppData%\Programs\Ultimate As-Built Generator\` | Hors de `%LOCALAPPDATA%\fr.juliendumur.ultimate-asbuilt\stable\app`, seul dossier où l'Updater Electrobun accepte d'agir (Updater.ts:553-590) |
| Mise à jour (MSI et portable) | Bandeau + lien direct vers le fichier | Pas de PowerShell ni de schtasks ; le nouveau MSI remplace l'ancien (MajorUpgrade) |
| Coexistence avec le Setup | Le MSI refuse de s'installer si la clé Uninstall du Setup existe | Pas de raccourci en double ni de deux versions installées |
| Setup.zip | Conservé, avec ses fichiers de mise à jour | Les installations existantes continuent de se mettre à jour |
| Outil | WiX v7.0.1, licence OSMF acceptée par `-acceptEula wix7` | Gratuit sous 10 000 $ de revenus annuels ; `Files` remplace heat (retiré en v7) |
| Détection de la variante MSI | À l'exécution (`Updater.appDataFolder()` lève hors du dossier géré) | Un seul paquet pour Setup et MSI, pas de deuxième construction (Q1, revue des risques) |
| Garde-fou CI | Audit 4688 pendant installation et lancement du MSI | Vérifie à chaque release que rien ne lance PowerShell, reg.exe, schtasks ni cmd.exe (Q2) |
| Releases | Lot 1 publié seul (v0.4.6), puis lot 2 | Débloque le VDI tout de suite ; retour arrière simple, le Setup reste publié (Q3) |
| Push et tag | Commit et push par Claude après tests ; tag sur confirmation ; lot 2 d'abord en `workflow_dispatch` | Q4 |
| Signature | Hors périmètre | Dépend de SignPath (#20) ; risque si l'EDR bloque tout binaire non signé |

## Tests

### Prérequis pour les tests

```bash
cd /srv/dev/ultimate-ntnx-asbuilt
# Lot 2 (VDI) : MSI = artefact ultimate-asbuilt-windows-x64-msi du dernier workflow_dispatch vert,
# ou asset de la release qui le publie. Poste : VDI protégé par l'EDR (ex. emfrbslvdi99010),
# sans installation Setup (sinon : Paramètres > Applications > désinstaller d'abord).
```

### Procédure de test

Lot 1 (étapes 1-2, vérification autonome) :

```bash
npx bun test                                   # 0 fail, 61 pass
npx bun test tests/update.test.js              # 4 tests du lien direct en pass
python3 -c "import yaml; yaml.safe_load(open('.github/workflows/ci.yml')); print('yaml ok')"
grep -c "EDR" README.md site/index.html .github/workflows/ci.yml          # >= 1 chacun
grep -o 'href="[^"]*windows-x64.exe"' site/index.html | sort | uniq -c   # lien portable >= 2
curl -sI -o /dev/null -w "%{http_code}\n" -L https://github.com/Exe64/ultimate-ntnx-asbuilt/releases/download/v0.4.5/ultimate-asbuilt-windows-x64.exe   # 200
grep -rn "Voir la release" web server          # aucune sortie
```

Lot 2 (étapes 3-5, automatique dans la CI, étape « Smoke test MSI ») : blocage si `uninstall.exe` du Setup existe (1603),
installation `/qn`, raccourcis, démarrage, page 200, « not a Setup install », audit 4688 sans
powershell/reg/schtasks/cmd, désinstallation sans fichier installé restant.

Lot 2, VDI (manuel, PowerShell de l'utilisateur, sans droits admin) :

```powershell
msiexec /i "$env:USERPROFILE\Downloads\ultimate-asbuilt-windows-x64.msi" /l*v "$env:TEMP\uab-install.log"
# Démarrer depuis le menu Démarrer, collecter un Prism Central, générer un as-built.
# Capturer l'arbre de processus dans la console EDR : msiexec.exe, puis launcher.exe -> bun.exe -> msedgewebview2.exe.
msiexec /x "$env:USERPROFILE\Downloads\ultimate-asbuilt-windows-x64.msi" /l*v "$env:TEMP\uab-uninstall.log"
```

**Résultats attendus (VDI) :** aucune alerte ni blocage EDR ; ni `powershell.exe`, ni `reg.exe`, ni
`schtasks.exe`, ni `cmd.exe` dans l'arbre ; le document est généré dans Téléchargements.

**Résultats attendus :** installation sur le VDI protégé sans blocage ; arbre de processus limité à
`msiexec.exe` puis `launcher.exe` → `bun.exe`, sans `powershell.exe`, `reg.exe` ni `schtasks.exe` ;
un document généré.

### Résultats joués et vérifiés

| Date | Test | Attendu | Observé | Verdict |
|------|------|---------|---------|---------|
| 2026-12-17 | Lot 1, itération 1 — suite complète | 0 fail, ≥ 64 pass | 0 fail, 61 pass | ❌ attendu erroné (58 + 3 = 61), corrigé |
| 2026-12-17 | Lot 1, itération 1 — YAML ci.yml | yaml ok | ScannerError 43:230 (« EDR: » dans un scalaire) | ❌ corrigé (« EDR? ») |
| 2026-12-17 | Lot 1, itération 1 — tests update, mentions EDR, liens site, lien direct v0.4.5 (200), i18n, périmètre git | conformes | conformes | ✅ |
| 2026-12-17 | Lot 1, itération 2 — les 8 contrôles (vérificateur indépendant) | 61 pass, yaml ok, liens 200 | 61 pass, yaml ok 3, liens 200, périmètre conforme | ✅ PASS |
| 2026-12-17 | Lot 2, relecture adversariale (3 relecteurs + vérificateurs) | aucun défaut bloquant | 2 défauts confirmés : `-sice` inconnu de `wix build`, `<Files>` ignorant le `-b` anonyme | ❌ corrigés (`!(bindpath.app)`, `-sice` retiré) |
| 2026-12-17 | Lot 2, CI 50122872314 — MSI : blocage si Setup présent | exit 1603 | exit 1603 | ✅ |
| 2026-12-17 | Lot 2, CI 50122872314 — installation, raccourcis, démarrage, page 200, lien seul | conformes | conformes (« not a Setup install ») | ✅ |
| 2026-12-17 | Lot 2, CI 50122872314 — audit 4688 | ni powershell, reg, schtasks, cmd | launcher.exe → bun.exe → msedgewebview2.exe, rien d'autre | ✅ |
| 2026-12-17 | Lot 2, CI 50122872314 — désinstallation | dossier supprimé | exit 0, 31 composants retirés, `bin` encore présent (fichiers écrits par l'app à l'exécution) | ❌ attendu revu : fichiers installés absents, restes listés |
| 2026-12-17 | Lot 2, CI 50123861869 — tout le « Smoke test MSI » | vert | vert : 1603 si Setup, install, lien seul, audit propre, fichiers installés retirés ; reste `bin\app.log` (journal Electrobun) | ✅ PASS |
| 2026-12-17 | Release v0.5.0, CI 50149754645 | MSI publié, lien latest/download 200 | test, release, desktop-windows verts ; .msi, .exe, Setup.zip attachés ; lien 200 | ✅ |
| — | VDI protégé (manuel) | aucune alerte EDR, arbre sans powershell/reg/schtasks/cmd, document généré | en attente | ⏳ |

## Journal de session

### Session 2026-12-17
- ✅ Fait : diagnostic — le Setup.exe v0.4.5 contient `powershell.exe`, `reg.exe`, `schtasks.exe` et `CreateShortcut` ; recherche (disposition de l'installation, Updater, WiX v7, exe portable) ; cadrage ; plan créé.
- ✅ Lot 1 (étapes 1-2) : mention EDR, lien de mise à jour direct ; PASS à l'itération 2 (YAML de ci.yml corrigé).
- ✅ v0.4.6 publiée (CI verte : test, release, desktop-windows) avec la mention EDR dans les notes de version.
- ✅ Lot 2 (étapes 3-6) livré dans v0.5.0 (MSI vert en CI, audit 4688 propre).
- 📋 Prochain : 🧪 Tests — test manuel sur le VDI, puis ✅ Validation.
- (historique) lot 2 — étape 3 (`desktop/main.js`, détection à l'exécution ; ligne `local …` déplacée au démarrage pour garder le test de fumée existant), étapes 4-5 (`installer/app.wxs`, étapes CI « MSI » et « Smoke test MSI ») écrites, relecture adversariale en cours avant le premier passage CI.
- 🚧 Blocages : aucun. Risque : `launcher.exe` sans `Resources\uninstall`.
