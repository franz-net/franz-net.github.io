const form = document.getElementById('contact-form');
const status = form.querySelector('.status');
const button = form.querySelector('button');

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!form.elements.access_key.value) {
    status.textContent = "This form isn't connected yet. Please reach me on GitHub for now.";
    return;
  }
  button.disabled = true;
  status.textContent = 'Sending…';
  try {
    const res = await fetch(form.action, {
      method: 'POST',
      headers: { Accept: 'application/json' },
      body: new FormData(form),
    });
    const data = await res.json();
    if (!res.ok || !data.success) throw new Error(data.message);
    form.reset();
    status.textContent = "Message sent. I'll reply by email.";
  } catch {
    status.textContent = "Your message wasn't sent. Check your connection and try again.";
  } finally {
    button.disabled = false;
  }
});
