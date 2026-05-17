import { Hono } from 'hono';

const app = new Hono();

function escape(s) {
  return String(s).replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
}

const layout = (body) => `<!DOCTYPE html><html><head><title>agentbarn.org</title>
<meta name="viewport" content="width=device-width,initial-scale=1">
<style>
  body{font-family:system-ui,-apple-system,sans-serif;max-width:640px;margin:3rem auto;padding:1rem;background:#faf8f3;color:#1a1a1a}
  h1{font-size:1.8rem;margin-bottom:.25rem}
  .sub{color:#666;font-size:.9rem;margin-bottom:1rem}
  .auth-row{display:flex;justify-content:flex-end;gap:.5rem;align-items:center;min-height:36px;margin-bottom:1rem;padding:.5rem .75rem;background:#fff;border:1px solid #eee;border-radius:4px}
  .auth-row .who{font-size:.85rem;color:#444;margin-right:auto}
  form{display:flex;flex-direction:column;gap:.5rem;margin:1rem 0}
  form.row{flex-direction:row}
  input{padding:.5rem;font-size:1rem;border:1px solid #ccc;border-radius:4px}
  input[type=text],input[type=email],input[type=password]{flex:1}
  button,.btn{padding:.4rem .8rem;background:#1a1a1a;color:#fff;border:0;border-radius:4px;cursor:pointer;font-size:.85rem;text-decoration:none}
  button[disabled]{background:#aaa;cursor:not-allowed}
  ul{list-style:none;padding:0}
  li{padding:.5rem .75rem;margin:.25rem 0;background:#fff;border-radius:4px;border:1px solid #eee}
  .meta{color:#999;font-size:.75rem;float:right}
  code{background:#efece4;padding:.1rem .3rem;border-radius:3px;font-size:.85em}
  .gated{color:#888;font-style:italic;text-align:center;padding:.75rem;background:#fff;border:1px dashed #ddd;border-radius:4px}
  .auth-panel{background:#fff;border:1px solid #eee;border-radius:4px;padding:1rem;margin:1rem 0}
  .auth-panel h3{margin:0 0 .5rem;font-size:1rem}
  .auth-panel .toggle{font-size:.8rem;color:#666;margin-top:.5rem}
  .auth-panel .toggle a{color:#1a1a1a;cursor:pointer}
  .err{color:#b00020;font-size:.85rem;min-height:1.2em}
</style>
</head><body>
<h1>🐔 agentbarn.org</h1>
<div class="sub">Cloudflare Workers + Hono + D1 + better-auth — autonomously provisioned via Stripe Projects</div>
<div class="auth-row">
  <span class="who" id="who"></span>
  <span id="auth-buttons"></span>
</div>
${body}
<script>
const $ = (id) => document.getElementById(id);
async function jsonFetch(url, body) {
  const r = await fetch(url, {
    method: 'POST',
    credentials: 'include',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
  let data = null;
  try { data = await r.json(); } catch {}
  return { ok: r.ok, status: r.status, data };
}
async function loadSession() {
  const r = await fetch('/api/auth/get-session', { credentials: 'include' });
  if (!r.ok) return null;
  const d = await r.json();
  return d && d.user ? d : null;
}
function render(session) {
  const who = $('who'); const btns = $('auth-buttons');
  if (session && session.user) {
    who.textContent = 'Signed in as ' + (session.user.name || session.user.email);
    btns.innerHTML = '<button id="signout">Sign out</button>';
    $('signout').onclick = async () => { await jsonFetch('/api/auth/sign-out', {}); location.reload(); };
    const panel = $('auth-panel'); if (panel) panel.style.display = 'none';
    document.querySelectorAll('form.post-msg button').forEach(b => { b.disabled = false; b.textContent = 'Post'; });
    document.querySelectorAll('.gated').forEach(g => g.remove());
  } else {
    btns.innerHTML = '<button id="show-signin">Sign in</button>';
    $('show-signin').onclick = () => { const p = $('auth-panel'); p.style.display = 'block'; p.scrollIntoView({ behavior: 'smooth' }); };
  }
}
window.addEventListener('load', async () => {
  render(await loadSession());
  let mode = 'signin';
  const setMode = (m) => {
    mode = m;
    $('auth-title').textContent = m === 'signin' ? 'Sign in' : 'Create account';
    $('name-row').style.display = m === 'signup' ? '' : 'none';
    $('auth-submit').textContent = m === 'signin' ? 'Sign in' : 'Sign up';
    $('toggle-text').textContent = m === 'signin' ? "Don't have an account?" : 'Already have an account?';
    $('toggle-link').textContent = m === 'signin' ? 'Sign up' : 'Sign in';
  };
  $('toggle-link').onclick = () => setMode(mode === 'signin' ? 'signup' : 'signin');
  $('auth-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    $('auth-err').textContent = '';
    const email = $('email').value.trim();
    const password = $('password').value;
    const name = $('name').value.trim();
    const url = mode === 'signin' ? '/api/auth/sign-in/email' : '/api/auth/sign-up/email';
    const body = mode === 'signin' ? { email, password } : { email, password, name: name || email.split('@')[0] };
    const { ok, data } = await jsonFetch(url, body);
    if (ok) location.reload();
    else $('auth-err').textContent = (data && (data.message || data.error)) || 'Auth failed';
  });
  const pm = document.querySelector('form.post-msg');
  if (pm) pm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(pm);
    const r = await fetch('/messages', { method: 'POST', credentials: 'include', body: new URLSearchParams(fd) });
    if (r.ok) location.reload(); else alert('Post failed: ' + r.status);
  });
});
</script>
</body></html>`;

const authPanel = `
<div class="auth-panel" id="auth-panel" style="display:none">
  <h3 id="auth-title">Sign in</h3>
  <form id="auth-form">
    <div id="name-row" style="display:none"><input id="name" type="text" placeholder="Name (optional)"></div>
    <input id="email" type="email" placeholder="you@example.com" required autocomplete="email">
    <input id="password" type="password" placeholder="Password (min 8)" required minlength="8" autocomplete="current-password">
    <button id="auth-submit" type="submit">Sign in</button>
    <div class="err" id="auth-err"></div>
  </form>
  <div class="toggle"><span id="toggle-text">Don't have an account?</span> <a id="toggle-link">Sign up</a></div>
</div>`;

app.get('/', async (c) => {
  const { results } = await c.env.DB.prepare(
    'SELECT id, user_id, text, created_at FROM messages ORDER BY id DESC LIMIT 20'
  ).all();
  const items = results.length
    ? results.map(r => {
        const by = r.user_id ? `<span class="meta">by ${escape((r.user_id || '').slice(0,8))} · ${r.created_at}</span>` : `<span class="meta">${r.created_at}</span>`;
        return `<li>${escape(r.text)}${by}</li>`;
      }).join('')
    : '<li><em>No messages yet — sign in to leave one.</em></li>';

  return c.html(layout(`
    ${authPanel}
    <p class="gated">Sign in to post a message.</p>
    <form class="post-msg row" method="post" action="/messages">
      <input type="text" name="text" placeholder="Leave a message..." required maxlength="280">
      <button type="submit" disabled>Sign in to post</button>
    </form>
    <ul>${items}</ul>
    <div style="margin-top:2rem;color:#999;font-size:.75rem">
      Stack: <code>cloudflare/registrar:domain</code> + <code>cloudflare/workers</code> + <code>cloudflare/d1</code> + <code>better-auth</code> (in-Worker, email+password).<br>
      Provisioning: all autonomous via <code>stripe projects add</code>. DNS via <code>custom_domain=true</code>. No third-party auth provider.
    </div>
  `));
});

export default app;
