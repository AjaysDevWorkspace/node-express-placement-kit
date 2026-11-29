{
/* Node & Express Placement Kit — student app.
   Works in two modes:
   - cloud: Google sign-in + progress saved to /api/progress (Vercel + Redis), visible on /admin
   - local: no backend reachable (preview / offline) → progress saved in this browser only */
const K = window.KIT;
const T = K.topics;
const byId = Object.fromEntries(T.map((t) => [t.id, t]));
const $app = document.getElementById('app');
const LS_KEY = 'nek_progress_v1';
const TOTAL_IQ = T.reduce((a, t) => a + t.iq.length, 0);

const ICONS = {
  home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M9.5 21v-6h5v6"/>',
  timer: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2.5"/><path d="M9 2h6"/>',
  mic: '<rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0 0 14 0"/><path d="M12 18v4"/>',
  repeat: '<path d="m17 2 4 4-4 4"/><path d="M3 11V9a3 3 0 0 1 3-3h15"/><path d="m7 22-4-4 4-4"/><path d="M21 13v2a3 3 0 0 1-3 3H3"/>',
  file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M8 13h8M8 17h6"/>',
  book: '<path d="M4 4.5A2.5 2.5 0 0 1 6.5 2H20v17H6.5A2.5 2.5 0 0 0 4 21.5z"/><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/>',
  key: '<circle cx="7.5" cy="15.5" r="4.5"/><path d="m10.7 12.3 9.3-9.3"/><path d="m16 7 3 3"/><path d="m19 4 2 2"/>',
  steps: '<path d="M10 6h11M10 12h11M10 18h11"/><path d="M4 6h1v4"/><path d="M4 10h2"/><path d="M6 18H4c0-1 2-2 2-3s-1-1.5-2-1"/>',
  table: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M3 15h18M9 3v18"/>',
  code: '<path d="m16 18 6-6-6-6"/><path d="m8 6-6 6 6 6"/>',
  bookmark: '<path d="M19 21l-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/>',
  alert: '<path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 17h.01"/>',
  target: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',
  bolt: '<path d="M13 2 3 14h9l-1 8 10-12h-9z"/>',
  bulb: '<path d="M9 18h6M10 22h4"/><path d="M12 2a7 7 0 0 0-4 12.7c.6.5 1 1.3 1 2.3h6c0-1 .4-1.8 1-2.3A7 7 0 0 0 12 2z"/>',
  spark: '<path d="M12 3l1.9 5.6L19.5 10l-5.6 1.9L12 17.5l-1.9-5.6L4.5 10l5.6-1.4z"/>',
  info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  moon: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  x: '<path d="M18 6 6 18M6 6l12 12"/>',
  left: '<path d="M19 12H5M12 19l-7-7 7-7"/>',
  right: '<path d="M5 12h14M12 5l7 7-7 7"/>',
  logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/>',
  lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
};
const icon = (n, s = 18) => `<svg class="ico" width="${s}" height="${s}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n]}</svg>`;
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const lsGet = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch { /* storage unavailable */ } };
const today = () => new Date().toISOString().slice(0, 10);
const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);
const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const sessName = (s) => (K.sessions.find((x) => x.s === s) || {}).name || '';

/* ---------------- state ---------------- */
let user = null;
let domains = [];
const blank = () => ({ v: 1, done: {}, quiz: {}, iq: {}, missed: {}, mock: [], days: {}, ans: 0, correct: 0, last: null });
let P = blank();
let saveTimer = null;
let saveState = '';
let tab = 'notes';
let quiz = null;              // running MCQ session
let mock = null;              // running mock test

/* ---------------- theme ---------------- */
function curTheme() {
  const t = document.documentElement.dataset.theme;
  if (t) return t;
  return matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}
function toggleTheme() {
  const next = curTheme() === 'dark' ? 'light' : 'dark';
  document.documentElement.dataset.theme = next;
  lsSet('nek_theme', next);
  renderTop();
}

/* ---------------- progress maths ---------------- */
function streak() {
  let n = 0;
  const d = new Date();
  if (!P.days[today()]) d.setDate(d.getDate() - 1);
  while (P.days[d.toISOString().slice(0, 10)]) { n++; d.setDate(d.getDate() - 1); }
  return n;
}
function iqReadyCount(id) { return Object.values(P.iq[id] || {}).filter((v) => v === 1).length; }
function stats() {
  const done = T.filter((t) => P.done[t.id]).length;
  const attempted = T.filter((t) => P.quiz[t.id]);
  const quizAvg = attempted.length ? Math.round(attempted.reduce((a, t) => a + P.quiz[t.id].best, 0) / attempted.length) : null;
  const iqReady = T.reduce((a, t) => a + iqReadyCount(t.id), 0);
  const bestSum = T.reduce((a, t) => a + (P.quiz[t.id] ? P.quiz[t.id].best : 0), 0);
  const readiness = Math.round(100 * (0.35 * (done / T.length) + 0.45 * (bestSum / (100 * T.length)) + 0.2 * (iqReady / TOTAL_IQ)));
  const mockBest = P.mock.length ? Math.max(...P.mock.map((m) => m.score)) : null;
  return { done, quizAvg, attempted: attempted.length, iqReady, readiness, mockBest, missed: Object.keys(P.missed).length, streak: streak() };
}
function summary() {
  const s = stats();
  return {
    topicsDone: s.done, topicsTotal: T.length, quizAvg: s.quizAvg, quizAttempted: s.attempted,
    answers: P.ans, accuracy: P.ans ? pct(P.correct, P.ans) : null, mockBest: s.mockBest, mockTaken: P.mock.length,
    iqReady: s.iqReady, iqTotal: TOTAL_IQ, missed: s.missed, readiness: s.readiness, streak: s.streak,
    activeDays: Object.keys(P.days).length,
    topics: T.map((t) => ({ id: t.id, done: !!P.done[t.id], best: P.quiz[t.id] ? P.quiz[t.id].best : null, attempts: P.quiz[t.id] ? P.quiz[t.id].attempts : 0, iqReady: iqReadyCount(t.id) })),
  };
}

/* ---------------- saving ---------------- */
function touch() {
  P.days[today()] = 1;
  if (user) lsSet(LS_KEY + ':' + user.email, JSON.stringify(P));   // backup copy on this device
  clearTimeout(saveTimer);
  setSave('Saving…');
  saveTimer = setTimeout(pushProgress, 1200);
}
async function pushProgress() {
  try {
    const r = await fetch('/api/progress', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ p: P, summary: summary() }) });
    if (r.status === 401) { setSave('Signed out — sign in again to save'); return; }
    if (!r.ok) throw new Error('save failed');
    setSave('Saved');
  } catch {
    setSave('Offline — will retry');
    clearTimeout(saveTimer);
    saveTimer = setTimeout(pushProgress, 15000);
  }
}
function setSave(s) { saveState = s; const el = document.getElementById('save'); if (el) el.textContent = s; }

/* ---------------- boot ---------------- */
async function getJSON(url, ms = 5000) {
  const ctl = new AbortController();
  const tm = setTimeout(() => ctl.abort(), ms);
  try {
    const r = await fetch(url, { signal: ctl.signal, credentials: 'same-origin' });
    const ct = r.headers.get('content-type') || '';
    if (!ct.includes('application/json')) return { ok: false, status: r.status, data: null, json: false };
    return { ok: r.ok, status: r.status, data: await r.json(), json: true };
  } catch { return { ok: false, status: 0, data: null, json: false }; } finally { clearTimeout(tm); }
}
function loadLocal(key) { try { const v = JSON.parse(lsGet(key) || 'null'); return v && v.v === 1 ? { ...blank(), ...v } : null; } catch { return null; } }

async function boot() {
  const err = new URLSearchParams(location.search).get('auth_error');
  const cfg = await getJSON('/api/auth?action=config');
  if (!cfg.json) return renderSignin(err || 'unavailable');
  domains = (cfg.data && cfg.data.domains) || [];
  if (!cfg.data.google) return renderSignin('disabled');
  const me = await getJSON('/api/auth?action=me');
  if (!me.ok) return renderSignin(err);
  user = me.data.user;
  const pr = await getJSON('/api/progress');
  const remote = pr.ok && pr.data && pr.data.progress && pr.data.progress.v === 1 ? { ...blank(), ...pr.data.progress } : null;
  const backup = loadLocal(LS_KEY + ':' + user.email);     // device copy, used if the server copy is missing
  P = remote || backup || blank();
  if (!remote && backup) touch();
  setSave(remote ? 'Saved' : '');
  if (history.replaceState && location.search) history.replaceState(null, '', location.pathname + location.hash);
  renderShell();
  route();
}

/* ---------------- sign-in ---------------- */
const AUTH_ERRORS = { cancelled: 'Sign-in was cancelled.', expired: 'That sign-in link expired. Try again.', unverified: 'Your Google email is not verified.', domain: 'That account is not allowed. Sign in with your college Google account.', unavailable: 'The sign-in service is not reachable right now. Try again in a minute.', conflict: 'This email is linked to a different Google account.', ratelimit: 'Too many attempts. Wait a few minutes.', disabled: 'Google sign-in is not set up yet.', failed: 'Sign-in failed. Try again.' };
function renderSignin(err) {
  $app.innerHTML = `
  <header class="top">${brandHTML()}<span class="sp"></span>${themeBtn()}</header>
  <div class="signin"><div class="card">
    ${logo(56)}
    <h1 style="margin-top:14px">Node &amp; Express Placement Kit</h1>
    <p class="muted">${T.length} topics · ${T.reduce((a, t) => a + t.mcq.length, 0)} MCQs · ${TOTAL_IQ} interview questions. Sign in so your progress follows you across devices and your mentor can see how you are doing.</p>
    ${err ? `<div class="banner" role="alert">${icon('alert')}<span>${esc(err === 'domain' && domains.length ? 'Only ' + domains.map((d) => '@' + d).join(' or ') + ' accounts can sign in.' : AUTH_ERRORS[err] || AUTH_ERRORS.failed)}</span></div>` : ''}
    ${err === 'disabled' || err === 'unavailable' ? '' : `<a class="gbtn" href="/api/google">${gIcon()} Continue with Google</a>`}
    <p class="note" style="margin-top:16px;display:flex;gap:6px;justify-content:center;align-items:center">${icon('lock', 15)} ${domains.length ? 'Only ' + domains.map((d) => '@' + esc(d)).join(' / ') + ' Google accounts' : 'College Google accounts only'}</p>
  </div></div>`;
  bindTheme();
}

/* ---------------- shell ---------------- */
function logo(s = 34) {
  return `<svg width="${s}" height="${s}" viewBox="0 0 40 40" aria-hidden="true"><path d="M20 2 36 11v18L20 38 4 29V11z" fill="var(--green)"/><path d="M13 25V15l7 4 7-4v10" fill="none" stroke="var(--green-ink)" stroke-width="2.6" stroke-linejoin="round"/><circle cx="20" cy="27" r="2.4" fill="var(--green-ink)"/></svg>`;
}
const brandHTML = () => `<a class="brand" href="#home">${logo()}<span>Node &amp; Express Kit<small>Backend placement prep</small></span></a>`;
const themeBtn = () => `<button class="iconbtn" id="themeBtn" aria-label="Switch to ${curTheme() === 'dark' ? 'light' : 'dark'} theme" title="Switch to ${curTheme() === 'dark' ? 'light' : 'dark'} theme">${icon(curTheme() === 'dark' ? 'sun' : 'moon', 20)}</button>`;
const gIcon = () => `<svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>`;
function bindTheme() { const b = document.getElementById('themeBtn'); if (b) b.onclick = toggleTheme; }

function renderShell() {
  $app.innerHTML = `
  <header class="top" id="top"></header>
  <div class="shell">
    <aside class="rail" id="rail" aria-label="Topics"></aside>
    <div class="scrim" id="scrim"></div>
    <main id="main" tabindex="-1"></main>
  </div>`;
  document.getElementById('scrim').onclick = closeRail;
  renderTop();
  renderRail();
}
function renderTop() {
  const top = document.getElementById('top');
  if (!top) { bindTheme(); return; }
  const s = stats();
  const ini = user ? (user.name || user.email || '?').trim().charAt(0).toUpperCase() : '';
  top.innerHTML = `
    <button class="iconbtn menu-btn" id="menuBtn" aria-label="Open topics">${icon('menu', 20)}</button>
    ${brandHTML()}
    <span class="sp"></span>
    <span class="save" id="save">${esc(saveState)}</span>
    <span class="pill hide-s" title="Readiness score">Readiness <b>${s.readiness}%</b></span>
    ${themeBtn()}
    ${user ? `<span class="user">${user.picture ? `<img class="avatar" src="${esc(user.picture)}" alt="" referrerpolicy="no-referrer">` : `<span class="avatar">${esc(ini)}</span>`}<span>${esc((user.name || '').split(' ')[0])}</span><button id="logout" title="Sign out">${icon('logout', 16)}<span>Sign out</span></button></span>` : ''}`;
  bindTheme();
  document.getElementById('menuBtn').onclick = () => { document.getElementById('rail').classList.add('open'); document.getElementById('scrim').classList.add('open'); };
  const lo = document.getElementById('logout');
  if (lo) lo.onclick = async () => { try { await fetch('/api/auth?action=logout', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' }); } catch { /* ignore */ } location.reload(); };
}
function closeRail() { const r = document.getElementById('rail'); if (r) r.classList.remove('open'); const sc = document.getElementById('scrim'); if (sc) sc.classList.remove('open'); }

let railFilter = '';
function renderRail() {
  const rail = document.getElementById('rail');
  if (!rail) return;
  const h = location.hash.slice(1) || 'home';
  const f = railFilter.trim().toLowerCase();
  const match = (t) => !f || (t.title + ' ' + t.one + ' ' + t.terms.map((x) => x[0]).join(' ')).toLowerCase().includes(f);
  const missed = Object.keys(P.missed).length;
  const nav = [['home', 'home', 'Home'], ['mock', 'timer', 'Mock test'], ['drill', 'mic', 'Interview drill'], ['missed', 'repeat', 'Missed questions', missed || ''], ['revise', 'file', 'Revision sheet']];
  rail.innerHTML = `
    <input class="search" id="railSearch" type="search" placeholder="Search topics…" aria-label="Search topics" value="${esc(railFilter)}">
    <ul class="nav">${nav.map(([id, ic, label, cnt]) => `<li><a href="#${id}" class="${h === id ? 'on' : ''}">${icon(ic)}${label}${cnt ? `<span class="cnt">${cnt}</span>` : ''}</a></li>`).join('')}</ul>
    ${K.sessions.map((s) => {
      const ts = T.filter((t) => t.s === s.s);
      const shown = ts.filter(match);
      if (!shown.length) return '';
      const d = ts.filter((t) => P.done[t.id]).length;
      return `<details class="sess" open><summary>Session ${s.s} · ${esc(s.name)}<span class="bar"><i style="width:${pct(d, ts.length)}%"></i></span></summary>
        <ul class="tl">${shown.map((t) => {
          const q = P.quiz[t.id];
          return `<li><a href="#t-${t.id}" class="${h === 't-' + t.id ? 'on' : ''}"><span class="tick ${P.done[t.id] ? 'done' : ''}">${P.done[t.id] ? icon('check', 12) : ''}</span><span>${esc(t.title)}</span><span class="sc">${q ? q.best + '%' : ''}</span></a></li>`;
        }).join('')}</ul></details>`;
    }).join('') || '<p class="note">No topic matches that search.</p>'}
    <p class="note" style="margin-top:20px">Your progress is saved to your account.</p>`;
  const inp = document.getElementById('railSearch');
  inp.oninput = () => { railFilter = inp.value; renderRail(); const i2 = document.getElementById('railSearch'); i2.focus(); i2.setSelectionRange(i2.value.length, i2.value.length); };
  rail.querySelectorAll('a').forEach((a) => a.addEventListener('click', closeRail));
}

/* ---------------- router ---------------- */
function route() {
  const h = location.hash.slice(1) || 'home';
  const main = document.getElementById('main');
  if (!main) return;
  quiz = null;
  if (h.startsWith('t-') && byId[h.slice(2)]) { if (P.last !== h.slice(2)) { P.last = h.slice(2); touch(); } viewTopic(byId[h.slice(2)]); }
  else if (h === 'mock') viewMock();
  else if (h === 'drill') viewDrill();
  else if (h === 'missed') viewMissed();
  else if (h === 'revise') viewRevise();
  else viewHome();
  renderRail();
  renderTop();
  window.scrollTo(0, 0);
}
window.addEventListener('hashchange', () => { if (mock && mock.running && location.hash !== '#mock') { clearInterval(mock.tick); mock = null; } tab = 'notes'; route(); });

/* ---------------- home ---------------- */
function nextTopic() { return T.find((t) => !P.done[t.id]) || null; }
function ring(v, size = 132, label = 'ready') {
  const r = 52; const c = 2 * Math.PI * r;
  return `<div class="ring" style="width:${size}px;height:${size}px" role="img" aria-label="${v}% ${label}"><svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="${r}" fill="none" stroke="var(--line)" stroke-width="12"/><circle cx="60" cy="60" r="${r}" fill="none" stroke="var(--green)" stroke-width="12" stroke-linecap="round" stroke-dasharray="${(c * v) / 100} ${c}"/></svg><div class="lbl"><div><b>${v}%</b><br><span>${label}</span></div></div></div>`;
}
function journeyMap() {
  const st = K.sessions.map((s, i) => {
    const ts = T.filter((t) => t.s === s.s);
    const d = ts.filter((t) => P.done[t.id]).length;
    return { ...s, i, n: ts.length, d, first: (ts.find((t) => !P.done[t.id]) || ts[0]).id };
  });
  const pts = [[60, 230], [190, 110], [330, 200], [470, 80], [610, 180]];
  const labels = ['Client & HTTP', 'API design', 'Event loop', 'DB + Auth', 'Scale'];
  const path = 'M20 250 C 60 240, 90 120, 190 110 S 280 230, 330 200 S 420 60, 470 80 S 560 210, 610 180 L 680 150';
  const cur = st.findIndex((s) => s.d < s.n);
  return `<div class="map" aria-label="Your journey through the five sessions">
  <svg viewBox="0 0 700 300" preserveAspectRatio="xMidYMid meet">
    <defs><linearGradient id="trk" x1="0" x2="1"><stop offset="0" stop-color="var(--green)"/><stop offset="1" stop-color="var(--green)" stop-opacity=".35"/></linearGradient></defs>
    <path d="${path}" fill="none" stroke="var(--line)" stroke-width="18" stroke-linecap="round"/>
    <path id="route" d="${path}" fill="none" stroke="url(#trk)" stroke-width="4" stroke-dasharray="2 10" stroke-linecap="round"/>
    ${st.map((s, k) => {
      const [x, y] = pts[k]; const r = 30; const c = 2 * Math.PI * r; const p = s.n ? s.d / s.n : 0;
      const ly = y > 150 ? y + 56 : y - 62;
      return `<g class="st" tabindex="0" role="link" aria-label="Session ${s.s}: ${esc(s.name)}, ${s.d} of ${s.n} topics done" data-go="${s.first}">
        <circle cx="${x}" cy="${y + 6}" r="${r + 4}" fill="rgb(0 0 0 / .08)"/>
        <circle class="o" cx="${x}" cy="${y}" r="${r + 4}" fill="var(--panel)" stroke="${k === cur ? 'var(--green)' : 'var(--line)'}" stroke-width="${k === cur ? 3 : 2}"/>
        <circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="var(--green-soft)" stroke-width="7"/>
        <circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="var(--green)" stroke-width="7" stroke-linecap="round" stroke-dasharray="${c * p} ${c}" transform="rotate(-90 ${x} ${y})"/>
        <text x="${x}" y="${y + 6}" text-anchor="middle" font-family="Space Grotesk, sans-serif" font-weight="700" font-size="18" fill="var(--ink)">${s.s}</text>
        <text x="${x}" y="${ly}" text-anchor="middle" font-family="Inter, sans-serif" font-weight="600" font-size="13" fill="var(--ink)">${labels[k]}</text>
        <text x="${x}" y="${ly + 16}" text-anchor="middle" font-family="Inter, sans-serif" font-size="11.5" fill="var(--muted)">${s.d}/${s.n} done</text>
      </g>`;
    }).join('')}
    <g class="packet"><rect x="-13" y="-9" width="26" height="18" rx="5" fill="var(--coral)"/><text y="4" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="9" font-weight="700" fill="#fff">GET</text>
      <animateMotion dur="9s" repeatCount="indefinite" rotate="0"><mpath href="#route"/></animateMotion></g>
  </svg></div>
  <ol class="mlist">${st.map((s) => `<li><a href="#t-${s.first}"><b>${s.s}</b><span>${esc(s.name)}<i style="--w:${s.n ? Math.round((s.d / s.n) * 100) : 0}%"></i></span><small>${s.d}/${s.n}</small></a></li>`).join('')}</ol>`;
}
function viewHome() {
  const s = stats();
  const nx = nextTopic();
  const lastT = P.last && byId[P.last] && !P.done[P.last] ? byId[P.last] : nx;
  const weak = T.filter((t) => P.quiz[t.id] && P.quiz[t.id].best < 70).sort((a, b) => P.quiz[a.id].best - P.quiz[b.id].best).slice(0, 5);
  const name = user && user.name ? user.name.split(' ')[0] : '';
  const main = document.getElementById('main');
  main.innerHTML = `
  <section class="hero">
    <div>
      <div class="chip g" style="margin-bottom:12px">${name ? 'Hi ' + esc(name) : 'Welcome'}</div>
      <h1>Follow the request, crack the interview.</h1>
      <p>${T.length} topics from your backend notes, each with clear notes, MCQs and interview answers. Finish a station to move the request along.</p>
      <div class="row">${lastT ? `<a class="btn pri" href="#t-${lastT.id}">${P.done[lastT.id] || !Object.keys(P.done).length ? 'Start' : 'Continue'}: ${esc(lastT.title)}</a>` : '<a class="btn pri" href="#mock">All topics done — take a mock test</a>'}<a class="btn" href="#mock">Mock test</a></div>
    </div>
    ${journeyMap()}
  </section>
  <div class="stats">
    <div class="stat"><div class="k">Readiness</div><div class="v">${s.readiness}<small>%</small></div></div>
    <div class="stat"><div class="k">Topics done</div><div class="v">${s.done}<small>/${T.length}</small></div></div>
    <div class="stat"><div class="k">MCQ average (best)</div><div class="v">${s.quizAvg ?? '–'}${s.quizAvg != null ? '<small>%</small>' : ''}</div></div>
    <div class="stat"><div class="k">Mock test best</div><div class="v">${s.mockBest ?? '–'}${s.mockBest != null ? '<small>%</small>' : ''}</div></div>
    <div class="stat"><div class="k">Interview answers ready</div><div class="v">${s.iqReady}<small>/${TOTAL_IQ}</small></div></div>
    <div class="stat"><div class="k">Day streak</div><div class="v">${s.streak}<small> day${s.streak === 1 ? '' : 's'}</small></div></div>
  </div>
  <div class="grid g2">
    <div class="card"><h2>Today's plan</h2>
      <ul class="list">
        ${nx ? `<li>Read <a href="#t-${nx.id}">${esc(nx.title)}</a> and do its ${nx.mcq.length} MCQs.</li>` : '<li>All topics are marked done. Keep your scores up with mock tests.</li>'}
        <li>Say ${Math.min(5, TOTAL_IQ - s.iqReady) || 'a few'} interview answers out loud in the <a href="#drill">interview drill</a>.</li>
        ${s.missed ? `<li>Retry your <a href="#missed">${s.missed} missed question${s.missed === 1 ? '' : 's'}</a>.</li>` : '<li>Take a <a href="#mock">20-question mock test</a> once you finish a session.</li>'}
      </ul></div>
    <div class="card weak"><h2>Needs another look</h2>
      ${weak.length ? weak.map((t) => `<a href="#t-${t.id}"><span>${esc(t.title)}</span><span class="chip c">${P.quiz[t.id].best}%</span></a>`).join('') : `<p class="muted" style="margin:0">Topics where your best MCQ score is under 70% show up here. ${s.attempted ? 'None right now — nice work.' : 'Try a topic\'s MCQs to start.'}</p>`}
    </div>
  </div>
  <div class="card" style="margin-top:16px"><h2>How to study each topic</h2>
    <ol class="steps"><li><b>Read the notes</b> — one-liner, analogy, steps and the code example. Run the code if you can.</li><li><b>Do the MCQs</b> — aim for 80%+. Wrong answers go to <a href="#missed">Missed questions</a>.</li><li><b>Say the interview answers out loud</b> and mark the ones you can explain without looking.</li><li><b>Mark the topic done</b> and read its quick-revision list again the next day.</li></ol></div>`;
  main.querySelectorAll('.st').forEach((g) => {
    const go = () => { location.hash = 't-' + g.dataset.go; };
    g.addEventListener('click', go);
    g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
  });
}

/* ---------------- code highlighting ---------------- */
const KW = /\b(const|let|var|function|return|async|await|if|else|try|catch|throw|new|for|of|in|require|module|exports|export|import|from|true|false|null|undefined|SELECT|FROM|WHERE|INSERT|INTO|VALUES|UPDATE|SET|DELETE|CREATE|TABLE|PRIMARY|KEY|REFERENCES|ORDER|BY|LIMIT|OFFSET|JOIN|ON|NOT|NULL|UNIQUE|DEFAULT|CHECK|RETURNING|AND|OR|DESC|ASC|COUNT|IN|IS|upstream|server|location|listen|proxy_pass)\b/;
const KWX = new RegExp('^' + KW.source + '$');
function highlight(src) {
  const re = /(\/\/[^\n]*|--\s[^\n]*|#\s[^\n]*)|("(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|`(?:[^`\\]|\\.)*`)|(\b\d+(?:\.\d+)?\b)|([A-Za-z_]\w*)/g;
  let out = ''; let last = 0; let m;
  while ((m = re.exec(src))) {
    out += esc(src.slice(last, m.index));
    if (m[1]) {
      const prev = src[m.index - 1];
      if (m[1].startsWith('//') && prev === ':') { out += esc(m[1]); }
      else if (m[1].startsWith('#') && prev && prev !== ' ') { out += esc(m[1]); }
      else out += `<span class="tk-c">${esc(m[1])}</span>`;
    } else if (m[2]) out += `<span class="tk-s">${esc(m[2])}</span>`;
    else if (m[3]) out += `<span class="tk-n">${esc(m[3])}</span>`;
    else if (m[4]) out += KWX.test(m[4]) ? `<span class="tk-k">${esc(m[4])}</span>` : esc(m[4]);
    last = re.lastIndex;
  }
  return out + esc(src.slice(last));
}

/* ---------------- topic page ---------------- */
function viewTopic(t) {
  const main = document.getElementById('main');
  const idx = T.indexOf(t);
  const prev = T[idx - 1]; const next = T[idx + 1];
  const q = P.quiz[t.id];
  const tabs = [['notes', 'Notes', ''], ['mcq', 'MCQs', t.mcq.length + (q ? ` · best ${q.best}%` : '')], ['iq', 'Interview Qs', `${iqReadyCount(t.id)}/${t.iq.length}`]];
  if (t.think.length) tabs.push(['think', 'Predict & explain', t.think.length]);
  main.innerHTML = `
    <div class="crumb"><span class="chip">Session ${t.s} · ${esc(sessName(t.s))}</span><span class="chip">Topic ${esc(t.n)}</span>${P.done[t.id] ? `<span class="chip g">${icon('check', 14)} Done</span>` : ''}</div>
    <h1>${esc(t.title)}</h1>
    <div class="oneline">${esc(t.one)}</div>
    <div class="tabs" role="tablist">${tabs.map(([k, l, n]) => `<button role="tab" aria-selected="${tab === k}" class="${tab === k ? 'on' : ''}" data-tab="${k}">${l}${n !== '' ? `<span class="n">${n}</span>` : ''}</button>`).join('')}</div>
    <div id="tabBody"></div>
    <div class="done-bar">
      <div class="row">${prev ? `<a class="btn ghost" href="#t-${prev.id}">${icon('left')}${esc(prev.title)}</a>` : ''}</div>
      <button class="btn ${P.done[t.id] ? '' : 'pri'}" id="doneBtn">${P.done[t.id] ? icon('check') + ' Marked done (undo)' : 'Mark topic as done'}</button>
      <div class="row">${next ? `<a class="btn ghost" href="#t-${next.id}">${esc(next.title)}${icon('right')}</a>` : ''}</div>
    </div>`;
  main.querySelectorAll('[data-tab]').forEach((b) => (b.onclick = () => { tab = b.dataset.tab; viewTopic(t); }));
  document.getElementById('doneBtn').onclick = () => {
    if (P.done[t.id]) delete P.done[t.id]; else P.done[t.id] = Date.now();
    touch(); viewTopic(t); renderRail(); renderTop();
  };
  const body = document.getElementById('tabBody');
  if (tab === 'mcq') return startQuiz(body, t.mcq.map((m, i) => ({ ...m, tid: t.id, qi: i })), { topic: t });
  if (tab === 'iq') return renderIQ(body, t);
  if (tab === 'think') return renderThink(body, t);
  body.innerHTML = notesHTML(t);
  body.querySelectorAll('[data-copy]').forEach((b) => (b.onclick = async () => {
    const code = t.code[+b.dataset.copy].c;
    try { await navigator.clipboard.writeText(code); b.textContent = 'Copied'; } catch { b.textContent = 'Select & copy'; }
    setTimeout(() => (b.textContent = 'Copy'), 1500);
  }));
  const go = body.querySelector('#toMcq');
  if (go) go.onclick = () => { tab = 'mcq'; viewTopic(t); window.scrollTo(0, 0); };
}
function sec(ic, title, inner) { return `<section class="sec"><h2><span class="ic">${icon(ic, 17)}</span>${title}</h2>${inner}</section>`; }
function notesHTML(t) {
  let h = '';
  if (t.an) h += `<div class="analogy sec"><span class="aic">${icon('bulb', 22)}</span><div><b>Think of it like this</b>${esc(t.an)}</div></div>`;
  if (t.overview.length) h += sec('book', 'Overview', t.overview.map((p) => `<p style="margin:0 0 10px">${esc(p)}</p>`).join(''));
  if (t.terms.length) h += sec('key', 'Key terms', `<div class="terms">${t.terms.map(([a, b]) => `<div class="term"><b>${esc(a)}</b><span>${esc(b)}</span></div>`).join('')}</div>`);
  if (t.steps.length) h += sec('steps', 'How it works', `<ol class="steps">${t.steps.map((s) => `<li>${esc(s)}</li>`).join('')}</ol>`);
  if (t.tables.length) h += sec('table', 'Compare at a glance', t.tables.map((tb) => `<div class="tbl"><table><caption>${esc(tb.c)}</caption><thead><tr>${tb.r[0].map((c) => `<th scope="col">${esc(c)}</th>`).join('')}</tr></thead><tbody>${tb.r.slice(1).map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`).join(''));
  if (t.code.length) h += sec('code', 'Code you should be able to explain', t.code.map((c, i) => `<div class="code"><div class="hd"><span>${esc(c.t)}</span><button data-copy="${i}">Copy</button></div><pre><code>${highlight(c.c)}</code></pre>${c.o ? `<div class="out">${esc(c.o)}</div>` : ''}</div>`).join(''));
  if (t.rules.length || t.mn) h += sec('bookmark', 'Remember', `${t.rules.length ? `<ul class="list">${t.rules.map((r) => `<li>${esc(r)}</li>`).join('')}</ul>` : ''}${t.mn ? `<div class="mn">${icon('spark')}<span>${esc(t.mn)}</span></div>` : ''}`);
  if (t.traps.length) h += sec('alert', 'Common mistakes & traps', `<ul class="list trap">${t.traps.map((r) => `<li>${esc(r)}</li>`).join('')}</ul>`);
  if (t.focus.length) h += sec('target', 'What interviewers check', `<ul class="list ask">${t.focus.map((r) => `<li>${esc(r)}</li>`).join('')}</ul>`);
  if (t.revision.length) h += sec('bolt', 'Quick revision', `<div class="card"><ul class="rev">${t.revision.map((r) => `<li>${esc(r)}</li>`).join('')}</ul></div>`);
  h += `<div class="card" style="display:flex;flex-wrap:wrap;gap:12px;align-items:center;justify-content:space-between"><div><b>Ready to test yourself?</b><div class="muted">${t.mcq.length} MCQs with explanations.</div></div><button class="btn pri" id="toMcq">Start MCQs</button></div>`;
  return h;
}

/* ---------------- MCQ runner (topic practice + missed review) ---------------- */
function startQuiz(el, items, opt = {}) {
  if (!items.length) { el.innerHTML = '<div class="empty">No questions here.</div>'; return; }
  quiz = { el, items: items.map((m) => ({ ...m, order: shuffle(m.o.map((_, i) => i)) })), i: 0, picks: [], opt };
  drawQuiz();
}
function drawQuiz() {
  const z = quiz; if (!z) return;
  const el = z.el;
  if (z.i >= z.items.length) return quizResult();
  const m = z.items[z.i];
  const pick = z.picks[z.i];
  const answered = pick !== undefined;
  const L = 'ABCDE';
  el.innerHTML = `<div class="qwrap">
    <div class="qhead"><span class="muted">Question ${z.i + 1} of ${z.items.length}${z.opt.topic ? '' : ` · <a href="#t-${m.tid}">${esc(byId[m.tid].title)}</a>`}</span>
      <div class="dots" aria-hidden="true">${z.items.map((_, k) => `<i class="${k === z.i ? 'cur ' : ''}${z.picks[k] === undefined ? '' : z.picks[k] === z.items[k].a ? 'ok' : 'no'}"></i>`).join('')}</div></div>
    <div class="q">${esc(m.q)}</div>
    <div class="opts" role="group" aria-label="Answer options">${m.order.map((oi, k) => {
      let cls = '';
      if (answered) { if (oi === m.a) cls = 'ok'; else if (oi === pick) cls = 'no'; }
      return `<button class="opt ${cls}" data-o="${oi}" ${answered ? 'disabled' : ''}><span class="l">${L[k]}</span><span>${esc(m.o[oi])}</span></button>`;
    }).join('')}</div>
    ${answered ? `<div class="why ${pick === m.a ? 'ok' : 'no'}" role="status"><b>${pick === m.a ? 'Correct!' : 'Not quite — the answer is ' + esc(m.o[m.a])}</b>${esc(m.w)}</div>
      <div class="row" style="margin-top:14px"><button class="btn pri" id="qNext">${z.i + 1 < z.items.length ? 'Next question ' + icon('right') : 'See my score'}</button></div>` : ''}
  </div>`;
  el.querySelectorAll('.opt').forEach((b) => (b.onclick = () => answer(+b.dataset.o)));
  const nb = document.getElementById('qNext');
  if (nb) { nb.onclick = () => { z.i++; drawQuiz(); el.scrollIntoView({ block: 'start' }); }; nb.focus({ preventScroll: true }); }
}
function answer(o) {
  const z = quiz; const m = z.items[z.i];
  z.picks[z.i] = o;
  P.ans++;
  const key = m.tid + ':' + m.qi;
  if (o === m.a) { P.correct++; delete P.missed[key]; } else P.missed[key] = 1;
  touch();
  drawQuiz();
}
function quizResult() {
  const z = quiz; const el = z.el;
  const right = z.items.filter((m, k) => z.picks[k] === m.a).length;
  const score = pct(right, z.items.length);
  let best = null;
  if (z.opt.topic) {
    const id = z.opt.topic.id;
    const prev = P.quiz[id] || { best: 0, attempts: 0 };
    P.quiz[id] = { best: Math.max(prev.best, score), last: score, attempts: prev.attempts + 1, at: Date.now() };
    best = P.quiz[id].best;
    touch();
  }
  const wrong = z.items.map((m, k) => ({ m, k })).filter(({ m, k }) => z.picks[k] !== m.a);
  el.innerHTML = `<div class="qwrap">
    <div class="card score">${ring(score, 120, 'score')}<div><h2 style="margin:0">${right} of ${z.items.length} correct</h2>
      <p class="muted" style="margin:6px 0 12px">${score >= 80 ? 'Strong — you are interview-ready on this.' : score >= 60 ? 'Good start. Re-read the traps and try again.' : 'Re-read the notes, then retry. Wrong answers are saved to Missed questions.'}${best != null ? ` Best: ${best}%.` : ''}</p>
      <div class="row"><button class="btn pri" id="qRetry">Try again</button>${z.opt.topic ? `<button class="btn" id="qIQ">Interview questions ${icon('right')}</button>` : '<a class="btn" href="#home">Home</a>'}</div></div></div>
    ${wrong.length ? `<h2 style="margin-top:24px">Review what you missed</h2>${wrong.map(({ m }) => `<div class="iq"><div class="qq">${esc(m.q)}</div><div class="ans"><b>${esc(m.o[m.a])}</b><br>${esc(m.w)}</div></div>`).join('')}` : ''}
  </div>`;
  document.getElementById('qRetry').onclick = () => {
    if (z.opt.topic) startQuiz(el, z.opt.topic.mcq.map((m, i) => ({ ...m, tid: z.opt.topic.id, qi: i })), z.opt);
    else viewMissed();
  };
  const iq = document.getElementById('qIQ');
  if (iq) iq.onclick = () => { tab = 'iq'; viewTopic(z.opt.topic); };
  renderRail(); renderTop();
}

/* ---------------- interview Qs ---------------- */
function renderIQ(el, t) {
  const st = P.iq[t.id] || {};
  el.innerHTML = `<p class="muted">Read the question, answer it out loud first, then open the model answer. Mark only the ones you can explain without looking.</p>
  ${t.iq.map(([q, a], i) => `<div class="iq ${st[i] === 1 ? 'ready' : ''}" id="iq${i}">
    <div class="qq"><span class="no">Q${i + 1}.</span><span>${esc(q)}</span></div>
    <div class="row" style="margin-top:10px"><button class="btn" data-show="${i}" aria-expanded="false">Show answer</button>
      <button class="btn ${st[i] === 1 ? 'pri' : ''}" data-mark="${i}" data-v="1">${icon('check')} I can say this</button>
      <button class="btn ${st[i] === 0 ? 'pri' : ''}" data-mark="${i}" data-v="0">Need practice</button></div>
    <div class="ans" hidden>${esc(a)}</div></div>`).join('')}`;
  el.querySelectorAll('[data-show]').forEach((b) => (b.onclick = () => {
    const box = b.closest('.iq').querySelector('.ans'); box.hidden = !box.hidden;
    b.textContent = box.hidden ? 'Show answer' : 'Hide answer'; b.setAttribute('aria-expanded', String(!box.hidden));
  }));
  el.querySelectorAll('[data-mark]').forEach((b) => (b.onclick = () => {
    P.iq[t.id] = P.iq[t.id] || {}; P.iq[t.id][b.dataset.mark] = +b.dataset.v; touch();
    const open = [...el.querySelectorAll('.ans')].map((x) => !x.hidden);
    renderIQ(el, t);
    el.querySelectorAll('.ans').forEach((x, k) => { if (open[k]) { x.hidden = false; x.parentElement.querySelector('[data-show]').textContent = 'Hide answer'; } });
    const tb = document.querySelector('[data-tab="iq"] .n'); if (tb) tb.textContent = `${iqReadyCount(t.id)}/${t.iq.length}`;
    renderTop();
  }));
}
function renderThink(el, t) {
  el.innerHTML = `<p class="muted">Predict the output or reason it out before revealing. These come straight from your notes' practice section.</p>
  ${t.think.map((x, i) => `<div class="iq"><div class="row" style="margin-bottom:6px"><span class="chip">${esc(x.k)}</span></div><div class="qq" style="white-space:pre-wrap;font-family:${/\n/.test(x.q) ? '\'JetBrains Mono\',monospace;font-size:14px;font-weight:500' : 'inherit'}">${esc(x.q)}</div>
    <div class="row" style="margin-top:10px"><button class="btn" data-show="${i}" aria-expanded="false">Reveal answer</button></div><div class="ans" hidden>${esc(x.a)}</div></div>`).join('')}`;
  el.querySelectorAll('[data-show]').forEach((b) => (b.onclick = () => { const box = b.closest('.iq').querySelector('.ans'); box.hidden = !box.hidden; b.textContent = box.hidden ? 'Reveal answer' : 'Hide answer'; b.setAttribute('aria-expanded', String(!box.hidden)); }));
}

/* ---------------- mock test ---------------- */
function scopeOptions() {
  return `<option value="all">All ${T.length} topics</option><option value="done">Only topics I marked done (${Object.keys(P.done).length})</option>${K.sessions.map((s) => `<option value="s${s.s}">Session ${s.s} · ${esc(s.name)}</option>`).join('')}`;
}
function poolFor(scope) {
  const ts = scope === 'all' ? T : scope === 'done' ? T.filter((t) => P.done[t.id]) : T.filter((t) => 's' + t.s === scope);
  return ts.flatMap((t) => t.mcq.map((m, i) => ({ ...m, tid: t.id, qi: i, s: t.s })));
}
function viewMock() {
  const main = document.getElementById('main');
  if (mock && mock.running) return drawMock();
  const hist = P.mock.slice(-5).reverse();
  main.innerHTML = `<h1>Mock test</h1><p class="muted" style="font-size:17px">Placement-style practice: questions from many topics, a timer, and no hints until you submit.</p>
  <div class="grid g2"><div class="card">
    <div class="field"><label for="mScope"><b>Questions from</b></label><select id="mScope">${scopeOptions()}</select></div>
    <div class="field"><label for="mN"><b>Number of questions</b></label><select id="mN"><option value="10">10 questions · 10 min</option><option value="20" selected>20 questions · 20 min</option><option value="30">30 questions · 30 min</option></select></div>
    <p class="note" id="mPool"></p>
    <button class="btn pri" id="mStart">Start mock test</button></div>
    <div class="card"><h2>Recent attempts</h2>${hist.length ? `<div class="tbl" style="box-shadow:none"><table><thead><tr><th>When</th><th>Scope</th><th>Score</th></tr></thead><tbody>${hist.map((h) => `<tr><td>${esc(new Date(h.at).toLocaleDateString())}</td><td>${esc(h.scope)}</td><td>${h.score}% (${h.right}/${h.total})</td></tr>`).join('')}</tbody></table></div>` : '<p class="muted">No attempts yet. Your best score shows on the home page.</p>'}</div></div>`;
  const upd = () => { const n = poolFor(document.getElementById('mScope').value).length; document.getElementById('mPool').textContent = n ? `${n} questions available in this scope.` : 'Mark some topics as done first, or pick another scope.'; document.getElementById('mStart').disabled = !n; };
  document.getElementById('mScope').onchange = upd; upd();
  document.getElementById('mStart').onclick = () => {
    const scope = document.getElementById('mScope').value; const n = +document.getElementById('mN').value;
    const items = shuffle(poolFor(scope)).slice(0, n).map((m) => ({ ...m, order: shuffle(m.o.map((_, i) => i)) }));
    mock = { running: true, items, picks: [], i: 0, end: Date.now() + n * 60000, scope: document.getElementById('mScope').selectedOptions[0].textContent.replace(/\s*\(\d+\)$/, '') };
    mock.tick = setInterval(() => { const tm = document.getElementById('mTimer'); if (!mock) return; const left = mock.end - Date.now(); if (left <= 0) return submitMock(); if (tm) { tm.textContent = fmt(left); tm.classList.toggle('low', left < 60000); } }, 1000);
    drawMock();
  };
}
const fmt = (ms) => { const s = Math.max(0, Math.round(ms / 1000)); return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; };
function drawMock() {
  const z = mock; const m = z.items[z.i]; const L = 'ABCDE';
  const main = document.getElementById('main');
  const answered = z.picks.filter((p) => p !== undefined).length;
  main.innerHTML = `<div class="qwrap">
    <div class="qhead"><h2 style="margin:0">Mock test</h2><span class="timer" id="mTimer" aria-live="off">${fmt(z.end - Date.now())}</span></div>
    <div class="qhead"><span class="muted">Question ${z.i + 1} of ${z.items.length} · ${answered} answered</span>
      <div class="dots">${z.items.map((_, k) => `<i class="${k === z.i ? 'cur ' : ''}${z.picks[k] !== undefined ? 'ok' : ''}"></i>`).join('')}</div></div>
    <div class="q">${esc(m.q)}</div>
    <div class="opts">${m.order.map((oi, k) => `<button class="opt ${z.picks[z.i] === oi ? 'sel' : ''}" data-o="${oi}"><span class="l">${L[k]}</span><span>${esc(m.o[oi])}</span></button>`).join('')}</div>
    <div class="row" style="margin-top:18px;justify-content:space-between"><div class="row"><button class="btn" id="mPrev" ${z.i ? '' : 'disabled'}>${icon('left')} Previous</button><button class="btn" id="mNext" ${z.i + 1 < z.items.length ? '' : 'disabled'}>Next ${icon('right')}</button></div>
      <button class="btn pri" id="mSubmit">Submit test</button></div></div>`;
  main.querySelectorAll('.opt').forEach((b) => (b.onclick = () => { z.picks[z.i] = +b.dataset.o; if (z.i + 1 < z.items.length) z.i++; drawMock(); }));
  document.getElementById('mPrev').onclick = () => { z.i--; drawMock(); };
  document.getElementById('mNext').onclick = () => { z.i++; drawMock(); };
  document.getElementById('mSubmit').onclick = () => {
    const left = z.items.length - z.picks.filter((p) => p !== undefined).length;
    if (left && !document.getElementById('mSubmit').dataset.sure) { const b = document.getElementById('mSubmit'); b.dataset.sure = '1'; b.textContent = `${left} unanswered — submit anyway?`; return; }
    submitMock();
  };
}
function submitMock() {
  const z = mock; if (!z) return;
  clearInterval(z.tick); z.running = false;
  const right = z.items.filter((m, k) => z.picks[k] === m.a).length;
  const score = pct(right, z.items.length);
  z.items.forEach((m, k) => { if (z.picks[k] === undefined) return; P.ans++; const key = m.tid + ':' + m.qi; if (z.picks[k] === m.a) { P.correct++; delete P.missed[key]; } else P.missed[key] = 1; });
  P.mock.push({ score, right, total: z.items.length, at: Date.now(), scope: z.scope });
  if (P.mock.length > 50) P.mock = P.mock.slice(-50);
  touch();
  const bySess = K.sessions.map((s) => { const its = z.items.map((m, k) => ({ m, k })).filter(({ m }) => m.s === s.s); return { s, n: its.length, r: its.filter(({ m, k }) => z.picks[k] === m.a).length }; }).filter((x) => x.n);
  const main = document.getElementById('main');
  main.innerHTML = `<div class="qwrap"><h1>Mock test result</h1>
    <div class="card score">${ring(score, 120, 'score')}<div><h2 style="margin:0">${right} of ${z.items.length} correct</h2><p class="muted">Wrong answers were added to Missed questions.</p><div class="row"><button class="btn pri" id="again">New mock test</button><a class="btn" href="#missed">Review missed</a></div></div></div>
    <h2 style="margin-top:24px">By session</h2><div class="tbl"><table><thead><tr><th>Session</th><th>Score</th></tr></thead><tbody>${bySess.map((x) => `<tr><td>${x.s.s} · ${esc(x.s.name)}</td><td>${x.r}/${x.n} (${pct(x.r, x.n)}%)</td></tr>`).join('')}</tbody></table></div>
    <h2>Answers</h2>${z.items.map((m, k) => { const ok = z.picks[k] === m.a; return `<div class="iq" style="border-color:${ok ? 'var(--green)' : 'var(--coral)'}"><div class="qq"><span class="no">${k + 1}.</span><span>${esc(m.q)}</span></div><p class="note" style="margin:6px 0 0">${ok ? 'Correct' : z.picks[k] === undefined ? 'Not answered' : 'You chose: ' + esc(m.o[z.picks[k]])} · <a href="#t-${m.tid}">${esc(byId[m.tid].title)}</a></p>${ok ? '' : `<div class="ans"><b>${esc(m.o[m.a])}</b><br>${esc(m.w)}</div>`}</div>`; }).join('')}</div>`;
  mock = null;
  document.getElementById('again').onclick = () => viewMock();
  renderRail(); renderTop(); window.scrollTo(0, 0);
}

/* ---------------- interview drill ---------------- */
let drill = null;
function viewDrill() {
  const main = document.getElementById('main');
  const scope = drill ? drill.scope : 'all';
  const pool = T.filter((t) => scope === 'all' || 's' + t.s === scope || (scope === 'notready')).flatMap((t) => t.iq.map((x, i) => ({ t, i, q: x[0], a: x[1] }))).filter((x) => scope !== 'notready' || (P.iq[x.t.id] || {})[x.i] !== 1);
  if (!drill || drill.scope !== scope || !drill.list) drill = { scope, list: shuffle(pool), k: 0, open: false };
  const cur = drill.list[drill.k];
  main.innerHTML = `<h1>Interview drill</h1><p class="muted" style="font-size:17px">One question at a time, shuffled. Answer out loud as if the interviewer is in front of you, then compare.</p>
  <div class="field" style="max-width:420px"><label for="dScope"><b>Questions from</b></label><select id="dScope"><option value="all">All topics (${TOTAL_IQ})</option><option value="notready">Only ones I have not marked ready</option>${K.sessions.map((s) => `<option value="s${s.s}">Session ${s.s} · ${esc(s.name)}</option>`).join('')}</select></div>
  ${cur ? `<div class="iq" style="padding:22px"><div class="row" style="margin-bottom:8px"><span class="chip">${drill.k + 1} / ${drill.list.length}</span><a class="chip" href="#t-${cur.t.id}">${esc(cur.t.title)}</a></div>
    <div class="qq" style="font-size:21px">${esc(cur.q)}</div>
    ${drill.open ? `<div class="ans">${esc(cur.a)}</div>` : ''}
    <div class="row" style="margin-top:16px">${drill.open ? `<button class="btn pri" data-r="1">${icon('check')} I said it well</button><button class="btn" data-r="0">Need practice</button>` : '<button class="btn pri" id="dShow">Show model answer</button>'}<button class="btn ghost" id="dSkip">Skip ${icon('right')}</button></div></div>` : '<div class="card empty">Nothing left in this set — every answer here is marked ready.</div>'}`;
  const sel = document.getElementById('dScope'); sel.value = scope;
  sel.onchange = () => { drill = { scope: sel.value }; viewDrill(); };
  const nextQ = () => { drill.k = (drill.k + 1) % Math.max(1, drill.list.length); drill.open = false; viewDrill(); };
  const sh = document.getElementById('dShow'); if (sh) sh.onclick = () => { drill.open = true; viewDrill(); };
  const sk = document.getElementById('dSkip'); if (sk) sk.onclick = nextQ;
  main.querySelectorAll('[data-r]').forEach((b) => (b.onclick = () => { P.iq[cur.t.id] = P.iq[cur.t.id] || {}; P.iq[cur.t.id][cur.i] = +b.dataset.r; touch(); renderTop(); nextQ(); }));
}

/* ---------------- missed questions ---------------- */
function viewMissed() {
  const main = document.getElementById('main');
  const items = Object.keys(P.missed).map((k) => { const [tid, qi] = k.split(':'); const t = byId[tid]; return t && t.mcq[+qi] ? { ...t.mcq[+qi], tid, qi: +qi } : null; }).filter(Boolean);
  main.innerHTML = `<h1>Missed questions</h1><p class="muted" style="font-size:17px">Every MCQ you get wrong lands here. Answer it correctly once and it leaves the list.</p>
    ${items.length ? `<div class="row" style="margin-bottom:18px"><span class="chip c">${items.length} to retry</span></div><div id="missQ"></div>` : '<div class="card empty">No missed questions right now. Wrong answers from topic MCQs and mock tests will show up here.</div>'}`;
  if (items.length) startQuiz(document.getElementById('missQ'), shuffle(items), {});
}

/* ---------------- revision sheet ---------------- */
function viewRevise() {
  const main = document.getElementById('main');
  main.innerHTML = `<div class="row" style="justify-content:space-between"><h1 style="margin:0">Revision sheet</h1><button class="btn no-print" id="pr">Print / save as PDF</button></div>
  <p class="muted" style="font-size:17px">Every topic's one-liner, memory hook and quick-revision points on one page. Read it the night before an interview.</p>
  ${K.sessions.map((s) => `<h2 style="margin-top:28px">Session ${s.s} · ${esc(s.name)}</h2>${T.filter((t) => t.s === s.s).map((t) => `<div class="card" style="margin-bottom:12px;box-shadow:none"><h3><a href="#t-${t.id}">${esc(t.title)}</a></h3><p style="margin:0 0 8px;font-weight:600">${esc(t.one)}</p>${t.mn ? `<p class="note" style="margin:0 0 8px;display:flex;gap:6px;align-items:flex-start">${icon('spark', 15)}<span>${esc(t.mn)}</span></p>` : ''}<ul class="rev">${t.revision.map((r) => `<li>${esc(r)}</li>`).join('')}</ul></div>`).join('')}`).join('')}`;
  document.getElementById('pr').onclick = () => { try { window.print(); } catch { /* printing blocked in this frame */ } };
}

boot();
}
