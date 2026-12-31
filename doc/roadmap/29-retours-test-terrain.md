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
- [x] Étape 7 — Lot 2 · syslog du Prism Central : collecte et `pc.syslog` (S · standard → Sonnet)
- [x] Étape 8 — Lot 2 · règles Flow en section décochée (M · standard → Sonnet)
- [x] Étape 9 — Lot 2 · overlays, SNAT, préfixes et DNS des VPC (M · standard → Sonnet)
- [x] Étape 10 — Lot 2 · sommaire de la page web et README (XS · standard → Sonnet)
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
| Syslog du PC | Clé `v4_pc_rsyslog`, même chemin que les clusters sous l'extId du PC | Aucun autre endpoint v4 ne porte de syslog (20 namespaces cherchés) ; non prouvé par une source officielle : un refus du PC donne « Non collecté » et son erreur |
| Lecture d'une règle Flow | Par ses champs, pas par son type ; règle Flex lue à part, avec action, portée IP et priorité | Les types `QUARANTINE` et `SHARED_SERVICE` partagent la forme des règles d'application ; une règle Flex porte source, destination, sens et action (refus possible), s'évalue par priorité, et un refus IPv6 seul n'est pas un refus total |
| Colonnes des règles Flow | Source ou destination avant les entités sécurisées | Les entités sécurisées sont souvent les mêmes d'une règle à l'autre : le rapport d'écarts reconnaît d'abord une ligne à ses premières colonnes |
| Clé de ligne du rapport d'écarts | Les lignes qu'aucun préfixe de trois colonnes ne distingue sont leur contenu entier (colonnes communes aux deux collectes) ; les autres gardent leur clé courte | Une règle Flow n'a pas de nom : l'ancien repli (première colonne et rang) désignait de fausses règles dès qu'une ligne était retirée ou que l'ordre changeait. Deux lignes jumelles (VM homonymes) ne doivent pas priver le reste du tableau de ses écarts champ par champ |
| Tables de noms dans le rapport d'écarts | Une liste de groupes absente d'un seul côté est ignorée des deux | Sinon un même groupe sort par son identifiant ici et son nom là, donc en ligne supprimée et ajoutée |
| Groupes Flow | `extId` et `name` seulement, lus en seconde vague quand des politiques existent | Le document n'en dit que le nom ; des politiques lues prouvent que Flow est activé, un 403 sur les groupes est alors un manque de droits et se consigne (les rôles Security Dashboard voient les politiques, pas les groupes). Entity groups : seul le 404 (PC ancien) vaut « aucun », un 503 est une erreur |
| Adresses externes d'un VPC | Colonne « IP externes », chaque adresse dite SNAT ou sans NAT d'après son sous-réseau | Dans les réponses réelles `snatIps` est vide et l'adresse est sous `externalSubnets[].externalIps`, qui n'est une adresse SNAT qu'avec le NAT activé |
| Overlays et clusters | Un overlay (`subnetType`) n'est réparti sur aucun cluster ; `clusterReferenceList` lue | Un overlay externe peut référencer un cluster ; un VLAN d'un virtual switch géré par le PC (AOS 7.3+) ne porte que la liste |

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

Complément du lot 2 (2026-12-31) : relevé croisé sur les spécifications OpenAPI officielles
(`developers.nutanix.com/api/v1/namespaces/<ns>/versions/<v>/yaml`), les collections Ansible et Terraform
officielles et leurs tests d'intégration. Toujours aucune réponse relevée sur une plateforme.

| Hypothèse | Verdict | Ce qui a été lu |
|-----------|---------|-----------------|
| Le syslog du PC se lit sous son extId de cluster | Non prouvé | La spec dit « the cluster identified by clusterExtId » ; `RsyslogModuleName` liste des services propres au PC (`CALM`, `EPSILON`, `FLOW`, `APLOS`, `NCM_AIOPS`) ; aucun exemple officiel. Liste non paginée, 10 serveurs au plus, `modules` facultatif |
| La liste des politiques Flow porte les règles | Confirmé par le schéma | Même modèle que la lecture unitaire ; la source de données Terraform lit `rules` depuis la liste. Aucune réponse réelle avec règles relevée |
| Une règle d'application décrit un seul sens | Confirmé | Erreurs `MIC-30108` et `MIC-30109` du catalogue officiel |
| Règles Flex | Nouveau | microseg v4.3 : `action` (`ALLOW/DENY/REJECT`), `direction` (`IN/OUT/IN_OUT`), `shouldAllowAnySrc/Dst`, `src/destEntityGroupReferences`, `appliedToEntityGroupReferences` |
| Entity groups | Confirmé | `/config/entity-groups` absent de microseg v4.0 : 404 toléré |
| Adresse SNAT d'un VPC | Corrigé | Exemples Ansible : `snat_ips: null`, adresse sous `external_subnets[].external_ips` |
| Un overlay n'a pas de `clusterReference` | Contredit en partie | Refusé à la création d'un overlay interne, accepté pour un overlay externe de VPC de transit ; un VLAN peut n'avoir que `clusterReferenceList` |
| `ipConfig` et `dhcpOptions` dans la liste des sous-réseaux | Confirmé | Tests d'intégration Ansible sur un overlay, sans `$expand` ni `$select` |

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

Lot 2 (étapes 7 à 10). Même procédure (`npx bun test`), mêmes repères « Plan #29 » dans
`tests/asbuilt.test.js`. Le faux Prism sert le syslog sous l'extId du PC, des politiques Flow avec leurs
règles, les groupes d'adresses, de services et d'entités, et, avec l'option `vpcs`, deux VPC, deux overlays
et un VLAN externe.

| Test | Section | Attendu |
|------|---------|---------|
| T9 | `pc.syslog` | `siem-pc · 10.0.0.9 · 6514 · TCP · API_AUDIT (INFO), FLOW (WARNING)` ; `cfg.syslog` du cluster inchangé (`siem · … · 514 · UDP`) ; clé `v4_pc_rsyslog` absente des données du cluster ; clé en erreur : « Non collecté — v4_pc_rsyslog : 404 Not Found » ; lue et vide : « Non configuré » |
| T10 | `pc.flowrules` | Décochée par défaut ; colonnes Politique, Sens, Source ou destination, Entités sécurisées, Services ; `web-app · Entrant · bureaux, ag-unknown · App: SQL · web, TCP 8000-8080` ; `web-app · Entrant · 10.0.5.0/24 · App: SQL · UDP 53, ICMP, ICMP 8/0, ICMP */3` ; `web-app · Sortant · Tout · vdi · Tous` ; `web-app · Intra-groupe (refusé) · — · App: SQL` ; `prod-dev · Isolation · App: SQL · App: AD` ; règles Flex triées par priorité : `zone-dmz · Sortant (autorisé, IPv6, priorité 10) · vdi → Tout · — · Tous` puis `zone-dmz · Entrant (refusé, IPv4, priorité 20) · Tout → vdi · vdi · TCP 22` ; politique livrée avec Flow absente ; en anglais `Inbound`, `Outbound`, `Intra-group (denied)`, `Inbound (denied, IPv4, priority 20)` |
| T11 | `pc.flowrules`, cas vides | Politiques sans champ `rules` : « Non collecté — règles absentes de la liste des politiques » ; `rules: []` : « Non configuré » ; Flow non activé (403) : « Non configuré », groupes non interrogés et dits vides, aucune erreur de collecte |
| T12 | Groupes Flow | Bundle : `{ extId, name }` seulement ; `k-creator` absent ; groupes refusés (403) alors que les politiques répondent : trois erreurs de collecte, identifiants dans le tableau et note « Groupes désignés par leur identifiant : liste non lue (…) » ; identifiant inconnu d'une liste lue : pas de note ; entity groups en 404 : liste vide sans erreur ; en 503 : erreur de collecte `v4_entity_groups` |
| T13 | `pc.vpcs` | Colonne « IP externes » ; `vpc-prod · REGULAR · ext-nat, ext-routed · 203.0.113.5 (SNAT), 198.51.100.7 (sans NAT) · 10.1.0.0/16, fd00::/48 · 10.0.0.2` ; `vpc-dev · — · sub-gone · 192.0.2.9` (sous-réseau externe non lu : adresse sans qualificatif) ; en anglais `(no NAT)` |
| T14 | `pc.vpcsubnets` | Juste après `pc.vpcs` ; `vpc-dev · transit` (overlay externe d'un VPC de transit) ; `vpc-prod · app · 10.1.2.0/24, fd00:1::/64 · 10.1.2.1, fd00:1::1` (double pile) ; `vpc-prod · web · 10.1.1.0/24 · 10.1.1.1 · 10.1.1.10 – 10.1.1.99, 10.1.1.150 – 10.1.1.199 · 10.1.0.2` ; sans VPC : « Non configuré » ; VPC mais sous-réseaux non lus : « Non collecté — sous-réseaux non lus (v4_subnets) » ; liste des VPC vide mais overlays lus : overlays listés sous la référence de leur VPC ; liste des VPC en erreur : « Non collecté — v4_vpcs : HTTP 500 » |
| T15 | Répartition par cluster | Un overlay ne rejoint les réseaux d'aucun cluster, même seul cluster du parc, même s'il en référence un ; un VLAN désigné par `clusterReferenceList` seule est rattaché ; `cfg.networks` de Gondor : `ext-nat · 100 · 203.0.113.0 · 24` et `ext-routed · 101` ; schéma `cfg.vnet` : mêmes deux réseaux, pas d'overlay |
| T17 | Rapport d'écarts | Collecte sans listes de groupes (export d'une version précédente) contre collecte complète : aucun écart sur `pc.flowrules` ; trois règles de même politique, sens et extrémité rendues dans un autre ordre : aucun écart ; la première retirée : une seule ligne « Ligne supprimée » ; deux VM homonymes et une troisième dont l'adresse change : un seul écart, sur le champ de la troisième ; lignes jumelles et colonne présente d'un seul côté : aucun écart, même quand cette colonne distingue les jumelles ; un troisième homonyme ajouté : une seule « Ligne ajoutée » |
| T16 | Page web | « Remote Syslog » au chapitre Prism Central, « Flow Network Security Policy Rules » en option, « Flow VPC Subnets » ; test du site vert |

### Résultats joués et vérifiés

| Date | Test | Attendu | Observé | Verdict |
|------|------|---------|---------|---------|
| 2026-12-31 | Base avant modification, `npx bun test` | Tout vert | 62 pass, 0 fail, 858 expect() | ✅ PASS |
| 2026-12-31 | Lot 1, `npx bun test` (exécuteur) | 0 fail, T1 à T8 | 62 pass, 0 fail, 872 expect() | ✅ PASS |
| 2026-12-31 | Lot 1, vérificateur indépendant : suite, sept tableaux rendus (PC seul fr et en, avec PE), page web | T1 à T8 ; aucune erreur de collecte sur les clés du lot | 62 pass, 0 fail ; 21 tableaux identiques à l'attendu ; `cfg.bonds` hors catalogue ; « Bonds et uplinks » absent du site | ✅ PASS |
| 2026-12-31 | Revue indépendante du diff, axe justesse | Aucun défaut | 6 constats confirmés : note Files reprise par le rapport d'écarts ; raison fausse quand le PE a répondu sans la version ; VM non protégée comptée par sa catégorie ; 0 VM sur un parc non AHV ; 0 VG si `$expand` est ignoré ou sans catégorie ; ligne en double sans bridge ni interface | ❌ → corrigé |
| 2026-12-31 | Corrections de la revue + 7 assertions de non-régression | Chaque assertion échoue sur le code d'avant la revue, passe après | Avant : 4 tests en échec ; après : 63 pass, 0 fail, 880 expect() ; sept tableaux rendus inchangés (auto-contrôle, même contexte) | ✅ PASS |
| 2026-12-31 | Lot 2, `npx bun test` (exécuteur), après le relevé croisé | 0 fail, T9 à T16 | 63 pass, 0 fail, 914 expect() | ✅ PASS |
| 2026-12-31 | Lot 2, vérificateur indépendant : suite, T9 à T16 rejoués par ses propres scripts (faux Prism par défaut, avec VPC, sans Flow ; fr et en), page web, .docx toutes sections | T9 à T16 ; titres et cellule « Entrant (refusé) » dans le .docx | 63 pass, 0 fail, 914 expect() ; T9 à T16 PASS cellule par cellule ; .docx de 93 sections conforme ; `k-creator` absent des trois bundles | ✅ PASS |
| 2026-12-31 | Lot 2, relecture indépendante en quatre axes (formes Flow, états vides, régressions, VPC et données du bundle), puis vérification contradictoire | Aucun défaut | 14 constats : 12 confirmés, 1 plausible, 1 réfuté (antérieur). Portée IP et priorité des règles Flex non lues ; moitié IPv6 d'un overlay double pile perdue ; faux écarts de règles face à un export antérieur ; règles mal appariées par le rapport d'écarts ; 403 des groupes pris pour « aucun » ; overlays muets si la liste des VPC est vide ; overlay dessiné sur le virtual switch d'un cluster ; code ICMP sans type | ❌ → corrigé |
| 2026-12-31 | Corrections de la relecture du lot 2 + tests de non-régression (T10 à T15 mis à jour, T17) | Chaque test échoue sur le code d'avant correction, passe après | Avant : 5 tests en échec ; après : 64 pass, 0 fail, 929 expect() | ✅ PASS |
| 2026-12-31 | Seconde relecture, limitée aux corrections du lot 2, puis vérification contradictoire | Aucun défaut | 5 constats : 4 confirmés, 1 réfuté (inatteignable). Deux lignes jumelles faisaient perdre à tout le tableau ses écarts champ par champ ; une colonne présente d'un seul côté séparait des lignes identiques ; overlays rangés sous des identifiants quand la liste des VPC est en erreur ; 503 des entity groups pris pour « aucun » | ❌ → corrigé |
| 2026-12-31 | Corrections de la seconde relecture + tests de non-régression (T12, T14, T17 complétés) | Chaque test échoue sur le code d'avant correction, passe après | Avant : 3 tests en échec ; après : 65 pass, 0 fail, 937 expect() | ✅ PASS |
| 2026-12-31 | Troisième relecture, limitée aux corrections de la seconde (deux axes), puis vérification contradictoire | Aucun défaut | Axe collecte et sections : aucun constat. Axe rapport d'écarts : 1 constat confirmé (antérieur, correction incomplète) — la clé courte comptait encore une colonne absente d'un côté : deux serveurs Files homonymes relus avec le Prism Element sortaient tous en lignes supprimées et ajoutées | ❌ → corrigé |
| 2026-12-31 | Correction (clé prise dans les seules colonnes communes) + test de non-régression (T17) + tirage de 100 000 tableaux identiques des deux côtés (ordre changé, colonne en plus) | Le test échoue sur le code d'avant, passe après ; aucun écart sur des tableaux identiques | Avant : 1 test en échec ; après : 65 pass, 0 fail, 939 expect() ; 0 faux écart sur 100 000 tirages | ✅ PASS |

## Journal de session

### Session 2026-12-30
- ✅ Fait : cadrage des huit retours, relevé du code, issue #29 et plan créés.
- 🚧 Risque : rien n'est vérifiable sur le lab, la validation réelle passe par le testeur.

### Session 2026-12-31 (lot 2)
- ✅ Fait : lot 1 commité en local, un commit par étape (décision de l'opérateur), puis lot 2 lancé.
- ✅ Fait : étapes 7 à 10. `pc.syslog` (clé `v4_pc_rsyslog`), `pc.flowrules` décochée (lecture des règles par
  leurs champs, groupes par leur nom), `pc.vpcs` complétée et `pc.vpcsubnets`, overlays hors des réseaux de
  cluster, `clusterReferenceList` lue, sommaire du site et README.
- ✅ Fait : relevé croisé des trois hypothèses d'API sur les spécifications OpenAPI et les collections
  officielles (tableau « Complément du lot 2 ») ; trois corrections avant relecture (règles Flex, adresses
  externes des VPC, `clusterReferenceList`).
- ✅ Fait : vérificateur indépendant PASS (T9 à T16, suite, .docx) ; relecture en quatre axes, 14 constats,
  12 confirmés par vérification contradictoire et corrigés avec leurs tests de non-régression.
- ✅ Fait : seconde relecture des corrections, 4 constats confirmés et corrigés (clé de ligne du rapport
  d'écarts, liste des VPC en erreur, 503 des entity groups), tests à l'appui ; troisième relecture de ces
  corrections : un dernier constat sur la clé de ligne, corrigé (65 pass, 0 fail, 939 expect()).
- 🚧 Risque : le syslog du PC par son extId n'est prouvé par aucune source officielle ; aucune réponse réelle
  de règles Flow ni d'overlay n'a été relevée. La validation passe par le testeur.
- 🚧 Hors plan, constaté par la relecture : une liste de sections enregistrée avant cette version rouvre les
  nouvelles sections décochées (`writeInputs`, `web/app.js`), contre la règle 1 de `template.js`. Antérieur.
- ✅ Fait : lot 2 commité, un commit par étape ; `main` poussé ; releases v0.6.1 (lot 1) puis v0.7.0 (lot 2)
  publiées, CI verte sur les deux tags (tests, binaires, installeurs Windows). Aucun correctif différentiel
  (`.patch`) joint à ces deux releases : la mise à jour de l'application télécharge l'archive entière.
- 📋 Prochain : retest par le testeur sur la v0.7.0, puis étapes 🧪 Tests et ✅ Validation.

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
