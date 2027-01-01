// Fichier de collecte : ce que Prism a rendu et ce qui a été saisi à la main, pour régénérer un
// document ou reprendre une collecte sans tout refaire. Il ne porte jamais d'identifiant : la
// collecte n'en contient pas, et les saisies exportées sont celles du document, pas celles de connexion.
export const FORMAT = 'ultimate-asbuilt-collecte';
export const VERSION = 1;

/** Une collecte a un Prism Central et une liste de clusters ; le reste se lit avec tolérance. */
export const isBundle = (b) =>
  !!b && typeof b === 'object' && !!b.pc && typeof b.pc === 'object' && !!b.pc.source
  && Array.isArray(b.clusters) && b.clusters.every(c => c && typeof c === 'object' && c.extId && c.source);

// Cases du formulaire par version d'apparition, relevées sur les tags jusqu'à la v0.7.0. Une collecte
// enregistrée jusque-là ne liste que ses cases cochées : seule sa version dit lesquelles elle connaissait.
// Table figée : depuis, une collecte porte la liste de ses cases (`inputs.known`), et une case ajoutée
// après la v0.7.0, absente d'ici, est inconnue de toute collecte sans liste.
const KNOWN_SINCE = {
  '0.0.0': ('hideEmpty intro.presentation pc.overview pc.info pc.addressing pc.resources pc.versions pc.inventory '
    + 'pc.identity pc.categories pc.dataprotection pc.licensing pc.images pc.flow pc.vpcs pc.files pc.objects '
    + 'pc.volumes sec.roles sec.directories sec.localusers env.site env.overview env.nodeports env.cabling '
    + 'env.portlayout host.logical host.addresses host.versions host.mgmt host.model host.cpumem host.bios '
    + 'host.firmware cfg.cluster cfg.networks cfg.vnet cfg.vmnetworks cfg.vswitches cfg.ha cfg.licensing '
    + 'cfg.containers cfg.containeropts cfg.pools cfg.disks cfg.diskcapacity cfg.cvm cfg.snmp cfg.smtp cfg.syslog '
    + 'cfg.proxy cfg.certificate cfg.encryption cfg.auth cfg.dataprotection cfg.alerts annex.collection '
    + 'annex.gaps').split(' '),
  '0.4.0': ('cfg.remotesupport cfg.segments cfg.snmptraps cfg.storageconfig cfg.unprotected cfg.witness host.blocks '
    + 'pc.alertpolicies pc.alerts pc.backup pc.catalog pc.fvn pc.iscsi pc.lcm pc.recoveryplans pc.storagepolicies '
    + 'pc.vmplacement pc.vmstartup sec.authz sec.stig sec.stigfailed').split(' '),
  '0.4.6': ('ndb.clusters ndb.databases ndb.dbservers ndb.info ndb.networks ndb.profiles ndb.slas ndb.timemachines '
    + 'pc.filesnet pc.filesquotas pc.filesreplication pc.filesshares pc.filessnapshots').split(' '),
  '0.7.0': ['pc.flowrules', 'pc.syslog', 'pc.vpcsubnets'],
};
// ponytail: comparaison numérique des versions publiées (x.y.z) ; un suffixe de préversion n'est pas compris.
const before = (a, b) => a.localeCompare(b, undefined, { numeric: true }) < 0;

/** La collecte connaissait-elle cette case (identifiant de section ou nom d'option) à son enregistrement ?
 *  Sinon la case garde son réglage par défaut : une section ajoutée depuis ne revient pas décochée (#31).
 *  Sans liste ni version lisible, rien n'est deviné : tout est réputé connu. */
const knewBox = (inputs, appVersion, key) => {
  if (Array.isArray(inputs?.known)) return inputs.known.includes(key);
  if (typeof appVersion !== 'string' || !/^\d+\.\d+\.\d+/.test(appVersion)) return true;
  return Object.entries(KNOWN_SINCE).some(([v, ids]) => ids.includes(key) && !before(appVersion, v));
};

export const buildExport = (bundle, inputs, appVersion) =>
  ({ format: FORMAT, version: VERSION, appVersion, exportedAt: new Date().toISOString(), bundle, inputs });

/** Lit un fichier exporté ; lève avec la raison quand il n'est pas utilisable. */
export function parseExport(text) {
  let file;
  try { file = JSON.parse(text); } catch { throw new Error('Fichier illisible : ce n\'est pas du JSON'); }
  if (file?.format !== FORMAT) throw new Error('Ce fichier n\'est pas une collecte Ultimate As-Built');
  if (file.version !== VERSION)
    throw new Error(`Collecte au format ${file.version}, cette version lit le format ${VERSION} : mettre l'outil à jour ou recollecter`);
  if (!isBundle(file.bundle)) throw new Error('Collecte incomplète : Prism Central ou clusters absents');
  return { bundle: file.bundle, inputs: file.inputs && typeof file.inputs === 'object' ? file.inputs : {}, appVersion: file.appVersion };
}

export const exportFileName = (bundle) =>
  `collecte-${String(bundle.pc.host || 'prism').replace(/[^\w.-]+/g, '_')}-${new Date().toISOString().slice(0, 10)}.json`;

// Saisies de l'étape 3, hors template : ce qu'un export garde et ce qu'un nouveau rendu doit rendre.
const fields = (form) => [...form.elements].filter(e => e.name && e.type !== 'file');
const boxKey = (e) => (e.name === 'section' ? e.value : e.name);
export const readInputs = (form) => {
  const boxes = fields(form).filter(e => e.type === 'checkbox');
  return {
    values: Object.fromEntries(fields(form).filter(e => e.type !== 'checkbox').map(e => [e.name, e.value])),
    checked: boxes.filter(e => e.checked).map(boxKey),
    known: boxes.map(boxKey),   // à la relecture, une case absente d'ici garde son réglage par défaut
  };
};
/** Rend les saisies au formulaire. `appVersion` : la version qui a enregistré la collecte relue. */
export function writeInputs(form, inputs, appVersion) {
  if (!inputs?.values || !Array.isArray(inputs.checked)) return;
  for (const e of fields(form)) {
    if (e.type === 'checkbox') { if (knewBox(inputs, appVersion, boxKey(e))) e.checked = inputs.checked.includes(boxKey(e)); }
    else if (inputs.values[e.name] != null) e.value = inputs.values[e.name];
  }
}
