import { test, expect } from 'bun:test';
import { SECTIONS } from '../engine/asbuilt/sections';
import { resolveTemplate } from '../engine/asbuilt/template';
import { withDiagrams } from '../web/diagrams';
import { buildExport, parseExport, readInputs, writeInputs } from '../web/exportFile';
import { bundle } from '../engine/asbuilt/__fixtures__/middleEarth';

// Le formulaire de l'étape 3 tel que la page le dessine : une case par section du catalogue, à son
// réglage par défaut, plus l'option et une saisie.
const form = () => ({
  elements: [
    { name: 'client', type: 'text', value: '' },
    { name: 'hideEmpty', type: 'checkbox', checked: true },
    ...resolveTemplate(null, withDiagrams(SECTIONS)).entries.map(e => ({ name: 'section', type: 'checkbox', value: e.id, checked: e.enabled })),
  ],
});
const box = (f, id) => f.elements.find(e => e.value === id || e.name === id);
const ticked = (f) => f.elements.filter(e => e.type === 'checkbox' && e.checked).map(e => e.value || e.name);
// Un fichier tel qu'une version le relit : écrit, puis passé par parseExport.
const reread = (inputs, appVersion) => parseExport(JSON.stringify(buildExport(bundle, inputs, appVersion)));

test('collecte d\'une version précédente : une section ajoutée depuis garde son réglage par défaut (#31)', () => {
  // v0.6.0 ne connaissait ni pc.syslog, ni pc.vpcsubnets, ni pc.flowrules, et n'écrivait que les cases cochées.
  const added = ['pc.syslog', 'pc.vpcsubnets', 'pc.flowrules'];
  const checked = [...ticked(form()).filter(id => !added.includes(id) && id !== 'pc.inventory'), 'pc.categories'];
  const { inputs, appVersion } = reread({ values: { client: 'Orbis' }, checked }, '0.6.0');

  const f = form();
  writeInputs(f, inputs, appVersion);
  expect(box(f, 'pc.syslog').checked).toBe(true);        // nouvelle, cochée par défaut
  expect(box(f, 'pc.vpcsubnets').checked).toBe(true);
  expect(box(f, 'pc.flowrules').checked).toBe(false);    // nouvelle, décochée par défaut
  expect(box(f, 'pc.inventory').checked).toBe(false);    // connue en v0.6.0 : décochée par l'utilisateur
  expect(box(f, 'pc.categories').checked).toBe(true);    // décochée par défaut, cochée par l'utilisateur
  expect(box(f, 'client').value).toBe('Orbis');

  // Une collecte de la v0.7.0 connaissait ces sections : absentes de sa liste, elles sont décochées.
  const same = reread({ values: {}, checked }, '0.7.0');
  const g = form();
  writeInputs(g, same.inputs, same.appVersion);
  expect(box(g, 'pc.syslog').checked).toBe(false);
});

test('collecte de la version courante : chaque case revient telle quelle, une case inconnue garde son défaut', () => {
  const src = form();
  box(src, 'pc.syslog').checked = false;
  box(src, 'pc.flowrules').checked = true;
  box(src, 'hideEmpty').checked = false;
  const saved = readInputs(src);
  const { inputs, appVersion } = reread(saved, '0.7.1');

  const f = form();
  writeInputs(f, inputs, appVersion);
  expect(ticked(f)).toEqual(ticked(src));

  // La liste des cases connues l'emporte sur la version : une section que la collecte ignore suit son défaut.
  const older = { ...saved, known: saved.known.filter(k => k !== 'pc.syslog' && k !== 'hideEmpty') };
  const g = form();
  writeInputs(g, older, '0.7.1');
  expect(box(g, 'pc.syslog').checked).toBe(true);
  expect(box(g, 'hideEmpty').checked).toBe(true);
  expect(box(g, 'pc.flowrules').checked).toBe(true);
});

test('collecte sans liste de cases : la version et la table figée disent ce qu\'elle connaissait', () => {
  // Une section ajoutée après la v0.7.0 (absente de la table) est inconnue de toute collecte sans liste.
  // Toutes les cases cochées au départ : celles qui le restent sont celles que la collecte ne connaissait pas.
  const later = () => {
    const f = form();
    f.elements.push({ name: 'section', type: 'checkbox', value: 'pc.future' });
    for (const e of f.elements) if (e.type === 'checkbox') e.checked = true;
    return f;
  };
  const unticked = (appVersion, f = later()) => {
    writeInputs(f, { values: {}, checked: [] }, appVersion);
    return new Set(ticked(f));
  };
  // Ce que le catalogue a reçu depuis la table (rien aujourd'hui) s'ajoute à chaque attendu.
  const since = [...unticked('0.7.0')];
  expect(since).toContain('pc.future');
  expect(since).not.toContain('pc.inventory');
  expect(since).not.toContain('hideEmpty');
  // Les 95 cases de la table sont toutes encore au formulaire : une faute de frappe ou une ligne perdue dans
  // la table rendrait une case inconnue de plus. À diminuer si l'une de ces sections quitte le catalogue.
  expect(since.length).toBe(later().elements.filter(e => e.type === 'checkbox').length - 95);
  expect(unticked('0.6.1')).toEqual(new Set([...since, 'pc.flowrules', 'pc.syslog', 'pc.vpcsubnets']));
  expect(unticked('0.4.6')).toEqual(unticked('0.6.1'));
  expect(unticked('0.4.5').has('pc.filesquotas')).toBe(true);   // ajoutée en v0.4.6
  expect(unticked('0.4.5').has('pc.lcm')).toBe(false);          // ajoutée en v0.4.0
  expect(unticked('0.3.3').has('pc.lcm')).toBe(true);
  expect(unticked('0.10.0')).toEqual(new Set(since));           // comparaison par nombres, pas par caractères
  // Fichier sans version lisible : rien n'est deviné, une case absente de la liste est décochée.
  for (const v of [undefined, 'dev', '', '0.6', ' 0.6.0']) expect(unticked(v).size).toBe(0);
});
