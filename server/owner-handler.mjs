import { readFile } from 'node:fs/promises';
import { readOwnerConfig, ownerSession, authRequest } from './owner-auth.mjs';

const demoOrigin = 'https://fantemis.github.io';
const demoUrl = demoOrigin + '/nordlys-travel/';
const appFiles = new Map([
  ['index.html', 'text/html; charset=utf-8'],
  ['app.js', 'text/javascript; charset=utf-8'],
  ['media.js', 'text/javascript; charset=utf-8'],
  ['media-data.js', 'text/javascript; charset=utf-8'],
  ['base.css', 'text/css; charset=utf-8'],
  ['enhancements.css', 'text/css; charset=utf-8'],
  ['immersive.css', 'text/css; charset=utf-8'],
]);
const appCsp = "default-src 'none'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: " + demoOrigin +
  "; media-src 'self' " + demoOrigin + "; connect-src 'self'; font-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'";
const authCsp = "default-src 'none'; style-src 'unsafe-inline'; img-src 'self' data: https://authjs.dev; script-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'";

function secureResponse(response, csp = appCsp) {
  const headers = new Headers(response.headers);
  headers.set('Cache-Control', 'private, no-store, max-age=0');
  headers.set('Vercel-CDN-Cache-Control', 'no-store');
  headers.set('CDN-Cache-Control', 'no-store');
  headers.set('Vary', 'Cookie');
  headers.set('Referrer-Policy', 'no-referrer');
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('X-Frame-Options', 'DENY');
  headers.set('X-Robots-Tag', 'noindex, nofollow, noarchive');
  headers.set('Content-Security-Policy', csp);
  return new Response(response.body, { status: response.status, headers });
}
function respond(text, status = 200, type = 'text/plain; charset=utf-8') {
  return secureResponse(new Response(text, { status, headers: { 'Content-Type': type } }));
}
function redirectTo(path, config, status = 303) {
  return secureResponse(new Response(null, { status, headers: { Location: new URL(path, config.origin).href } }));
}
function landing(configured) {
  return '<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Nordlys · Accès privé</title><style>*{box-sizing:border-box}body{margin:0;min-height:100vh;min-height:100dvh;display:grid;place-items:center;background:#edf2eb;font:16px/1.6 system-ui,sans-serif;color:#173b33;padding:18px}main{max-width:520px;width:100%;border:1px solid #d5e0d6;background:white;padding:clamp(24px,6vw,48px);border-radius:24px}h1{font:normal clamp(40px,7vw,72px)/1.1 Georgia,serif;margin:12px 0}.eyebrow{font-size:12px;font-weight:bold;letter-spacing:1.5px;text-transform:uppercase}.button{display:block;text-align:center;padding:12px 15px;border-radius:26px;background:#164b42;color:white;text-decoration:none;font-weight:bold;margin:22px 0}a{color:#164b42}.note{font-size:14px;color:#516960}</style></head><body><main><p class="eyebrow">Carnet privé</p><h1>Nordlys.</h1><p>Accès exclusivement réservé au propriétaire. Aucun compte visiteur ni inscription.</p>' +
    (configured ? '<a class="button" href="/api/auth/signin?callbackUrl=%2Fapp">Se connecter avec GitHub</a>' : '<p><strong>Accès privé indisponible.</strong> Le service doit être configuré avant de permettre une connexion.</p>') +
    '<p class="note">Pour découvrir le projet, ouvrez la <a href="' + demoUrl + '">démonstration publique</a>, sans compte et sans données personnelles.</p></main></body></html>';
}
function externalMedia(content) {
  return content.replace(/(["'])(photos|videos)\//g, '$1' + demoUrl + '$2/');
}
function ownerPage(content) {
  return externalMedia(content)
    .replace(/(href|src)="(base\.css|enhancements\.css|immersive\.css|media-data\.js|media\.js|app\.js)"/g, '$1="/app/$2"')
    .replace('data-mode="demo"', 'data-mode="owner"')
    .replace('Démonstration publique · sans compte', 'Espace privé · propriétaire')
    .replace('Données fictives, aucune réservation réelle. Les modifications restent dans cet onglet pour la session de démonstration ; ne saisissez pas de données personnelles.',
      'Exemples à personnaliser. Les modifications restent dans votre navigateur sur cette adresse privée, sans synchronisation.')
    .replace('Carnet de voyage · démonstration', 'Carnet de voyage · propriétaire')
    .replace('Mode démo : données fictives, modifications temporaires pour cet onglet.', 'Espace propriétaire : carnet à personnaliser, données locales dans ce navigateur.')
    .replace('</header>', '<div class="owner-logout"><a href="/api/auth/signout?callbackUrl=%2F">Se déconnecter</a></div></header>')
    .replace('</head>', '<style>.owner-logout{background:#e8f0e7;text-align:right;padding:8px 3%;font-size:14px}.owner-logout a{color:#12483e;font-weight:650}</style></head>')
    .replace('</body>', '<script src="/app/owner-session.js"></script></body>');
}

function routeURL(request) {
  // Vercel rewrites may expose either the original URL or the function path.
  const url = new URL(request.url);
  if (url.pathname === '/api/owner' || url.pathname === '/api/owner.mjs') {
    const route = url.searchParams.get('__nordlys_route');
    if (!route || !route.startsWith('/') || route.startsWith('//') || route.includes('\\') || route.includes('?') || route.includes('#')) return null;
    url.pathname = route;
  }
  url.searchParams.delete('__nordlys_route');
  return url;
}

export function createOwnerHandler({ env = process.env, fetchImpl = fetch, readAsset = name => readFile(new URL('../dist/' + name, import.meta.url), 'utf8') } = {}) {
  return async request => {
    const config = readOwnerConfig(env);
    const url = routeURL(request);
    if (!url) return respond('Introuvable.', 404);
    // No routes are public if OAuth has not been configured.
    if (!config) return respond(url.pathname === '/' ? landing(false) : 'Accès privé indisponible.', 503,
      url.pathname === '/' ? 'text/html; charset=utf-8' : undefined);
    if (url.origin !== config.origin) return respond('Adresse privée non autorisée.', 403);
    if (url.pathname.startsWith('/api/auth/')) {
      // Only the standard Auth.js OAuth/session endpoints, never arbitrary proxy requests.
      if (!/^\/api\/auth\/(csrf|providers|session|signin(?:\/github)?|signout|callback\/github|error)$/.test(url.pathname)) return respond('Introuvable.', 404);
      if (!['GET', 'POST'].includes(request.method)) return respond('Méthode non autorisée.', 405);
      // Auth.js checks CSRF itself; reject a foreign Origin at the boundary too.
      if (request.method === 'POST' && request.headers.get('origin') && request.headers.get('origin') !== config.origin) return respond('Origine non autorisée.', 403);
      try {
        const options = { method: request.method, headers: request.headers };
        if (request.method === 'POST') options.body = await request.text();
        return secureResponse(await authRequest(new Request(url, options), config, fetchImpl), authCsp);
      } catch { return respond('Authentification indisponible.', 502); }
    }
    if (!['GET', 'HEAD'].includes(request.method)) return respond('Méthode non autorisée.', 405);
    const authenticated = await ownerSession(request, config);
    if (url.pathname === '/') {
      if (authenticated) return redirectTo('/app', config);
      return respond(landing(true), 200, 'text/html; charset=utf-8');
    }
    if (url.pathname !== '/app' && !url.pathname.startsWith('/app/')) return respond('Introuvable.', 404);
    const asset = url.pathname === '/app' ? 'index.html' : url.pathname.slice('/app/'.length) || 'index.html';
    if (!authenticated) return asset === 'index.html' ? redirectTo('/', config) : respond('Connexion requise.', 401);
    if (asset === 'owner-session.js') return respond("window.addEventListener('pageshow',event=>{if(event.persisted)window.location.reload()});", 200, appFiles.get('app.js'));
    // Licensed public demo media may be referenced, but no owner UI file is static/public.
    if (/^(photos|videos)\/[A-Za-z0-9_-]+\.(webp|mp4)$/.test(asset)) return redirectTo(demoUrl + asset, config);
    if (!appFiles.has(asset)) return respond('Introuvable.', 404);
    try {
      let content = await readAsset(asset);
      if (asset === 'index.html') content = ownerPage(content);
      if (asset === 'media-data.js') content = externalMedia(content);
      return respond(request.method === 'HEAD' ? null : content, 200, appFiles.get(asset));
    } catch { return respond('Ressource indisponible.', 404); }
  };
}
