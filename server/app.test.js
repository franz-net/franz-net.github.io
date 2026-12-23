import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp, resendSender, turnstileVerifier } from './app.js';

const ORIGIN = 'https://www.franz-e.net';
const good = { name: 'Ana', email: 'ana@example.com', topic: 'Security hardening', message: 'Hello' };

async function run(t, opts = {}) {
  const sent = [];
  const app = createApp({ origins: [ORIGIN], send: async (m) => { sent.push(m); }, ...opts });
  await new Promise((r) => app.listen(0, r));
  t.after(() => app.close());
  const post = (body, headers = {}) => fetch(`http://127.0.0.1:${app.address().port}/contact`, {
    method: 'POST',
    headers: { Origin: ORIGIN, 'Content-Type': 'application/json', ...headers },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
  return { post, sent };
}

test('sends a valid message', async (t) => {
  const { post, sent } = await run(t);
  const res = await post(good);
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('access-control-allow-origin'), ORIGIN);
  assert.deepEqual(sent, [good]);
});

test('refuses other sites, other formats, bad and oversized input', async (t) => {
  const { post, sent } = await run(t, { perIp: 99 });
  assert.equal((await post(good, { Origin: 'https://evil.example' })).status, 403);
  assert.equal((await post('a=b', { 'Content-Type': 'application/x-www-form-urlencoded' })).status, 415);
  assert.equal((await post('{')).status, 400);
  assert.equal((await post('null')).status, 400);
  assert.equal((await post({ ...good, email: 'nope' })).status, 400);
  assert.equal((await post({ ...good, message: ' ' })).status, 400);
  assert.equal((await post({ ...good, message: 'x'.repeat(20000) })).status, 413);
  assert.equal(sent.length, 0);
});

test('drops bots that fill the hidden field', async (t) => {
  const { post, sent } = await run(t);
  assert.equal((await post({ ...good, website: 'spam' })).status, 200);
  assert.equal(sent.length, 0);
});

test('keeps line breaks out of the subject and address', async (t) => {
  const { post, sent } = await run(t);
  await post({ ...good, name: 'Ana\r\nBcc: x@example.com' });
  assert.equal(sent[0].name, 'Ana Bcc: x@example.com');
});

test('limits each visitor, and a forged address does not get around it', async (t) => {
  const { post } = await run(t, { perIp: 2 });
  const from = (fake) => post(good, { 'X-Forwarded-For': `${fake}, 203.0.113.9, 10.0.0.1` });
  assert.equal((await from('1.1.1.1')).status, 200);
  assert.equal((await from('2.2.2.2')).status, 200);
  assert.equal((await from('3.3.3.3')).status, 429);
});

test('caps the day across all visitors', async (t) => {
  const { post } = await run(t, { perIp: 99, perDay: 1 });
  assert.equal((await post(good)).status, 200);
  assert.equal((await post(good)).status, 429);
});

test('reports a failed send', async (t) => {
  const { post } = await run(t, { send: async () => { throw new Error('down'); } });
  assert.equal((await post(good)).status, 502);
});

test('calls Resend with the visitor as reply-to', async () => {
  let call;
  const send = resendSender({ apiKey: 'k', from: 'Site <a@b.co>', to: 'me@b.co', fetch: async (url, o) => { call = { url, ...o }; return { ok: true }; } });
  await send(good);
  const body = JSON.parse(call.body);
  assert.equal(call.url, 'https://api.resend.com/emails');
  assert.equal(body.reply_to, good.email);
  assert.deepEqual(body.to, ['me@b.co']);
});

test('with Turnstile on, only verified visitors get through', async (t) => {
  const { post, sent } = await run(t, { perIp: 99, verify: async (token) => token === 'ok' });
  assert.equal((await post(good)).status, 403);
  assert.equal((await post({ ...good, 'cf-turnstile-response': 'fake' })).status, 403);
  assert.equal(sent.length, 0);
  assert.equal((await post({ ...good, 'cf-turnstile-response': 'ok' })).status, 200);
  assert.deepEqual(sent, [good]);
});

test('sends nothing when Cloudflare cannot be reached', async (t) => {
  const { post, sent } = await run(t, { verify: async () => { throw new Error('timeout'); } });
  assert.equal((await post(good)).status, 502);
  assert.equal(sent.length, 0);
});

test('Turnstile needs success from the right site', async () => {
  const check = (answer) => turnstileVerifier({ secret: 's', hostnames: ['www.franz-e.net'], fetch: async () => ({ json: async () => answer }) })('token', '1.1.1.1');
  assert.equal(await check({ success: true, hostname: 'www.franz-e.net' }), true);
  assert.equal(await check({ success: true, hostname: 'evil.example' }), false);
  assert.equal(await check({ success: false, 'error-codes': ['timeout-or-duplicate'] }), false);
});
