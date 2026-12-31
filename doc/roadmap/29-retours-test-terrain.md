---
plan:
  id: '29'
  name: 29-retours-test-terrain.md
  link: https://github.com/Exe64/ultimate-ntnx-asbuilt/blob/main/doc/roadmap/29-retours-test-terrain.md
status: active
date: 2026-12-30
description: >
  Retours d'un test de la v0.6.0 sur une plateforme réelle : champs vides corrigés (compression, politiques de
  protection, Files), doublons supprimés (comptes, bonds), syslog du PC, règles Flow et overlays des VPC ajoutés.
priority: high
complexity: L
intent: null
scope:
  modules:
    - engine/asbuilt/
    - server/prism/
    - tests/
    - site/
issue:
  id: 29
  url: https://github.com/Exe64/ultimate-ntnx-asbuilt/issues/29
---

# [🩹] Plan #29 - Retours de test terrain

## Objectif

Un test de la v0.6.0 sur une plateforme réelle a relevé huit points. Le document ne doit plus répéter une
information, ni laisser vide une colonne que la plateforme sait remplir, et il doit décrire le syslog du
Prism Central, les règles Flow et les overlays des VPC.

## Périmètre

Numéros de section tels que vus dans le document testé.

### Inclus

Lot 1, défauts et doublons (release 0.6.1) :
- 5.10 `cfg.containeropts` : compression vide. `containerFromV4` lit `compressionEnabled`, nom à vérifier
  (probablement `isCompressionEnabled`) ; afficher « Inline » ou « Post-process (délai) ».
- 2.12 `pc.dataprotection` : catégories en « Clé: valeur » et non en identifiant ; RPO et rétention lus sous
  `replicationConfigurations[0].scheduleConfig`, nom jamais vérifié ; colonnes « VM protégées » et « VG protégés ».
- 4.1 `pc.files` : version, cluster, FSVM, vCPU, mémoire vides. Ils ne viennent que de `vfilers_v1` (Prism
  Element), lu par alias. Les remplir selon l'inventaire ; sans donnée du PE, retirer ces colonnes et le dire
  (« disponible avec les identifiants Prism Element ») plutôt que des tirets.
- 2.7 `pc.identity` : comptes locaux retirés, ils restent en 3.6 `sec.localusers`. La 2.7 garde annuaires,
  groupes et comptes d'annuaire.
- 5.3.5 `cfg.vswitches` / 5.3.6 `cfg.bonds` : un seul tableau « Réseau détaillé » par nœud (virtual switch,
  bridge, bond, mode, LACP, MTU, uplinks) ; `cfg.bonds` supprimée.

Lot 2, compléments (release 0.7.0) :
- Syslog du Prism Central : `pc.syslog`, cochée. `v4_rsyslog` n'est lu que pour les clusters.
- Flow : règles des politiques de sécurité, section décochée, une ligne par règle (politique, sens, entités
  sécurisées, source ou destination, services) ; groupes d'adresses et de services par leur nom.
- VPC : overlays par VPC (plage, passerelle, DHCP, DNS), SNAT, préfixes routables, au chapitre Prism
  Central à la suite de `pc.vpcs`.
- Sommaire de la page web et README.

### Hors scope
- Liste nominative des VM et VG protégés (seul le nombre est demandé).
- VPC répétés dans le chapitre de chaque cluster : un VPC est un objet du Prism Central.
- Export de collecte du testeur : non disponible.

## Étapes

- [x] Étape 1 — Inventaire des formes (spec v4, puis lab pour ce qu'il a) : politiques de protection, containers, règles microseg et groupes, overlays et VPC, rsyslog du PC, associations de catégories, détail serveur Files (API files récentes, `vfilers`) (M · standard → Sonnet)
- [x] Étape 2 — Lot 1 · 5.10 : compression et son délai (XS · standard → Sonnet)
- [x] Étape 3 — Lot 1 · 2.12 : catégories en clair, RPO, rétention, VM et VG protégés (M · standard → Sonnet)
- [x] Étape 4 — Lot 1 · 4.1 : colonnes Files remplies, ou retirées avec mention (S · standard → Sonnet)
- [x] Étape 5 — Lot 1 · 2.7 : comptes locaux retirés (XS · standard → Sonnet)
- [x] Étape 6 — Lot 1 · 5.3.5 / 5.3.6 : fusion, `cfg.bonds` supprimée ; listes de sections enregistrées, comparaison de collectes, sommaire du site (S · standard → Sonnet)
- [ ] Étape 7 — Lot 2 · syslog du Prism Central : collecte et `pc.syslog` (S · standard → Sonnet)
- [ ] Étape 8 — Lot 2 · règles Flow en section décochée (M · standard → Sonnet)
- [ ] Étape 9 — Lot 2 · overlays, SNAT, préfixes et DNS des VPC (M · standard → Sonnet)
- [ ] Étape 10 — Lot 2 · sommaire de la page web et README (XS · standard → Sonnet)
- [ ] 🧪 Tests — Rédiger et exécuter la procédure de test
- [ ] ✅ Validation — Vérifier les résultats des tests et clôturer

## Décisions techniques

| Décision | Choix retenu | Justification |
|----------|-------------|---------------|
| Doublon des comptes | Locaux seulement en 3.6 | Décision du 2026-12-30 ; la 2.7 garde ce que la 3.6 ne dit pas |
| Doublon réseau | Fusion dans `cfg.vswitches`, `cfg.bonds` supprimée | Décision du 2026-12-30 ; même maille (un nœud par ligne) |
| Place des VPC | Chapitre Prism Central | Décision du 2026-12-30 ; un VPC peut couvrir plusieurs clusters |
| Règles Flow | Section décochée par défaut | Demande du testeur : peut être long |
| Releases | 0.6.1 après le lot 1, 0.7.0 après le lot 2 | Décision du 2026-12-30 ; les corrections sont revalidées sans attendre les ajouts |
| Données de référence | Spec v4 et fixtures | Le lab n'a ni politique de protection, ni politique Flow, ni VPC, ni Files ; pas d'export du testeur |

## Inventaire (étape 1)

Source : modèles des SDK Python officiels publiés sur PyPI au 2026-12-30 (datapolicies 4.3.3, clustermgmt
4.4.2, microseg 4.3.3, networking 4.4.3, prism 4.4.3, files 4.0.1, volumes 4.3.3). Rien n'a pu être relevé
sur une plateforme : le lab ne porte aucun de ces objets.

| Objet | Forme relevée | Écart avec le code |
|-------|---------------|--------------------|
| `ProtectionPolicy` | `categoryIds: [str]`, `replicationLocations[{label, domainManagerExtId, isPrimary}]`, `replicationConfigurations[{sourceLocationLabel, remoteLocationLabel, schedule}]` | Le code lit `scheduleConfig` |
| `Schedule` | `recoveryPointType`, `recoveryPointObjectiveTimeSeconds`, `retention`, `syncReplicationAutoSuspendTimeoutSeconds` | — |
| `retention` | `LinearRetention {local, remote}` (nombres) ou `AutoRollupRetention {local, remote: {snapshotIntervalType, frequency}}` | Le code lit `retention.localRetentionCount` |
| `StorageContainer` | `isCompressionEnabled`, `compressionDelaySecs`, `erasureCode` et `cacheDeduplication` (`NONE/OFF/ON`), `onDiskDedup` (`NONE/OFF/POST_PROCESS`), `logicalExplicitReservedCapacityBytes` | Le code lit `compressionEnabled` et `explicitReservedCapacityBytes` |
| `Category` | `associations[{resourceType, count}]` avec `$expand=associations` ; `resourceType` connaît `VM` et `VOLUMEGROUP` | Associations non lues |
| `VolumeGroup` | Pas de catégories dans la liste ; `/volume-groups/{id}/category-associations` à l'unité | — |
| `FileServer` (files 4.0.1, dernière version) | `name`, `extId` seulement | Confirme le plan #24 : le détail ne vient pas du PC |
| `RsyslogServer` | `/clustermgmt/…/clusters/{clusterExtId}/rsyslog-servers` : `serverName`, `ipAddress`, `port`, `networkProtocol`, `modules[{name, logSeverityLevel}]` | Le PC est un cluster de `v4_clusters`, exclu de la boucle |
| `NetworkSecurityPolicy` | `rules[{type, description, spec}]` dans la liste ; `ApplicationRuleSpec` : `securedGroupCategoryReferences`, `src/destCategoryReferences`, `src/destAllowSpec` (`ALL/NONE`), `src/destSubnet`, `src/destAddressGroupReferences`, `serviceGroupReferences`, `isAllProtocolAllowed`, `tcpServices/udpServices [{startPort, endPort}]`, `icmpServices` ; `IntraEntityGroupRuleSpec` : `securedGroupAction` ; `TwoEnvIsolationRuleSpec` : `firstIsolationGroup`, `secondIsolationGroup` | Règles non lues |
| `AddressGroup`, `ServiceGroup` | `/microseg/…/config/address-groups`, `/service-groups` : `name`, adresses ou ports | Non collectés |
| `Vpc` | `snatIps`, `externallyRoutablePrefixes`, `commonDhcpOptions`, `externalSubnets[{subnetReference, externalIps}]` | Seuls nom, type et sous-réseaux externes sont affichés |
| `Subnet` | `subnetType` (`OVERLAY/VLAN`), `vpcReference`, `ipConfig[{ipv4: {ipSubnet, defaultGatewayIp, poolList}}]`, `dhcpOptions.domainNameServers` | Overlays non rattachés à leur VPC |

## Tests

Mode `autonomous`. Le lab ne porte aucun des objets concernés : les sections se vérifient sur des fixtures
écrites d'après la spec (étape 1), puis sur la plateforme du testeur après chaque release.

### Prérequis pour les tests

```bash
echo "=== Go To The Repository ==="
cd /srv/dev/ultimate-ntnx-asbuilt

echo "=== Install Dependencies From The Lockfile ==="
npm ci
```

### Procédure de test

Lot 1 (étapes 2 à 6). Tout se joue sur le faux Prism des tests (`tests/fixtures/fakePrism.js`), dont les
réponses suivent les formes de l'inventaire.

```bash
echo "=== Run The Whole Test Suite ==="
npx bun test
```

**Résultats attendus :** `0 fail`. Les assertions du lot 1 sont dans `tests/asbuilt.test.js` (repère « Plan #29 ») :

| Test | Section | Attendu |
|------|---------|---------|
| T1 | `cfg.containeropts` | `Post-process (1 h)` (délai 3600 s), `Inline` (délai 0), `Non` (désactivée) |
| T2 | `cfg.containers` | Capacité réservée `1.00 To` lue sous `logicalExplicitReservedCapacityBytes` |
| T3 | `pc.dataprotection` | `Gold · App: SQL · 1 h · local 24, distant 12 · 3 · 3` ; `Rollup · App: AD · 15 min · local 7 j, distant 4 sem. · 0 · 0` ; `Sync · Hosts: Fast, cat-unknown · Synchrone · — · 0 · 0` ; sans associations lues, VG vide et non 0 ; `k-noise` absent du bundle |
| T4 | `pc.files` sans PE | Colonnes sans « Version » ; `files01 · Gondor · 3 · 4 · 12.00 Go · 2` ; note « Version : disponible avec les identifiants Prism Element. » ; note absente en « sans retouche » ; note présente dans le .docx anglais |
| T5 | `pc.files` avec PE | `files01 · 5.1 · Gondor · 3 · 4 · 12.00 Go · 2`, sans note |
| T6 | `pc.identity`, `sec.localusers` | Seul `gandalf@gondor.local` (LDAP) en 2.7 ; `admin` en 3.6 seulement |
| T7 | `cfg.vswitches` | `vs0 · gondor-1 · br0 · br0-up · Balance-TCP (LACP) · Négocié · 9000 · eth0 (25G)` ; `cfg.bonds` absente du catalogue ; identifiant `cfg.bonds` d'une liste enregistrée ignoré ; bond gardé si les virtual switches ne sont pas lus |
| T8 | Page web | Sommaire sans « Bonds et uplinks », test du site vert |

Le vérificateur lit en plus les sept tableaux rendus par un script de lecture ponctuel (collecte sur le faux
Prism, PC seul en français et en anglais, puis avec le Prism Element), non conservé dans le dépôt.

### Résultats joués et vérifiés

| Date | Test | Attendu | Observé | Verdict |
|------|------|---------|---------|---------|
| 2026-12-31 | Base avant modification, `npx bun test` | Tout vert | 62 pass, 0 fail, 858 expect() | ✅ PASS |
| 2026-12-31 | Lot 1, `npx bun test` (exécuteur) | 0 fail, T1 à T8 | 62 pass, 0 fail, 872 expect() | ✅ PASS |
| 2026-12-31 | Lot 1, vérificateur indépendant : suite, sept tableaux rendus (PC seul fr et en, avec PE), page web | T1 à T8 ; aucune erreur de collecte sur les clés du lot | 62 pass, 0 fail ; 21 tableaux identiques à l'attendu ; `cfg.bonds` hors catalogue ; « Bonds et uplinks » absent du site | ✅ PASS |
| 2026-12-31 | Revue indépendante du diff, axe justesse | Aucun défaut | 6 constats confirmés : note Files reprise par le rapport d'écarts ; raison fausse quand le PE a répondu sans la version ; VM non protégée comptée par sa catégorie ; 0 VM sur un parc non AHV ; 0 VG si `$expand` est ignoré ou sans catégorie ; ligne en double sans bridge ni interface | ❌ → corrigé |
| 2026-12-31 | Corrections de la revue + 7 assertions de non-régression | Chaque assertion échoue sur le code d'avant la revue, passe après | Avant : 4 tests en échec ; après : 63 pass, 0 fail, 880 expect() ; sept tableaux rendus inchangés (auto-contrôle, même contexte) | ✅ PASS |

## Journal de session

### Session 2026-12-30
- ✅ Fait : cadrage des huit retours, relevé du code, issue #29 et plan créés.
- 🚧 Risque : rien n'est vérifiable sur le lab, la validation réelle passe par le testeur.

### Session 2026-12-31
- ✅ Fait : étape 1, inventaire sur les SDK officiels (tableau « Inventaire »).
- ✅ Fait : étapes 2 à 6 (lot 1). Compression et réserve lues sous leur nom v4 ; politiques de protection
  (catégories, `schedule`, VM par `protectionPolicyState`, VG par associations de catégories) ; Files complété
  par l'inventaire des VM (FSVM `NTNX-<serveur>-<n>`), note de tableau pour ce que seul le PE sait ; comptes
  locaux retirés de 2.7 ; bonds fusionnés dans « Réseau détaillé », `cfg.bonds` supprimée.
- ✅ Fait : vérificateur indépendant PASS ; revue du diff, 6 constats corrigés (comptes de VM et de VG jamais
  affirmés sans être sus, raison de la note Files, note hors du rapport d'écarts, bond rapproché par son
  virtual switch).
- 📋 Prochain : commit du lot 1 et release 0.6.1 (décision de l'opérateur), puis lot 2 (étapes 7 à 10).
