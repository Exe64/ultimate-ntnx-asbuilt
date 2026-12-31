// Plan #24 : collecte NDB contre un faux NDB, et le chapitre du document.
import { test, expect } from 'bun:test';
import { collectNdb, skippedNdb, NDB_KEYS } from '../server/ndb.js';
import { startFakeNdb } from './fixtures/fakeNdb';
import fs from 'node:fs';
import path from 'node:path';
import JSZip from 'jszip';
import * as docx from 'docx';
import { buildAsBuiltModel } from '../engine/asbuilt/asBuiltModel';
import { generateAsBuiltDocx } from '../engine/asbuilt/exportAsBuiltDocx';
import { bundle as fixtureBundle } from '../engine/asbuilt/__fixtures__/middleEarth';
import { compareCollections } from '../engine/asbuilt/compare';
import { buildExport } from '../web/exportFile';

const SECRETS = /k-userpass|k-pe-user|k-pe-pass|k-ms-user|k-ms-pass|k-domainpass|k-tmsecure|k-dbpass|k-nodesecure|k-accesskey|k-vmpass/;

test('NDB : collecte complète, sans aucun secret', async () => {
  const ndb = startFakeNdb();
  try {
    const out = await collectNdb({ ndbHost: ndb.host, ndbUser: 'admin', ndbPass: 'secret' });
    expect(out.source.kind).toBe('live');
    expect(out.source.collectors).toEqual({ ok: NDB_KEYS.length, total: NDB_KEYS.length });
    expect(JSON.stringify(out)).not.toMatch(SECRETS);
    const d = out.data;
    expect(d.ndb_clusters.data[0]).toMatchObject({ name: 'Gondor', version: '7.0', hypervisorType: 'AHV' });
    expect(d.ndb_networks.data[0]).toMatchObject({ name: 'vlan-db', gateway: '10.0.2.1', ipPools: [{ startIP: '10.0.2.50', endIP: '10.0.2.99' }] });
    expect(d.ndb_networks.data[0].ipAddresses).toBeUndefined();
    expect(d.ndb_profiles.data[0].properties).toEqual({ CPUS: '2', CORE_PER_CPU: '1', MEMORY_SIZE: '8' });
    expect(d.ndb_profiles.data[1].dbVersion).toBe('15.4');
    expect(d.ndb_profiles.data[2].properties).toEqual({});
    expect(d.ndb_time_machines.data[0].schedule).toEqual({ snapshotTimeOfDay: { hours: 1, minutes: 0, seconds: 0 }, logBackupInterval: 30, snapshotsPerDay: 1 });
    expect(d.ndb_databases.data[0]).toMatchObject({ name: 'pg-sales', version: '15.4', dbserverIds: ['dbs-1'] });
    expect(d.ndb_db_servers.data[0]).toMatchObject({ name: 'pg-01', os: 'Rocky Linux 9.4', engineVersion: '15.4', eraVersion: '2.9' });
    expect(ndb.seen.filter(p => p === '/era/v0.9/users/me').length).toBe(1);
  } finally { ndb.stop(); }
});

test('NDB : un mot de passe refusé arrête tout après un seul appel', async () => {
  const ndb = startFakeNdb();
  try {
    await expect(collectNdb({ ndbHost: `https://${ndb.host}/`, ndbUser: 'admin', ndbPass: 'faux' })).rejects.toThrow(/HTTP 401/);
    expect(ndb.seen).toEqual(['/era/v0.9/users/me']);
  } finally { ndb.stop(); }
});

test('NDB : un endpoint en erreur laisse les autres, et se dit', async () => {
  const ndb = startFakeNdb({ fail: { '/tms': 500 } });
  try {
    const out = await collectNdb({ ndbHost: ndb.host, ndbUser: 'admin', ndbPass: 'secret' });
    expect(out.data.ndb_time_machines).toBeUndefined();
    expect(out.source.errors.map(e => e.key)).toEqual(['ndb_time_machines']);
    expect(out.data.ndb_slas.data.length).toBe(1);
  } finally { ndb.stop(); }
});

test('NDB : étape passée → toutes les clés lues et vides', () => {
  const s = skippedNdb();
  expect(s.source.kind).toBe('absent');
  expect(Object.keys(s.data)).toEqual(NDB_KEYS);
  for (const k of NDB_KEYS) expect(s.data[k]).toEqual({ data: [] });
});

// Le document : chapitre NDB rempli, « Non configuré » si l'étape est passée, « Non collecté » pour une
// collecte d'avant le plan.

const TEMPLATE = fs.readFileSync(path.resolve(import.meta.dir, '../assets/asbuilt-default.docx'));
const NDB_IDS = ['ndb.info', 'ndb.clusters', 'ndb.networks', 'ndb.profiles', 'ndb.slas', 'ndb.timemachines', 'ndb.databases', 'ndb.dbservers'];

test('NDB : le chapitre du document', async () => {
  const ndb = startFakeNdb();
  try {
    const bundle = { ...structuredClone(fixtureBundle), ndb: await collectNdb({ ndbHost: ndb.host, ndbUser: 'admin', ndbPass: 'secret' }) };
    // Plan #28 : chapitre décoché par défaut, lu toutes sections cochées.
    expect(buildAsBuiltModel({ bundle, lang: 'fr' }).sections.some(x => x.chapter === 'ndb')).toBe(false);
    const model = buildAsBuiltModel({ bundle, lang: 'fr', enabled: null });
    const get = (id) => model.sections.find(x => x.id === id);
    const cells = (id) => get(id).rows.map(r => r.cells);
    expect(model.sections.filter(x => x.chapter === 'ndb').map(x => x.id)).toEqual(NDB_IDS);
    expect(Object.fromEntries(get('ndb.info').rows.map(r => [r.label, r.value]))).toEqual({
      Adresse: ndb.host, 'Version (agents des serveurs de bases)': '2.9', 'Clusters Nutanix': 1, 'Bases de données': 1, 'Serveurs de bases': 1,
    });
    expect(cells('ndb.clusters')).toEqual([['Gondor', '10.0.0.100', '7.0', 'AHV 10.0', 'UP']]);
    expect(cells('ndb.networks')).toEqual([['vlan-db', 'Gondor', 'Static', 'Oui', '10.0.2.1', '255.255.255.0', '10.0.0.2', '10.0.2.50 – 10.0.2.99']]);
    expect(cells('ndb.profiles')).toEqual([
      ['DEFAULT_OOB_SMALL_COMPUTE', 'Compute', null, '2 vCPU × 1 cœur(s), 8.00 Go', 'Oui'],
      ['POSTGRES_15', 'Software', 'PostgreSQL', '15.4', null],
      ['gondor-domain', 'WindowsDomain', 'SQL Server', null, null],
    ]);
    expect(cells('ndb.slas')).toEqual([['DEFAULT_OOB_GOLD_SLA', 30, 90, 16, 12, 20, 0]]);
    expect(cells('ndb.timemachines')).toEqual([['pg-sales_TM', 'pg-sales', 'DEFAULT_OOB_GOLD_SLA', '01:00', 'toutes les 30 min', 'READY']]);
    const all = buildAsBuiltModel({ bundle, lang: 'fr', enabled: null }).sections;
    const allCells = (id) => all.find(x => x.id === id).rows.map(r => r.cells);
    expect(allCells('ndb.databases')).toEqual([['pg-sales (sales)', 'PostgreSQL', '15.4', 'pg-01', 'Gondor', 'Non', 'READY']]);
    expect(allCells('ndb.dbservers')).toEqual([['pg-01', '10.0.2.50', 'PostgreSQL', '15.4', 'Rocky Linux 9.4', 'Gondor', 'UP']]);
    expect(model.collection.map(c => c.target)).toContain(ndb.host);

    const en = buildAsBuiltModel({ bundle, lang: 'en', enabled: null });
    const xml = await (await JSZip.loadAsync(await generateAsBuiltDocx(docx, en, { template: TEMPLATE, outputType: 'nodebuffer', lang: 'en' })))
      .file('word/document.xml').async('string');
    for (const s of ['Nutanix Database Service', 'NDB Time Machines', 'every 30 min', 'pg-sales_TM']) expect(xml).toContain(s);
  } finally { ndb.stop(); }
});

test('NDB : étape passée → « Non configuré » ; collecte d\'avant le plan → « Non collecté »', () => {
  const skipped = buildAsBuiltModel({ bundle: { ...structuredClone(fixtureBundle), ndb: skippedNdb() }, lang: 'fr', enabled: null }).sections.filter(x => x.chapter === 'ndb');
  expect(skipped.find(x => x.id === 'ndb.info').empty).toBe(true);
  for (const s of skipped.filter(x => x.id !== 'ndb.info')) expect(s.emptyText).toBe('Non configuré');
  const old = buildAsBuiltModel({ bundle: structuredClone(fixtureBundle), lang: 'fr', enabled: null }).sections.filter(x => x.chapter === 'ndb');
  for (const s of old) expect(s.emptyText).toMatch(/^Non collecté/);
});

// Revue du plan #24 : états vides justes, formes inattendues de `vfilers`, adresse NDB normalisée, périmètre du rapport d'écarts.

const withFiles = (pc = {}, peVfilers, live = false) => {
  const b = structuredClone(fixtureBundle);
  Object.assign(b.pc.data, pc);
  if (peVfilers !== undefined) b.clusters[0].data.vfilers_v1 = peVfilers;
  if (live) b.clusters[0].source = { kind: 'live', collectors: { ok: 1, total: 2 }, errors: [] };
  return buildAsBuiltModel({ bundle: b, lang: 'fr', enabled: null }).sections;
};
const section = (sections, id) => sections.find(s => s.id === id);

test('Files : aucun serveur → « Non configuré », y compris pour le réseau', () => {
  const s = withFiles({ v4_file_servers: { data: [] } }, { entities: [] }, true);
  for (const id of ['pc.files', 'pc.filesnet']) expect(section(s, id).emptyText).toBe('Non configuré');
});

test('Files : partages non lus → pas de compte (et pas un 0)', () => {
  const s = withFiles({ v4_file_servers: { data: [{ extId: 'fs-1', name: 'files01' }] } });
  expect(section(s, 'pc.files').rows[0].cells).toEqual(['files01', null]);
  expect(section(s, 'pc.files').note).toMatch(/^Version, Cluster, FSVM, vCPU par FSVM, Mémoire par FSVM : disponible avec/);
  // Revue du plan #29 : un serveur que le PE a décrit sans sa version n'est pas « non lu ».
  const silent = withFiles({ v4_file_servers: { data: [{ extId: 'fs-1', name: 'files01' }] } }, { entities: [{ uuid: 'fs-1', name: 'files01', numVms: 3 }] }, true);
  expect(section(silent, 'pc.files').note).toMatch(/^Version, .* : non renseigné par le Prism Element\.$/);
});

test('Files : PE lu mais vfilers absent → la raison le dit ; valeurs seules au lieu de listes → pas d\'erreur', () => {
  const pc = { v4_file_servers: { data: [{ extId: 'fs-1', name: 'files01' }] } };
  expect(section(withFiles(pc, undefined, true), 'pc.filesnet').emptyText).toMatch(/non lus sur le Prism Element/);
  expect(section(withFiles(pc), 'pc.filesnet').emptyText).toMatch(/identifiants Prism Element/);
  const odd = withFiles(pc, { entities: [{ uuid: 'fs-1', name: 'files01', externalNetworks: { ipAddresses: '10.0.1.11' }, ntpServers: 'pool.ntp.org', dnsServerIpAddresses: '10.0.0.2' }] });
  expect(section(odd, 'pc.filesnet').rows[0].cells).toEqual(['files01', '10.0.1.11', null, '10.0.0.2', 'pool.ntp.org', null]);
});

test('NDB : adresse saisie avec schéma et espaces → adresse nue dans le document', async () => {
  const ndb = startFakeNdb();
  try {
    const out = await collectNdb({ ndbHost: ` https://${ndb.host}/ `, ndbUser: 'admin', ndbPass: 'secret' });
    expect(out.host).toBe(ndb.host);
    expect(out.source.target).toBe(ndb.host);
  } finally { ndb.stop(); }
});

test('rapport d\'écarts : une section NDB a pour périmètre NDB, pas le Prism Central', () => {
  const at = (b, d) => ({ ...buildExport(b, { values: {}, checked: [] }, '0.5.0'), exportedAt: d });
  const a = { ...structuredClone(fixtureBundle), ndb: skippedNdb() };
  const b = structuredClone(a);
  b.ndb = { host: 'ndb.lab', source: { kind: 'live', collectors: { ok: 1, total: 1 }, errors: [] },
    data: { ...skippedNdb().data, ndb_slas: { data: [{ id: 's', name: 'GOLD', dailyRetention: 7 }] } } };
  const { model } = compareCollections(at(a, '2026-12-01T00:00:00Z'), at(b, '2026-12-17T00:00:00Z'), { lang: 'fr' });
  const summary = model.sections.find(s => s.id === 'diff.summary').rows.map(r => r.cells);
  expect(summary.find(r => r[0] === 'SLA NDB')[1]).toBe('NDB');
});
