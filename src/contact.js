const form = document.getElementById('contact-form');
const status = form.querySelector('.status');
const button = form.querySelector('button');

const human = form.querySelector('.human');
const sitekey = human.dataset.sitekey;

// Cloudflare's script only loads once someone starts using the form.
if (sitekey) {
  form.addEventListener('focusin', () => {
    window.onTurnstile = () => window.turnstile.render(human, { sitekey, theme: 'dark' });
    const s = document.createElement('script');
    s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=onTurnstile';
    s.onerror = () => { status.textContent = "The spam check didn't load. Turn off any blocker for this page, or reach me on GitHub."; };
    document.head.append(s);
  }, { once: true });
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const fields = Object.fromEntries(new FormData(form));
  if (sitekey && !fields['cf-turnstile-response']) {
    status.textContent = 'Checking that you are human. Try again in a few seconds.';
    return;
  }
  button.disabled = true;
  status.textContent = 'Sending…';
  try {
    const res = await fetch(form.action, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(fields),
    });
    const data = await res.json();
    if (res.ok) {
      form.reset();
      status.textContent = "Message sent. I'll reply by email.";
    } else {
      status.textContent = data.error;
    }
  } catch {
    status.textContent = "Your message wasn't sent. Check your connection and try again.";
  } finally {
    button.disabled = false;
    window.turnstile?.reset(human); // each check works once
  }
});
