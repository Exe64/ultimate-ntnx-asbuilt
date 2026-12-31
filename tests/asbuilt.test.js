import { test, expect } from 'bun:test';
import fs from 'node:fs';
import path from 'node:path';
import JSZip from 'jszip';
import * as docx from 'docx';
import { collectPcBundle, collectPes } from '../server/bundle.js';
import { mapLimit, HOST_CONCURRENCY } from '../server/prism/collect.js';
import { partitionPcData } from '../server/prism/projection.js';
import { buildAsBuiltModel } from '../engine/asbuilt/asBuiltModel';
import { normalizeCluster } from '../engine/asbuilt/normalize';
import { generateAsBuiltDocx } from '../engine/asbuilt/exportAsBuiltDocx';
import { cleanModel } from '../web/clean';
import { compareCollections } from '../engine/asbuilt/compare';
import { SECTIONS } from '../engine/asbuilt/sections';
import { withDiagrams, renderDiagram } from '../web/diagrams';
import * as lab from './fixtures/lab';
import { startFakePrism } from './fixtures/fakePrism';
import { bundle as fixtureBundle, project } from '../engine/asbuilt/__fixtures__/middleEarth';

const TEMPLATE = fs.readFileSync(path.resolve(import.meta.dir, '../assets/asbuilt-default.docx'));

const textOf = async (buf) =>
  (await (await JSZip.loadAsync(buf)).file('word/document.xml').async('string')).replace(/<[^>]+>/g, '');

test('fixture de référence → .docx rempli, sans marqueur résiduel', async () => {
  const model = buildAsBuiltModel({ bundle: fixtureBundle, project, lang: 'fr' });
  const buf = await generateAsBuiltDocx(docx, model, { template: TEMPLATE, outputType: 'nodebuffer', lang: 'fr' });
  const text = await textOf(buf);
  expect(text).toContain('MiddleEarth');
  expect(text).not.toContain('{{');
  expect(text).toContain('Non collecté');

  const clean = await textOf(await generateAsBuiltDocx(docx, cleanModel(model), { template: TEMPLATE, outputType: 'nodebuffer', lang: 'fr' }));
  expect(clean).toContain('MiddleEarth');
  // Le journal de collecte, lui, garde le droit de dire qu'une cible n'a pas répondu.
  expect(clean.split('Journal de collecte')[0]).not.toContain('Non collecté');
  // Lu mais vide : c'est un fait sur la plateforme, il reste dit.
  expect(clean).toContain('Non configuré');

  // Seuls les tableaux à colonnes ont une ligne d'en-tête ; un tableau clé/valeur n'en a pas.
  const xml = await (await JSZip.loadAsync(buf)).file('word/document.xml').async('string');
  const looks = xml.match(/<w:tblLook[^>]*>/g) || [];
  const headerless = looks.filter(l => /w:firstRow="(0|false)"/.test(l)).length;
  expect(headerless).toBe(model.sections.filter(x => x.kind === 'kv' && !x.empty).length);
  expect(looks.length - headerless).toBe(model.sections.filter(x => x.kind === 'table' && !x.empty).length);
  // En-têtes en blanc : par un style de paragraphe du template, que la couleur de « Normal » ne masque pas.
  expect((xml.match(/<w:tblHeader\/>[\s\S]*?<w:pStyle w:val="AsBuiltTableHeader"\/>/g) || []).length).toBe(looks.length - headerless);
  const styles = await (await JSZip.loadAsync(buf)).file('word/styles.xml').async('string');
  expect(styles).toMatch(/w:styleId="AsBuiltTableHeader">[\s\S]*?<w:color w:val="FFFFFF"\/>/);
});

test('page de garde et sommaire du template par défaut dans la langue du document', async () => {
  const text = async (lang) => textOf(await generateAsBuiltDocx(docx, buildAsBuiltModel({ bundle: fixtureBundle, project, lang }),
    { template: TEMPLATE, outputType: 'nodebuffer', lang }));
  const en = await text('en');
  expect(en).toContain('Document date:');
  expect(en).toContain('Contents — right-click');
  for (const fr of ['Date du document', 'Sommaire', 'Mettre à jour']) expect(en).not.toContain(fr);
  const fr = await text('fr');
  expect(fr).toContain('Date du document :');
  expect(fr).toContain('Sommaire — clic droit');
});

test('sections vides qualifiées : « sans retouche » ne retire que le non collecté', () => {
  const model = buildAsBuiltModel({ bundle: fixtureBundle, project, lang: 'fr', integrator: 'Orbis Systèmes' });
  const kinds = (m) => Object.groupBy(m.sections.filter(s => s.empty), s => s.emptyKind);
  const before = kinds(model), after = kinds(cleanModel(model));
  expect(before.uncollected.length).toBeGreaterThan(0);
  expect(before.unconfigured.length).toBeGreaterThan(0);
  expect(after.uncollected).toBeUndefined();
  expect(after.unconfigured.map(s => s.id)).toEqual(before.unconfigured.map(s => s.id));
  // Une erreur de collecte se dit avec sa clé ; elle ne passe pas pour une absence de configuration.
  expect(model.sections.find(s => s.id === 'host.firmware').emptyText).toMatch(/Non collecté — v4_lcm_entities/);
  // La présentation nomme le client et l'intégrateur saisis.
  expect(model.sections.find(s => s.id === 'intro.presentation').text).toMatch(/pour ACME par les équipes d'Orbis Systèmes/);
});

// Faux Prism en HTTPS auto-signé : PC (v4) et PE (v2) sur le même port.
test('collecte sur un Prism auto-signé → bundle → .docx', async () => {
  const prism = startFakePrism();
  const { seen } = prism;

  try {
    const creds = { pcHost: prism.host, pcUser: 'admin', ignoreSSL: true };
    // Un mot de passe faux coûte un seul échec de connexion, pas un par collecteur : le compte ne se verrouille pas.
    let before = seen.length;
    await expect(collectPcBundle({ ...creds, pcPass: 'faux' })).rejects.toThrow(/401/);
    expect(seen.length - before).toBe(1);

    // Étape 1 : le PC seul déclare ses clusters, sans toucher aux Prism Element.
    const bundle = await collectPcBundle({ ...creds, pcPass: 'secret' });
    expect(bundle.clusters.map(c => [c.name, c.address, c.source.kind])).toEqual([['Gondor', creds.pcHost, 'absent']]);
    expect(seen.some(p => p.includes('/PrismGateway/'))).toBe(false);

    // Étape 2 : un PE refusé le dit et se retente ; avec ses identifiants, il complète le bundle.
    before = seen.length;
    expect((await collectPes(bundle, [{ extId: 'c-1', user: 'admin', pass: 'faux' }]))['c-1']).toMatch(/401/);
    expect(seen.length - before).toBe(1);
    expect(bundle.clusters[0].source.kind).toBe('absent');
    expect(await collectPes(bundle, [{ extId: 'c-1', user: 'admin', pass: 'secret' }])).toEqual({ 'c-1': null });
    expect(bundle.clusters[0].source.kind).toBe('live');
    expect(bundle.clusters[0].data.hosts_v2.entities[0].serial).toBe('SN-42');
    // Chemins vérifiés sur le lab : SNMP par cluster, politiques dans `datapolicies`, pools en v1.
    expect(bundle.clusters[0].data.v4_snmp.data[0].username).toBe('snmpuser');
    expect(JSON.stringify(bundle)).not.toMatch(/k-auth|k-priv|k-pcpass|k-peauth|k-pepriv/);
    expect(bundle.pc.data.v4_protection_policies.data[0].name).toBe('Gold');
    expect(bundle.clusters[0].data.storage_pools_v2.entities[0].storagePoolUuid).toBe('sp-1');
    expect(seen.some(p => p.startsWith('/api/datapolicies/'))).toBe(true);

    // Fiche du Prism Central (plan #10) : domain-manager, VM du PC par son IP, composants LCM du PC.
    const sheet = buildAsBuiltModel({ bundle, lang: 'fr' }).sections;
    const kv = (id) => Object.fromEntries(sheet.find(x => x.id === id).rows.map(r => [r.label, r.value]));
    const cells = (id) => sheet.find(x => x.id === id).rows.map(r => r.cells);
    expect(kv('pc.info')).toMatchObject({ Nom: 'PC', FQDN: 'pc.gondor.local', Version: 'pc.7.5', Taille: 'Small', 'Déploiement': 'Une VM', 'Cluster hôte': 'Gondor' });
    expect(kv('pc.addressing')).toMatchObject({ 'Adresse virtuelle': '10.0.0.40', 'IP des VM': '10.0.0.50', DNS: '10.0.0.2', NTP: 'pool.ntp.org' });
    expect(cells('pc.resources')).toEqual([['PCVM-1', '10.0.0.50', 6, '26.00 Go', '500.00 Go']]);
    // SNMP : la v4 l'emporte ; sans elle, le PE est lu sous `snmpUsers` (forme réelle de /v1/snmp, vue sur le lab).
    const snmpOf = (b) => buildAsBuiltModel({ bundle: b, lang: 'fr', enabled: null }).sections.find(x => x.id === 'cfg.snmp').rows.map(r => r.cells);
    expect(snmpOf(bundle)[0][0]).toBe('snmpuser');
    const peOnly = structuredClone(bundle);
    for (const c of peOnly.clusters) delete c.data.v4_snmp;
    expect(snmpOf(peOnly)).toEqual([['peuser', 'AES', 'SHA']]);
    expect(cells('pc.versions')).toEqual([['Prism Central', 'pc.7.5'], ['NCC', '5.1']]);
    const order = sheet.filter(x => x.chapter === 'pc').map(x => x.id);
    expect(order.slice(0, 5)).toEqual(['pc.overview', 'pc.info', 'pc.addressing', 'pc.resources', 'pc.versions']);
    expect(seen.some(p => p.includes('/PrismGateway/'))).toBe(true);

    // Plan #6 : nouvelles sections, et aucun secret (clé du certificat, secret CHAP, mot de passe du proxy).
    expect(JSON.stringify(bundle)).not.toMatch(/k-sslkey|k-sslpass|k-chap|k-proxy/);
    expect(cells('cfg.syslog')).toEqual([['siem', '10.0.0.9', 514, 'UDP', 'AUDIT (INFO)']]);
    // Revue du plan #29 : un compte ne s'affirme que s'il est su.
    const dp = (pcData) => buildAsBuiltModel({ bundle: { ...bundle, pc: { ...bundle.pc, data: { ...bundle.pc.data, ...pcData } } }, lang: 'fr' }).sections
      .find(x => x.id === 'pc.dataprotection').rows.map(r => r.cells.slice(4));
    const vmsOf = (...more) => ({ v4_vms: { data: [...bundle.pc.data.v4_vms.data, ...more] } });
    // Une VM qui porte la catégorie mais se déclare non protégée ne compte pas.
    expect(dp(vmsOf({ name: 'ad-02', categories: [{ extId: 'cat-dc' }], protectionType: 'UNPROTECTED' }))[1]).toEqual([0, 0]);
    // Un autre hyperviseur dans le parc : ses VM ne sont pas dans `v4_vms`, zéro ne prouve rien.
    expect(dp({ v4_clusters: { data: bundle.pc.data.v4_clusters.data.map(c => ({ ...c, config: { ...c.config, hypervisorTypes: ['ESXI'] } })) } }).map(r => r[0])).toEqual([3, null, null]);
    // `$expand` ignoré (aucun champ `associations`) : volume groups non comptés.
    expect(dp({ v4_category_associations: { data: [{ extId: 'cat-sql' }] } }).map(r => r[1])).toEqual([null, null, null]);
    // Politique sans catégorie : rien à compter par catégorie.
    expect(dp({ v4_protection_policies: { data: [{ extId: 'pp-x', name: 'Explicit' }] } })).toEqual([[0, null]]);
    expect(cells('cfg.proxy')).toEqual([['proxy', '10.0.0.8', 3128, 'HTTP, HTTPS', 'svc']]);
    expect(kv('cfg.certificate')).toMatchObject({ Sujet: 'CN=localhost', 'Émetteur': 'CN=localhost', 'Algorithme de clé': 'RSA_2048' });
    expect(kv('cfg.certificate')["Valide jusqu'au"]).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    // Au repos : avec le PE, `/v1/data_at_rest_encryption` fait foi (plan #19) — ici rien de chiffré,
    // malgré `encrypted: true` en v2. En transit : champ absent en v4, la v2 du PE fait foi. KMS lus
    // sur le PC (plan #17).
    expect(kv('cfg.encryption')).toEqual({ 'Données au repos': 'Non', 'Disques auto-chiffrants': 'Non', 'Containers chiffrés (logiciel)': 'Aucun', 'Données en transit': 'Oui', 'Serveurs de clés (KMS)': 'kms-gondor' });
    // Ports : la v4 (25G) l'emporte sur la v2 (10G) ; le pool garde le nom que lui donne le PE.
    expect(normalizeCluster(bundle.clusters[0]).nodePorts[0].ports).toEqual([{ name: 'eth0', speed: '25G', active: true }]);
    expect(cells('cfg.pools')).toEqual([['default-storage-pool', 'sp-1', '2.00 To', null]]);
    // CVM : mémoire v4, vCPU de la v1 du PE (la v4 annonce 1, faux).
    expect(cells('cfg.cvm')[0].slice(0, 3)).toEqual(['gondor-1-CVM', '32.00 Go', 8]);
    // Compléments v1 du PE (plan #19) : identifiants du Witness et du proxy de support jamais conservés.
    expect(JSON.stringify(bundle)).not.toMatch(/k-witness|k-rsproxy|k-vdisk/);
    expect(cells('cfg.witness')).toEqual([['witness-1', 'Gondor', '10.0.0.60', '7.6']]);
    const peAll = buildAsBuiltModel({ bundle, lang: 'fr', enabled: null }).sections;
    const peKv = (id) => Object.fromEntries(peAll.find(x => x.id === id).rows.map(r => [r.label, r.value]));
    expect(peKv('cfg.remotesupport')).toEqual({ 'Activé': 'Non', 'État du tunnel': 'DISCONNECTED' });
    expect(peAll.find(x => x.id === 'cfg.unprotected').rows.map(r => r.cells)).toEqual([['app-01', 'gondor-1', 'on']]);
    expect(cells('pc.images')).toEqual([['ubuntu-24.04', 'DISK_IMAGE', '4.00 Go', 'Gondor']]);
    expect(cells('pc.flow')).toEqual([['web-app', 'APPLICATION', 'ENFORCE', null], ['prod-dev', 'ISOLATION', 'MONITOR', null], ['zone-dmz', 'ZONE', 'ENFORCE', null]]);
    // Plan #29 : règles Flow, une ligne par flux ; section décochée, politiques livrées avec Flow exclues.
    expect(sheet.some(x => x.id === 'pc.flowrules')).toBe(false);
    const rules = (b, lang = 'fr') => buildAsBuiltModel({ bundle: b, lang, enabled: null }).sections.find(x => x.id === 'pc.flowrules');
    expect(rules(bundle).rows.map(r => r.cells)).toEqual([
      ['web-app', 'Entrant', 'bureaux, ag-unknown', 'App: SQL', 'web, TCP 8000-8080'],
      ['web-app', 'Entrant', '10.0.5.0/24', 'App: SQL', 'UDP 53, ICMP, ICMP 8/0, ICMP */3'],
      ['web-app', 'Sortant', 'Tout', 'vdi', 'Tous'],
      ['web-app', 'Intra-groupe (refusé)', null, 'App: SQL', null],
      ['prod-dev', 'Isolation', 'App: SQL', 'App: AD', null],
      // Règles Flex : un refus ne se lit pas comme un flux autorisé ; portée IP et priorité dites, la
      // priorité la plus petite en tête.
      ['zone-dmz', 'Sortant (autorisé, IPv6, priorité 10)', 'vdi → Tout', null, 'Tous'],
      ['zone-dmz', 'Entrant (refusé, IPv4, priorité 20)', 'Tout → vdi', 'vdi', 'TCP 22'],
    ]);
    expect(rules(bundle, 'en').rows.at(-1).cells).toEqual(['zone-dmz', 'Inbound (denied, IPv4, priority 20)', 'All → vdi', 'vdi', 'TCP 22']);
    const pols = (f) => ({ ...bundle, pc: { ...bundle.pc, data: { ...bundle.pc.data, v4_network_security_policies: { data: bundle.pc.data.v4_network_security_policies.data.map(f) } } } });
    // Revue du plan #29 : un groupe connu de sa liste se dit sans note ; liste non lue, l'identifiant sort et le tableau le dit.
    expect(rules(bundle).note).toBeNull();
    const { v4_address_groups, v4_service_groups, v4_entity_groups, ...ungrouped } = bundle.pc.data;
    const blind = rules({ ...bundle, pc: { ...bundle.pc, data: { ...ungrouped, v4_service_groups } } });
    expect(blind.rows[0].cells).toEqual(['web-app', 'Entrant', 'ag-1, ag-unknown', 'App: SQL', 'web, TCP 8000-8080']);
    expect(blind.note).toBe('Groupes désignés par leur identifiant : liste non lue (v4_address_groups, v4_entity_groups).');
    // Rapport d'écarts avec une collecte d'avant les groupes : mêmes règles, aucun écart ; et une règle
    // retirée se dit seule, sans faire passer ses voisines pour modifiées.
    const flowDiff = (a, b) => compareCollections({ bundle: a }, { bundle: b }, { lang: 'fr' }).model.sections.find(x => x.id === 'pc.flowrules')?.rows.map(r => r.cells);
    expect(flowDiff({ ...bundle, pc: { ...bundle.pc, data: ungrouped } }, bundle)).toBeUndefined();
    const twin = (list) => pols(p => (p.name !== 'web-app' ? p : { ...p, rules: list.map(port => ({ type: 'APPLICATION', spec: { securedGroupCategoryReferences: ['cat-sql'], srcAllowSpec: 'ALL', tcpServices: [{ startPort: port, endPort: port }] } })) }));
    expect(flowDiff(twin([22, 443, 3389]), twin([3389, 443, 22]))).toBeUndefined();
    expect(flowDiff(twin([22, 443, 3389]), twin([443, 3389]))).toEqual([['web-app · Entrant · Tout · App: SQL · TCP 22', 'Ligne supprimée', null, null]]);
    expect(rules(bundle, 'en').columns).toEqual(['Policy', 'Direction', 'Source or Destination', 'Secured Entities', 'Services']);
    expect(rules(bundle, 'en').rows.map(r => r.cells.slice(1)).slice(2, 4)).toEqual([['Outbound', 'All', 'vdi', 'All'], ['Intra-group (denied)', null, 'App: SQL', null]]);
    // Des groupes, seuls l'identifiant et le nom sont gardés.
    expect(bundle.pc.data.v4_address_groups.data).toEqual([{ extId: 'ag-1', name: 'bureaux' }]);
    expect(JSON.stringify(bundle)).not.toMatch(/k-creator/);
    // Une liste de politiques sans leurs règles : « Non collecté », pas « Non configuré » ; des politiques sans règle : « Non configuré ».
    expect(rules(pols(({ rules: _, ...p }) => p)).emptyText).toBe('Non collecté — règles absentes de la liste des politiques');
    expect(rules(pols(p => ({ ...p, rules: [] }))).emptyText).toBe('Non configuré');
    // Plan #24 : Files détaillé. Le PC donne partages, snapshots, réplication et quotas ; le PE (vfilers) le reste.
    // Plan #28 : Files a son chapitre, décoché par défaut ; on lit le document toutes sections cochées.
    const all = buildAsBuiltModel({ bundle, lang: 'fr', enabled: null });
    const fcells = (id) => all.sections.find(x => x.id === id).rows.map(r => r.cells);
    expect(sheet.some(x => x.chapter === 'files')).toBe(false);
    expect(all.sections.filter(x => x.chapter === 'files').map(x => x.id)).toEqual(['pc.files', 'pc.filesnet', 'pc.filesshares', 'pc.filessnapshots', 'pc.filesreplication', 'pc.filesquotas']);
    expect(all.chapters.map(c => c.id)).toEqual(['intro', 'pc', 'sec', 'files', 'ndb', 'env', 'host', 'cfg', 'annex']);
    expect(fcells('pc.files')).toEqual([['files01', '5.1', 'Gondor', 3, 4, '12.00 Go', 2]]);
    expect(all.sections.find(x => x.id === 'pc.files').note).toBeNull();
    expect(fcells('pc.filesnet')).toEqual([['files01', '10.0.1.11, 10.0.1.12, 10.0.1.13 gw 10.0.1.1', '10.0.0.71 gw 10.0.0.1', '10.0.0.2', 'pool.ntp.org', 'gondor.local']]);
    expect(fcells('pc.filesshares')).toEqual([
      ['users', 'files01', 'SMB, NFS', 'Répertoires personnels', '500.00 Go', 'Oui', 'Oui', 'Oui'],
      ['exports', 'files01', 'NFS', 'Standard', null, null, 'Non', null],
    ]);
    expect(fcells('pc.filessnapshots')).toEqual([['files01', 'Hebdomadaire', '1, 5', 4]]);
    expect(fcells('pc.filesreplication')).toEqual([['users-dr', 'Smart DR', 'files01', 'fs-remote', '10 min', '/users', 'Activée']]);
    const files = all.sections.find(x => x.id === 'pc.filesquotas');
    expect(files.rows.map(r => r.cells)).toEqual([['files01', 'users', 'GONDOR\\boromir', 'Utilisateur', '10.00 Go', 'Stricte']]);
    expect(sheet.some(x => x.id === 'pc.filesquotas')).toBe(false);   // décochée par défaut
    // Ni les identifiants AD du PE, ni les ACL de partage, ni les e-mails de notification.
    expect(JSON.stringify(bundle)).not.toMatch(/k-aduser|k-adpass|k-acl|k-mail/);
    expect(cells('pc.volumes')).toEqual([['vg-sql', 'Gondor', 'USER', 'SHARED', 'iqn-vg-sql']]);
    for (const id of ['pc.vpcs', 'pc.vpcsubnets', 'pc.objects']) expect(sheet.find(x => x.id === id).emptyText).toBe('Non configuré');
    expect(bundle.pc.source.errors.map(e => e.key).filter(k => /rsyslog|ssl|images|policies|vpcs|file|object|volume/.test(k))).toEqual([]);

    const model = buildAsBuiltModel({
      bundle, lang: 'fr',
      project: { name: 'Test', build: { clusters: [{ clusterName: 'Gondor', siteId: 'Minas Tirith' }] } },
    });
    const text = await textOf(await generateAsBuiltDocx(docx, model, { template: TEMPLATE, outputType: 'nodebuffer', lang: 'fr' }));
    for (const s of ['Gondor', 'gondor-1', 'SN-42', 'Minas Tirith', 'Informations du Prism Central', 'pc.gondor.local', 'Syslog', 'Nutanix Volumes', 'vg-sql']) expect(text).toContain(s);
    expect(text).not.toContain('secret');
  } finally { prism.stop(); }
});

// Plan #17 : avec les seuls identifiants du PC, le document ne perd que ce que seul le PE expose.
test('PC seul : le document se passe du Prism Element', async () => {
  const prism = startFakePrism();
  try {
    const bundle = await collectPcBundle({ pcHost: prism.host, pcUser: 'admin', pcPass: 'secret', ignoreSSL: true });
    expect(prism.seen.some(p => p.includes('/PrismGateway/'))).toBe(false);
    expect(bundle.pc.source.errors.map(e => e.key).filter(k => /cvms|host_nics|license_(entitlements|compliances|inventory)|recovery_plans|key_management|saml|alert_email|disks/.test(k))).toEqual([]);
    expect(JSON.stringify(bundle)).not.toMatch(/k-smtp|k-proxy|k-kms/);

    const sheet = buildAsBuiltModel({ bundle, lang: 'fr' }).sections;
    const get = (id) => sheet.find(x => x.id === id);
    const kv = (id) => Object.fromEntries(get(id).rows.map(r => [r.label, r.value]));
    const cells = (id) => get(id).rows.map(r => r.cells);

    expect(kv('cfg.smtp')).toEqual({ Serveur: '10.0.0.7', Port: 25, 'Sécurité': 'STARTTLS', 'Expéditeur': 'asbuilt@gondor.local' });
    // Plan #29 : compression lue sous son nom v4, dite avec son délai ; réserve explicite lue.
    expect(cells('cfg.containeropts')).toEqual([
      ['default-container', 2, 'Post-process (1 h)', 'OFF', 'POST_PROCESS', 'OFF'],
      ['inline', 2, 'Inline', 'OFF', 'OFF', 'ON'],
      ['raw', 2, 'Non', 'OFF', 'OFF', 'OFF'],
    ]);
    expect(cells('cfg.containers')[0]).toEqual(['default-container', '2.00 To', '2.00 To', '1.00 To']);
    // Plan #29 : catégories en clair, RPO et rétention lus sous `schedule`, VM et volume groups comptés.
    expect(cells('pc.dataprotection')).toEqual([
      ['Gold', 'App: SQL', '1 h', 'local 24, distant 12', 3, 3],
      ['Rollup', 'App: AD', '15 min', 'local 7 j, distant 4 sem.', 0, 0],
      ['Sync', 'Hosts: Fast, cat-unknown', 'Synchrone', null, 0, 0],
    ]);
    expect(JSON.stringify(bundle)).not.toMatch(/k-noise/);
    // Associations non lues (PC qui refuse `$expand`) : pas de compte de volume groups, plutôt qu'un zéro.
    const { v4_category_associations, ...noAssoc } = bundle.pc.data;
    expect(buildAsBuiltModel({ bundle: { ...bundle, pc: { ...bundle.pc, data: noAssoc } }, lang: 'en' }).sections
      .find(x => x.id === 'pc.dataprotection').rows.map(r => r.cells)[1]).toEqual(['Rollup', 'App: AD', '15 min', 'local 7 d, remote 4 wk', 0, null]);
    expect(cells('cfg.proxy')).toEqual([['proxy', '10.0.0.8', 3128, 'HTTP, HTTPS', 'svc']]);
    expect(kv('cfg.encryption')).toMatchObject({ 'Données au repos': 'Non', 'Disques auto-chiffrants': 'Non', 'Données en transit': 'Non' });
    expect(kv('cfg.licensing')).toMatchObject({ Licence: 'NCI Pro, échéance 2030-01-01', 'Enregistré': 'Oui', 'Conformité': 'AOS : PRO, conforme' });
    expect(Object.keys(kv('cfg.licensing'))).not.toContain('Numéro de série du bloc');
    // Plan #27 : inventaire des licences appliquées, au PC et dans le cluster qui les consomme.
    expect(kv('cfg.licensing')['Licences appliquées']).toBe('NCI Pro : 32 cœurs');
    expect(cells('pc.licensing')).toEqual([
      ['NCI Pro', 'PRO', '64 cœurs', 'Gondor (32 cœurs)', '2030-01-01'],
      ['NCM STARTER', 'STARTER', '16 cœurs', null, null],
    ]);
    expect(JSON.stringify(bundle)).not.toContain('LIC-SF-1');
    expect(kv('cfg.alerts')).toEqual({ 'Pulse activé': 'Oui' });
    // Pool : identifiant et capacité tirés des disques v4 ; le nom n'existe qu'au PE.
    expect(cells('cfg.pools')).toEqual([[null, 'sp-1', '1.00 To', null]]);
    // CVM : mémoire v4, vCPU non repris (numVcpus v4 non fiable).
    expect(cells('cfg.cvm')[0][0]).toBe('gondor-1-CVM');
    expect(cells('cfg.cvm')[0][1]).toBe('32.00 Go');
    expect(cells('cfg.cvm')[0][3]).toBe('10.0.0.21');
    expect(kv('pc.alerts')).toMatchObject({ 'Alertes par e-mail': 'Oui', Destinataires: 'ops@gondor.local', 'Copie au support Nutanix': 'nos-alerts@nutanix.com' });
    // Plan #29 : le syslog du Prism Central a sa section ; celui du cluster ne s'y mêle pas.
    expect(cells('pc.syslog')).toEqual([['siem-pc', '10.0.0.9', 6514, 'TCP', 'API_AUDIT (INFO), FLOW (WARNING)']]);
    expect(cells('cfg.syslog')).toEqual([['siem', '10.0.0.9', 514, 'UDP', 'AUDIT (INFO)']]);
    expect(bundle.clusters[0].data.v4_pc_rsyslog).toBeUndefined();
    // Non lu (PC qui refuse le chemin) : « Non collecté » et sa raison, jamais « Non configuré ».
    const noPcSyslog = { ...bundle, pc: { ...bundle.pc, data: { ...bundle.pc.data, v4_pc_rsyslog: undefined },
      source: { ...bundle.pc.source, errors: [...bundle.pc.source.errors, { key: 'v4_pc_rsyslog', error: '404 Not Found' }] } } };
    expect(buildAsBuiltModel({ bundle: noPcSyslog, lang: 'fr' }).sections.find(x => x.id === 'pc.syslog').emptyText).toBe('Non collecté — v4_pc_rsyslog : 404 Not Found');
    expect(buildAsBuiltModel({ bundle: { ...bundle, pc: { ...bundle.pc, data: { ...bundle.pc.data, v4_pc_rsyslog: { data: [] } } } }, lang: 'fr' }).sections
      .find(x => x.id === 'pc.syslog').emptyText).toBe('Non configuré');
    expect(cells('pc.recoveryplans')).toEqual([['RP-Gondor', 'Gondor', 'Prism Central distant', null]]);
    expect(cells('sec.directories')).toContainEqual(['adfs', 'SAML', null, 'https://adfs.gondor.local/metadata', null]);
    // Files sans PE (plan #24) : le PC donne serveurs et partages ; version, FSVM, réseau et AD attendent le PE.
    const all = buildAsBuiltModel({ bundle, lang: 'fr', enabled: null }).sections;
    const fget = (id) => all.find(x => x.id === id);
    // Plan #29 : sans le PE, les FSVM viennent de l'inventaire des VM ; la version, qu'il est seul à
    // connaître, quitte le tableau et une note le dit — sauf « sans retouche ».
    expect(fget('pc.files').columns).toEqual(['Serveur de fichiers', 'Cluster', 'FSVM', 'vCPU par FSVM', 'Mémoire par FSVM', 'Partages']);
    expect(fget('pc.files').rows.map(r => r.cells)).toEqual([['files01', 'Gondor', 3, 4, '12.00 Go', 2]]);
    expect(fget('pc.files').note).toBe('Version : disponible avec les identifiants Prism Element.');
    expect(cleanModel({ sections: all }).sections.find(x => x.id === 'pc.files').note).toBeNull();
    expect(await textOf(await generateAsBuiltDocx(docx, buildAsBuiltModel({ bundle, lang: 'en', enabled: null }), { template: TEMPLATE, outputType: 'nodebuffer', lang: 'en' })))
      .toContain('Version: available with Prism Element credentials.');
    expect(fget('pc.filesnet').emptyText).toBe('Non collecté — disponible avec les identifiants Prism Element');
    expect(fget('pc.filesshares').rows.length).toBe(2);

    const view = normalizeCluster(bundle.clusters[0]);
    expect(view.nccVersion).toBe('5.1.0');
    expect(view.nodePorts[0].ports).toEqual([{ name: 'eth0', speed: '25G', active: true }]);
    expect(view.nodes[0].storageTb).toBe(1);
    expect([view.nodes[0].cvmIp, view.nodes[0].hostIp]).toEqual(['10.0.0.21', '10.0.0.11']);
    expect(cells('cfg.cvm')[0][2]).toBeNull();

    // Plan #18 : réseau, placement et démarrage des VM, matériel, accès, sauvegarde, LCM.
    expect(JSON.stringify(bundle)).not.toMatch(/k-community|k-engine|k-client/);
    // Lues sur le modèle complet, toutes sections cochées.
    const every = buildAsBuiltModel({ bundle, lang: 'fr', enabled: null }).sections;
    const allCells = (id) => every.find(x => x.id === id).rows.map(r => r.cells);
    expect(get('cfg.snmptraps')).toBeDefined();   // plan #28 : cochée par défaut
    // Plan #29 : le bond et son LACP se lisent sur la ligne de son virtual switch ; plus de section à part.
    expect(cells('cfg.vswitches')).toEqual([['vs0', 'gondor-1', 'br0', 'br0-up', 'Balance-TCP (LACP)', 'Négocié', 9000, 'eth0 (25G)']]);
    expect(SECTIONS.some(x => x.id === 'cfg.bonds')).toBe(false);
    // Une liste de sections enregistrée avant le plan #29 cite encore `cfg.bonds` : identifiant ignoré.
    expect(buildAsBuiltModel({ bundle, lang: 'fr', enabled: ['cfg.vswitches', 'cfg.bonds'] }).sections.map(x => x.id)).toEqual(['cfg.vswitches']);
    // Revue du plan #29 : ni bridge ni interface pour rapprocher, le nom du virtual switch suffit — une seule ligne.
    const bare = { ...bundle.clusters[0].data, v4_host_nics: undefined,
      v4_virtual_switches: { data: bundle.clusters[0].data.v4_virtual_switches.data.map(v => ({ ...v, clusters: v.clusters.map(c => ({ ...c, hosts: c.hosts.map(({ internalBridgeName, ...h }) => h) })) })) } };
    expect(buildAsBuiltModel({ bundle: { ...bundle, clusters: [{ ...bundle.clusters[0], data: bare }] }, lang: 'fr' })
      .sections.find(x => x.id === 'cfg.vswitches').rows.map(r => r.cells.slice(0, 4))).toEqual([['vs0', 'gondor-1', null, 'br0-up']]);
    // Virtual switches non lus : le bond garde sa ligne.
    const { v4_virtual_switches, ...noVs } = bundle.clusters[0].data;
    expect(buildAsBuiltModel({ bundle: { ...bundle, pc: { ...bundle.pc, data: { ...bundle.pc.data, v4_virtual_switches: undefined } }, clusters: [{ ...bundle.clusters[0], data: noVs }] }, lang: 'fr' })
      .sections.find(x => x.id === 'cfg.vswitches').rows.map(r => r.cells)).toEqual([['vs0', 'gondor-1', null, 'br0-up', 'Balance-TCP (LACP)', 'Négocié', null, 'eth0 (25G)']]);
    expect(cells('cfg.segments')).toEqual([['backplane', 'Backplane', 3000, 9000, 'eth2']]);
    expect(allCells('cfg.snmptraps')).toEqual([['Trap', 'nms — 10.0.0.30', 162, 'UDP', 'V3', 'snmpuser'], ['Écoute', null, 161, 'UDP', null, null]]);
    expect(kv('cfg.storageconfig')).toMatchObject({ 'Réserve de reconstruction': 'Oui', "Seuil d'alerte de capacité résiliente": '75 %', 'Seuil de surallocation': '150 %', 'RF1 autorisé': 'Non' });
    expect(cells('host.blocks')).toEqual([['BLK-1', 'NX-8155-G9', 1, 'gondor-1 (1)']]);
    expect(view.nodes[0]).toMatchObject({ model: 'NX-8155-G9', serial: 'BLK-1' });
    expect(cells('pc.vmplacement')).toEqual([
      ['Affinité VM-hôte', 'sql-on-fast', 'App: SQL', 'Hosts: Fast', '2 conforme(s), 0 non conforme(s)'],
      ['Anti-affinité VM-VM', 'ad-split', 'App: AD', null, '2 conforme(s), 0 non conforme(s)'],
      ['Anti-affinité (héritée)', 'legacy-ad', '2 VM', 'Gondor', null],
    ]);
    expect(cells('pc.vmstartup')).toEqual([['boot-order', 'App: AD → App: SQL', 'ON, délai 60 s']]);
    expect(cells('pc.backup')).toEqual([['Cluster', 'Rohan', '2026-11-27', 'Active']]);
    expect(kv('pc.lcm')).toMatchObject({ 'Version LCM': '3.1', 'Source des mises à jour': 'https://download.nutanix.com/lcm/2.0', Connectivité: 'Site connecté', 'Inventaire automatique': 'Oui, 03:00' });
    expect(allCells('sec.authz')).toEqual([['ops-admins', 'role-ops', 0, 1, null], ['1 politique(s) système', null, null, null, null]]);
    expect(SECTIONS.find(x => x.id === 'sec.authz').defaultEnabled).toBeUndefined();   // plan #28 : cochée par défaut

    // Plan #19 : sections de contexte du PC décochées par défaut (Sécurité et Configuration cochées depuis le plan #28) ; secrets et textes longs écartés.
    expect(JSON.stringify(bundle)).not.toMatch(/k-iscsi|k-longtext/);
    for (const id of ['pc.storagepolicies', 'pc.alertpolicies', 'pc.fvn', 'pc.catalog', 'pc.iscsi']) {
      expect(get(id)).toBeUndefined();
    }
    expect(allCells('pc.storagepolicies')).toEqual([['gold-storage', 'App: SQL', 'POSTPROCESS', 'ENABLED', 5000, 'THREE']]);
    expect(allCells('pc.alertpolicies')).toEqual([['CPU VM > 90 %', 'vm', 'PERFORMANCE', 'Oui']]);
    expect(allCells('pc.catalog')).toEqual([
      ['Modèle de VM', 'tpl-win2022', 'Windows Server 2022'], ['Personnalisation invité', 'sysprep-fr', 'Domaine gondor'], ['Placement des images', 'iso-paris', 'SOFT, Actif'],
    ]);
    expect(allCells('pc.iscsi')).toEqual([['iqn.1991-05.com.microsoft:sql01', 'Gondor', 'CHAP', 2]]);
    expect(allCells('sec.stig')).toEqual([['Gondor', 'STIG', 120, 3, 10]]);
    expect(allCells('sec.stigfailed')).toEqual([['V-1', 'SSH root login', 'HIGH', 'Non conforme']]);
    // Sans VPC, Flow VN n'est pas interrogé et se dit « Non configuré ».
    expect(prism.seen.some(p => p.endsWith('/config/gateways'))).toBe(false);
    expect(every.find(x => x.id === 'pc.fvn').emptyText).toBe('Non configuré');
    // Witness : activé par défaut ; sans PE, il dit pourquoi il manque.
    expect(get('cfg.witness').emptyText).toBe('Non collecté — disponible avec les identifiants Prism Element');
    expect(cells('pc.identity')).toContainEqual(['Groupe', 'ops', 'CN=ops,DC=gondor,DC=local', 'LDAP']);
    // Plan #29 : un compte local n'est dit qu'une fois, dans « Comptes locaux ».
    expect(cells('pc.identity').filter(r => r[0] === 'Utilisateur')).toEqual([['Utilisateur', 'gandalf@gondor.local', 'LDAP', 'Actif']]);
    expect(cells('sec.localusers')).toEqual([['admin', 'Administrateur', 'Local', 'Actif']]);

    // Ce que seul le PE expose dit pourquoi il manque, au lieu de passer pour « Non configuré ».
    for (const id of ['cfg.ha', 'cfg.auth', 'cfg.dataprotection']) {
      expect(get(id).emptyText).toBe('Non collecté — disponible avec les identifiants Prism Element');
    }
    expect(buildAsBuiltModel({ bundle, lang: 'en' }).sections.find(x => x.id === 'cfg.ha').emptyText)
      .toBe('Not collected — available with Prism Element credentials');
  } finally { prism.stop(); }
});

test('Flow Virtual Networking : interrogé seulement avec des VPC, sans secret', async () => {
  const prism = startFakePrism({ vpcs: true });
  try {
    const bundle = await collectPcBundle({ pcHost: prism.host, pcUser: 'admin', pcPass: 'secret', ignoreSSL: true });
    expect(JSON.stringify(bundle)).not.toMatch(/k-psk|k-bgp/);
    const fvn = buildAsBuiltModel({ bundle, lang: 'fr', enabled: null }).sections.find(x => x.id === 'pc.fvn');
    expect(fvn.rows.map(r => r.cells)).toEqual([
      ['Passerelle', 'gw-vpn', 'vpc-prod', 'UP'],
      ['VPN', 'vpn-siege', 'gw-vpn ↔ gw-remote', 'UP'],
      ['BGP', 'bgp-1', 'gw-vpn ↔ gw-remote', 'UP'],
      ['IP flottante', 'fip-web', '203.0.113.10 → 10.1.0.10', 'ASSOCIATED'],
    ]);
    // Plan #29 : un VPC dit sa sortie et son DNS ; ses overlays suivent, rattachés par `vpcReference`.
    const of = (b, id, lang = 'fr') => buildAsBuiltModel({ bundle: b, lang }).sections.find(x => x.id === id);
    expect(of(bundle, 'pc.vpcs').rows.map(r => r.cells)).toEqual([
      // Une adresse externe n'est dite SNAT que si son sous-réseau a le NAT ; sous-réseau non lu : adresse nue.
      ['vpc-prod', 'REGULAR', 'ext-nat, ext-routed', '203.0.113.5 (SNAT), 198.51.100.7 (sans NAT)', '10.1.0.0/16, fd00::/48', '10.0.0.2', null],
      ['vpc-dev', null, 'sub-gone', '192.0.2.9', null, null, null],
    ]);
    expect(of(bundle, 'pc.vpcs', 'en').rows[0].cells[3]).toBe('203.0.113.5 (SNAT), 198.51.100.7 (no NAT)');
    expect(of(bundle, 'pc.vpcs', 'en').columns[3]).toBe('External IPs');
    expect(of(bundle, 'pc.vpcsubnets').rows.map(r => r.cells)).toEqual([
      ['vpc-dev', 'transit', null, null, null, null],
      // Double pile : les deux familles, lues dans la même entrée.
      ['vpc-prod', 'app', '10.1.2.0/24, fd00:1::/64', '10.1.2.1, fd00:1::1', null, null],
      ['vpc-prod', 'web', '10.1.1.0/24', '10.1.1.1', '10.1.1.10 – 10.1.1.99, 10.1.1.150 – 10.1.1.199', '10.1.0.2'],
    ]);
    expect(of(bundle, 'pc.vpcsubnets', 'en').columns).toEqual(['VPC', 'Subnet', 'Network', 'Gateway', 'DHCP Pools', 'DNS']);
    const order = buildAsBuiltModel({ bundle, lang: 'fr' }).sections.map(x => x.id);
    expect(order.indexOf('pc.vpcsubnets')).toBe(order.indexOf('pc.vpcs') + 1);
    // Un overlay n'est le réseau d'aucun cluster, même s'il en référence un : seuls les VLAN figurent dans
    // ceux de Gondor — y compris celui qui ne le désigne que par `clusterReferenceList`.
    expect(bundle.clusters[0].data.v4_subnets.data.map(x => x.name)).toEqual(['ext-nat', 'ext-routed']);
    expect(of(bundle, 'cfg.networks').rows.map(r => r.cells)).toEqual([['ext-nat', 100, '203.0.113.0', 24], ['ext-routed', 101, null, null]]);
    const only = { ...bundle.pc.data, v4_subnets: { data: bundle.pc.data.v4_subnets.data.filter(x => x.subnetType === 'OVERLAY') } };
    expect(partitionPcData(only, ['c-1']).byCluster['c-1'].v4_subnets).toBeUndefined();
    // Sous-réseaux non lus : les overlays ne sont pas « aucun » ; lus sans overlay : « Non configuré ».
    const pcWith = (d) => ({ ...bundle, pc: { ...bundle.pc, data: { ...bundle.pc.data, ...d } } });
    expect(of(pcWith({ v4_subnets: undefined }), 'pc.vpcsubnets').emptyText).toBe('Non collecté — sous-réseaux non lus (v4_subnets)');
    expect(of(pcWith({ v4_subnets: { data: [] } }), 'pc.vpcsubnets').emptyText).toBe('Non configuré');
    // Revue du plan #29 : liste des VPC revenue vide (503 toléré) mais overlays lus : ils restent dits, sous la référence de leur VPC.
    expect(of(pcWith({ v4_vpcs: { data: [] } }), 'pc.vpcsubnets').rows.map(r => r.cells.slice(0, 2))).toEqual([['vpc-1', 'app'], ['vpc-1', 'web'], ['vpc-2', 'transit']]);
    // Seconde revue du plan #29 : liste des VPC en erreur — la section dit pourquoi, sans ranger les overlays sous des identifiants.
    const failed = pcWith({ v4_vpcs: undefined });
    failed.pc.source = { ...bundle.pc.source, errors: [...bundle.pc.source.errors, { key: 'v4_vpcs', error: 'HTTP 500' }] };
    expect(of(failed, 'pc.vpcsubnets').emptyText).toBe('Non collecté — v4_vpcs : HTTP 500');
    // Le schéma du réseau virtuel suit la même règle que le tableau : pas d'overlay sur le virtual switch du cluster.
    const vnet = buildAsBuiltModel({ bundle, lang: 'fr', catalog: withDiagrams(SECTIONS), enabled: null }).sections.find(x => x.id === 'cfg.vnet');
    expect(vnet.data.switches.flatMap(v => v.subnets.map(x => x.name))).toEqual(['ext-nat', 'ext-routed']);
  } finally { prism.stop(); }
});

test('Flow non activé : le 403 de microseg vaut « Non configuré », pas une erreur', async () => {
  const prism = startFakePrism({ flowEnabled: false });
  try {
    const bundle = await collectPcBundle({ pcHost: prism.host, pcUser: 'admin', pcPass: 'secret', ignoreSSL: true });
    expect(bundle.pc.source.errors.map(e => e.key)).not.toContain('v4_network_security_policies');
    expect(buildAsBuiltModel({ bundle, lang: 'fr' }).sections.find(x => x.id === 'pc.flow').emptyText).toBe('Non configuré');
    // Plan #29 : sans politique, les groupes Flow ne sont pas interrogés ; les règles se disent « Non configuré ».
    expect(bundle.pc.source.errors.map(e => e.key).filter(k => /groups/.test(k))).toEqual([]);
    expect(prism.seen.some(p => /(address|service|entity)-groups$/.test(p))).toBe(false);
    expect(bundle.pc.data.v4_address_groups).toEqual({ data: [] });
    expect(buildAsBuiltModel({ bundle, lang: 'fr', enabled: null }).sections.find(x => x.id === 'pc.flowrules').emptyText).toBe('Non configuré');
  } finally { prism.stop(); }
});

// Revue du plan #29 : des politiques lues prouvent que Flow est activé ; un 403 sur les groupes est alors
// un manque de droits, consigné comme tel, et non « aucun groupe ».
test('groupes Flow refusés alors que les politiques répondent : erreur de collecte, pas « aucun »', async () => {
  const prism = startFakePrism({ flowGroups: false });
  try {
    const bundle = await collectPcBundle({ pcHost: prism.host, pcUser: 'admin', pcPass: 'secret', ignoreSSL: true });
    expect(bundle.pc.source.errors.map(e => e.key).filter(k => /groups/.test(k))).toEqual(['v4_address_groups', 'v4_service_groups', 'v4_entity_groups']);
    const s = buildAsBuiltModel({ bundle, lang: 'en', enabled: null }).sections.find(x => x.id === 'pc.flowrules');
    expect(s.rows[0].cells).toEqual(['web-app', 'Inbound', 'ag-1, ag-unknown', 'App: SQL', 'sg-1, TCP 8000-8080']);
    expect(s.note).toBe('Groups shown by their identifier: list not read (v4_address_groups, v4_service_groups, v4_entity_groups).');
  } finally { prism.stop(); }
});

// Seconde revue du plan #29 : les entity groups manquent aux PC anciens (404 = aucun) ; un 503, alors que
// microseg vient de répondre pour les politiques, est une panne à consigner.
test('entity groups : 404 vaut « aucun », 503 est une erreur de collecte', async () => {
  for (const [status, errors] of [[404, []], [503, ['v4_entity_groups']]]) {
    const prism = startFakePrism({ entityGroupsStatus: status });
    try {
      const bundle = await collectPcBundle({ pcHost: prism.host, pcUser: 'admin', pcPass: 'secret', ignoreSSL: true });
      expect(bundle.pc.source.errors.map(e => e.key).filter(k => /groups/.test(k))).toEqual(errors);
      expect(bundle.pc.data.v4_entity_groups).toEqual(status === 404 ? { data: [] } : undefined);
    } finally { prism.stop(); }
  }
});

test('fiche du Prism Central : scale-out, dotation du domain-manager, PC trop ancien', () => {
  const pc = (bundle, lang = 'fr') => {
    const sections = buildAsBuiltModel({ bundle, project: lab.project, lang }).sections.filter(s => s.chapter === 'pc');
    const kv = (id) => Object.fromEntries((sections.find(x => x.id === id).rows || []).map(r => [r.label, r.value]));
    return { sections, kv, get: (id) => sections.find(x => x.id === id) };
  };
  const lab3 = pc(lab.bundle);
  expect(lab3.kv('pc.info')).toMatchObject({ Taille: 'Large', 'Déploiement': 'Scale-out (3 VM)', 'Cluster hôte': 'PAR-PROD-01' });
  expect(lab3.kv('pc.addressing')).toMatchObject({ 'IP des VM': '10.10.1.41 – 10.10.1.43', Masque: '255.255.255.0', Passerelle: '10.10.1.1' });
  // Aucune VM du PC dans l'inventaire : une seule ligne, la dotation déclarée par le domain-manager.
  expect(lab3.get('pc.resources').rows.map(r => r.cells)).toEqual([['PC-PROD', '10.10.1.41 – 10.10.1.43', 14, '44.00 Go', '2500.00 Go']]);
  expect(pc(lab.bundle, 'en').get('pc.info').title).toBe('Prism Central Information');

  // PC antérieur à pc.2024.3 : domain-managers en erreur. Nom et version restent dits ; les
  // ressources sont « Non collecté », avec la clé en cause.
  const { v4_domain_managers, ...older } = lab.bundle.pc.data;
  const old = pc({ ...lab.bundle, pc: { ...lab.bundle.pc, data: older,
    source: { ...lab.bundle.pc.source, errors: [{ key: 'v4_domain_managers', status: 404, message: 'Not Found' }] } } });
  expect(old.kv('pc.info')).toMatchObject({ Nom: 'PC-PROD', Version: 'pc.7.3' });
  expect(old.get('pc.resources').emptyText).toMatch(/Non collecté — v4_domain_managers/);
});

test('schémas : chaque section se dessine, sans valeur fantôme', () => {
  const drawn = {};
  for (const f of [lab, { bundle: fixtureBundle, project }]) {
    for (const lang of ['fr', 'en']) {
      const model = buildAsBuiltModel({ bundle: f.bundle, project: f.project, catalog: withDiagrams(SECTIONS), enabled: null, lang });
      for (const s of model.sections.filter(x => x.kind === 'diagram')) {
        expect(s.failure).toBeNull();
        const svg = s.empty ? null : renderDiagram(s.data, lang);
        if (!svg) continue;
        drawn[s.id] = (drawn[s.id] || 0) + 1;
        expect(svg).not.toMatch(/undefined|NaN|>null<|\[object/);
        expect(svg.endsWith('</svg>')).toBe(true);
      }
    }
  }
  expect(Object.keys(drawn).sort()).toEqual(['cfg.vnet', 'env.cabling', 'env.nodeports', 'env.overview', 'host.logical', 'pc.overview']);
  // Le câblage réel (LLDP) nomme les switches vus par les hôtes et leurs ports.
  const paris = buildAsBuiltModel({ bundle: lab.bundle, project: lab.project, catalog: withDiagrams(SECTIONS), lang: 'fr' })
    .sections.find(s => s.id === 'env.cabling' && s.clusterName === 'PAR-PROD-01');
  // Ports : la connectique vient de la description du contrôleur, sinon du débit.
  const ports = buildAsBuiltModel({ bundle: lab.bundle, project: lab.project, catalog: withDiagrams(SECTIONS), lang: 'fr' })
    .sections.find(s => s.id === 'env.nodeports' && s.clusterName === 'PAR-PROD-01').data.panels;
  expect(ports.length).toBe(1);   // quatre nœuds identiques, une seule façade
  expect(ports[0].nodes.length).toBe(4);
  const port = (name) => { const p = ports[0].ports.find(x => x.name === name); return [p.speed, p.media, p.active]; };
  expect(port('eth1')).toEqual(['1G', 'rj45', false]);
  expect(port('eth2')).toEqual(['25G', 'sfp', true]);
  expect(port('eth4')).toEqual(['10G', 'rj45', true]);   // 10GBASE-T, lu dans la description du contrôleur
  expect(paris.data.assumed).toBeUndefined();
  // Le tableau « Réseau détaillé » lit les mêmes virtual switches que le schéma.
  const vsw = buildAsBuiltModel({ bundle: lab.bundle, project: lab.project, catalog: withDiagrams(SECTIONS), lang: 'fr' })
    .sections.find(s => s.id === 'cfg.vswitches' && s.clusterName === 'PAR-PROD-01');
  expect(vsw.empty).toBe(false);
  expect(JSON.stringify(vsw.rows)).toContain('Balance-TCP (LACP)');
  expect(renderDiagram(paris.data, 'fr')).toContain('eth2 ↔ Ethernet1/1');
});

test('gros parc : les ports se lisent hôte par hôte, jamais plus de huit à la fois', async () => {
  // L'outil lui-même : ordre conservé, plafond tenu, liste vide sans attente.
  let flying = 0, peak = 0;
  const doubled = await mapLimit([1, 2, 3, 4, 5, 6, 7], 3, async (n) => {
    peak = Math.max(peak, ++flying);
    await Bun.sleep(5);
    flying--;
    return n * 2;
  });
  expect(doubled).toEqual([2, 4, 6, 8, 10, 12, 14]);
  expect(peak).toBe(3);
  expect(await mapLimit([], 3, async () => 1)).toEqual([]);

  const prism = startFakePrism({ hosts: 30 });
  try {
    const bundle = await collectPcBundle({ pcHost: prism.host, pcUser: 'admin', pcPass: 'secret' });
    expect(bundle.pc.data.v4_host_nics.data.length).toBe(30);
    expect(prism.stats.maxInFlight).toBe(HOST_CONCURRENCY);

    prism.stats.maxInFlight = 0;
    expect(await collectPes(bundle, [{ extId: 'c-1', user: 'admin', pass: 'secret' }])).toEqual({ 'c-1': null });
    expect(bundle.clusters[0].data.host_nics_v2.entities.length).toBe(30);
    expect(prism.stats.maxInFlight).toBe(HOST_CONCURRENCY);
  } finally { prism.stop(); }
});

test('le délai par appel se règle par ASBUILT_TIMEOUT_S, 60 s sinon', () => {
  const timeout = (value) => {
    const env = { ...process.env };
    if (value == null) delete env.ASBUILT_TIMEOUT_S; else env.ASBUILT_TIMEOUT_S = value;
    const out = Bun.spawnSync([process.execPath, '-e', "import('./server/bundle.js').then(m => console.log(m.TIMEOUT_MS))"],
      { cwd: path.resolve(import.meta.dir, '..'), env });
    return Number(out.stdout.toString().trim());
  };
  expect(timeout(null)).toBe(60000);
  expect(timeout('180')).toBe(180000);
  expect(timeout('abc')).toBe(60000);
  expect(timeout('0')).toBe(60000);
});

// Plan #28 : Files et NDB décochés par défaut ; Configuration Nutanix et Sécurité et accès entièrement cochées.
test('sections cochées par défaut, chapitre par chapitre', () => {
  const off = (ch) => SECTIONS.filter(s => s.chapter === ch && s.defaultEnabled === false).length;
  const all = (ch) => SECTIONS.filter(s => s.chapter === ch).length;
  for (const ch of ['files', 'ndb']) expect(off(ch)).toBe(all(ch));
  for (const ch of ['cfg', 'sec']) expect(off(ch)).toBe(0);
});
