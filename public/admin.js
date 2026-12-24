const $ = id => document.getElementById(id);
$('login').onsubmit = async e => {
  e.preventDefault(); $('err').textContent = ''; $('result').hidden = true;
  const b = e.target.querySelector('[type=submit]'); b.disabled = true;
  try {
    const r = await fetch('/api/admin', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password: $('pw').value, name: $('nm').value }) });
    const d = await r.json();
    if (r.ok) { $('who').textContent = d.name; $('codeOut').textContent = d.code; $('link').textContent = location.origin + '/#k=' + d.code; $('result').hidden = false; $('nm').value = ''; }
    else $('err').textContent = { setup: 'Add BOOK_SECRET (24+ characters) and ADMIN_PASSWORD (12+ characters) in Vercel, then redeploy.', password: 'Wrong password.', name: 'Enter a shorter name.' }[d.error] || 'Something went wrong. Try again.';
  } catch { $('err').textContent = 'No connection. Try again.'; }
  b.disabled = false;
};
document.querySelectorAll('[data-c]').forEach(b => b.onclick = async () => {
  const t = b.textContent;
  try { await navigator.clipboard.writeText($(b.dataset.c).textContent); b.textContent = 'Copied'; } catch { b.textContent = 'Select the text above and copy it'; }
  setTimeout(() => b.textContent = t, 1800);
});
