// Faux NDB en HTTPS auto-signé (plan #24) : `/era/v0.9`, identifiants admin / secret. Formes de la spec
// OpenAPI v0.9 et du client Terraform ; secrets en `k-…`, qui ne doivent jamais atteindre le bundle.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const DATA = {
  '/users/me': { username: 'admin', password: 'k-userpass', roles: ['SUPER_ADMIN'] },
  '/clusters': [{ id: 'ndbc-1', name: 'Gondor', ipAddresses: ['10.0.0.100'], cloudType: 'NTNX', status: 'UP', version: '7.0',
    hypervisorType: 'AHV', hypervisorVersion: '10.0', username: 'k-pe-user', password: 'k-pe-pass',
    managementServerInfo: { username: 'k-ms-user', password: 'k-ms-pass' } }],
  '/resources/networks': [{ id: 'net-1', name: 'vlan-db', type: 'Static', clusterId: 'ndbc-1', managed: true,
    propertiesMap: { VLAN_GATEWAY: '10.0.2.1', VLAN_SUBNET_MASK: '255.255.255.0', VLAN_PRIMARY_DNS: '10.0.0.2' },
    ipPools: [{ startIP: '10.0.2.50', endIP: '10.0.2.99' }], ipAddresses: [{ ip: '10.0.2.50', status: 'IN_USE', dbserverName: 'pg-01' }] }],
  '/profiles': [
    { id: 'p-1', name: 'DEFAULT_OOB_SMALL_COMPUTE', type: 'Compute', engineType: 'Generic', systemProfile: true, latestVersionId: 'v-1',
      versions: [{ id: 'v-1', properties: [{ name: 'CPUS', value: '2' }, { name: 'CORE_PER_CPU', value: '1' }, { name: 'MEMORY_SIZE', value: '8' }] }] },
    { id: 'p-2', name: 'POSTGRES_15', type: 'Software', engineType: 'postgres_database', dbVersion: '15.4', latestVersionId: 'v-2', versions: [{ id: 'v-2' }] },
    { id: 'p-3', name: 'gondor-domain', type: 'WindowsDomain', engineType: 'sqlserver_database', latestVersionId: 'v-3',
      versions: [{ id: 'v-3', properties: [{ name: 'DOMAIN_NAME', value: 'gondor.local' }, { name: 'DOMAIN_USER_PASSWORD', value: 'k-domainpass', secure: true }] }] },
  ],
  '/slas': [{ id: 'sla-1', name: 'DEFAULT_OOB_GOLD_SLA', systemSla: true, continuousRetention: 30, dailyRetention: 90, weeklyRetention: 16,
    monthlyRetention: 12, quarterlyRetention: 20, yearlyRetention: 0 }],
  '/tms': [{ id: 'tm-1', name: 'pg-sales_TM', databaseId: 'db-1', type: 'postgres_database', status: 'READY', slaId: 'sla-1',
    schedule: { snapshotTimeOfDay: { hours: 1, minutes: 0, seconds: 0 }, continuousSchedule: { enabled: true, logBackupInterval: 30, snapshotsPerDay: 1 } },
    metadata: { secureInfo: 'k-tmsecure' } }],
  '/databases': [{ id: 'db-1', name: 'pg-sales', databaseName: 'sales', type: 'postgres_database', status: 'READY', clustered: false,
    eraCreated: true, timeMachineId: 'tm-1', properties: [{ name: 'version', value: '15.4' }, { name: 'db_password', value: 'k-dbpass', secure: true }],
    databaseNodes: [{ dbserverId: 'dbs-1', info: { secureInfo: 'k-nodesecure' } }] }],
  '/dbservers': [{ id: 'dbs-1', name: 'pg-01', ipAddresses: ['10.0.2.50'], databaseType: 'postgres_database', status: 'UP',
    nxClusterId: 'ndbc-1', vmClusterName: 'pg-01', eraVersion: '2.9', vmInfo: { distribution: 'Rocky Linux', osVersion: '9.4' },
    accessKey: 'k-accesskey', properties: [{ name: 'application_version', value: '15.4' }, { name: 'vm_password', value: 'k-vmpass', secure: true }] }],
};

/** `seen` garde chaque chemin servi ; `fail` force un statut HTTP sur un chemin (ex. { '/tms': 500 }). */
export function startFakeNdb({ fail = {} } = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'asbuilt-ndb-'));
  execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-days', '1', '-subj', '/CN=localhost',
    '-keyout', `${dir}/k.pem`, '-out', `${dir}/c.pem`], { stdio: 'ignore' });
  const seen = [];
  const server = Bun.serve({
    port: 0, hostname: '127.0.0.1',
    tls: { key: Bun.file(`${dir}/k.pem`), cert: Bun.file(`${dir}/c.pem`) },
    fetch(req) {
      const { pathname } = new URL(req.url);
      seen.push(pathname);
      if (req.headers.get('authorization') !== `Basic ${btoa('admin:secret')}`) return new Response('no', { status: 401 });
      const route = pathname.replace(/^\/era\/v0\.9/, '');
      if (fail[route]) return new Response('{}', { status: fail[route] });
      return route in DATA ? Response.json(DATA[route]) : new Response('{}', { status: 404 });
    },
  });
  return { host: `127.0.0.1:${server.port}`, seen, stop: () => server.stop(true) };
}
