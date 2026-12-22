const utf8 = new TextEncoder();
const decoder = new TextDecoder();
const algorithm = {name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'};
const teamPattern = /^[a-z0-9][a-z0-9-]{0,62}$/;
const keyCache = new Map();

function bytes(segment) {
  if (!/^[A-Za-z0-9_-]+$/.test(segment)) throw new Error('Ugyldig tokenformat');
  return Uint8Array.from(atob(segment.replaceAll('-','+').replaceAll('_','/')),char=>char.charCodeAt(0));
}

async function keysFor(issuer, fetchKeys) {
  const previous = keyCache.get(issuer);
  if (previous && previous.until > Date.now()) return previous.keys;
  const response = await fetchKeys(issuer+'/cdn-cgi/access/certs',{redirect:'error',signal:AbortSignal.timeout(5000)});
  if (!response.ok) throw new Error('Access-nøklene er utilgjengelige');
  const {keys} = await response.json();
  if (!Array.isArray(keys)) throw new Error('Access sendte ugyldige nøkler');
  keyCache.set(issuer,{keys,until:Date.now()+300_000});
  return keys;
}

export function accessConfigured(env) {
  return teamPattern.test(env.ACCESS_TEAM || '') && typeof env.ACCESS_AUDIENCE === 'string' && env.ACCESS_AUDIENCE.length > 0;
}

export async function hasAccess(request,env,fetchKeys=fetch) {
  if (!accessConfigured(env)) return false;
  const token = request.headers.get('cf-access-jwt-assertion');
  if (!token || token.length > 16384) return false;
  try {
    const segments = token.split('.');
    if (segments.length !== 3) return false;
    const [header,body,signature] = segments;
    const meta = JSON.parse(decoder.decode(bytes(header)));
    const claims = JSON.parse(decoder.decode(bytes(body)));
    const issuer = 'https://'+env.ACCESS_TEAM+'.cloudflareaccess.com';
    const now = Math.floor(Date.now()/1000);
    const audiences = Array.isArray(claims.aud) ? claims.aud : [claims.aud];
    if (meta.alg !== 'RS256' || typeof meta.kid !== 'string' || claims.iss !== issuer
      || !audiences.includes(env.ACCESS_AUDIENCE) || !Number.isFinite(claims.exp) || claims.exp <= now
      || typeof claims.sub !== 'string' || !claims.sub
      || claims.nbf != null && (!Number.isFinite(claims.nbf) || claims.nbf > now)) return false;
    const keys = await keysFor(issuer,fetchKeys);
    const jwk = keys.find(key=>key.kid===meta.kid && key.kty==='RSA' && (!key.alg || key.alg==='RS256'));
    if (!jwk) return false;
    const key = await crypto.subtle.importKey('jwk',jwk,algorithm,false,['verify']);
    return await crypto.subtle.verify(algorithm.name,key,bytes(signature),utf8.encode(header+'.'+body));
  } catch {
    return false;
  }
}
