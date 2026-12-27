import { Auth, customFetch } from '@auth/core';
import GitHub from '@auth/core/providers/github';
import { getToken } from '@auth/core/jwt';

export const OWNER_ID = '26353209';
export const SESSION_COOKIE = '__Host-nordlys-session';
export const SESSION_SECONDS = 8 * 60 * 60;

export function readOwnerConfig(env) {
  try {
    const origin = new URL(env.NORDLYS_ORIGIN);
    if (origin.protocol !== 'https:' || origin.origin !== env.NORDLYS_ORIGIN ||
      !env.NORDLYS_GITHUB_ID || !env.NORDLYS_GITHUB_SECRET ||
      typeof env.NORDLYS_AUTH_SECRET !== 'string' || env.NORDLYS_AUTH_SECRET.length < 43) return null;
    return {
      origin: origin.origin,
      clientId: env.NORDLYS_GITHUB_ID,
      clientSecret: env.NORDLYS_GITHUB_SECRET,
      secret: env.NORDLYS_AUTH_SECRET,
    };
  } catch { return null; }
}

export function isOwnerAccount({ account, profile }) {
  // Compare GitHub's immutable ID from the verified OAuth response, not a login name or email.
  return account?.provider === 'github' &&
    account.providerAccountId === OWNER_ID &&
    Number.isSafeInteger(profile?.id) && String(profile.id) === OWNER_ID;
}

export function validOwnerToken(token, now = Date.now()) {
  return token?.ownerId === OWNER_ID && token?.provider === 'github' &&
    Number.isFinite(token.signedInAt) && token.signedInAt <= now &&
    now - token.signedInAt < SESSION_SECONDS * 1000;
}

export function authOptions(config, fetchImpl = fetch) {
  return {
    basePath: '/api/auth',
    trustHost: true, // Only used after exact canonical HTTPS origin validation.
    secret: config.secret,
    useSecureCookies: true,
    session: { strategy: 'jwt', maxAge: SESSION_SECONDS },
    cookies: {
      sessionToken: {
        name: SESSION_COOKIE,
        options: { httpOnly: true, sameSite: 'lax', path: '/', secure: true },
      },
    },
    providers: [GitHub({
      clientId: config.clientId,
      clientSecret: config.clientSecret,
      authorization: { params: { scope: 'read:user', allow_signup: 'false' } },
      checks: ['state', 'pkce'],
      client: { token_endpoint_auth_method: 'client_secret_post' },
      [customFetch]: fetchImpl,
      userinfo: {
        url: 'https://api.github.com/user',
        async request({ tokens }) {
          const result = await fetchImpl('https://api.github.com/user', {
            headers: {
              Authorization: 'Bearer ' + tokens.access_token,
              Accept: 'application/vnd.github+json',
              'User-Agent': 'Nordlys-Owner',
            },
            redirect: 'error',
            signal: AbortSignal.timeout(10000),
          });
          if (!result.ok) throw new Error('GitHub user verification unavailable');
          const profile = await result.json();
          if (!Number.isSafeInteger(profile?.id)) throw new Error('Invalid GitHub identity');
          return profile;
        },
      },
      profile(profile) { return { id: String(profile.id), name: 'Propriétaire' }; },
    })],
    callbacks: {
      signIn: isOwnerAccount,
      jwt({ token, account, profile }) {
        if (account) {
          if (!isOwnerAccount({ account, profile })) return null;
          // Do not retain GitHub access tokens or account email in the session.
          return { ownerId: OWNER_ID, provider: 'github', signedInAt: Date.now() };
        }
        return validOwnerToken(token) ? token : null;
      },
      session({ session, token }) {
        return validOwnerToken(token) ? { user: { id: OWNER_ID, name: 'Propriétaire' }, expires: session.expires } : null;
      },
      redirect({ url }) {
        const target = new URL(url, config.origin);
        if (target.origin !== config.origin) return config.origin + '/';
        return target.pathname === '/app' || target.pathname === '/app/' ? config.origin + '/app/' : config.origin + '/';
      },
    },
    // Never log provider responses, tokens, callback codes or secrets.
    logger: { error() {}, warn() {}, debug() {} },
  };
}

export async function ownerSession(request, config) {
  try {
    // Refuse the optional Authorization bearer fallback; only our host-only session cookie is accepted.
    const headers = new Headers({ cookie: request.headers.get('cookie') || '' });
    const token = await getToken({
      req: { headers }, secret: config.secret, cookieName: SESSION_COOKIE,
      salt: SESSION_COOKIE, secureCookie: true,
    });
    return validOwnerToken(token);
  } catch { return false; }
}

export function authRequest(request, config, fetchImpl) {
  return Auth(request, authOptions(config, fetchImpl));
}
