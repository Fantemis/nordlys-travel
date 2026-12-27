import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { encode } from '@auth/core/jwt';
import { createOwnerHandler } from '../server/owner-handler.mjs';
import { OWNER_ID, SESSION_COOKIE, SESSION_SECONDS, isOwnerAccount, validOwnerToken } from '../server/owner-auth.mjs';

const origin = 'https://owner.example.test';
const env = { NORDLYS_ORIGIN: origin, NORDLYS_GITHUB_ID: 'test-client-id', NORDLYS_GITHUB_SECRET: 'fake-client-secret', NORDLYS_AUTH_SECRET: 'test-only-secret-0123456789-abcdefghijk-lmnop' };
const request = (path, options={}) => new Request(origin + path, options);
const fakeToken = { provider:'github', ownerId: OWNER_ID, signedInAt:Date.now() };
const jwt = token => encode({ token, secret:env.NORDLYS_AUTH_SECRET, salt:SESSION_COOKIE, maxAge:SESSION_SECONDS });
const assertPrivate = res => {
  assert.match(res.headers.get('cache-control'), /no-store/);
  assert.equal(res.headers.get('x-robots-tag'),'noindex, nofollow, noarchive');
};

test('fail closed without all secrets and canonical HTTPS origin', async () => {
  for (const bad of [{}, {...env,NORDLYS_AUTH_SECRET:'short'}, {...env,NORDLYS_ORIGIN:'http://owner.example.test'}]) {
    const handler=createOwnerHandler({env:bad});
    for(const path of ['/','/app/','/app/app.js','/api/auth/signin','/api/owner?__nordlys_route=/app/index.html']){
      const res=await handler(request(path));
      assert.equal(res.status,503,path);assertPrivate(res);assert.doesNotMatch(await res.text(),/Préparer le départ/);
    }
  }
  const handler=createOwnerHandler({env});
  assert.equal((await handler(new Request('https://evil.example.test/app/'))).status,403);
});

test('owner UI and direct scripts reject unauthenticated requests; no route bypass', async () => {
  const handler=createOwnerHandler({env});
  const login=await handler(request('/'));assert.equal(login.status,200);assertPrivate(login);
  assert.match(await login.text(),/Se connecter avec GitHub/);
  for(const path of ['/app','/app/','/app/index.html','/api/owner?__nordlys_route=/app/index.html']){
    const res=await handler(request(path));assert.equal(res.status,303,path);assert.equal(res.headers.get('location'),origin+'/');assertPrivate(res);
  }
  for(const path of ['/app/app.js','/app/base.css','/app/owner-session.js','/api/owner?__nordlys_route=/app/media-data.js']){
    const res=await handler(request(path,{headers:{cookie:SESSION_COOKIE+'=forged'}}));assert.equal(res.status,401,path);assertPrivate(res);
  }
  for(const path of ['/dist/index.html','/index.html','/api/owner','/api/owner?__nordlys_route=//evil.test/','/app/../dist/app.js']){
    assert.equal((await handler(request(path))).status,404,path);
  }
  assert.equal((await handler(request('/api/auth/signin/github',{method:'POST',headers:{origin:'https://evil.example.test'}}))).status,403);
});

test('JWT must be signed with our secret, verified GitHub owner and fixed expiry', async () => {
  assert.equal(isOwnerAccount({account:{provider:'github',providerAccountId:OWNER_ID},profile:{id:Number(OWNER_ID),login:'new-name'}}),true);
  assert.equal(isOwnerAccount({account:{provider:'github',providerAccountId:'99'},profile:{id:99,login:'Fantemis'}}),false);
  assert.equal(isOwnerAccount({account:{provider:'other',providerAccountId:OWNER_ID},profile:{id:Number(OWNER_ID)}}),false);
  assert.equal(validOwnerToken({...fakeToken,signedInAt:Date.now()-SESSION_SECONDS*1000}),false);
  const handler=createOwnerHandler({env});
  const cookie=SESSION_COOKIE+'='+await jwt(fakeToken);
  const allowed=await handler(request('/app',{headers:{cookie}}));assert.equal(allowed.status,200);assertPrivate(allowed);
  const html=await allowed.text();assert.match(html,/data-mode="owner"/);assert.match(html,/src="\/app\/app\.js"/);assert.match(html,/href="\/app\/base\.css"/);assert.match(html,/Se déconnecter/);assert.match(html,/https:\/\/fantemis\.github\.io\/nordlys-travel\/photos\/fjord\.webp/);
  assert.doesNotMatch(html,/Démonstration publique · sans compte|Mode démo :/);
  for(const path of ['/app/app.js','/api/owner?__nordlys_route=/app/media-data.js','/app/owner-session.js'])assert.equal((await handler(request(path,{headers:{cookie}}))).status,200,path);
  assert.equal((await handler(request('/app/../server/owner-auth.mjs',{headers:{cookie}}))).status,404);
  assert.equal((await handler(request('/app/app.js',{headers:{authorization:'Bearer '+await jwt(fakeToken)}}))).status,401);
  for(const token of [{...fakeToken,ownerId:'another'},{...fakeToken,provider:'other'},{...fakeToken,signedInAt:Date.now()-SESSION_SECONDS*1000}]){
    const res=await handler(request('/app/app.js',{headers:{cookie:SESSION_COOKIE+'='+await jwt(token)}}));assert.equal(res.status,401);
  }
});

class CookieJar {
  cookies=new Map();
  absorb(res){
    for(const line of res.headers.getSetCookie()){
      const [pair]=line.split(';'),i=pair.indexOf('='),name=pair.slice(0,i),value=pair.slice(i+1);
      if(value)this.cookies.set(name,value);else this.cookies.delete(name);
    }
  }
  get header(){return [...this.cookies].map(([k,v])=>k+'='+v).join('; ')}
  async send(handler,path,options={}){
    const res=await handler(request(path,{...options,headers:{cookie:this.header,...options.headers}}));
    this.absorb(res);return res;
  }
}

async function startOAuth(handler,jar){
  const csrf=await jar.send(handler,'/api/auth/csrf');assert.equal(csrf.status,200);
  const {csrfToken}=await csrf.json();
  const post=await jar.send(handler,'/api/auth/signin/github',{method:'POST',headers:{'content-type':'application/x-www-form-urlencoded',origin},body:new URLSearchParams({csrfToken,callbackUrl:origin+'/app'})});
  assert.equal(post.status,302);
  const location=new URL(post.headers.get('location'));
  assert.equal(location.origin,'https://github.com');
  assert.equal(location.searchParams.get('redirect_uri'),origin+'/api/auth/callback/github');
  assert.equal(location.searchParams.get('scope'),'read:user');
  assert.equal(location.searchParams.get('allow_signup'),'false');
  assert.equal(location.searchParams.get('code_challenge_method'),'S256');
  assert.ok(location.searchParams.get('state'));
  return location.searchParams.get('state');
}

function providerMock({id=Number(OWNER_ID)}={}){
  const calls=[];
  const fetchImpl=async(input,options)=>{
    const url=new URL(input instanceof Request?input.url:input);
    calls.push(url.href);
    if(url.href==='https://github.com/login/oauth/access_token'){
      const params=new URLSearchParams(options.body);
      assert.equal(params.get('client_id'),env.NORDLYS_GITHUB_ID);
      assert.equal(params.get('code'),'fake-one-time-code');
      assert.ok(params.get('code_verifier'));
      return Response.json({access_token:'not-a-real-token',token_type:'bearer',scope:'read:user'});
    }
    if(url.href==='https://api.github.com/user'){
      assert.equal(new Headers(options.headers).get('authorization'),'Bearer not-a-real-token');
      return Response.json({id,login:'Fantemis'});
    }
    throw new Error('Unexpected mocked OAuth URL '+url.href);
  };
  return {fetchImpl,calls};
}

test('complete OAuth mock: correct owner accepted, session cookie flagged, CSRF protected logout', async()=>{
  const mock=providerMock(),handler=createOwnerHandler({env,fetchImpl:mock.fetchImpl}),jar=new CookieJar();
  const state=await startOAuth(handler,jar);
  const callback=await jar.send(handler,'/api/auth/callback/github?code=fake-one-time-code&state='+encodeURIComponent(state));
  assert.equal(callback.status,302);assert.equal(callback.headers.get('location'),origin+'/app');
  const sessionCookie=callback.headers.getSetCookie().find(s=>s.startsWith(SESSION_COOKIE+'='));
  assert.ok(sessionCookie);assert.match(sessionCookie,/HttpOnly/i);assert.match(sessionCookie,/Secure/i);assert.match(sessionCookie,/SameSite=Lax/i);assert.match(sessionCookie,/Path=\//i);
  assert.doesNotMatch(sessionCookie,/not-a-real-token/);
  assert.equal((await jar.send(handler,'/app/')).status,200);
  assert.equal(mock.calls.length,2);
  // Missing CSRF must not clear the session.
  await jar.send(handler,'/api/auth/signout',{method:'POST',headers:{'content-type':'application/x-www-form-urlencoded',origin},body:'callbackUrl='+encodeURIComponent(origin+'/')});
  assert.equal((await jar.send(handler,'/app/')).status,200);
  const csrf=await jar.send(handler,'/api/auth/csrf');
  const {csrfToken}=await csrf.json();
  await jar.send(handler,'/api/auth/signout',{method:'POST',headers:{'content-type':'application/x-www-form-urlencoded',origin},body:new URLSearchParams({csrfToken,callbackUrl:origin+'/'})});
  assert.equal((await jar.send(handler,'/app/')).status,303);
});

test('complete OAuth mock denies a different GitHub ID even when login name matches',async()=>{
  const mock=providerMock({id:42}),handler=createOwnerHandler({env,fetchImpl:mock.fetchImpl}),jar=new CookieJar();
  const state=await startOAuth(handler,jar);
  const callback=await jar.send(handler,'/api/auth/callback/github?code=fake-one-time-code&state='+encodeURIComponent(state));
  assert.equal(callback.status,302);assert.match(callback.headers.get('location'),/AccessDenied/);
  assert.equal(jar.cookies.has(SESSION_COOKIE),false);
  assert.equal((await jar.send(handler,'/app/')).status,303);
});

test('wrong OAuth state or missing PKCE cookie fails before accepting identity',async()=>{
  for (const attack of ['state','pkce']){
    const mock=providerMock(),handler=createOwnerHandler({env,fetchImpl:mock.fetchImpl}),jar=new CookieJar();
    const state=await startOAuth(handler,jar);
    if(attack==='pkce')for(const key of jar.cookies.keys())if(key.includes('pkce'))jar.cookies.delete(key);
    const callback=await jar.send(handler,'/api/auth/callback/github?code=fake-one-time-code&state='+encodeURIComponent(attack==='state'?'bad-state':state));
    assert.equal(callback.status,302);
    assert.equal(jar.cookies.has(SESSION_COOKIE),false);
    assert.equal(mock.calls.length,0);
    assert.equal((await jar.send(handler,'/app/')).status,303);
  }
});

test('public demo is clearly marked and only fictional session state is available',async()=>{
  const html=await readFile(new URL('../dist/index.html',import.meta.url),'utf8');
  assert.match(html,/data-mode="demo"/);assert.match(html,/Démonstration publique/);
  assert.doesNotMatch(html,/Se déconnecter|Espace privé · propriétaire/);
  const app=await readFile(new URL('../dist/app.js',import.meta.url),'utf8');
  assert.match(app,/ownerMode\?localStorage:sessionStorage/);assert.match(app,/nordlys-demo-session-v2/);
});
