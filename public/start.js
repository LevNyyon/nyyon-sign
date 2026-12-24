// the installer's link carries the key and the email after the #. They go into the form and out of the address bar
const h = new URLSearchParams(location.hash.slice(1)), f = document.querySelector('form');
if (h.get('email')) f.elements.email.value = h.get('email');
if (h.get('key')) { f.elements.key.value = h.get('key'); document.querySelectorAll('[data-key]').forEach(x => { x.hidden = true; }); }
history.replaceState(null, '', location.pathname);
