// Le serveur local, partagé par l'exécutable (navigateur) et l'application desktop. Il ne fait
// que deux choses — servir la page et collecter sur Prism (impossible depuis le navigateur :
// CORS et certificats auto-signés). Le document, lui, est construit dans la page, par le moteur (engine/).
import index from '../web/index.html';
import template from '../assets/asbuilt-default.docx' with { type: 'file' };
import { collectPcBundle, collectPes } from './bundle.js';
import { collectNdb, skippedNdb } from './ndb.js';
import { isBundle } from '../web/exportFile.js';
import { updateSource } from './update.js';
import { existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, dirname, extname, basename } from 'node:path';

/** Un nom libre dans `dir` : « x (2).docx » si « x.docx » existe déjà. */
export function freePath(dir, name) {
  const safe = basename(String(name)).replace(/[<>:"/\\|?*\x00-\x1f]/g, '_') || 'document';
  const ext = extname(safe), stem = safe.slice(0, safe.length - ext.length);
  let path = join(dir, safe);
  for (let i = 2; existsSync(path); i++) path = join(dir, `${stem} (${i})${ext}`);
  return path;
}

// Montre un fichier dans l'explorateur de fichiers du système.
// Windows : « /select, » et le chemin en deux arguments. Collés, un chemin avec espace est mis entre
// guillemets en bloc ("/select,C:\…"), Explorer ne le reconnaît pas et ouvre Documents.
export const revealCmd = (path, platform = process.platform) => ({ win32: ['explorer', '/select,', path], darwin: ['open', '-R', path] }[platform]
  || ['xdg-open', dirname(path)]);

// `page` : les routes de la page. Par défaut la page embarquée (import HTML de Bun) ; l'application
// desktop passe la sienne, construite à part pour le navigateur.
// `update` : d'où vient la nouvelle version. Par défaut la dernière release GitHub (exécutables
// portables : un lien) ; l'application desktop passe son Updater (installation en un clic).
// `resume` : où garder le travail en cours le temps du redémarrage d'une mise à jour (desktop).
// Jeton par lancement : la page le reçoit dans l'URL, toute autre origine l'ignore. Sans lui,
// n'importe quel site ouvert dans le navigateur pourrait faire collecter ce serveur local.
// `downloads` : où la page enregistre ce qu'elle génère, pour pouvoir dire où et ouvrir le dossier.
// ponytail: dossier « Downloads » du profil ; un dossier Téléchargements déplacé par l'utilisateur
// n'est pas suivi (lire le Known Folder Windows si quelqu'un le demande).
export function startServer(page = { '/': index }, update = updateSource(), resume = null,
  downloads = join(homedir(), 'Downloads')) {
  const token = crypto.randomUUID();
  const denied = (req) => req.headers.get('x-token') !== token;

  // La collecte en cours, gardée en mémoire entre l'étape Prism Central et l'étape Prism Element.
  // Les identifiants, eux, ne sont jamais conservés.
  let bundle = null, ignoreSSL = true;
  // Seuls les fichiers écrits ici peuvent être montrés : /api/reveal n'ouvre pas un chemin quelconque.
  const saved = new Set();

  const api = (handler) => ({
    POST: async (req) => {
      if (denied(req)) return Response.json({ error: 'Jeton invalide' }, { status: 403 });
      try {
        const extra = await handler(await req.json());
        // Diagnostic : garde la collecte brute (sans identifiants) pour analyser un rendu.
        if (process.env.DUMP) await Bun.write(process.env.DUMP, JSON.stringify(bundle));
        return Response.json({ bundle, ...extra });
      } catch (err) { return Response.json({ error: err.message || String(err) }, { status: 502 }); }
    },
  });

  const server = Bun.serve({
    hostname: '127.0.0.1',
    port: Number(process.env.PORT) || 0,
    idleTimeout: 255,   // une collecte sur un gros parc dépasse largement les 10 s par défaut
    routes: {
      ...page,
      '/template.docx': () => new Response(Bun.file(template)),
      '/api/pc': api(async (body) => {
        bundle = await collectPcBundle(body);
        ignoreSSL = body.ignoreSSL !== false;
      }),
      // Reprise d'une collecte exportée : le serveur la retrouve, pour retenter un Prism Element.
      '/api/import': api(async (body) => {
        if (!isBundle(body.bundle)) throw new Error('Collecte incomplète : Prism Central ou clusters absents');
        bundle = body.bundle;
        ignoreSSL = body.ignoreSSL !== false;
      }),
      // NDB (plan #24) : facultatif. Passer l'étape dit « pas de NDB » ; une erreur garde la collecte d'avant.
      '/api/ndb': api(async (body) => {
        if (!bundle) throw new Error('Collecter le Prism Central d\'abord');
        bundle.ndb = body.skip ? skippedNdb() : await collectNdb(body, ignoreSSL);
      }),
      '/api/pe': api(async ({ creds }) => {
        if (!bundle) throw new Error('Collecter le Prism Central d\'abord');
        return { errors: await collectPes(bundle, Array.isArray(creds) ? creds : [], ignoreSSL) };
      }),
      // Fichier généré par la page : écrit dans Téléchargements, sans écraser, et son chemin renvoyé.
      '/api/save': {
        POST: async (req) => {
          if (denied(req)) return Response.json({ error: 'Jeton invalide' }, { status: 403 });
          try {
            const path = freePath(downloads, new URL(req.url).searchParams.get('name'));
            await Bun.write(path, await req.arrayBuffer());
            saved.add(path);
            return Response.json({ path });
          } catch (err) { return Response.json({ error: err.message || String(err) }, { status: 500 }); }
        },
      },
      '/api/reveal': {
        POST: async (req) => {
          if (denied(req)) return Response.json({ error: 'Jeton invalide' }, { status: 403 });
          const { path } = await req.json().catch(() => ({}));
          if (!saved.has(path)) return Response.json({ error: 'Fichier inconnu' }, { status: 404 });
          if (!process.env.NO_OPEN) {
            try { Bun.spawn(revealCmd(path), { stdio: ['ignore', 'ignore', 'ignore'] }); }
            catch (err) { return Response.json({ error: err.message || String(err) }, { status: 500 }); }
          }
          return Response.json({ ok: true });
        },
      },
      // Nouvelle version : vérifiée une fois au lancement ; la page lit la réponse.
      '/api/update': {
        GET: async (req) => {
          if (denied(req)) return Response.json({ error: 'Jeton invalide' }, { status: 403 });
          const info = await update.result;
          return Response.json({ ...info, canApply: Boolean(info.available && info.canApply && update.apply) });
        },
      },
      // Desktop : télécharge la mise à jour, répond, puis redémarre l'application sur la nouvelle version.
      '/api/update/apply': {
        POST: async (req) => {
          if (denied(req)) return Response.json({ error: 'Jeton invalide' }, { status: 403 });
          if (!update.apply) return Response.json({ error: 'Mise à jour automatique indisponible' }, { status: 409 });
          try {
            // Le travail en cours est écrit avant tout : s'il ne peut pas l'être, pas de mise à jour.
            const body = await req.json().catch(() => ({}));
            if (body?.resume) {
              if (!resume) throw new Error('Sauvegarde de la collecte indisponible');
              resume.save(body.resume);
            }
            const restart = await update.apply();
            // La réponse part avant le redémarrage : la page peut dire ce qui se passe.
            if (typeof restart === 'function') setTimeout(restart, 500);
            return Response.json({ ok: true });
          } catch (err) {
            resume?.discard();
            return Response.json({ error: err.message || String(err) }, { status: 502 });
          }
        },
      },
      // Après le redémarrage : la collecte sauvegardée, une seule fois.
      '/api/resume': {
        GET: (req) => {
          if (denied(req)) return Response.json({ error: 'Jeton invalide' }, { status: 403 });
          const file = resume?.take();
          return file ? Response.json(file) : new Response(null, { status: 204 });
        },
      },
    },
  });

  return { server, token, url: `http://127.0.0.1:${server.port}/#${token}` };
}
