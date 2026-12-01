import { test, expect } from 'bun:test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { startServer, freePath, revealCmd } from '../server/app';

process.env.NO_OPEN = '1';   // pas d'explorateur ouvert pendant les tests

test('enregistrement : Téléchargements, sans écraser, et seul un fichier enregistré peut être montré', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'asbuilt-save-'));
  const { server, token } = startServer({ '/': () => new Response('page') }, undefined, null, dir);
  const base = `http://127.0.0.1:${server.port}`;
  const save = (name, body, t = token) =>
    fetch(`${base}/api/save?name=${encodeURIComponent(name)}`, { method: 'POST', headers: { 'x-token': t }, body });
  const reveal = (p) => fetch(`${base}/api/reveal`, { method: 'POST', headers: { 'x-token': token }, body: JSON.stringify({ path: p }) });
  try {
    expect((await save('a.docx', 'x', 'faux')).status).toBe(403);
    const first = (await (await save('as-built_X.docx', 'un')).json()).path;
    const second = (await (await save('as-built_X.docx', 'deux')).json()).path;
    expect(first).toBe(path.join(dir, 'as-built_X.docx'));
    expect(second).toBe(path.join(dir, 'as-built_X (2).docx'));
    expect(fs.readFileSync(first, 'utf8')).toBe('un');
    // Un nom ne sort pas du dossier.
    expect(path.dirname((await (await save('../../evil.docx', 'x')).json()).path)).toBe(dir);
    expect((await reveal(first)).status).toBe(200);
    expect((await reveal('/etc/passwd')).status).toBe(404);
  } finally { server.stop(true); }
});

test('nom libre : caractères interdits par Windows remplacés', () => {
  expect(path.basename(freePath(os.tmpdir(), 'a:b?.docx'))).toBe('a_b_.docx');
});

test('explorer Windows : « /select, » séparé du chemin (sinon Explorer ouvre Documents)', () => {
  const p = 'C:\\Users\\Jean Dupont\\Downloads\\as-built (2).docx';
  expect(revealCmd(p, 'win32')).toEqual(['explorer', '/select,', p]);
});
