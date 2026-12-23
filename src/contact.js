const form = document.getElementById('contact-form');
const status = form.querySelector('.status');
const button = form.querySelector('button');

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  button.disabled = true;
  status.textContent = 'Sending…';
  try {
    const res = await fetch(form.action, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(Object.fromEntries(new FormData(form))),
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
  }
});
