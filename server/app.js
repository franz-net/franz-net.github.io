import http from 'node:http';

const MAX_BODY = 16 * 1024;
const HOUR = 3600_000;
const TOPICS = ['Security hardening', 'DevOps and pipelines', 'Architecture review', 'AI workflows', 'Personal security', 'An app built', 'Something else'];
const EMAIL = /^[^\s@<>",;:]+@[^\s@<>",;:]+\.[^\s@<>",;:]+$/;

// Allows `max` hits per key in each window. Kept in memory, so it resets on deploy.
function limiter(max, windowMs, now) {
  const hits = new Map();
  return (key) => {
    const t = now();
    if (hits.size > 5000) for (const [k, h] of hits) if (h.until <= t) hits.delete(k);
    let h = hits.get(key);
    if (!h || h.until <= t) hits.set(key, (h = { n: 0, until: t + windowMs }));
    return ++h.n <= max;
  };
}

// Railway sets X-Forwarded-For to "<visitor>, <its own hop>". Entries further left can be forged.
function clientIp(req) {
  const hops = String(req.headers['x-forwarded-for'] ?? '').split(',').map((s) => s.trim()).filter(Boolean);
  return hops.at(-2) ?? hops.at(-1) ?? req.socket.remoteAddress ?? 'unknown';
}

async function readBody(req) {
  let size = 0;
  const chunks = [];
  for await (const c of req) {
    size += c.length;
    if (size > MAX_BODY) return null;
    chunks.push(c);
  }
  return Buffer.concat(chunks).toString('utf8');
}

// One line only, so nothing typed into the form can add email headers.
const line = (v, max) => (typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f]+/g, ' ').trim().slice(0, max) : '');

export function createApp({ send, verify, origins, now = Date.now, perIp = 5, perDay = 50 }) {
  const ipLimit = limiter(perIp, HOUR, now);
  const dayLimit = limiter(perDay, 24 * HOUR, now);

  return http.createServer(async (req, res) => {
    const origin = req.headers.origin;
    const allowed = origins.includes(origin);
    const reply = (status, data) => {
      res.writeHead(status, {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
        'Strict-Transport-Security': 'max-age=31536000',
        Vary: 'Origin',
        ...(allowed && {
          'Access-Control-Allow-Origin': origin,
          'Access-Control-Allow-Methods': 'POST',
          'Access-Control-Allow-Headers': 'Content-Type',
        }),
      });
      res.end(data ? JSON.stringify(data) : undefined);
    };

    try {
      if (req.url === '/healthz') return reply(200, { ok: true });
      if (req.url !== '/contact') return reply(404, { error: 'Not found' });
      if (!allowed) return reply(403, { error: 'Not allowed' });
      if (req.method === 'OPTIONS') return reply(204);
      if (req.method !== 'POST') return reply(405, { error: 'Use POST' });
      if (!/^application\/json\b/i.test(req.headers['content-type'] ?? '')) return reply(415, { error: 'Send JSON' });
      if (!ipLimit(clientIp(req))) return reply(429, { error: 'Too many messages. Try again in an hour.' });

      const raw = await readBody(req);
      if (raw === null) return reply(413, { error: 'That message is too long.' });
      let body;
      try { body = JSON.parse(raw); } catch { return reply(400, { error: 'Invalid JSON' }); }

      // Hidden field that people never see. Bots get a normal-looking answer.
      if (body?.website) return reply(200, { ok: true });

      const name = line(body?.name, 100);
      const email = line(body?.email, 254);
      const topic = TOPICS.includes(body?.topic) ? body.topic : 'Something else';
      const message = typeof body?.message === 'string' ? body.message.trim() : '';
      if (!name || !EMAIL.test(email) || !message || message.length > 5000) {
        return reply(400, { error: 'Check your name, email and message, then try again.' });
      }
      if (verify && !(await verify(line(body['cf-turnstile-response'], 2048), clientIp(req)))) {
        return reply(403, { error: "We couldn't confirm you're human. Reload the page and try again." });
      }
      if (!dayLimit('all')) return reply(429, { error: 'The form is busy today. Try again tomorrow.' });

      await send({ name, email, topic, message });
      reply(200, { ok: true });
    } catch (err) {
      console.error('contact failed:', err.message); // never the visitor's details
      if (!res.headersSent) reply(502, { error: "Your message wasn't sent. Try again in a few minutes." });
    }
  });
}

// Asks Cloudflare whether the visitor passed the check. Any doubt counts as a no.
export function turnstileVerifier({ secret, hostnames, fetch = globalThis.fetch }) {
  return async (token, ip) => {
    if (!token) return false;
    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ secret, response: token, remoteip: ip }),
      signal: AbortSignal.timeout(10_000),
    });
    const data = await res.json();
    if (!data.success) console.warn('turnstile refused:', (data['error-codes'] ?? []).join(', '));
    return data.success === true && hostnames.includes(data.hostname);
  };
}

export function resendSender({ apiKey, from, to, fetch = globalThis.fetch }) {
  return async ({ name, email, topic, message }) => {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from,
        to: [to],
        reply_to: email,
        subject: `${topic}: ${name}`,
        text: `From: ${name} <${email}>\nNeeds: ${topic}\n\n${message}\n`,
      }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) throw new Error(`Resend answered ${res.status}`);
  };
}
