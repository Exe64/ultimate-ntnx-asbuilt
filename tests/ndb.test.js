// Plan #24 : collecte NDB, contre un faux NDB.
import { test, expect } from 'bun:test';
import { collectNdb, skippedNdb, NDB_KEYS } from '../server/ndb.js';
import { startFakeNdb } from './fixtures/fakeNdb';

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
