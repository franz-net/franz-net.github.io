import { createApp, resendSender, turnstileVerifier } from './app.js';

const { RESEND_API_KEY, MAIL_FROM, MAIL_TO, TURNSTILE_SECRET, PORT = 3000 } = process.env;
const missing = Object.entries({ RESEND_API_KEY, MAIL_FROM, MAIL_TO }).filter(([, v]) => !v).map(([k]) => k);
if (missing.length) {
  console.error(`Missing variables: ${missing.join(', ')}`);
  process.exit(1);
}
const origins = (process.env.ALLOWED_ORIGINS ?? 'https://www.franz-e.net,https://franz-e.net').split(',').map((s) => s.trim());

const verify = TURNSTILE_SECRET
  ? turnstileVerifier({ secret: TURNSTILE_SECRET, hostnames: origins.map((o) => new URL(o).hostname) })
  : null;
console.log(`Turnstile check is ${verify ? 'on' : 'off'}`);

const app = createApp({ verify, send: resendSender({ apiKey: RESEND_API_KEY, from: MAIL_FROM, to: MAIL_TO }), origins });
app.listen(PORT, () => console.log(`Contact service listening on ${PORT}`));
process.on('SIGTERM', () => app.close(() => process.exit(0)));
