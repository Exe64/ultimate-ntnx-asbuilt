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

- [x] Étape 1 — Inventaire sur les specs officielles : Files v4 (file-servers, mount-targets, politiques de snapshot, de réplication et de quota) et NDB `/era/v0.9` (clusters, profils, SLA, time machines, bases, serveurs de bases). Pour chacune : chemins, champs utiles, champs sensibles à écarter avec `pick`. Repli par l'API du Files Manager si le PC ne sert pas une sous-ressource (M · reasoning → Opus)
- [x] Étape 2 — Files : collecteurs PC, dont les appels par serveur de fichiers pour ses sous-ressources ; sections « Serveur de fichiers », « Partages », « Protection » et « Quotas » (décochée), qui remplacent `pc.files` (M · standard → Sonnet)
- [x] Étape 3 — NDB côté serveur : client REST (auth basique, certificat auto-signé accepté comme pour le PC, délai et erreurs isolées par appel), collecteurs, aucun secret dans le bundle ni dans l'export (M · reasoning → Opus)
- [x] Étape 4 — Interface : étape facultative « NDB » après le PE (URL, identifiants, test de connexion, Passer), en français et en anglais (M · standard → Sonnet)
- [x] Étape 5 — Sections NDB dans le chapitre « Nutanix Database Service » : plateforme, profils, SLA et time machines, bases et serveurs (décochée) (M · standard → Sonnet)
- [x] Étape 6 — Faux Prism étendu à Files, faux NDB ; tests du bundle, du document et de l'absence de secrets (S · standard → Sonnet)
- [x] 🧪 Tests — Rédiger et exécuter la procédure de test (avant-dernière étape, obligatoire)
- [ ] ✅ Validation — Vérifier les résultats des tests et clôturer (dernière étape, obligatoire)

## Décisions techniques

| Décision | Choix retenu | Justification |
|----------|-------------|---------------|
| Périmètre | Files et NDB ; NKP à part (#25) | NKP passe par l'API Kubernetes avec un kubeconfig : autre source, autre risque |
| Source Files | PC v4, mêmes identifiants | Règle #17 : la v4 du PC fait foi |
| Accès NDB | Étape facultative, rien n'est mémorisé | Même modèle que l'étape Prism Element |
| Sections volumineuses | Quotas Files et bases NDB décochés par défaut | Même règle que les droits d'accès et les STIG (#18, #19) |
| Formes de réponse | Relevées sur le lab (Files déployé, NDB réel) | CONTEXT : la spec ne suffit pas |
| Place de la saisie NDB | Étape « NDB » entre Prism Element et Document | Les collectes PC et PE restent intactes ; un échec NDB reste isolé |
| Livraison | Sur main, un commit par étape | Comme les plans précédents ; chaque étape s'annule avec `git revert` |
| Release | Après la validation sur le lab | Files et NDB réels vérifiés avant de publier |
| Anciennes collectes | Clés absentes → « Non collecté » | Comportement existant, aucune erreur à l'import |
| Files : source du détail serveur | PE v1 `/vfilers` (repli), lu par alias, filtre d'identifiants strict | Inventaire : le `FileServer` de files v4.0 GA n'a que `name` et `extId` (spec, SDK Python et Go 4.0.1) ; `vfilers` n'a pas de spec publique, forme à relever au lab |
| Files : endpoints PC | mount-targets et snapshot-schedules par serveur, quota-policies par partage, replication-policies global | Chemins confirmés par deux sources (SDK Python et Go 4.0.1) |
| Files : données écartées | ACL de partage, e-mails de notification des quotas | Nominatives, volumineuses, inutiles au document |
| NDB : accès | `https://<ndb>/era/v0.9`, port 443, auth basique à chaque appel, test sur `GET /users/me` | Spec OpenAPI nutanix.dev, client Terraform et collection Ansible |
| NDB : version | Aucun endpoint ; `dbservers[].eraVersion` en indice | Spec v0.9 : pas de `/about` ni `/version` |
| NDB : secrets | Propriétés `secure: true` et noms en `pass|secret|key|token|cred|ssh|private` écartés, champs choisis | Profils WindowsDomain, bases et serveurs portent des mots de passe |

## Tests

### Prérequis pour les tests

```bash
echo "=== Go To Repo ==="
cd /srv/dev/ultimate-ntnx-asbuilt
BUN=/srv/dev/ultimate-ntnx-asbuilt/node_modules/.bin/bun
```

### Procédure de test

```bash
echo "=== T1 Full Suite ==="
$BUN test 2>&1 | tail -4

echo "=== T2 Live Collection With Files (fake Prism) ==="
$BUN test tests/asbuilt.test.js -t "collecte" 2>&1 | tail -4

echo "=== T3 No Secret Or Personal Data From Files ==="
grep -c "k-aduser\|k-adpass\|k-acl\|k-mail" tests/fixtures/fakePrism.js
grep -n "not.toMatch(/k-aduser" tests/asbuilt.test.js
```

**Résultats attendus :**
- T1 : `0 fail`.
- T2 : `0 fail` ; `pc.files` (version, cluster, FSVM, vCPU, mémoire, nombre de partages), `pc.filesnet`, `pc.filesshares`, `pc.filessnapshots`, `pc.filesreplication` remplis ; `pc.filesquotas` absent par défaut et rempli quand toutes les sections sont cochées.
- T3 : les secrets `k-…` existent dans le faux Prism (≥ 1) et une assertion vérifie qu'ils n'atteignent pas le bundle.

**Étape 3 — NDB côté serveur :**

```bash
echo "=== T4 NDB Collection (fake NDB) ==="
$BUN test tests/ndb.test.js 2>&1 | tail -4

echo "=== T5 NDB Route (real server, fake NDB) ==="
$BUN test tests/server.test.js 2>&1 | tail -4
```

**Résultats attendus :**
- T4 : `4 pass`, `0 fail` : collecte complète sans aucun secret `k-…`, refus après un seul appel (`/users/me`), endpoint en erreur isolé, étape passée = clés vides.
- T5 : `0 fail` : `/api/ndb` refuse sans jeton ; collecte, refus 401 (502), puis étape passée.

**Étape 4 — Interface :**

```bash
echo "=== T7 Page Texts Translated, Page Script Builds ==="
$BUN test tests/i18n.test.js tests/server.test.js 2>&1 | tail -4
grep -c 'id="ndb"\|id="ndbForm"\|id="ndbSkip"' web/index.html
```

**Résultats attendus :**
- T7 : `0 fail` (chaque texte de la page traduit, dont l'étape NDB ; messages « étape NDB passée » et « NDB injoignable » traduits ; le script de la page se construit) ; `3`.

**Étape 5 — Sections NDB :**

```bash
echo "=== T8 NDB Chapter In The Document ==="
$BUN test tests/ndb.test.js 2>&1 | tail -4

echo "=== T9 Showcase Page Lists Every Section ==="
$BUN test tests/site.test.js 2>&1 | tail -4
```

**Résultats attendus :**
- T8 : `6 pass`, `0 fail` : six sections NDB par défaut (bases et serveurs décochés) remplies ; journal de collecte avec la cible NDB ; .docx anglais avec « Nutanix Database Service » ; étape passée → « Non configuré » ; collecte d'avant le plan → « Non collecté ».
- T9 : `0 fail` (chapitre NDB et sections Files listés en français et en anglais, sections facultatives marquées).

**🧪 Tests finaux (non-régression, ensemble du plan) :**

```bash
echo "=== T10 Full Suite ==="
$BUN test 2>&1 | tail -4

echo "=== T11 Files Without Prism Element ==="
$BUN test tests/asbuilt.test.js -t "PC seul" 2>&1 | tail -4

echo "=== T12 No Credential In Any Committed Fixture Output ==="
$BUN test tests/ndb.test.js tests/server.test.js tests/asbuilt.test.js 2>&1 | tail -4
```

**Résultats attendus :**
- T10 : `58 pass`, `0 fail` (53 avant les corrections de la revue, puis 5 tests de non-régression).
- T11 : `0 fail` : `pc.files` sans version ni FSVM, `pc.filesnet` « Non collecté — disponible avec les identifiants Prism Element », partages lus.
- T12 : `0 fail` (toutes les assertions `not.toMatch` sur les secrets `k-…` et `secret` passent).

### Validation réelle sur le lab (à jouer par Julien)

```bash
echo "=== Start The App With A Raw Dump ==="
cd /srv/dev/ultimate-ntnx-asbuilt
DUMP=/tmp/collecte-lab-24.json ASBUILT_TIMEOUT_S=120 npm start
```

Dans l'application : PC, puis PE du cluster qui héberge Files, puis NDB (adresse de l'appliance, compte admin NDB), puis génération avec toutes les sections cochées.

```bash
echo "=== Check Raw Shapes In The Dump ==="
python3 -c "
import json; b=json.load(open('/tmp/collecte-lab-24.json'))
pc=b['pc']['data']
for k in ['v4_file_servers','v4_files_mount_targets','v4_files_snapshot_schedules','v4_files_quota_policies','v4_files_replication_policies']: print(k, json.dumps(pc.get(k))[:600])
for c in b['clusters']: print('vfilers_v1', c['name'], json.dumps(c['data'].get('vfilers_v1'))[:1500])
n=(b.get('ndb') or {}).get('data',{})
for k,v in n.items(): print(k, json.dumps(v)[:600])
print('errors PC', [e['key'] for e in b['pc']['source']['errors']])
print('errors NDB', (b.get('ndb') or {}).get('source',{}).get('errors'))
"
```

**Résultats attendus :**
- Aucune erreur sur `v4_files_*` (ou `v4_files_replication_policies` vide si aucune réplication) ; `vfilers_v1` lu sur le PE hôte : **relever ses vrais champs** (version, FSVM, vCPU, mémoire, réseaux, DNS, NTP, AD) pour corriger les alias de `fileServers()` et resserrer `dropCredentials` en `pick`.
- NDB : aucune erreur ; noms de propriétés réels des profils (CPUS, CORE_PER_CPU, MEMORY_SIZE, VLAN_NAME), `version` des bases, `schedule` des time machines rempli ou non avec `detailed=false`.
- Document : chapitre « Nutanix Database Service » et sections Files remplies ; aucun mot de passe dans le dump (`grep -i pass /tmp/collecte-lab-24.json` ne renvoie que des drapeaux booléens).

### Résultats joués et vérifiés

| Date | Test | Attendu | Observé | Verdict |
|------|------|---------|---------|---------|
| 2026-12-17 | Étape 2 — T1 suite complète (vérificateur indépendant) | 0 fail | 46 pass, 0 fail, 732 assertions | ✅ PASS |
| 2026-12-17 | Étape 2 — T2 collecte avec Files | 0 fail ; six sections Files remplies, quotas décochés | 11 pass ; assertions `pc.files` (version 5.1, Gondor, 3 FSVM), `pc.filesnet`, `pc.filesshares`, `pc.filessnapshots`, `pc.filesreplication`, `pc.filesquotas` présentes | ✅ PASS |
| 2026-12-17 | Étape 2 — T3 secrets et données nominatives | `k-aduser`, `k-adpass`, `k-acl`, `k-mail` absents du bundle | 3 lignes dans le faux Prism ; assertion `not.toMatch` ligne 163 | ✅ PASS |
| 2026-12-17 | Étape 3 — T4 collecte NDB (vérificateur indépendant) | 4 pass, 0 fail | 4 pass, 27 assertions ; secrets `k-…` absents, un seul appel sur refus, endpoint isolé, étape passée | ✅ PASS |
| 2026-12-17 | Étape 3 — T5 route `/api/ndb` | 0 fail | 6 pass, 70 assertions ; 403 sans jeton, collecte 200, refus 502/401, étape passée | ✅ PASS |
| 2026-12-17 | Étape 3 — T6 suite complète | 51 pass, 0 fail | 51 pass, 774 assertions | ✅ PASS |
| 2026-12-17 | Étapes 4 à 6 — suite complète (exécuteur) | 0 fail | 53 pass, 823 assertions | ✅ |
| 2026-12-17 | 🧪 T10 suite complète (vérificateur indépendant) | 53 pass, 0 fail | 53 pass, 0 fail, 823 assertions | ✅ PASS |
| 2026-12-17 | 🧪 T11 Files sans Prism Element | 0 fail | 1 test joué, 0 fail, 62 assertions | ✅ PASS |
| 2026-12-17 | 🧪 T12 aucun secret (NDB, serveur, collecte) | 0 fail | 23 pass, 0 fail, 430 assertions | ✅ PASS |
| 2026-12-17 | Revue adversariale du diff, axe secrets | aucune fuite | aucun constat | ✅ |
| 2026-12-17 | Revue adversariale du diff, axe justesse | — | 5 constats confirmés, 1 réfuté (formes `vfilers` non tableau, traité quand même) | ❌ → corrigé |
| 2026-12-17 | Corrections de la revue + 5 tests de non-régression | `pc.filesnet` « Non configuré » sans serveur ; pas de compte de partages s'ils n'ont pas été lus ; raison « non lus sur le PE » si le PE a répondu ; valeurs seules de `vfilers` tolérées ; adresse NDB nue ; périmètre « NDB » dans le rapport d'écarts | conformes ; suite 58 pass, 0 fail, 832 assertions | ✅ |

## Journal de session

### Session 2026-12-17
- ✅ Fait : cadrage (Q1 à Q7), création de l'issue #24, du plan et de l'issue NKP #25.
- ✅ Fait : Phase 6 (livraison sur main, release après le lab, NDB après le PE, anciennes collectes « Non collecté »).
- ✅ Fait : étape 1 — inventaire (workflow : chercheurs + vérificateurs) : Files v4.0 GA sans détail serveur, repli PE `vfilers` ; NDB v0.9 sans endpoint de version.
- ✅ Fait : étapes 2 à 6, un commit par étape ; vérificateur indépendant PASS aux étapes 2, 3 et aux tests finaux.
- ✅ Fait : revue adversariale du diff ; 5 corrections + tests de non-régression.
- 📋 Prochain : ✅ Validation sur le lab (Files déployé, NDB réel) ; relever la forme réelle de `vfilers_v1` et des propriétés NDB ; puis release 0.5.0.
