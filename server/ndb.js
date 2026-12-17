// Collecte Nutanix Database Service (plan #24) : l'appliance NDB, hors Prism, par son API REST
// `/era/v0.9` (spec OpenAPI de nutanix.dev, recoupée avec le client Terraform et la collection
// Ansible). Port 443, authentification basique à chaque appel, réponses en tableaux nus.
//
// Plusieurs réponses portent des secrets (mot de passe du compte de jonction d'un profil Windows,
// de la base, de la VM…), dans des listes `properties` marquées `secure` ou sous des noms variés :
// chaque collecteur ne garde que des champs choisis, et les propriétés passent par `safeProps`.
import axios from 'axios';
import https from 'node:https';
import { gather, checkAuth, scrub } from './prism/collect.js';
import { TIMEOUT_MS, liveSource, absentSource, failure } from './bundle.js';

const API = '/era/v0.9';

const SECRETISH = /pass|secret|key|token|cred|ssh|private|cert/i;
/** Les propriétés `{name, value}` lisibles : ni `secure`, ni un nom qui sent le secret. */
const safeProps = (list, keep = null) => Object.fromEntries((Array.isArray(list) ? list : [])
  .filter(p => p && !p.secure && !SECRETISH.test(p.name || '') && (!keep || keep.test(p.name)))
  .map(p => [p.name, p.value]));

const pick = (x, keys) => Object.fromEntries(keys.filter(k => x?.[k] !== undefined).map(k => [k, x[k]]));
const list = (d) => (Array.isArray(d) ? d : d ? [d] : []);

// Propriétés utiles des profils : compute (vCPU, cœurs, mémoire) et réseau (VLAN par cluster).
const PROFILE_PROPS = /^(CPUS|CORE_PER_CPU|MEMORY_SIZE|VLAN_NAME(_\d+)?|CLUSTER_NAME(_\d+)?)$/;

// [clé, chemin, paramètres, pick] — paramètres qui gardent les réponses légères (spec : `detailed`, `load-*`).
export const NDB_ENDPOINTS = [
  ['ndb_clusters', '/clusters', {}, (c) => pick(c, ['id', 'name', 'ipAddresses', 'fqdns', 'description', 'cloudType', 'status',
    'version', 'hypervisorType', 'hypervisorVersion', 'numberOfNodes'])],
  // Sans `detailed`, ni pools d'IP ni propriétés réseau ; avec, la liste des adresses occupées, qu'on retire.
  ['ndb_networks', '/resources/networks', { detailed: true }, (n) => ({
    ...pick(n, ['id', 'name', 'type', 'clusterId', 'managed']),
    gateway: n.propertiesMap?.VLAN_GATEWAY ?? null, subnetMask: n.propertiesMap?.VLAN_SUBNET_MASK ?? null,
    dns: [n.propertiesMap?.VLAN_PRIMARY_DNS, n.propertiesMap?.VLAN_SECONDARY_DNS].filter(Boolean),
    ipPools: (n.ipPools || []).map(p => ({ startIP: p.startIP, endIP: p.endIP })),
  })],
  ['ndb_profiles', '/profiles', {}, (p) => {
    const latest = (p.versions || []).find(v => v.id === p.latestVersionId) || (p.versions || []).slice(-1)[0];
    return {
      ...pick(p, ['id', 'name', 'description', 'type', 'engineType', 'topology', 'dbVersion', 'systemProfile', 'status', 'latestVersion', 'nxClusterId']),
      dbVersion: p.dbVersion ?? latest?.dbVersion ?? null,
      properties: safeProps(latest?.properties, PROFILE_PROPS),
    };
  }],
  ['ndb_slas', '/slas', {}, (s) => pick(s, ['id', 'name', 'description', 'systemSla', 'continuousRetention', 'dailyRetention',
    'weeklyRetention', 'monthlyRetention', 'quarterlyRetention', 'yearlyRetention', 'referenceCount'])],
  ['ndb_time_machines', '/tms', { detailed: false, 'load-database': false, 'load-clones': false }, (t) => ({
    ...pick(t, ['id', 'name', 'databaseId', 'type', 'clustered', 'status', 'slaId', 'continuousRecoveryEnabled']),
    slaName: t.sla?.name ?? null,
    schedule: t.schedule ? {
      snapshotTimeOfDay: t.schedule.snapshotTimeOfDay ?? null,
      logBackupInterval: t.schedule.continuousSchedule?.logBackupInterval ?? null,
      snapshotsPerDay: t.schedule.continuousSchedule?.snapshotsPerDay ?? null,
    } : null,
  })],
  ['ndb_databases', '/databases', { detailed: false, 'load-dbserver-cluster': false }, (d) => ({
    ...pick(d, ['id', 'name', 'databaseName', 'type', 'status', 'clustered', 'databaseClusterType', 'eraCreated', 'timeMachineId']),
    version: safeProps(d.properties).version ?? null,
    dbserverIds: (d.databaseNodes || []).map(n => n.dbserverId).filter(Boolean),
  })],
  ['ndb_db_servers', '/dbservers', { detailed: false, 'load-databases': false, 'load-clones': false, 'load-metrics': false, 'load-dbserver-cluster': false }, (s) => ({
    ...pick(s, ['id', 'name', 'ipAddresses', 'databaseType', 'status', 'clustered', 'nxClusterId', 'vmClusterName', 'eraVersion', 'eraCreated']),
    os: [s.vmInfo?.distribution || s.vmInfo?.osType, s.vmInfo?.osVersion].filter(Boolean).join(' ') || null,
    engineVersion: safeProps(s.properties).application_version ?? s.softwareInstallations?.[0]?.version ?? null,
  })],
];

export const NDB_KEYS = NDB_ENDPOINTS.map(([key]) => key);

const bareHost = (host) => String(host).trim().replace(/^https?:\/\//, '').replace(/\/.*$/, '');

function ndbClient(h, user, pass, ignoreSSL) {
  return axios.create({
    baseURL: `https://${h}`,
    timeout: TIMEOUT_MS,
    httpsAgent: new https.Agent({ rejectUnauthorized: !ignoreSSL }),
    headers: { Accept: 'application/json', Authorization: `Basic ${Buffer.from(`${user}:${pass}`).toString('base64')}` },
  });
}

/** La collecte NDB, telle que le bundle la porte (`bundle.ndb`). */
export async function collectNdb({ ndbHost, ndbUser, ndbPass }, ignoreSSL = true) {
  if (!ndbHost || !ndbUser || !ndbPass) throw new Error('Adresse, utilisateur et mot de passe de NDB requis');
  const host = bareHost(ndbHost);
  const client = ndbClient(host, ndbUser, ndbPass, ignoreSSL);
  // Un seul appel d'abord : un mauvais mot de passe ne doit pas verrouiller le compte.
  await checkAuth(client, `${API}/users/me`);
  const out = await gather(NDB_ENDPOINTS.map(([key, path, params, keep]) => ({
    key,
    run: async () => ({ data: list((await client.get(`${API}${path}`, { params })).data).map(keep) }),
  })));
  if (!out.collectors.ok) throw new Error(`NDB ${failure(out)}`);
  return { host, source: liveSource(host, out), data: scrub(out.data) };
}

/** Étape NDB passée : pas de NDB à décrire, ses sections disent « Non configuré ». */
export const skippedNdb = () => ({
  host: null, source: absentSource('NDB', 'étape NDB passée'),
  data: Object.fromEntries(NDB_KEYS.map(k => [k, { data: [] }])),
});
