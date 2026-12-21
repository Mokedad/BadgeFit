/* Preloaded into a spawned server.js (node --import) by social-app-return.test.js: Google's token
 * endpoint answered locally, so no test reaches the internet. The ID token carries the nonce the
 * test wrote to GOOGLE_MOCK_NONCE_FILE (the one the server put in its own authorize URL). */
import fs from 'node:fs';
const real = globalThis.fetch;
globalThis.fetch = async (url, opts) => {
  if (!String(url).startsWith('https://oauth2.googleapis.com/token')) return real(url, opts);
  const body = new URLSearchParams(String(opts?.body || ''));
  const enc = o => Buffer.from(JSON.stringify(o)).toString('base64url');
  const nonce = fs.readFileSync(process.env.GOOGLE_MOCK_NONCE_FILE, 'utf8').trim();
  const idToken = enc({ alg: 'RS256' }) + '.' + enc({
    iss: 'https://accounts.google.com', aud: body.get('client_id'), exp: Math.floor(Date.now() / 1000) + 600,
    nonce, sub: 'google-sub-1', email: 'tess@example.com', email_verified: true, given_name: 'Tess'
  }) + '.sig';
  return new Response(JSON.stringify({ id_token: idToken }), { status: 200, headers: { 'Content-Type': 'application/json' } });
};
