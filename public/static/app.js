/* Stack House — kitchen ordering web app (no build step, plain JS). */
'use strict';

/* ============================== utilities ============================== */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const plural = (n, one, many) => `${n} ${n === 1 ? one : (many || one + 's')}`;
const initials = (name) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('') || '?';
const store = {
  get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* private mode */ } },
};

const ICONS = {
  home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M10 21v-6h4v6"/>',
  calendar: '<rect x="3" y="4.5" width="18" height="17" rx="2"/><path d="M3 9.5h18M8 2.5v4M16 2.5v4"/>',
  bolt: '<path d="M13 2 4 14h7l-1 8 9-12h-7l1-8z"/>',
  list: '<path d="M9 6h12M9 12h12M9 18h12"/><path d="M4 6h.01M4 12h.01M4 18h.01" stroke-width="3"/>',
  pot: '<path d="M4 11h16v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5v-5z"/><path d="M2 11h20"/><path d="M9 7.5c0-1.5 1-2 1-3.5M14 7.5c0-1.5 1-2 1-3.5"/>',
  grid: '<rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/>',
  box: '<path d="M3.5 7.5 12 3l8.5 4.5v9L12 21l-8.5-4.5z"/><path d="M3.5 7.5 12 12l8.5-4.5M12 12v9"/>',
  warehouse: '<path d="M3 21V9l9-5 9 5v12"/><path d="M7 21v-8h10v8M7 17h10"/>',
  inbox: '<path d="M4 13 6.5 5h11L20 13v6H4z"/><path d="M4 13h4.5l1.5 2h4l1.5-2H20"/>',
  scan: '<path d="M4 8V5.5A1.5 1.5 0 0 1 5.5 4H8M16 4h2.5A1.5 1.5 0 0 1 20 5.5V8M20 16v2.5a1.5 1.5 0 0 1-1.5 1.5H16M8 20H5.5A1.5 1.5 0 0 1 4 18.5V16"/><path d="M8 8v8M11 8v8M14 8v8M17 8v8"/>',
  chevR: '<path d="m9 6 6 6-6 6"/>',
  out: '<path d="M4 14v4.5A1.5 1.5 0 0 0 5.5 20h13a1.5 1.5 0 0 0 1.5-1.5V14"/><path d="M12 15V4M8 8l4-4 4 4"/>',
  history: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5M12 7v5l3 2"/>',
  sliders: '<path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="18" r="2"/>',
  bell: '<path d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  people: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14.2a6.5 6.5 0 0 1 3.5 5.8"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  check: '<path d="M5 12.5 10 17.5 19 7"/>',
  lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16v4z"/><path d="M13.5 6.5l4 4"/>',
  print: '<path d="M6 9V3h12v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M6 14h12v7H6z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  moon: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  logout: '<path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h11"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
  alert: '<path d="M12 3 2 20h20L12 3z"/><path d="M12 10v4M12 17h.01"/>',
  up: '<path d="m6 15 6-6 6 6"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  camera: '<path d="M4 8h3l2-3h6l2 3h3v12H4z"/><circle cx="12" cy="13.5" r="3.5"/>',
  volume: '<path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11"/>',
  mute: '<path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="m17 10 4 4M21 10l-4 4"/>',
};
const icon = (name, cls = '') => `<svg class="i ${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name] || ''}</svg>`;

/* dates: the server sends kitchen-local dates as YYYY-MM-DD and times as HH:MM */
function addDays(iso, n) {
  const d = new Date(iso + 'T12:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
const fmtDay = (iso, opts = { weekday: 'short', day: 'numeric', month: 'short' }) =>
  new Date(iso + 'T12:00:00Z').toLocaleDateString(undefined, { ...opts, timeZone: 'UTC' });
const fullDay = (iso) => fmtDay(iso, { weekday: 'long', day: 'numeric', month: 'long' });
function dayLabel(iso) {
  if (iso === S.boot.today) return 'Today';
  if (iso === addDays(S.boot.today, 1)) return 'Tomorrow';
  if (iso === addDays(S.boot.today, -1)) return 'Yesterday';
  return fmtDay(iso, { weekday: 'long' });
}
function ago(ts) {
  const s = Math.max(0, (Date.now() - new Date(ts).getTime()) / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  return new Date(ts).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
}
const clockTime = (ts) => new Date(ts).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });

/* ============================== state & api ============================== */
const S = {
  boot: null, user: null, menu: null, dishById: new Map(), unread: 0, version: 0, lastNotifId: null,
  actions: {}, inputs: {}, forms: {}, view: null, seq: 0, pollTimer: null, actHouse: null,
  nowDraft: { items: [], notes: '', when: 'ASAP', time: '' }, knownUrgent: null,
};

async function api(path, { method = 'GET', body } = {}) {
  const opts = { method, headers: {}, credentials: 'same-origin' };
  if (method !== 'GET') {
    opts.headers['Content-Type'] = 'application/json';
    opts.body = JSON.stringify(body ?? {});
  }
  let res;
  try {
    res = await fetch('/api' + path, opts);
  } catch (e) {
    throw new Error('Cannot reach Stack House. Check your connection.');
  }
  let data = null;
  try { data = await res.json(); } catch (e) { /* empty body */ }
  if (!res.ok) {
    const err = new Error((data && data.error) || `Something went wrong (${res.status}).`);
    err.status = res.status;
    if (res.status === 401 && S.user && !path.startsWith('/login')) { S.user = null; boot(); }
    throw err;
  }
  return data;
}

async function loadMenu() {
  S.menu = await api('/menu');
  S.dishById = new Map(S.menu.dishes.map((d) => [d.id, d]));
}
const catByName = (name) => S.menu.categories.find((c) => c.name.toLowerCase() === String(name).toLowerCase());
const catById = (id) => S.menu.categories.find((c) => c.id === id);
const houseById = (id) => S.boot.houses.find((h) => h.id === id);
const myHouse = () => houseById(S.user.houseId);
const isKitchen = () => S.user.role === 'chef' || S.user.isAdmin;
const canOrder = () => S.user.role === 'member' && !!S.user.houseId;
const mealsOn = () => ['lunch', 'dinner'].filter((m) => S.boot.settings.meals[m].enabled);
const mealTime = (m) => S.boot.settings.meals[m].time;
const actHouse = () => houseById(S.actHouse) || myHouse();
const houseQuery = () => (S.actHouse && S.actHouse !== S.user.houseId ? `?houseId=${S.actHouse}` : '');

/* ============================== ui helpers ============================== */
let toastTimer;
function toast(msg, { error = false, onClick, action } = {}) {
  const t = $('#toast');
  t.innerHTML = `<span>${esc(msg)}</span>${action ? `<button class="toast-btn">${esc(action.label)}</button>` : ''}`;
  t.className = 'toast' + (error ? ' error' : '') + (action ? ' has-action' : '');
  t.hidden = false;
  t.onclick = (e) => {
    t.hidden = true;
    if (action && e.target.closest('.toast-btn')) action.fn();
    else if (onClick) onClick();
  };
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.hidden = true; }, action ? 9000 : error ? 6000 : 4000);
}
const fail = (e) => toast(e.message || String(e), { error: true });

function openSheet({ title, body = '', foot = '', cls = '', actions = {}, onClose }) {
  const ov = document.createElement('div');
  ov.className = 'overlay';
  ov.innerHTML = `<div class="sheet ${cls}" role="dialog" aria-modal="true" aria-label="${esc(title)}">
      <div class="sheet-head"><h2>${esc(title)}</h2>
        <button class="icon-btn" data-sact="close" aria-label="Close">${icon('x')}</button></div>
      <div class="sheet-body">${body}</div>
      <div class="sheet-foot" ${foot ? '' : 'hidden'}>${foot}</div></div>`;
  document.body.appendChild(ov);
  document.body.style.overflow = 'hidden';
  const onKey = (e) => { if (e.key === 'Escape' && ov === $$('.overlay').pop()) close(); };
  const sheet = {
    el: ov, actions,
    close,
    body: (html) => { $('.sheet-body', ov).innerHTML = html; },
    foot: (html) => { const f = $('.sheet-foot', ov); f.innerHTML = html; f.hidden = !html; },
  };
  function close() {
    ov.remove();
    if (!$('.overlay')) document.body.style.overflow = '';
    document.removeEventListener('keydown', onKey);
    if (onClose) onClose();
  }
  document.addEventListener('keydown', onKey);
  ov.addEventListener('click', (e) => {
    if (e.target === ov) return close();
    const el = e.target.closest('[data-sact]');
    if (!el || el.closest('.overlay') !== ov) return;
    if (el.dataset.sact === 'close') return close();
    const fn = sheet.actions[el.dataset.sact];
    if (fn) { e.preventDefault(); fn(el, e, sheet); }
  });
  return sheet;
}

function ask({ title, message = '', ok = 'OK', danger = false, input = null }) {
  return new Promise((resolve) => {
    let answered = false;
    const sheet = openSheet({
      title, cls: 'small',
      body: `${message ? `<p>${esc(message)}</p>` : ''}${input
        ? `<input class="input" id="ask-input" placeholder="${esc(input.placeholder || '')}" maxlength="${input.max || 300}">` : ''}`,
      foot: `<button class="btn secondary" data-sact="close">Cancel</button>
             <button class="btn ${danger ? 'danger' : ''}" data-sact="ok">${esc(ok)}</button>`,
      onClose: () => { if (!answered) resolve(null); },
      actions: {
        ok: (_el, _e, s) => {
          answered = true;
          const v = input ? $('#ask-input', s.el).value.trim() : true;
          s.close();
          resolve(v);
        },
      },
    });
    const inp = $('#ask-input', sheet.el);
    if (inp) setTimeout(() => inp.focus(), 60);
  });
}

function paint(seq, html, wide = false) {
  if (seq !== S.seq) return false;
  const v = $('#view');
  v.className = 'view' + (wide ? ' wide' : '');
  v.innerHTML = html;
  return true;
}

function centerActiveDay() {
  // scroll only the day strip sideways; never move the page
  const a = $('.day.active');
  if (!a) return;
  const strip = a.parentElement;
  const ar = a.getBoundingClientRect();
  const sr = strip.getBoundingClientRect();
  strip.scrollLeft += (ar.left - sr.left) - (sr.width - ar.width) / 2;
}

function dishThumb(dish, catName) {
  if (dish && dish.image) return `<img src="${esc(dish.image)}" alt="" loading="lazy">`;
  const cat = dish ? catById(dish.categoryId) : catByName(catName);
  return esc((cat && cat.icon) || '🍽️');
}

function busy(btn, on, label) {
  if (!btn) return;
  if (on) { btn.dataset.label = btn.innerHTML; btn.disabled = true; btn.innerHTML = label || 'Saving…'; }
  else { btn.disabled = false; if (btn.dataset.label) btn.innerHTML = btn.dataset.label; }
}

/* ============================== shell, routing, events ============================== */
function moduleOf(path) {
  if (path.startsWith('/warehouse')) return 'warehouse';
  if (path === '/' || path === '/me') return 'home';
  return 'kitchen';
}

function navItems(mod) {
  const items = [];  // [path, icon, label, exact match (true) or also-active prefix (string)]
  if (mod === 'kitchen') {
    if (canOrder()) items.push(['/food', 'home', 'Today', true], ['/plan', 'calendar', 'Plan'], ['/now', 'bolt', 'Order now'], ['/orders', 'list', 'Orders']);
    if (isKitchen()) items.push(['/kitchen', 'pot', 'Kitchen']);
    if (S.user.isAdmin) items.push(['/admin', 'sliders', 'Admin']);
  } else if (mod === 'warehouse') {
    if (S.user.houseId) items.push(['/warehouse', 'box', 'My stores', '/warehouse/store/']);
    if (S.user.houseId || S.user.isAdmin || S.user.warehouseManager) items.push(['/warehouse/dispense', 'out', 'Dispense']);
    items.push(['/warehouse/main', 'warehouse', 'Main'], ['/warehouse/requests', 'inbox', 'Requests'], ['/warehouse/scan', 'scan', 'Scan']);
  }
  return items;
}

function updateNav(path) {
  const mod = moduleOf(path);
  if (S.navModule !== mod) {
    S.navModule = mod;
    const items = navItems(mod);
    $('#tabbar').innerHTML = items.map(([p, ic, label, exact]) =>
      `<a class="tab" href="#${p}" data-path="${p}" ${exact ? 'data-exact="1"' : ''} ${typeof exact === 'string' ? `data-also="${exact}"` : ''}>${icon(ic)}<span>${label}</span></a>`).join('');
    $('#tabbar').hidden = !items.length;
  }
  $$('.tab').forEach((t) => {
    const p = t.dataset.path;
    const also = t.dataset.also && path.startsWith(t.dataset.also);
    t.classList.toggle('active', also || (t.dataset.exact ? path === p : path === p || path.startsWith(p + '/')));
  });
}

function renderShell() {
  const h = myHouse();
  const sub = h ? `${h.name} family` : (S.user.role === 'chef' ? 'Kitchen' : '');
  $('#header').innerHTML = `
    <a class="brand" href="#/"><img src="/static/icons/icon-192.png" alt="">
      <div><div class="brand-name">Stack House</div><div class="brand-sub">${esc(sub)}</div></div></a>
    <div class="header-actions">
      <a class="icon-btn" href="#/" aria-label="All modules" title="All modules">${icon('grid')}</a>
      <button class="icon-btn" data-act="notifs" aria-label="Notifications">${icon('bell')}<span class="badge" id="unread" hidden></span></button>
      <a class="icon-btn" href="#/me" aria-label="My profile"><span class="avatar" ${h ? `style="--c:${esc(h.color)}"` : ''}>${esc(initials(S.user.name))}</span></a>
    </div>`;
  S.navModule = null;
  $('#header').hidden = false;
  updateBadge();
}

function updateBadge() {
  const b = $('#unread');
  if (!b) return;
  b.hidden = !S.unread;
  b.textContent = S.unread > 99 ? '99+' : S.unread;
}

const ROUTES = [
  [/^\/$/, 'launcher'], [/^\/food$/, 'home'], [/^\/login$/, 'login'], [/^\/setup$/, 'setup'],
  [/^\/warehouse$/, 'whStores'], [/^\/warehouse\/main$/, 'whMain'], [/^\/warehouse\/store\/(\d+)$/, 'whStore'],
  [/^\/warehouse\/requests$/, 'whRequests'], [/^\/warehouse\/scan$/, 'whScan'],
  [/^\/warehouse\/dispense(?:\/(\d+))?$/, 'whDispense'],
  [/^\/plan(?:\/(\d{4}-\d{2}-\d{2}))?$/, 'plan'], [/^\/now$/, 'now'], [/^\/orders$/, 'orders'],
  [/^\/kitchen(?:\/(\d{4}-\d{2}-\d{2}))?$/, 'kitchen'],
  [/^\/admin(?:\/(menu|sections|families|people|settings))?$/, 'admin'], [/^\/me$/, 'me'],
];
let lastHash = location.hash;
let ignoreHash = false;

window.addEventListener('hashchange', () => {
  if (ignoreHash) { ignoreHash = false; return; }
  if (S.view && S.view.isDirty && S.view.isDirty() && !confirm('You have unsaved changes. Leave without saving?')) {
    ignoreHash = true;
    location.hash = lastHash;
    return;
  }
  route();
});
window.addEventListener('beforeunload', (e) => {
  if (S.view && S.view.isDirty && S.view.isDirty()) { e.preventDefault(); e.returnValue = ''; }
});

function go(path) { location.hash = '#' + path; }
function openUrl(url) {
  const u = new URL(url || '/', location.origin);
  if (u.origin === location.origin && u.pathname === '/') go((u.hash || '#/').slice(1));
  else location.href = u.href;
}

async function route() {
  lastHash = location.hash;
  let path = (location.hash.replace(/^#/, '') || '/').split('?')[0];
  if (!S.user) {
    const want = S.boot.setupNeeded ? '/setup' : '/login';
    if (path !== want) { ignoreHash = location.hash !== '#' + want; go(want); path = want; }
  } else if (path === '/login' || path === '/setup' || (path === '/food' && !canOrder())
             || (path === '/warehouse' && !S.user.houseId)) {
    path = path === '/warehouse' ? '/warehouse/main' : path === '/food' ? (isKitchen() ? '/kitchen' : '/') : '/';
    ignoreHash = true;
    go(path);
  }
  let name = 'launcher';
  let args = [];
  for (const [re, n] of ROUTES) {
    const m = path.match(re);
    if (m) { name = n; args = m.slice(1); break; }
  }
  S.actions = {}; S.inputs = {}; S.forms = {}; S.view = null;
  const seq = ++S.seq;
  if (S.user) updateNav(path);
  window.scrollTo(0, 0);
  try {
    await VIEWS[name](seq, ...args);
  } catch (e) {
    if (seq === S.seq) {
      paint(seq, `<div class="empty"><div class="em">😕</div><p>${esc(e.message)}</p><p style="margin-top:12px">
        <button class="btn secondary" data-act="retry">Try again</button></p></div>`);
      S.actions.retry = () => route();
    }
  }
}

document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]');
  if (!el || el.closest('.overlay')) return;
  const fn = S.actions[el.dataset.act] || GLOBAL_ACTIONS[el.dataset.act];
  if (fn) { e.preventDefault(); fn(el, e); }
});
for (const type of ['input', 'change']) {
  document.addEventListener(type, (e) => {
    const el = e.target.closest(type === 'input' ? '[data-in]' : '[data-ch]');
    if (!el || el.closest('.overlay')) return;
    const fn = S.inputs[type === 'input' ? el.dataset.in : el.dataset.ch];
    if (fn) fn(el, e);
  });
}
document.addEventListener('submit', (e) => {
  const f = e.target.closest('form[data-form]');
  if (!f || f.closest('.overlay')) return;
  e.preventDefault();
  const fn = S.forms[f.dataset.form];
  if (fn) fn(f, e);
});

const GLOBAL_ACTIONS = {
  notifs: () => openNotifications(),
  reload: () => location.reload(),
};

/* ============================== polling & push ============================== */
function startPolling() {
  if (S.pollTimer) return;
  S.pollTimer = setInterval(poll, 15000);
  poll();
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && S.user) poll(); });

async function poll() {
  if (!S.user || document.hidden) return;
  try {
    const p = await api('/poll');
    S.boot.kitchen = p.kitchen;
    S.boot.today = p.today;
    if (p.latest) {
      if (S.lastNotifId !== null && p.latest.id > S.lastNotifId) {
        toast(p.latest.title, { onClick: () => openUrl(p.latest.url) });
      }
      S.lastNotifId = p.latest.id;
    } else if (S.lastNotifId === null) {
      S.lastNotifId = 0;
    }
    S.unread = p.unread;
    updateBadge();
    let changed = p.version !== S.version;
    if (S.whVersion !== undefined && p.warehouseVersion !== S.whVersion) changed = true;
    S.whVersion = p.warehouseVersion;
    S.version = p.version;
    if (p.menuVersion !== S.menuVersion) {  // dishes or sections were edited: fetch the new menu
      S.menuVersion = p.menuVersion;
      await loadMenu();
      changed = true;
    }
    if (changed && S.view && S.view.refresh && !(S.view.isDirty && S.view.isDirty())) S.view.refresh();
  } catch (e) { /* offline: try again next tick */ }
}

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('/sw.js').catch(() => {});
  navigator.serviceWorker.addEventListener('message', (e) => {
    if (e.data && e.data.type === 'open') openUrl(e.data.url);
    if (e.data && e.data.type === 'refresh') poll();
  });
}

function b64ToBytes(s) {
  const pad = '='.repeat((4 - (s.length % 4)) % 4);
  const raw = atob((s + pad).replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}
const isIOS = () => /iPad|iPhone|iPod/.test(navigator.userAgent);
const isStandalone = () => window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;

async function pushState() {
  if (!window.isSecureContext) return 'insecure';
  if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) return 'unsupported';
  if (Notification.permission === 'denied') return 'denied';
  try {
    const reg = await navigator.serviceWorker.getRegistration();
    const sub = reg && await reg.pushManager.getSubscription();
    return sub ? 'on' : 'off';
  } catch (e) { return 'off'; }
}

async function enablePush() {
  const st = await pushState();
  if (st === 'insecure') throw new Error('Notifications need a secure (https) address for Stack House.');
  if (st === 'unsupported') {
    throw new Error(isIOS() && !isStandalone()
      ? 'On iPhone: tap Share → “Add to Home Screen”, open Stack House from there, then turn on notifications.'
      : 'This browser does not support notifications.');
  }
  const perm = await Notification.requestPermission();
  if (perm !== 'granted') throw new Error('Notifications are blocked. Allow them in your browser settings.');
  const reg = await navigator.serviceWorker.ready;
  let sub = await reg.pushManager.getSubscription();
  if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToBytes(S.boot.vapidPublicKey) });
  await api('/push/subscribe', { method: 'POST', body: { subscription: sub.toJSON() } });
}

async function disablePush() {
  const reg = await navigator.serviceWorker.getRegistration();
  const sub = reg && await reg.pushManager.getSubscription();
  if (sub) {
    await api('/push/unsubscribe', { method: 'POST', body: { endpoint: sub.endpoint } }).catch(() => {});
    await sub.unsubscribe();
  }
}

/* sound for the kitchen */
let audioCtx;
const soundOn = () => store.get('sh.sound') === '1';
function chime() {
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    const t = audioCtx.currentTime;
    [880, 1175, 1568, 1175, 1568].forEach((f, i) => {
      const o = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      const s = t + i * 0.17;
      o.type = 'sine';
      o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, s);
      g.gain.exponentialRampToValueAtTime(0.35, s + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, s + 0.45);
      o.connect(g).connect(audioCtx.destination);
      o.start(s);
      o.stop(s + 0.5);
    });
    if (navigator.vibrate) navigator.vibrate([300, 120, 300]);
  } catch (e) { /* audio not available */ }
}

/* ============================== notifications sheet ============================== */
async function openNotifications() {
  const sheet = openSheet({
    title: 'Notifications',
    body: '<div class="loading"><span class="spinner"></span></div>',
    actions: {
      open: (el, _e, s) => {
        api('/notifications/read', { method: 'POST', body: { ids: [Number(el.dataset.id)] } }).then(poll).catch(() => {});
        s.close();
        openUrl(el.dataset.url);
      },
      readall: async (_el, _e, s) => {
        await api('/notifications/read', { method: 'POST', body: { all: true } }).catch(fail);
        S.unread = 0;
        updateBadge();
        $$('.notif.unread', s.el).forEach((n) => n.classList.remove('unread'));
      },
    },
  });
  try {
    const { notifications } = await api('/notifications');
    if (!notifications.length) {
      sheet.body('<div class="empty"><div class="em">🔔</div><p>No notifications yet.</p></div>');
      return;
    }
    sheet.body(`<div class="list">${notifications.map((n) => `
      <a class="notif ${n.read ? '' : 'unread'}" data-sact="open" data-id="${n.id}" data-url="${esc(n.url)}" href="#">
        <div class="grow"><div class="nt">${esc(n.title)}</div>${n.body ? `<div class="nb">${esc(n.body)}</div>` : ''}
        <div class="tiny muted" style="margin-top:2px">${esc(ago(n.createdAt))}</div></div></a>`).join('')}</div>`);
    if (notifications.some((n) => !n.read)) sheet.foot('<button class="btn secondary" data-sact="readall">Mark all as read</button>');
  } catch (e) {
    sheet.body(`<p class="err">${esc(e.message)}</p>`);
  }
}

/* ============================== dish picking (shared) ============================== */
function itemInfo(it) {
  const dish = S.dishById.get(it.dishId);
  const catName = dish ? (catById(dish.categoryId) || {}).name : it.category;
  return { dish, name: dish ? dish.name : it.name, catName: catName || 'Other' };
}

function pickedHtml(items, key, readonly) {
  if (!items.length) return '';
  const order = S.menu.categories.map((c) => c.name);
  const groups = {};
  items.forEach((it) => {
    const info = itemInfo(it);
    (groups[info.catName] = groups[info.catName] || []).push({ it, info });
  });
  const cats = Object.keys(groups).sort((a, b) => {
    const ia = order.indexOf(a); const ib = order.indexOf(b);
    return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
  });
  return `<div class="picked">${cats.map((c) => {
    const cat = catByName(c);
    return `<div class="pk-cat">${esc(cat ? cat.icon : '🍽️')} ${esc(c)}</div>${groups[c].map(({ it, info }) => `
      <div class="pk-row"><div class="thumb">${dishThumb(info.dish, info.catName)}</div>
        <div class="grow"><div class="pk-name">${esc(info.name)}</div></div>
        ${readonly
          ? `<span class="pill">${icon('people')} ${it.servings}</span>`
          : `<div class="stepper">
              <button data-act="dec" data-k="${key}" data-d="${it.dishId}" aria-label="Fewer people">${icon(it.servings <= 1 ? 'trash' : 'minus')}</button>
              <div class="val">${it.servings}<small>${it.servings === 1 ? 'person' : 'people'}</small></div>
              <button data-act="inc" data-k="${key}" data-d="${it.dishId}" aria-label="More people">${icon('plus')}</button>
            </div>`}
      </div>`).join('')}`;
  }).join('')}</div>`;
}

function stepItem(target, dishId, delta) {
  const i = target.items.findIndex((x) => x.dishId === dishId);
  if (i < 0) return;
  const next = target.items[i].servings + delta;
  if (next < 1) target.items.splice(i, 1);
  else target.items[i].servings = Math.min(99, next);
}

function openPicker(target, title, people, onChange) {
  let cat = 'all';
  let q = '';
  const sheet = openSheet({
    title,
    body: `<div class="search">${icon('search')}<input class="input" id="pk-q" type="search" placeholder="Search dishes" autocomplete="off"></div>
           <div class="chips" id="pk-cats"></div><div class="dish-grid" id="pk-grid"></div>`,
    foot: '<span class="muted small grow" id="pk-count"></span><button class="btn" data-sact="close">Done</button>',
    actions: {
      cat: (el) => { cat = el.dataset.c; draw(); },
      toggle: (el) => {
        const id = Number(el.dataset.d);
        const i = target.items.findIndex((x) => x.dishId === id);
        if (i >= 0) target.items.splice(i, 1);
        else target.items.push({ dishId: id, servings: people, note: '' });
        draw();
        onChange();
      },
    },
    onClose: onChange,
  });
  $('#pk-q', sheet.el).addEventListener('input', (e) => { q = e.target.value.trim().toLowerCase(); draw(); });

  function draw() {
    const cats = S.menu.categories.filter((c) => S.menu.dishes.some((d) => d.categoryId === c.id));
    $('#pk-cats', sheet.el).innerHTML = [`<button class="chip ${cat === 'all' ? 'active' : ''}" data-sact="cat" data-c="all">All</button>`]
      .concat(cats.map((c) => `<button class="chip ${String(c.id) === cat ? 'active' : ''}" data-sact="cat" data-c="${c.id}">${esc(c.icon)} ${esc(c.name)}</button>`)).join('');
    const picked = new Set(target.items.map((x) => x.dishId));
    const list = S.menu.dishes.filter((d) => (cat === 'all' || String(d.categoryId) === cat)
      && (!q || d.name.toLowerCase().includes(q) || d.description.toLowerCase().includes(q)));
    const order = new Map(S.menu.categories.map((c, i) => [c.id, i]));
    list.sort((a, b) => (order.get(a.categoryId) - order.get(b.categoryId)) || (a.sortOrder - b.sortOrder) || a.name.localeCompare(b.name));
    $('#pk-grid', sheet.el).innerHTML = list.length ? list.map((d) => `
      <button class="dish-card ${picked.has(d.id) ? 'on' : ''}" data-sact="toggle" data-d="${d.id}" aria-pressed="${picked.has(d.id)}">
        <div class="ph">${dishThumb(d)}</div><span class="tick">${icon(picked.has(d.id) ? 'check' : 'plus')}</span>
        <div class="dc-body"><div class="dc-name">${esc(d.name)}</div>${d.description ? `<div class="dc-desc">${esc(d.description)}</div>` : ''}</div>
      </button>`).join('')
      : `<div class="empty" style="grid-column:1/-1">${S.menu.dishes.length ? 'No dishes match.' : 'The menu is empty. An admin can add dishes.'}</div>`;
    $('#pk-count', sheet.el).textContent = target.items.length ? `${plural(target.items.length, 'dish', 'dishes')} selected` : 'Tap dishes to add them';
  }
  draw();
}

function houseSwitcher() {
  if (!S.user.isAdmin || S.boot.houses.length < 2) return '';
  return `<div class="chips" style="margin-bottom:10px"><span class="pill">Ordering for</span>${S.boot.houses.map((h) => `
    <button class="chip ${h.id === actHouse().id ? 'active' : ''}" data-act="house" data-h="${h.id}">
      <span class="dot" style="--c:${esc(h.color)}"></span>${esc(h.name)}</button>`).join('')}</div>`;
}

const URGENT_STATUS = {
  pending: ['warn', 'Waiting for the kitchen'],
  accepted: ['info', 'Being prepared'],
  ready: ['ok', 'Ready'],
  delivered: ['', 'Delivered'],
  declined: ['danger', 'Declined'],
  cancelled: ['', 'Cancelled'],
};
function urgentPill(o) {
  const [cls, label] = URGENT_STATUS[o.status] || ['', o.status];
  return `<span class="pill ${cls}">${esc(label)}${o.status === 'accepted' && o.eta ? ` · ~${esc(o.eta)}` : ''}</span>`;
}
function itemsList(items) {
  if (!items.length) return '';
  return `<ul class="order-items">${items.map((i) => `<li><span>${esc(i.name)}</span><span class="q">${icon('people')} ${i.servings}</span></li>`).join('')}</ul>`;
}
function urgentCardHtml(o, { mine = true } = {}) {
  return `<div class="card urgent-card" style="--c:${esc(o.houseColor)}">
    <div class="row between wrap"><div class="row">${urgentPill(o)}<span class="small muted">${esc(ago(o.createdAt))}</span></div>
      ${mine && o.status === 'pending' ? `<button class="btn sm danger-ghost" data-act="cancel-urgent" data-id="${o.id}">Cancel</button>` : ''}</div>
    ${itemsList(o.items)}
    ${o.notes ? `<div class="note">“${esc(o.notes)}”</div>` : ''}
    <div class="small muted" style="margin-top:8px">Needed: ${esc(o.neededBy || 'ASAP')} · by ${esc(o.createdBy || '—')}</div>
    ${o.chefNote ? `<div class="banner info" style="margin-top:8px">${icon('pot')}<div>Chef: ${esc(o.chefNote)}</div></div>` : ''}
  </div>`;
}

function mealSummary(order) {
  if (!order) return null;
  if (order.status === 'skipped') return 'Not needed';
  return order.items.map((i) => `${i.name} · ${i.servings}`).join(', ');
}

/* ============================== views ============================== */
const VIEWS = {};

/* ---------- login & setup ---------- */
VIEWS.login = async (seq) => {
  paint(seq, `<div class="auth"><div class="card auth-card stack-lg">
    <div class="center"><img class="auth-logo" src="/static/icons/icon-192.png" alt="">
      <h1>Stack House</h1><p class="muted">Central kitchen orders</p></div>
    <form class="form-grid" data-form="login" autocomplete="on">
      <div class="field"><label for="lu">Username</label>
        <input class="input" id="lu" name="username" autocomplete="username" autocapitalize="none" spellcheck="false" required></div>
      <div class="field"><label for="lp">Password</label>
        <input class="input" id="lp" name="password" type="password" autocomplete="current-password" required></div>
      <div class="err" id="login-err"></div>
      <button class="btn big block" type="submit">Log in</button>
    </form>
    <p class="muted small center">Forgot your password? Ask a Stack House admin to reset it.</p>
  </div></div>`);
  $('#lu').focus();
  S.forms.login = async (f) => {
    const btn = $('button[type=submit]', f);
    busy(btn, true, 'Logging in…');
    try {
      await api('/login', { method: 'POST', body: { username: f.username.value, password: f.password.value } });
      await boot();
    } catch (e) {
      $('#login-err').textContent = e.message;
      busy(btn, false);
    }
  };
};

VIEWS.setup = async (seq) => {
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  paint(seq, `<div class="auth"><div class="card auth-card stack-lg" style="max-width:460px">
    <div class="center"><img class="auth-logo" src="/static/icons/icon-192.png" alt="">
      <h1>Welcome to Stack House</h1><p class="muted">Create the first admin account to get started.</p></div>
    <form class="form-grid" data-form="setup">
      <div class="field"><label for="sn">Your name</label><input class="input" id="sn" name="name" maxlength="60" required></div>
      <div class="field"><label for="sh">Your family</label><select class="input" id="sh" name="house">
        ${S.boot.houses.map((h) => `<option value="${h.id}">${esc(h.name)}</option>`).join('')}</select></div>
      <div class="field"><label for="su">Username</label>
        <input class="input" id="su" name="username" autocomplete="username" autocapitalize="none" spellcheck="false" required></div>
      <div class="field"><label for="sp">Password (at least 6 characters)</label>
        <input class="input" id="sp" name="password" type="password" autocomplete="new-password" minlength="6" required></div>
      <label class="switch"><input type="checkbox" name="sample" checked> Start with a sample menu (you can edit it later)</label>
      <p class="small muted">Kitchen timezone: <b>${esc(tz)}</b> (from this device — change it later in Admin → Settings).</p>
      <div class="err" id="setup-err"></div>
      <button class="btn big block" type="submit">Create account</button>
    </form></div></div>`);
  S.forms.setup = async (f) => {
    const btn = $('button[type=submit]', f);
    busy(btn, true, 'Setting up…');
    try {
      await api('/setup', { method: 'POST', body: {
        name: f.name.value, username: f.username.value, password: f.password.value,
        houseId: Number(f.house.value), sampleMenu: f.sample.checked, timezone: tz,
      } });
      await boot();
      go('/admin/people');
      toast('All set! Now add the other family members and the chef.');
    } catch (e) {
      $('#setup-err').textContent = e.message;
      busy(btn, false);
    }
  };
};

/* ---------- home ---------- */
VIEWS.home = async (seq) => {
  S.actHouse = S.user.houseId;
  const [{ days }, ords, push] = await Promise.all([api('/days'), api('/orders'), pushState()]);
  const today = S.boot.today;
  const tomorrow = addDays(today, 1);
  const td = days.find((d) => d.date === today);
  const tm = days.find((d) => d.date === tomorrow);
  const active = ords.urgent.filter((o) => ['pending', 'accepted', 'ready'].includes(o.status));
  const k = S.boot.kitchen;
  const hr = new Date().getHours();
  const hello = hr < 12 ? 'Good morning' : hr < 17 ? 'Good afternoon' : 'Good evening';
  const kitchenPill = k.open
    ? `<span class="pill ok">${icon('pot')} Kitchen open until ${esc(k.until)}</span>`
    : `<span class="pill">${icon('clock')} Kitchen closed${k.nextOpen ? ` · opens ${esc(dayLabel(k.nextOpen.date).toLowerCase())} ${esc(k.nextOpen.time)}` : ''}</span>`;

  const mealLines = (day) => mealsOn().map((m) => {
    const o = day.meals[m];
    const what = o ? mealSummary(o) : null;
    return `<div class="meal-line"><div class="meal-ico ${m}">${icon(m === 'lunch' ? 'sun' : 'moon')}</div>
      <div class="grow"><div class="row between"><b>${cap(m)}</b><span class="small muted">${esc(mealTime(m))}</span></div>
      <div class="what">${what ? esc(what) : '<span style="color:var(--warn)">Not chosen yet</span>'}</div></div></div>`;
  }).join('');

  let tomorrowCard;
  if (!tm || !tm.open) {
    tomorrowCard = `<div class="card"><div class="card-head"><h2>Tomorrow · ${esc(fmtDay(tomorrow))}</h2></div>
      <p class="muted">The kitchen is closed tomorrow.</p></div>`;
  } else {
    const anySet = Object.values(tm.meals).some(Boolean);
    const pill = tm.isSet ? `<span class="pill ok">${icon('check')} Set</span>`
      : tm.locked ? '<span class="pill danger">Missed</span>'
        : `<span class="pill warn">${anySet ? 'Not finished' : 'Not set yet'}</span>`;
    tomorrowCard = `<div class="card"><div class="card-head"><h2>Tomorrow · ${esc(fmtDay(tomorrow))}</h2>${pill}</div>
      ${mealLines(tm)}
      <div class="card-foot"><span class="small muted">${tm.locked ? `${icon('lock')} Locked — use Order now for changes` : `Choose before <b>${esc(tm.lockAt)}</b>`}</span>
        <a class="btn ${tm.isSet ? 'secondary' : ''}" href="#/plan/${tomorrow}">${tm.locked ? 'View' : tm.isSet ? 'Edit' : 'Plan tomorrow'}</a></div></div>`;
  }
  const todayHas = td && td.open && Object.values(td.meals).some(Boolean);
  const todayCard = todayHas ? `<div class="card"><div class="card-head"><h2>Today</h2><a class="small" href="#/plan/${today}">Details</a></div>${mealLines(td)}</div>` : '';

  const strip = `<div class="days">${days.map((d) => {
    const cls = !d.open ? 'closed' : d.isSet ? 'set' : Object.values(d.meals).some(Boolean) ? 'partial' : '';
    return `<a class="day ${cls}" href="#/plan/${d.date}"><div class="dw">${esc(fmtDay(d.date, { weekday: 'short' }))}</div>
      <div class="dn">${Number(d.date.slice(8))}</div><div class="ds">${!d.open ? '–' : d.isSet ? icon('check') : cls === 'partial' ? '●' : ''}</div></a>`;
  }).join('')}</div>`;

  const pushCta = push === 'off' && store.get('sh.pushAsk') !== 'no' ? `
    <div class="card notify-cta"><div class="meal-ico">${icon('bell')}</div>
      <div class="grow"><b>Get reminders on this device</b><div class="small muted">We'll remind you to choose tomorrow's food and tell you when your order is ready.</div></div>
      <button class="btn sm" data-act="push-on">Turn on</button><button class="icon-btn" data-act="push-no" aria-label="Not now">${icon('x')}</button></div>` : '';

  const nowCard = `<div class="card now-card"><div class="big-ico">${icon('bolt')}</div>
    <div class="grow"><b>Need something now?</b><div class="small muted">For food outside the lunch and dinner plan.</div></div>
    <a class="btn" href="#/now" ${k.open || !S.boot.settings.urgentOnlyWhenOpen ? '' : 'aria-disabled="true"'}>Order now</a></div>`;

  if (!paint(seq, `
    <div class="hello"><div><div class="eyebrow">${esc(myHouse().name)} family</div><h1>${hello}, ${esc(S.user.name.split(' ')[0])}</h1></div>${kitchenPill}</div>
    <div class="stack">
      ${active.length ? `<div class="section-title" style="margin-top:0"><h2>Your order now requests</h2></div>${active.map((o) => urgentCardHtml(o)).join('')}` : ''}
      ${pushCta}${tomorrowCard}${todayCard}
      <div class="card"><div class="card-head"><h2>Plan ahead</h2><span class="small muted">Tap a day</span></div>${strip}</div>
      ${nowCard}
    </div>`)) return;
  S.actions['push-on'] = async () => { try { await enablePush(); toast('Notifications are on for this device ✓'); route(); } catch (e) { fail(e); } };
  S.actions['push-no'] = () => { store.set('sh.pushAsk', 'no'); route(); };
  S.actions['cancel-urgent'] = cancelUrgent;
  S.view = { refresh: () => VIEWS.home(S.seq) };
};

async function cancelUrgent(el) {
  if (!(await ask({ title: 'Cancel this order?', message: 'The kitchen will be told it is cancelled.', ok: 'Cancel order', danger: true }))) return;
  try {
    await api(`/urgent/${el.dataset.id}/cancel`, { method: 'POST', body: {} });
    toast('Order cancelled');
    if (S.view && S.view.refresh) S.view.refresh();
  } catch (e) { fail(e); }
}

/* ---------- plan meals ---------- */
VIEWS.plan = async (seq, date) => {
  if (!S.actHouse) S.actHouse = S.user.houseId;
  const { days } = await api('/days' + houseQuery());
  if (!date) {
    const tomorrow = addDays(S.boot.today, 1);
    const pick = days.find((d) => d.date >= tomorrow && d.open && !d.locked) || days.find((d) => d.open && !d.locked);
    date = pick ? pick.date : tomorrow;
    ignoreHash = true;
    location.replace(`#/plan/${date}`);
    lastHash = location.hash;
  }
  let plan = days.find((d) => d.date === date);
  if (!plan) plan = await api(`/plan/${date}` + houseQuery());
  if (seq !== S.seq) return;

  const P = { plan, meals: {}, snapshot: '' };
  const load = (p) => {
    P.plan = p;
    P.meals = {};
    mealsOn().forEach((m) => {
      const o = p.meals[m];
      P.meals[m] = {
        need: o ? o.status === 'ordered' : null,
        items: o && o.status === 'ordered' ? o.items.filter((i) => i.dishId).map((i) => ({ dishId: i.dishId, servings: i.servings, note: i.note, name: i.name, category: i.category })) : [],
        notes: o ? o.notes : '',
      };
    });
    P.snapshot = JSON.stringify(P.meals);
  };
  load(plan);
  const dirty = () => JSON.stringify(P.meals) !== P.snapshot;
  const inWindow = days.some((d) => d.date === date);
  const editable = () => inWindow && P.plan.open && (!P.plan.locked || S.user.isAdmin);
  const people = () => actHouse().people || 4;

  function saveBarHtml() {
    const msg = dirty() ? 'You have unsaved changes'
      : P.plan.isSet ? 'Saved — the chef can see your plan ✓' : 'Choose for each meal, then save';
    return `<div class="grow small">${msg}</div><button class="btn" data-act="save" ${dirty() ? '' : 'disabled'}>Save plan</button>`;
  }
  function mealCard(m) {
    const st = P.meals[m];
    const ed = editable();
    const o = P.plan.meals[m];
    const badge = o ? (o.status === 'ordered' ? '<span class="pill ok">Ordered</span>' : '<span class="pill">Not needed</span>')
      : '<span class="pill warn">Not set</span>';
    let body = '';
    if (ed) {
      body += `<div class="seg" role="group" aria-label="Do you need ${m}?">
        <button data-act="need" data-m="${m}" data-v="1" class="${st.need === true ? 'on yes' : ''}" aria-pressed="${st.need === true}">${icon('check')} Yes, ${m} please</button>
        <button data-act="need" data-m="${m}" data-v="0" class="${st.need === false ? 'on' : ''}" aria-pressed="${st.need === false}">No ${m}</button></div>`;
    }
    if (st.need === true) {
      body += pickedHtml(st.items, m, !ed);
      if (ed) body += `<button class="add-dishes" data-act="pick" data-m="${m}">${icon('plus')} ${st.items.length ? 'Add more dishes' : 'Choose dishes'}</button>`;
      else if (!st.items.length) body += '<p class="muted">No dishes.</p>';
    } else if (st.need === false) {
      body += `<p class="muted">No ${m} for the ${esc(actHouse().name)} family on this day.</p>`;
    } else if (!ed) {
      body += '<p class="muted">Not set.</p>';
    }
    if (ed && st.need !== null) {
      body += `<div class="field"><label for="notes-${m}">Notes for the chef (optional)</label>
        <textarea class="input" id="notes-${m}" data-in="notes" data-m="${m}" maxlength="500" rows="2" placeholder="e.g. less spicy, one plate without nuts">${esc(st.notes)}</textarea></div>`;
    } else if (st.notes) {
      body += `<div class="note">“${esc(st.notes)}”</div>`;
    }
    const by = o && o.updatedBy ? `<div class="tiny muted">Last changed by ${esc(o.updatedBy)} · ${esc(ago(o.updatedAt))}</div>` : '';
    return `<section class="card meal-card"><div class="mc-head"><div class="meal-ico ${m}">${icon(m === 'lunch' ? 'sun' : 'moon')}</div>
      <div class="grow"><h2>${cap(m)}</h2><div class="small muted">Served at ${esc(mealTime(m))}</div></div>${badge}</div>
      <div class="mc-body">${body}${by}</div></section>`;
  }
  function draw() {
    const p = P.plan;
    let banner = '';
    if (!p.open) banner = `<div class="banner">${icon('info')}<div>The kitchen is closed on this day.</div></div>`;
    else if (!inWindow) banner = `<div class="banner">${icon('lock')}<div>This day can't be changed anymore.</div></div>`;
    else if (p.locked && S.user.isAdmin) banner = `<div class="banner warn">${icon('lock')}<div>Orders for this day are locked. As an admin you can still change them — the chef will get a <b>late change</b> alert.</div></div>`;
    else if (p.locked) banner = `<div class="banner">${icon('lock')}<div>Orders for this day are locked. Need something extra? <a href="#/now">Order now</a>.</div></div>`;
    else banner = `<div class="banner info">${icon('clock')}<div>You can change this until <b>${esc(p.lockAt)}</b>.</div></div>`;

    const strip = `<div class="days">${days.map((d) => {
      const cls = [d.date === date ? 'active' : '', !d.open ? 'closed' : d.isSet ? 'set' : Object.values(d.meals).some(Boolean) ? 'partial' : ''].join(' ');
      return `<a class="day ${cls}" href="#/plan/${d.date}"><div class="dw">${esc(d.date === S.boot.today ? 'Today' : fmtDay(d.date, { weekday: 'short' }))}</div>
        <div class="dn">${Number(d.date.slice(8))}</div><div class="ds">${!d.open ? '–' : d.isSet ? icon('check') : cls.includes('partial') ? '●' : ''}</div></a>`;
    }).join('')}</div>`;

    paint(S.seq, `
      <div class="page-head"><div><div class="eyebrow">Plan meals · ${esc(actHouse().name)} family</div>
        <h1>${esc(dayLabel(date))}</h1><div class="muted">${esc(fullDay(date))}</div></div></div>
      ${houseSwitcher()}${strip}
      <div class="stack" style="margin-top:6px">${banner}${p.open ? mealsOn().map(mealCard).join('') : ''}</div>
      ${editable() ? `<div class="save-bar" id="save-bar">${saveBarHtml()}</div>` : ''}`);
    centerActiveDay();
  }
  const refreshBar = () => { const b = $('#save-bar'); if (b) b.innerHTML = saveBarHtml(); };

  draw();
  S.actions.need = (el) => {
    const st = P.meals[el.dataset.m];
    st.need = el.dataset.v === '1';
    draw();
    if (st.need && !st.items.length) S.actions.pick(el);
  };
  S.actions.pick = (el) => {
    const m = el.dataset.m;
    openPicker(P.meals[m], `${cap(m)} · ${fmtDay(date)}`, people(), () => draw());
  };
  S.actions.inc = (el) => { stepItem(P.meals[el.dataset.k], Number(el.dataset.d), 1); draw(); };
  S.actions.dec = (el) => { stepItem(P.meals[el.dataset.k], Number(el.dataset.d), -1); draw(); };
  S.actions.house = (el) => {
    if (dirty() && !confirm('Discard your unsaved changes?')) return;
    S.actHouse = Number(el.dataset.h);
    P.snapshot = JSON.stringify(P.meals);
    VIEWS.plan(S.seq, date);
  };
  S.inputs.notes = (el) => { P.meals[el.dataset.m].notes = el.value; refreshBar(); };
  S.actions.save = async (el) => {
    const payload = {};
    for (const m of mealsOn()) {
      const st = P.meals[m];
      if (st.need === null) continue;
      if (st.need && !st.items.length) { toast(`Pick at least one dish for ${m}, or choose “No ${m}”.`, { error: true }); return; }
      payload[m] = { need: st.need, notes: st.notes, items: st.need ? st.items.map(({ dishId, servings, note }) => ({ dishId, servings, note })) : [] };
    }
    busy(el, true);
    try {
      const body = { meals: payload };
      if (S.actHouse !== S.user.houseId) body.houseId = S.actHouse;
      const res = await api(`/plan/${date}`, { method: 'PUT', body });
      const i = days.findIndex((d) => d.date === date);
      if (i >= 0) days[i] = res;
      load(res);
      draw();
      toast(res.isSet ? 'Saved — the chef has been notified ✓' : 'Saved');
    } catch (e) {
      busy(el, false);
      fail(e);
    }
  };
  S.view = {
    isDirty: dirty,
    refresh: () => { if (!dirty()) VIEWS.plan(S.seq, date); },
  };
};

/* ---------- order now ---------- */
VIEWS.now = async (seq) => {
  if (!S.actHouse) S.actHouse = S.user.houseId;
  const ords = await api('/orders' + houseQuery());
  const U = S.nowDraft;
  const active = () => ords.urgent.filter((o) => ['pending', 'accepted', 'ready'].includes(o.status));
  const k = S.boot.kitchen;
  const closed = !k.open && S.boot.settings.urgentOnlyWhenOpen;

  function draw() {
    const whens = [['ASAP', 'As soon as possible'], ['in 30 min', 'In 30 min'], ['in 1 hour', 'In 1 hour'], ['time', 'At a time']];
    const form = closed
      ? `<div class="banner danger">${icon('clock')}<div>The kitchen is closed right now${k.nextOpen ? ` — it opens ${esc(dayLabel(k.nextOpen.date).toLowerCase())} at <b>${esc(k.nextOpen.time)}</b>` : ''}.</div></div>`
      : `<div class="card stack">
          <div class="row between"><h2>What do you need?</h2><span class="pill ok">${icon('pot')} Open until ${esc(k.until)}</span></div>
          ${pickedHtml(U.items, 'now', false)}
          <button class="add-dishes" data-act="pick">${icon('plus')} ${U.items.length ? 'Add more dishes' : 'Choose from the menu'}</button>
          <div class="field"><label for="now-notes">Anything else? (optional)</label>
            <textarea class="input" id="now-notes" data-in="notes" maxlength="500" rows="2" placeholder="e.g. tea for 6, sandwiches for the kids">${esc(U.notes)}</textarea></div>
          <div class="field"><span class="label">When do you need it?</span>
            <div class="chips">${whens.map(([v, l]) => `<button class="chip ${U.when === v ? 'active' : ''}" data-act="when" data-v="${v}">${l}</button>`).join('')}</div>
            ${U.when === 'time' ? `<input class="input time" type="time" data-in="time" value="${esc(U.time)}" aria-label="Time needed">` : ''}</div>
          <button class="btn big block" data-act="send">${icon('bolt')} Send to the kitchen</button>
        </div>`;
    const list = active();
    paint(S.seq, `
      <div class="page-head"><div><div class="eyebrow">Order now · ${esc(actHouse().name)} family</div><h1>Need food now?</h1>
        <div class="muted">Goes straight to the chef. For lunch and dinner, use <a href="#/plan">Plan</a>.</div></div></div>
      ${houseSwitcher()}
      <div class="stack">${form}
        ${list.length ? `<div class="section-title"><h2>In progress</h2><span class="count">${list.length}</span></div>${list.map((o) => urgentCardHtml(o)).join('')}` : ''}
      </div>`);
  }
  if (seq !== S.seq) return;
  draw();
  S.actions.pick = () => openPicker(U, 'Order now', actHouse().people || 4, draw);
  S.actions.inc = (el) => { stepItem(U, Number(el.dataset.d), 1); draw(); };
  S.actions.dec = (el) => { stepItem(U, Number(el.dataset.d), -1); draw(); };
  S.actions.when = (el) => { U.when = el.dataset.v; draw(); };
  S.actions.house = (el) => { S.actHouse = Number(el.dataset.h); VIEWS.now(S.seq); };
  S.actions['cancel-urgent'] = cancelUrgent;
  S.inputs.notes = (el) => { U.notes = el.value; };
  S.inputs.time = (el) => { U.time = el.value; };
  S.actions.send = async (el) => {
    if (!U.items.length && !U.notes.trim()) { toast('Pick a dish or write what you need.', { error: true }); return; }
    if (U.when === 'time' && !U.time) { toast('Choose the time you need it.', { error: true }); return; }
    busy(el, true, 'Sending…');
    try {
      const body = {
        items: U.items.map(({ dishId, servings, note }) => ({ dishId, servings, note })),
        notes: U.notes, neededBy: U.when === 'time' ? `at ${U.time}` : U.when,
      };
      if (S.actHouse !== S.user.houseId) body.houseId = S.actHouse;
      const order = await api('/urgent', { method: 'POST', body });
      ords.urgent.unshift(order);
      S.nowDraft = { items: [], notes: '', when: 'ASAP', time: '' };
      VIEWS.now(S.seq);
      toast('Sent! The chef has been notified 🚀');
    } catch (e) {
      busy(el, false);
      fail(e);
    }
  };
  S.view = { refresh: () => VIEWS.now(S.seq) };
};

/* ---------- orders ---------- */
VIEWS.orders = async (seq) => {
  if (!S.actHouse) S.actHouse = S.user.houseId;
  const o = await api('/orders' + houseQuery());
  const byDate = {};
  o.upcoming.forEach((x) => { (byDate[x.date] = byDate[x.date] || {})[x.meal] = x; });
  const upcoming = Object.keys(byDate).sort().map((d) => `
    <div class="card"><div class="card-head"><div><h2>${esc(dayLabel(d))}</h2><div class="small muted">${esc(fullDay(d))}</div></div>
      <a class="btn sm secondary" href="#/plan/${d}">Open</a></div>
      ${mealsOn().map((m) => {
        const x = byDate[d][m];
        return `<div class="meal-line"><div class="meal-ico ${m}">${icon(m === 'lunch' ? 'sun' : 'moon')}</div><div class="grow">
          <div class="row between"><b>${cap(m)}</b>${x ? (x.status === 'ordered' ? `<span class="pill ok">${plural(x.totalServings, 'serving')}</span>` : '<span class="pill">Not needed</span>') : '<span class="pill warn">Not set</span>'}</div>
          ${x && x.status === 'ordered' ? itemsList(x.items) : ''}${x && x.notes ? `<div class="note">“${esc(x.notes)}”</div>` : ''}</div></div>`;
      }).join('')}</div>`).join('');
  const past = o.past.length ? `<div class="card"><div class="list">${o.past.slice(0, 40).map((x) => `
    <div class="list-item"><div class="meal-ico ${x.meal}">${icon(x.meal === 'lunch' ? 'sun' : 'moon')}</div><div class="grow">
      <div class="row between"><b>${esc(fmtDay(x.date))} · ${cap(x.meal || '')}</b><span class="small muted">${x.status === 'ordered' ? plural(x.totalServings, 'serving') : 'Not needed'}</span></div>
      <div class="small muted">${esc(mealSummary(x))}</div></div></div>`).join('')}</div></div>` : '<p class="muted">Nothing in the last 30 days.</p>';

  if (!paint(seq, `
    <div class="page-head"><div><div class="eyebrow">${esc(actHouse().name)} family</div><h1>Orders</h1></div>
      <a class="btn secondary" href="#/plan">${icon('calendar')} Plan meals</a></div>
    ${houseSwitcher()}
    <div class="section-title" style="margin-top:4px"><h2>Order now requests</h2><span class="count">last 30 days</span></div>
    <div class="stack">${o.urgent.length ? o.urgent.slice(0, 20).map((x) => urgentCardHtml(x)).join('') : '<p class="muted">None yet.</p>'}</div>
    <div class="section-title"><h2>Coming up</h2></div>
    <div class="stack">${upcoming || `<div class="card empty"><div class="em">🗓️</div><p>Nothing planned yet.</p><p style="margin-top:10px"><a class="btn" href="#/plan">Plan meals</a></p></div>`}</div>
    <div class="section-title"><h2>Past meals</h2></div>${past}`)) return;
  S.actions['cancel-urgent'] = cancelUrgent;
  S.actions.house = (el) => { S.actHouse = Number(el.dataset.h); VIEWS.orders(S.seq); };
  S.view = { refresh: () => VIEWS.orders(S.seq) };
};

/* ---------- kitchen ---------- */
VIEWS.kitchen = async (seq, date) => {
  const data = await api('/kitchen' + (date ? `?date=${date}` : ''));
  if (seq !== S.seq) return;
  const day = data.day;
  date = day.date;

  // alert for new "order now" requests
  const pendingIds = data.urgent.filter((o) => o.status === 'pending').map((o) => o.id);
  if (S.knownUrgent && pendingIds.some((id) => !S.knownUrgent.has(id))) {
    if (soundOn()) chime();
  }
  S.knownUrgent = new Set(pendingIds);

  const urgentCard = (o) => {
    let actions = '';
    if (o.status === 'pending') {
      actions = `<select class="input" id="eta-${o.id}" aria-label="Ready in" style="width:auto;min-height:40px">
          ${['10 min', '15 min', '20 min', '30 min', '45 min', '1 hour'].map((v) => `<option ${v === '20 min' ? 'selected' : ''}>${v}</option>`).join('')}</select>
        <button class="btn sm ok" data-act="accept" data-id="${o.id}">${icon('check')} Accept</button>
        <button class="btn sm secondary" data-act="ready" data-id="${o.id}">Ready</button>
        <button class="btn sm danger-ghost" data-act="decline" data-id="${o.id}">Decline</button>`;
    } else if (o.status === 'accepted') {
      actions = `<button class="btn sm ok" data-act="ready" data-id="${o.id}">${icon('check')} Mark ready</button>
        <button class="btn sm secondary" data-act="delivered" data-id="${o.id}">Delivered</button>
        <button class="btn sm danger-ghost" data-act="decline" data-id="${o.id}">Decline</button>`;
    } else if (o.status === 'ready') {
      actions = `<button class="btn sm ok" data-act="delivered" data-id="${o.id}">${icon('check')} Delivered</button>`;
    }
    return `<div class="card urgent-card ${o.status}" style="--c:${esc(o.houseColor)}">
      <div class="row between wrap"><span class="house-tag"><span class="dot" style="--c:${esc(o.houseColor)}"></span>${esc(o.houseName)} family</span>${urgentPill(o)}</div>
      <div class="small muted" style="margin-top:2px">${esc(clockTime(o.createdAt))} (${esc(ago(o.createdAt))}) · by ${esc(o.createdBy || '—')} · needed <b>${esc(o.neededBy || 'ASAP')}</b></div>
      ${itemsList(o.items)}${o.notes ? `<div class="note">“${esc(o.notes)}”</div>` : ''}
      <div class="row wrap no-print" style="margin-top:12px">${actions}</div></div>`;
  };

  const houseChip = (h, m) => {
    const st = h.status || 'pending';
    const ic = st === 'ordered' ? icon('check') : st === 'skipped' ? icon('minus') : icon('clock');
    const label = st === 'ordered' ? `${h.order.totalServings}` : st === 'skipped' ? `No ${m}` : 'Not set';
    return `<div class="hs ${st}" title="${esc(h.name)}: ${esc(label)}"><span class="dot" style="--c:${esc(h.color)}"></span>${esc(h.name)}
      <span class="st small">${st === 'ordered' ? `${icon('people')}${label}` : `${ic}`}</span></div>`;
  };

  const mealBlock = (mb) => {
    const notSet = mb.houses.filter((h) => !h.status).length;
    const prep = mb.summary.length ? mb.summary.map((c) => {
      const cat = catByName(c.category);
      return `<div class="pk-cat">${esc(cat ? cat.icon : '🍽️')} ${esc(c.category)}</div>${c.dishes.map((d) => `
        <div class="prep-row"><div class="prep-total">${d.total}<small>${d.total === 1 ? 'person' : 'people'}</small></div>
          <div class="grow"><b>${esc(d.name)}</b><div class="by-house">${d.byHouse.map((b) => `<span><span class="dot" style="--c:${esc(b.color)}"></span>${esc(b.house)} ${b.servings}</span>`).join('')}</div>
          ${d.notes.map((n) => `<div class="small" style="color:var(--warn);margin-top:3px">✎ ${esc(n)}</div>`).join('')}</div></div>`).join('')}`;
    }).join('') : '<p class="muted">Nothing ordered for this meal yet.</p>';
    const notes = mb.houses.filter((h) => h.order && h.order.notes);
    const details = mb.houses.filter((h) => h.order).map((h) => `
      <div class="house-order" style="--c:${esc(h.color)}"><div class="row between"><b>${esc(h.name)}</b>
        <span class="small muted">${h.order.status === 'skipped' ? `No ${mb.meal}` : plural(h.order.totalServings, 'serving')}</span></div>
        ${h.order.status === 'ordered' ? itemsList(h.order.items) : ''}
        <div class="tiny muted" style="margin-top:4px">by ${esc(h.order.updatedBy || '—')} · ${esc(ago(h.order.updatedAt))}</div></div>`).join('');
    return `<section class="card">
      <div class="card-head"><div class="row"><div class="meal-ico ${mb.meal}">${icon(mb.meal === 'lunch' ? 'sun' : 'moon')}</div>
        <div><h2>${cap(mb.meal)}</h2><div class="small muted">Serve at ${esc(mb.time)}</div></div></div>
        <div class="meal-total"><span class="pill accent">${plural(mb.servings, 'serving')}</span>
          <span class="pill ${notSet ? 'warn' : 'ok'}">${mb.houses.length - notSet}/${mb.houses.length} families set</span></div></div>
      <div class="house-status">${mb.houses.map((h) => houseChip(h, mb.meal)).join('')}</div>
      ${notes.length ? `<div class="stack" style="margin-top:12px;gap:6px">${notes.map((h) => `<div class="note" style="margin:0"><b>${esc(h.name)}:</b> ${esc(h.order.notes)}</div>`).join('')}</div>` : ''}
      <h3 style="margin:18px 0 2px">Prep list</h3>${prep}
      ${details ? `<details class="orders-by-house" style="margin-top:12px"><summary>Orders by family</summary><div style="margin-top:8px">${details}</div></details>` : ''}
    </section>`;
  };

  const strip = `<div class="days">${data.days.map((d) => `
    <a class="day ${d.date === date ? 'active' : ''} ${d.open ? '' : 'closed'}" href="#/kitchen/${d.date}">
      <div class="dw">${esc(d.date === data.today ? 'Today' : fmtDay(d.date, { weekday: 'short' }))}</div>
      <div class="dn">${Number(d.date.slice(8))}</div><div class="ds">${d.open ? '' : '–'}</div></a>`).join('')}</div>`;

  const lockPill = !day.open ? '<span class="pill">Closed</span>'
    : day.locked ? `<span class="pill">${icon('lock')} Orders locked</span>`
      : `<span class="pill info">${icon('clock')} Families can change until ${esc(day.lockAt)}</span>`;

  if (!paint(seq, `
    <div class="page-head"><div><div class="eyebrow">Kitchen</div><h1>${esc(dayLabel(date))}</h1><div class="muted">${esc(fullDay(date))}</div></div>
      <div class="row no-print"><button class="btn secondary sm" data-act="sound">${icon(soundOn() ? 'volume' : 'mute')} Sound ${soundOn() ? 'on' : 'off'}</button>
        <button class="btn secondary sm" data-act="print">${icon('print')} Print</button></div></div>
    <div class="section-title" style="margin-top:4px"><h2>🚨 Order now requests</h2><span class="count">${data.urgent.length ? data.urgent.length + ' open' : ''}</span></div>
    <div class="k-grid cols">${data.urgent.length ? data.urgent.map(urgentCard).join('') : '<p class="muted">No open requests right now.</p>'}</div>
    ${data.urgentDone.length ? `<details style="margin-top:10px"><summary class="small muted" style="cursor:pointer">Finished today (${data.urgentDone.length})</summary>
      <div class="list" style="margin-top:6px">${data.urgentDone.map((o) => `<div class="list-item"><span class="dot" style="--c:${esc(o.houseColor)}"></span>
        <div class="grow"><b>${esc(o.houseName)}</b> <span class="small muted">${esc(o.items.map((i) => `${i.name} ×${i.servings}`).join(', ') || o.notes)}</span></div>${urgentPill(o)}</div>`).join('')}</div></details>` : ''}
    <div class="section-title"><h2>Meal plan</h2>${lockPill}</div>
    ${strip}
    <div class="k-grid cols" style="margin-top:8px">${day.open ? day.meals.map(mealBlock).join('') : '<div class="card empty"><div class="em">😴</div><p>The kitchen is closed on this day.</p></div>'}</div>`, true)) return;
  centerActiveDay();

  const setStatus = async (el, status, extra = {}) => {
    busy(el, true, '…');
    try {
      await api(`/urgent/${el.dataset.id}/status`, { method: 'POST', body: { status, ...extra } });
      VIEWS.kitchen(S.seq, date);
    } catch (e) { busy(el, false); fail(e); }
  };
  S.actions.accept = (el) => setStatus(el, 'accepted', { eta: $(`#eta-${el.dataset.id}`).value });
  S.actions.ready = (el) => setStatus(el, 'ready');
  S.actions.delivered = (el) => setStatus(el, 'delivered');
  S.actions.decline = async (el) => {
    const reason = await ask({ title: 'Decline this order?', message: 'Tell the family why (optional).', ok: 'Decline', danger: true, input: { placeholder: 'e.g. out of chicken, try in 1 hour' } });
    if (reason === null) return;
    setStatus(el, 'declined', { note: reason });
  };
  S.actions.sound = () => {
    store.set('sh.sound', soundOn() ? '0' : '1');
    if (soundOn()) chime();
    VIEWS.kitchen(S.seq, date);
  };
  S.actions.print = () => {
    $$('details.orders-by-house').forEach((d) => { d.open = true; });
    window.print();
  };
  S.view = { refresh: () => VIEWS.kitchen(S.seq, date) };
};

/* ---------- profile ---------- */
VIEWS.me = async (seq) => {
  const push = await pushState();
  const h = myHouse();
  const role = S.user.role === 'chef' ? 'Chef' : h ? `${h.name} family` : 'Member';
  const pushInfo = {
    on: [`<span class="pill ok">${icon('check')} On for this device</span>`, '<button class="btn sm secondary" data-act="push-test">Send a test</button><button class="btn sm ghost" data-act="push-off">Turn off</button>'],
    off: ['<span class="pill">Off on this device</span>', '<button class="btn sm" data-act="push-on">Turn on notifications</button>'],
    denied: ['<span class="pill danger">Blocked</span>', '<span class="small muted">Allow notifications for this site in your browser or phone settings, then reload.</span>'],
    unsupported: ['<span class="pill warn">Not available here</span>', `<span class="small muted">${isIOS() && !isStandalone()
      ? 'On iPhone/iPad: tap <b>Share</b> → <b>Add to Home Screen</b>, then open Stack House from your home screen and come back here.'
      : 'This browser does not support notifications. Try Chrome, Edge, Firefox or Safari.'}</span>`],
    insecure: ['<span class="pill warn">Needs https</span>', '<span class="small muted">Phone notifications only work when Stack House is opened over a secure https address. You will still see alerts here in the app.</span>'],
  }[push];

  if (!paint(seq, `
    <div class="page-head"><div><div class="eyebrow">My account</div><h1>${esc(S.user.name)}</h1>
      <div class="muted">@${esc(S.user.username)} · ${esc(role)}${S.user.isAdmin ? ' · Admin' : ''}</div></div></div>
    <div class="stack">
      <div class="card stack"><div class="row between wrap"><h2>${icon('bell')} Notifications</h2>${pushInfo[0]}</div>
        <p class="small muted">${S.user.role === 'chef' || S.user.kitchenAlerts
          ? 'You get an alert for every “Order now” request, when a family sets or changes its meals, and a summary when orders lock.'
          : 'You get a daily reminder to choose tomorrow\'s food, and updates on your “Order now” requests.'}</p>
        <div class="row wrap">${pushInfo[1]}</div></div>
      ${isKitchen() ? `<div class="card row between wrap"><div><h2>Kitchen sound</h2><p class="small muted">Play a chime on this device when an “Order now” request arrives while the Kitchen page is open.</p></div>
        <label class="switch"><input type="checkbox" data-ch="sound" ${soundOn() ? 'checked' : ''}> ${soundOn() ? 'On' : 'Off'}</label></div>` : ''}
      <form class="card form-grid" data-form="pw"><h2>Change password</h2>
        <div class="field"><label for="pw0">Current password</label><input class="input" id="pw0" name="current" type="password" autocomplete="current-password" required></div>
        <div class="form-grid two">
          <div class="field"><label for="pw1">New password</label><input class="input" id="pw1" name="new" type="password" autocomplete="new-password" minlength="6" required></div>
          <div class="field"><label for="pw2">Repeat new password</label><input class="input" id="pw2" name="again" type="password" autocomplete="new-password" minlength="6" required></div></div>
        <div class="err" id="pw-err"></div><div><button class="btn" type="submit">Update password</button></div></form>
      <button class="btn secondary block" data-act="logout">${icon('logout')} Log out</button>
    </div>`)) return;
  S.actions['push-on'] = async (el) => { busy(el, true, 'Turning on…'); try { await enablePush(); toast('Notifications are on ✓'); } catch (e) { fail(e); } VIEWS.me(S.seq); };
  S.actions['push-off'] = async () => { try { await disablePush(); toast('Notifications turned off for this device'); } catch (e) { fail(e); } VIEWS.me(S.seq); };
  S.actions['push-test'] = async () => { try { await api('/push/test', { method: 'POST', body: {} }); toast('Test sent — it should pop up in a moment'); } catch (e) { fail(e); } };
  S.actions.logout = logout;
  S.inputs.sound = (el) => { store.set('sh.sound', el.checked ? '1' : '0'); if (el.checked) chime(); VIEWS.me(S.seq); };
  S.forms.pw = async (f) => {
    if (f.new.value !== f.again.value) { $('#pw-err').textContent = 'The new passwords do not match.'; return; }
    try {
      await api('/me/password', { method: 'POST', body: { current: f.current.value, new: f.new.value } });
      f.reset();
      $('#pw-err').textContent = '';
      toast('Password updated ✓');
    } catch (e) { $('#pw-err').textContent = e.message; }
  };
};

async function logout() {
  try { await disablePush(); } catch (e) { /* ignore */ }
  try { await api('/logout', { method: 'POST', body: {} }); } catch (e) { /* ignore */ }
  clearInterval(S.pollTimer);
  S.pollTimer = null;
  S.user = null;
  S.lastNotifId = null;
  S.knownUrgent = null;
  S.actHouse = null;
  await boot();
}

/* ============================== admin ============================== */
VIEWS.admin = async (seq, tab = 'menu') => {
  const tabs = [['menu', 'Menu'], ['sections', 'Sections'], ['families', 'Families'], ['people', 'People'], ['settings', 'Settings']];
  const head = `<div class="page-head"><div><div class="eyebrow">Admin</div><h1>${esc(tabs.find((t) => t[0] === tab)[1])}</h1></div></div>
    <div class="chips admin-tabs">${tabs.map(([k, l]) => `<a class="chip ${k === tab ? 'active' : ''}" href="#/admin/${k}">${l}</a>`).join('')}</div>`;
  await ADMIN[tab](seq, head);
};
const ADMIN = {};

/* --- menu --- */
ADMIN.menu = async (seq, head) => {
  let data = await api('/menu?all=1');
  let filter = 'all';
  let q = '';
  const dishRow = (d, n, c) => `<div class="dish-row ${d.active ? '' : 'off'}">
      <span class="small muted" style="min-width:22px;text-align:right">${n}.</span>
      <div class="thumb">${d.image ? `<img src="${esc(d.image)}" alt="">` : esc(c ? c.icon : '🍽️')}</div>
      <div class="grow"><div class="pk-name">${esc(d.name)}</div>${d.description ? `<div class="small muted">${esc(d.description)}</div>` : ''}</div>
      <label class="switch" title="Available to order"><input type="checkbox" data-ch="avail" data-id="${d.id}" ${d.active ? 'checked' : ''} aria-label="Available"></label>
      <button class="icon-btn" data-act="edit" data-id="${d.id}" aria-label="Edit ${esc(d.name)}">${icon('edit')}</button></div>`;
  const draw = () => {
    const counts = {};
    data.dishes.forEach((d) => { counts[d.categoryId] = (counts[d.categoryId] || 0) + 1; });
    $('#menu-cats').innerHTML = [`<button class="chip ${filter === 'all' ? 'active' : ''}" data-act="filter" data-c="all">All <span class="n">${data.dishes.length}</span></button>`]
      .concat(data.categories.map((c) => `<button class="chip ${filter === String(c.id) ? 'active' : ''}" data-act="filter" data-c="${c.id}">${esc(c.icon)} ${esc(c.name)} <span class="n">${counts[c.id] || 0}</span></button>`)).join('');
    const groups = data.categories.filter((c) => filter === 'all' || String(c.id) === filter).map((c) => {
      const dishes = data.dishes.filter((d) => d.categoryId === c.id && (!q || d.name.toLowerCase().includes(q)))
        .sort((a, b) => (a.sortOrder - b.sortOrder) || a.name.localeCompare(b.name));
      if (!dishes.length && (q || filter === 'all')) return '';
      return `<div class="card"><div class="card-head" style="margin-bottom:4px"><h2>${esc(c.icon)} ${esc(c.name)}</h2><span class="small muted">${plural(dishes.length, 'dish', 'dishes')}</span></div>
        ${dishes.length ? dishes.map((d, i) => dishRow(d, i + 1, c)).join('') : '<p class="small muted">No dishes in this section yet.</p>'}</div>`;
    }).join('');
    $('#menu-list').innerHTML = groups || `<div class="card empty"><div class="em">🍽️</div><p>${q ? 'No dishes match.' : 'The menu is empty. Use “Bulk add” to paste your whole menu at once.'}</p></div>`;
  };
  if (!paint(seq, `${head}
    <div class="row wrap" style="margin-bottom:12px"><div class="search grow" style="flex-basis:240px">${icon('search')}<input class="input" type="search" data-in="q" placeholder="Search dishes"></div>
      <a class="btn secondary" href="#/admin/sections">${icon('list')} Sections</a>
      <button class="btn secondary" data-act="bulk">${icon('plus')} Bulk add</button>
      <button class="btn" data-act="add">${icon('plus')} Add dish</button></div>
    <div class="chips" id="menu-cats"></div>
    <div class="stack" id="menu-list" style="margin-top:8px"></div>
    <p class="small muted" style="margin-top:10px">Turn a dish off to hide it from the menu without deleting it.</p>`)) return;
  draw();
  const reload = async () => { data = await api('/menu?all=1'); await loadMenu(); draw(); };
  S.actions.filter = (el) => { filter = el.dataset.c; draw(); };
  S.inputs.q = (el) => { q = el.value.trim().toLowerCase(); draw(); };
  S.inputs.avail = async (el) => {
    try { await api(`/dishes/${el.dataset.id}`, { method: 'PUT', body: { active: el.checked } }); await reload(); }
    catch (e) { fail(e); el.checked = !el.checked; }
  };
  S.actions.add = () => dishEditor(null, data.categories, filter !== 'all' ? Number(filter) : null, reload);
  S.actions.edit = (el) => dishEditor(data.dishes.find((d) => d.id === Number(el.dataset.id)), data.categories, null, reload);
  S.actions.bulk = () => bulkImport(reload);
};

function bulkImport(onDone) {
  let preview = null;
  const sheet = openSheet({
    title: 'Bulk add dishes',
    body: `<p class="small muted">Paste your menu. Put each <b>section</b> name on its own line, and its <b>dishes</b> underneath — numbers like “1.” are optional. Dishes keep the order you paste them in.</p>
      <textarea class="input" id="bulk-text" rows="12" placeholder="Appetizers&#10;1. chicken and mushroom pot pie&#10;2. fried shrimps&#10;&#10;Main Dishes&#10;1. chicken machbous&#10;2. lasagna"></textarea>
      <label class="switch"><input type="checkbox" id="bulk-replace"> Replace the whole menu — delete all current dishes, and any section not in this list</label>
      <div id="bulk-preview"></div>`,
    foot: '<button class="btn secondary" data-sact="close">Cancel</button><button class="btn secondary" data-sact="preview">Preview</button><button class="btn" data-sact="apply" disabled id="bulk-apply">Import</button>',
    actions: {
      preview: async (el, _e, s) => {
        busy(el, true, 'Checking…');
        try {
          preview = await api('/admin/menu/import', { method: 'POST', body: { text: $('#bulk-text', s.el).value, replace: $('#bulk-replace', s.el).checked } });
          const p = preview;
          $('#bulk-preview', s.el).innerHTML = `<div class="card flat stack" style="gap:8px">
            <b>${plural(p.added, 'new dish', 'new dishes')} in ${plural(p.sections.length, 'section')}${p.skipped ? ` · ${p.skipped} already on the menu (skipped)` : ''}</b>
            ${p.removeDishes ? `<div class="banner danger">${icon('alert')}<div>Deletes the current <b>${plural(p.removeDishes, 'dish', 'dishes')}</b>${p.removeSections.length ? ` and the sections <b>${p.removeSections.map(esc).join(', ')}</b>` : ''}. Past orders keep their dish names.</div></div>` : ''}
            ${p.sections.map((c) => `<div><b>${esc(c.icon)} ${esc(c.name)}</b>${c.isNew ? ' <span class="pill accent">new section</span>' : ''}
              <ol class="small" style="margin:4px 0 0 18px;padding:0">${c.dishes.map((d) => `<li>${esc(d)}</li>`).join('')}</ol></div>`).join('')}</div>`;
          $('#bulk-apply', s.el).disabled = !p.added && !p.removeDishes;
        } catch (e) { fail(e); }
        busy(el, false);
      },
      apply: async (el, _e, s) => {
        busy(el, true, 'Importing…');
        try {
          const p = await api('/admin/menu/import', { method: 'POST', body: { text: $('#bulk-text', s.el).value, replace: $('#bulk-replace', s.el).checked, apply: true } });
          s.close();
          toast(`Added ${plural(p.added, 'dish', 'dishes')} ✓`);
          onDone();
        } catch (e) { busy(el, false); fail(e); }
      },
    },
  });
  // any edit after a preview needs a fresh preview
  const stale = () => { if (preview) { preview = null; $('#bulk-apply', sheet.el).disabled = true; } };
  $('#bulk-text', sheet.el).addEventListener('input', stale);
  $('#bulk-replace', sheet.el).addEventListener('change', stale);
  setTimeout(() => $('#bulk-text', sheet.el).focus(), 60);
}

function resizeImage(file, max = 1000) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * scale);
      c.height = Math.round(img.height * scale);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      resolve(c.toDataURL('image/jpeg', 0.84));
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('That file is not a picture we can read.')); };
    img.src = url;
  });
}

function dishEditor(dish, cats, defaultCat, onSaved) {
  let image; // undefined = unchanged, null = remove, string = new data URL
  const current = () => (image === undefined ? dish && dish.image : image);
  const catOf = (id) => cats.find((c) => c.id === id);
  const sheet = openSheet({
    title: dish ? 'Edit dish' : 'Add a dish',
    body: `<div class="photo-pick"><div class="thumb" id="de-thumb"></div><div class="stack" style="gap:6px">
        <label class="btn sm secondary">${icon('camera')} Choose photo<input type="file" accept="image/*" id="de-file" hidden></label>
        <button class="btn sm ghost" data-sact="rmimg" id="de-rm">Remove photo</button></div></div>
      <div class="field"><label for="de-name">Name</label><input class="input" id="de-name" maxlength="80" value="${esc(dish ? dish.name : '')}"></div>
      <div class="field"><label for="de-cat">Section</label><select class="input" id="de-cat">${cats.map((c) => `<option value="${c.id}" ${(dish ? dish.categoryId : defaultCat) === c.id ? 'selected' : ''}>${esc(c.icon)} ${esc(c.name)}</option>`).join('')}</select></div>
      <div class="field"><label for="de-desc">Description (optional)</label><textarea class="input" id="de-desc" maxlength="300" rows="2">${esc(dish ? dish.description : '')}</textarea></div>
      <label class="switch"><input type="checkbox" id="de-active" ${!dish || dish.active ? 'checked' : ''}> Available to order</label>
      <div class="err" id="de-err"></div>`,
    foot: `${dish ? `<button class="btn danger-ghost" data-sact="del" style="margin-right:auto">${icon('trash')} Delete</button>` : ''}
      <button class="btn secondary" data-sact="close">Cancel</button><button class="btn" data-sact="save">Save</button>`,
    actions: {
      rmimg: () => { image = null; drawThumb(); },
      save: async (el, _e, s) => {
        const body = { name: $('#de-name', s.el).value, categoryId: Number($('#de-cat', s.el).value),
          description: $('#de-desc', s.el).value, active: $('#de-active', s.el).checked };
        if (image !== undefined) body.image = image;
        busy(el, true);
        try {
          await api(dish ? `/dishes/${dish.id}` : '/dishes', { method: dish ? 'PUT' : 'POST', body });
          s.close();
          toast(dish ? 'Dish updated' : 'Dish added');
          onSaved();
        } catch (e) { busy(el, false); $('#de-err', s.el).textContent = e.message; }
      },
      del: async (_el, _e, s) => {
        if (!(await ask({ title: `Delete ${dish.name}?`, message: 'It will be removed from the menu. Past orders keep its name. To hide it for a while, turn off “Available” instead.', ok: 'Delete', danger: true }))) return;
        try { await api(`/dishes/${dish.id}`, { method: 'DELETE', body: {} }); s.close(); toast('Dish deleted'); onSaved(); }
        catch (e) { fail(e); }
      },
    },
  });
  function drawThumb() {
    const src = current();
    const cat = catOf(Number($('#de-cat', sheet.el).value));
    $('#de-thumb', sheet.el).innerHTML = src ? `<img src="${esc(src)}" alt="">` : esc(cat ? cat.icon : '🍽️');
    $('#de-rm', sheet.el).hidden = !src;
  }
  $('#de-cat', sheet.el).addEventListener('change', drawThumb);
  $('#de-file', sheet.el).addEventListener('change', async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    try { image = await resizeImage(f); drawThumb(); } catch (err) { fail(err); }
  });
  drawThumb();
  setTimeout(() => { if (!dish) $('#de-name', sheet.el).focus(); }, 60);
}

/* --- sections --- */
ADMIN.sections = async (seq, head) => {
  let list = (await api('/menu?all=1')).categories;
  const draw = () => paint(S.seq, `${head}
    <p class="muted" style="margin-bottom:12px">Sections are the groups families choose from, like Appetizers or Main Dishes. Families see them in this order. Change a name or emoji, then tap outside the box — it saves by itself.</p>
    <div class="card"><div class="list">${list.map((c, i) => `<div class="list-item sec-row">
        <input class="input sec-emoji" maxlength="8" value="${esc(c.icon)}" data-ch="sec" data-cid="${c.id}" data-f="icon" aria-label="Emoji for ${esc(c.name)}">
        <div class="grow"><input class="input" maxlength="40" value="${esc(c.name)}" data-ch="sec" data-cid="${c.id}" data-f="name" aria-label="Section name">
          <div class="tiny muted" style="margin-top:3px">${plural(c.dishCount, 'dish', 'dishes')}</div></div>
        <button class="icon-btn" data-act="up" data-id="${c.id}" ${i === 0 ? 'disabled' : ''} aria-label="Move ${esc(c.name)} up">${icon('up')}</button>
        <button class="icon-btn" data-act="down" data-id="${c.id}" ${i === list.length - 1 ? 'disabled' : ''} aria-label="Move ${esc(c.name)} down">${icon('down')}</button>
        <button class="icon-btn" data-act="del" data-id="${c.id}" aria-label="Delete ${esc(c.name)}">${icon('trash')}</button></div>`).join('')
      || '<p class="muted">No sections yet.</p>'}</div></div>
    <div class="card" style="margin-top:12px"><h2 style="margin-bottom:10px">Add a section</h2>
      <div class="row sec-row"><input class="input sec-emoji" id="sec-new-icon" maxlength="8" placeholder="🍽️" aria-label="Emoji">
        <input class="input grow" id="sec-new" maxlength="40" placeholder="e.g. Soups, Salads, Desserts">
        <button class="btn" data-act="add">${icon('plus')} Add</button></div></div>`);
  if (seq !== S.seq) return;
  draw();
  const changed = async (res, msg) => { list = res.categories; await loadMenu(); draw(); if (msg) toast(msg); };
  const move = async (el, dir) => {
    try { await changed(await api(`/categories/${el.dataset.id}`, { method: 'PUT', body: { move: dir } })); } catch (e) { fail(e); }
  };
  S.actions.up = (el) => move(el, 'up');
  S.actions.down = (el) => move(el, 'down');
  S.actions.del = async (el) => {
    const c = list.find((x) => x.id === Number(el.dataset.id));
    if (c.dishCount) { toast(`Move or delete the ${plural(c.dishCount, 'dish', 'dishes')} in ${c.name} first (Admin → Menu).`, { error: true }); return; }
    if (!(await ask({ title: `Delete the section “${c.name}”?`, ok: 'Delete', danger: true }))) return;
    try { await changed(await api(`/categories/${c.id}`, { method: 'DELETE', body: {} }), 'Section deleted'); } catch (e) { fail(e); }
  };
  S.actions.add = async () => {
    const name = $('#sec-new').value.trim();
    if (!name) { $('#sec-new').focus(); return; }
    try { await changed(await api('/categories', { method: 'POST', body: { name, icon: $('#sec-new-icon').value.trim() } }), `Added “${name}”`); } catch (e) { fail(e); }
  };
  S.inputs.sec = async (el) => {
    try { await changed(await api(`/categories/${el.dataset.cid}`, { method: 'PUT', body: { [el.dataset.f]: el.value } }), 'Saved'); }
    catch (e) { fail(e); draw(); }
  };
};

/* --- families --- */
ADMIN.families = async (seq, head) => {
  const { houses } = await api('/admin/houses');
  if (!paint(seq, `${head}
    <p class="muted" style="margin-bottom:12px">“People” is the usual number of people in the family — it's the starting number when they add a dish.</p>
    <div class="stack">${houses.map((h) => `
      <div class="card"><div class="row wrap">
        <input type="color" class="color-input" value="${esc(h.color)}" data-h="${h.id}" data-f="color" aria-label="Color">
        <div class="field grow"><label>Family name</label><input class="input" maxlength="40" value="${esc(h.name)}" data-h="${h.id}" data-f="name"></div>
        <div class="field" style="width:110px"><label>People</label><input class="input" type="number" min="1" max="99" value="${h.people}" data-h="${h.id}" data-f="people"></div></div>
        <div class="card-foot"><span class="small muted">${plural(h.members, 'member')}</span>
          <div class="row">${h.members ? '' : `<button class="btn sm danger-ghost" data-act="del" data-id="${h.id}">${icon('trash')} Delete</button>`}
          <button class="btn sm" data-act="save" data-id="${h.id}">Save</button></div></div></div>`).join('')}
      <div class="card row wrap"><div class="field grow"><label for="nh">Add a family</label><input class="input" id="nh" maxlength="40" placeholder="Family name"></div>
        <button class="btn" data-act="add" style="align-self:flex-end">${icon('plus')} Add</button></div>
    </div>`)) return;
  const after = async (msg) => { const b = await api('/bootstrap'); S.boot.houses = b.houses; renderShell(); toast(msg); VIEWS.admin(S.seq, 'families'); };
  S.actions.save = async (el) => {
    const id = el.dataset.id;
    const val = (f) => $(`[data-h="${id}"][data-f="${f}"]`).value;
    try { await api(`/admin/houses/${id}`, { method: 'PUT', body: { name: val('name'), color: val('color'), people: Number(val('people')) } }); after('Family saved'); }
    catch (e) { fail(e); }
  };
  S.actions.del = async (el) => {
    if (!(await ask({ title: 'Delete this family?', ok: 'Delete', danger: true }))) return;
    try { await api(`/admin/houses/${el.dataset.id}`, { method: 'DELETE', body: {} }); after('Family deleted'); } catch (e) { fail(e); }
  };
  S.actions.add = async () => {
    const name = $('#nh').value.trim();
    if (!name) return;
    try { await api('/admin/houses', { method: 'POST', body: { name } }); after('Family added'); } catch (e) { fail(e); }
  };
};

/* --- people --- */
ADMIN.people = async (seq, head) => {
  const { users } = await api('/admin/users');
  const groups = S.boot.houses.map((h) => [h, users.filter((u) => u.role === 'member' && u.houseId === h.id)]);
  const chefs = users.filter((u) => u.role === 'chef');
  const row = (u) => {
    const h = houseById(u.houseId);
    return `<div class="list-item"><span class="avatar" ${h ? `style="--c:${esc(h.color)}"` : ''}>${esc(initials(u.name))}</span>
      <div class="grow"><div class="pk-name">${esc(u.name)} <span class="small muted">@${esc(u.username)}</span></div>
        <div class="row wrap" style="gap:6px;margin-top:3px">${u.isAdmin ? '<span class="pill accent">Admin</span>' : ''}${u.role === 'chef' ? '<span class="pill info">Chef</span>' : ''}
          ${u.kitchenAlerts && u.role !== 'chef' ? '<span class="pill">Kitchen alerts</span>' : ''}${u.warehouseManager ? '<span class="pill info">Warehouse</span>' : ''}${u.active ? '' : '<span class="pill danger">Inactive</span>'}
          ${u.lastLoginAt ? `<span class="tiny muted">last login ${esc(ago(u.lastLoginAt))}</span>` : '<span class="tiny muted">never logged in</span>'}</div></div>
      <button class="icon-btn" data-act="edit" data-id="${u.id}" aria-label="Edit ${esc(u.name)}">${icon('edit')}</button></div>`;
  };
  if (!paint(seq, `${head}
    <div class="row between wrap" style="margin-bottom:12px"><p class="muted">Everyone logs in with their own username and password.</p>
      <button class="btn" data-act="add">${icon('plus')} Add person</button></div>
    <div class="stack">
      ${groups.map(([h, us]) => `<div class="card"><div class="card-head"><span class="house-tag"><span class="dot" style="--c:${esc(h.color)}"></span>${esc(h.name)} family</span>
        <span class="small muted">${plural(us.length, 'person', 'people')}</span></div>
        ${us.length ? `<div class="list">${us.map(row).join('')}</div>` : '<p class="small muted">No one yet.</p>'}</div>`).join('')}
      <div class="card"><div class="card-head"><span class="house-tag">👨‍🍳 Kitchen</span></div>
        ${chefs.length ? `<div class="list">${chefs.map(row).join('')}</div>` : '<p class="small muted">Add the chef so they get “Order now” alerts and the daily kitchen summary.</p>'}</div>
    </div>`)) return;
  const reload = () => VIEWS.admin(S.seq, 'people');
  S.actions.add = () => userEditor(null, reload);
  S.actions.edit = (el) => userEditor(users.find((u) => u.id === Number(el.dataset.id)), reload);
};

function userEditor(u, onSaved) {
  const st = { role: u ? u.role : 'member' };
  const self = u && u.id === S.user.id;
  const sheet = openSheet({
    title: u ? `Edit ${u.name}` : 'Add a person',
    body: '',
    foot: `${u && !self ? `<button class="btn danger-ghost" data-sact="del" style="margin-right:auto">${icon('trash')} Delete</button>` : ''}
      <button class="btn secondary" data-sact="close">Cancel</button><button class="btn" data-sact="save">Save</button>`,
    actions: {
      role: (el) => { keep(); st.role = el.dataset.v; draw(); },
      save: async (el, _e, s) => {
        keep();
        const body = { name: st.name, username: st.username, role: st.role, houseId: st.role === 'member' ? Number(st.houseId) : null,
          isAdmin: st.isAdmin, kitchenAlerts: st.kitchenAlerts, warehouseManager: st.warehouseManager };
        if (u) body.active = st.active;
        if (st.password) body.password = st.password;
        busy(el, true);
        try {
          await api(u ? `/admin/users/${u.id}` : '/admin/users', { method: u ? 'PUT' : 'POST', body });
          s.close();
          toast(u ? 'Saved' : `${st.name} can now log in as “${st.username.toLowerCase()}”`);
          if (self) { const b = await api('/bootstrap'); S.user = b.user; renderShell(); }
          onSaved();
        } catch (e) { busy(el, false); $('#ue-err', s.el).textContent = e.message; }
      },
      del: async (_el, _e, s) => {
        if (!(await ask({ title: `Delete ${u.name}?`, message: 'They will no longer be able to log in. Their past orders stay. You can also just turn off “Active”.', ok: 'Delete', danger: true }))) return;
        try { await api(`/admin/users/${u.id}`, { method: 'DELETE', body: {} }); s.close(); toast('Deleted'); onSaved(); } catch (e) { fail(e); }
      },
    },
  });
  Object.assign(st, {
    name: u ? u.name : '', username: u ? u.username : '', password: '',
    houseId: u && u.houseId ? u.houseId : S.boot.houses[0] && S.boot.houses[0].id,
    isAdmin: u ? u.isAdmin : false, kitchenAlerts: u ? u.kitchenAlerts : false, active: u ? u.active : true,
    warehouseManager: u ? u.warehouseManager : false,
  });
  function keep() {
    const v = (id) => $(id, sheet.el);
    if (!v('#ue-name')) return;
    st.name = v('#ue-name').value.trim();
    st.username = v('#ue-user').value.trim();
    st.password = v('#ue-pass').value;
    if (v('#ue-house')) st.houseId = v('#ue-house').value;
    st.isAdmin = v('#ue-admin').checked;
    st.kitchenAlerts = st.role === 'chef' ? true : v('#ue-alerts').checked;
    st.warehouseManager = v('#ue-wh').checked;
    if (v('#ue-active')) st.active = v('#ue-active').checked;
  }
  function draw() {
    sheet.body(`
      <div class="form-grid two">
        <div class="field"><label for="ue-name">Name</label><input class="input" id="ue-name" maxlength="60" value="${esc(st.name)}"></div>
        <div class="field"><label for="ue-user">Username</label><input class="input" id="ue-user" maxlength="32" autocapitalize="none" spellcheck="false" value="${esc(st.username)}"></div></div>
      <div class="field"><label for="ue-pass">${u ? 'New password (leave empty to keep the current one)' : 'Password (at least 6 characters)'}</label>
        <input class="input" id="ue-pass" type="text" autocomplete="off" value="${esc(st.password)}"></div>
      <div class="field"><span class="label">Role</span><div class="seg">
        <button data-sact="role" data-v="member" class="${st.role === 'member' ? 'on' : ''}">${icon('people')} Family member</button>
        <button data-sact="role" data-v="chef" class="${st.role === 'chef' ? 'on' : ''}">${icon('pot')} Chef</button></div></div>
      ${st.role === 'member' ? `<div class="field"><label for="ue-house">Family</label><select class="input" id="ue-house">
        ${S.boot.houses.map((h) => `<option value="${h.id}" ${String(h.id) === String(st.houseId) ? 'selected' : ''}>${esc(h.name)}</option>`).join('')}</select></div>` : ''}
      <label class="switch"><input type="checkbox" id="ue-admin" ${st.isAdmin ? 'checked' : ''} ${self ? 'disabled' : ''}> Admin — can edit the menu, people and settings</label>
      ${st.role === 'member' ? `<label class="switch"><input type="checkbox" id="ue-alerts" ${st.kitchenAlerts ? 'checked' : ''}> Kitchen alerts — also receive the chef's notifications</label>` : '<input type="checkbox" id="ue-alerts" checked hidden>'}
      <label class="switch"><input type="checkbox" id="ue-wh" ${st.warehouseManager ? 'checked' : ''}> Warehouse manager — runs the main warehouse and approves requests</label>
      ${u ? `<label class="switch"><input type="checkbox" id="ue-active" ${st.active ? 'checked' : ''} ${self ? 'disabled' : ''}> Active — can log in</label>` : ''}
      <div class="err" id="ue-err"></div>`);
  }
  draw();
}

/* --- settings --- */
ADMIN.settings = async (seq, head) => {
  const [{ timezones: tzs }, fresh] = await Promise.all([api('/admin/timezones'), api('/bootstrap')]);
  S.boot.lastTick = fresh.lastTick;  // show the reminder timer's latest run, not the one from login
  S.boot.timerSetup = fresh.timerSetup;
  const C = JSON.parse(JSON.stringify(S.boot.settings));
  let snapshot = JSON.stringify(C);
  const dirty = () => JSON.stringify(C) !== snapshot;
  const DAYN = { sun: 'Sunday', mon: 'Monday', tue: 'Tuesday', wed: 'Wednesday', thu: 'Thursday', fri: 'Friday', sat: 'Saturday' };
  const deviceTz = Intl.DateTimeFormat().resolvedOptions().timeZone;

  const draw = () => {
    paint(S.seq, `${head}<div class="stack">
      <div class="card stack"><h2>${icon('clock')} Kitchen timezone</h2>
        <p class="small muted">All times below are in this timezone.</p>
        <div class="row wrap"><select class="input grow" data-ch="cfg" data-p="timezone">${tzs.map((t) => `<option ${t === C.timezone ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select>
        ${deviceTz && deviceTz !== C.timezone && tzs.includes(deviceTz) ? `<button class="btn sm secondary" data-act="tz">Use ${esc(deviceTz)}</button>` : ''}</div></div>

      <div class="card stack"><h2>Meals</h2><p class="small muted">Turn a meal off if the kitchen doesn't serve it. Families can always say “No lunch” or “No dinner” for a day.</p>
        ${['lunch', 'dinner'].map((m) => `<div class="row wrap"><label class="switch grow"><input type="checkbox" data-ch="cfg" data-p="meals.${m}.enabled" ${C.meals[m].enabled ? 'checked' : ''}> <b>${cap(m)}</b></label>
          <span class="small muted">served at</span><input class="input time" type="time" data-ch="cfg" data-p="meals.${m}.time" value="${esc(C.meals[m].time)}" aria-label="${cap(m)} time"></div>`).join('')}</div>

      <div class="card"><h2>Working hours</h2><p class="small muted" style="margin:4px 0 8px">“Order now” requests are only possible during these hours. On closed days there is no lunch or dinner.</p>
        ${Object.keys(DAYN).map((d) => { const w = C.workingHours[d]; return `<div class="wh-row ${w.open ? '' : 'off'}"><b>${DAYN[d].slice(0, 3)}</b>
          <label class="switch"><input type="checkbox" data-ch="cfg" data-p="workingHours.${d}.open" ${w.open ? 'checked' : ''} aria-label="${DAYN[d]} open"></label>
          <div class="wh-times">${w.open ? '' : '<span class="small muted">Closed</span>'}<input class="input time" type="time" data-ch="cfg" data-p="workingHours.${d}.start" value="${esc(w.start)}" aria-label="${DAYN[d]} opens">
            <span class="muted">–</span><input class="input time" type="time" data-ch="cfg" data-p="workingHours.${d}.end" value="${esc(w.end === '24:00' ? '23:59' : w.end)}" aria-label="${DAYN[d]} closes"></div></div>`; }).join('')}</div>

      <div class="card stack"><h2>Ordering</h2>
        <div class="row wrap"><span>Plans for a day lock at</span><input class="input time" type="time" data-ch="cfg" data-p="cutoff.time" value="${esc(C.cutoff.time)}" aria-label="Lock time">
          <select class="input" style="width:auto" data-ch="cfg" data-p="cutoff.dayOffset" data-num="1">
            ${[[1, 'the day before'], [0, 'on the same day'], [2, 'two days before']].map(([v, l]) => `<option value="${v}" ${C.cutoff.dayOffset === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
        <div class="row wrap"><span>Families can plan</span><input class="input" style="width:90px" type="number" min="1" max="30" data-ch="cfg" data-p="daysAhead" data-num="1" value="${C.daysAhead}" aria-label="Days ahead"><span>days ahead</span></div>
        <label class="switch"><input type="checkbox" data-ch="cfg" data-p="urgentOnlyWhenOpen" ${C.urgentOnlyWhenOpen ? 'checked' : ''}> Only allow “Order now” during working hours</label></div>

      <div class="card stack"><h2>${icon('bell')} Daily reminders</h2>
        <p class="small muted">Every day at these times, families that haven't chosen tomorrow's food get a reminder. The chef gets a summary when orders lock, and a morning brief when the kitchen opens.</p>
        ${(() => {
          const t = S.boot.lastTick ? (Date.now() - new Date(S.boot.lastTick).getTime()) / 60000 : null;
          return t !== null && t < 5
            ? `<span class="pill ok">${icon('check')} Reminder timer is running · last check ${esc(ago(S.boot.lastTick))}</span>`
            : `<span class="pill danger">${icon('alert')} Reminder timer ${t === null ? 'has not run yet' : `last ran ${esc(ago(S.boot.lastTick))}`} — reminders won't go out</span>`
              + (S.boot.timerSetup ? `<div class="tiny muted">${esc(S.boot.timerSetup)}</div>` : '');
        })()}
        <div class="tag-list">${C.reminderTimes.map((t, i) => `<span class="pill accent">${esc(t)}<button data-act="rm-rem" data-i="${i}" aria-label="Remove ${esc(t)}">${icon('x')}</button></span>`).join('') || '<span class="small muted">No reminders.</span>'}</div>
        <div class="row"><input class="input time" type="time" id="new-rem" aria-label="New reminder time"><button class="btn sm secondary" data-act="add-rem">${icon('plus')} Add time</button></div></div>

      <div class="card stack"><h2>Closed days</h2><p class="small muted">Holidays or days off — no meals and no reminders.</p>
        <div class="tag-list">${C.closedDates.map((d, i) => `<span class="pill">${esc(fmtDay(d, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }))}<button data-act="rm-closed" data-i="${i}" aria-label="Remove">${icon('x')}</button></span>`).join('') || '<span class="small muted">None.</span>'}</div>
        <div class="row"><input class="input" style="width:auto" type="date" id="new-closed" aria-label="Closed date"><button class="btn sm secondary" data-act="add-closed">${icon('plus')} Add day</button></div></div>

      <div class="card row between wrap"><div class="grow"><h2>Backup</h2><p class="small muted">Download everything — people, menu, orders, settings and dish photos — as one zip file. Keep a copy somewhere safe now and then.</p></div>
        <a class="btn secondary" href="/api/admin/backup" download>Download backup</a></div>
    </div>
    <div class="save-bar" id="save-bar"></div>`);
    bar();
  };
  const bar = () => {
    $('#save-bar').innerHTML = `<div class="grow small">${dirty() ? 'You have unsaved changes' : 'All changes saved'}</div>
      <button class="btn" data-act="save" ${dirty() ? '' : 'disabled'}>Save settings</button>`;
  };
  const setPath = (path, value) => {
    const keys = path.split('.');
    let o = C;
    keys.slice(0, -1).forEach((k) => { o = o[k]; });
    o[keys[keys.length - 1]] = value;
  };
  if (seq !== S.seq) return;
  draw();
  S.inputs.cfg = (el) => {
    const v = el.type === 'checkbox' ? el.checked : el.dataset.num ? Number(el.value) : el.value;
    setPath(el.dataset.p, v);
    if (el.type === 'checkbox') draw(); else bar();
  };
  S.actions.tz = () => { C.timezone = deviceTz; draw(); };
  S.actions['add-rem'] = () => { const v = $('#new-rem').value; if (v && !C.reminderTimes.includes(v)) { C.reminderTimes.push(v); C.reminderTimes.sort(); } draw(); };
  S.actions['rm-rem'] = (el) => { C.reminderTimes.splice(Number(el.dataset.i), 1); draw(); };
  S.actions['add-closed'] = () => { const v = $('#new-closed').value; if (v && !C.closedDates.includes(v)) { C.closedDates.push(v); C.closedDates.sort(); } draw(); };
  S.actions['rm-closed'] = (el) => { C.closedDates.splice(Number(el.dataset.i), 1); draw(); };
  S.actions.save = async (el) => {
    busy(el, true);
    try {
      const res = await api('/admin/settings', { method: 'PUT', body: C });
      S.boot.settings = res.settings;
      S.boot.kitchen = res.kitchen;
      Object.assign(C, JSON.parse(JSON.stringify(res.settings)));
      snapshot = JSON.stringify(C);
      draw();
      toast('Settings saved ✓');
    } catch (e) { busy(el, false); fail(e); }
  };
  S.view = { isDirty: dirty };
};


/* ============================== start page ============================== */
VIEWS.launcher = async (seq) => {
  const [daysRes, wh] = await Promise.all([
    canOrder() ? api('/days').catch(() => null) : null,
    api('/warehouse/overview').catch(() => null),
  ]);
  const hr = new Date().getHours();
  const hello = hr < 12 ? 'Good morning' : hr < 17 ? 'Good afternoon' : 'Good evening';
  let kStatus = S.boot.kitchen.open ? `Kitchen open until ${S.boot.kitchen.until}` : 'Kitchen closed now';
  if (daysRes) {
    const tm = daysRes.days.find((d) => d.date === addDays(S.boot.today, 1));
    if (tm && tm.open) kStatus = tm.isSet ? '✓ Tomorrow is set' : tm.locked ? 'Tomorrow is locked' : 'Tomorrow not set yet';
  }
  const wParts = [];
  if (wh) {
    if (wh.pending) wParts.push(`${plural(wh.pending, 'request')} waiting`);
    const low = wh.stores.reduce((n, st) => n + st.lowCount, 0);
    if (low) wParts.push(`${low} running low`);
    if (!wParts.length) wParts.push(wh.hasHouse ? plural(wh.stores.length, 'store') : `${plural(wh.main.itemCount, 'item')} in the main warehouse`);
  }
  const tile = (href, cls, ic, title, text, status) => `<a class="card module-tile" href="${href}">
      <div class="mt-ico ${cls}">${icon(ic)}</div>
      <div class="grow"><h2>${title}</h2><p class="muted small">${text}</p>${status ? `<div class="mt-status">${esc(status)}</div>` : ''}</div>
      <span class="mt-go">${icon('chevR')}</span></a>`;
  if (!paint(seq, `
    <div class="hello"><div><div class="eyebrow">Stack House${myHouse() ? ` · ${esc(myHouse().name)} family` : ''}</div>
      <h1>${hello}, ${esc(S.user.name.split(' ')[0])}</h1></div></div>
    <div class="modules">
      ${tile(canOrder() ? '#/food' : '#/kitchen', 'kitchen', 'pot', 'Kitchen', canOrder() ? 'Plan lunch & dinner, order food now' : 'Orders, prep lists and requests', kStatus)}
      ${tile(S.user.houseId ? '#/warehouse' : '#/warehouse/main', 'warehouse', 'box', 'Warehouse', 'Your stores, stock and the main warehouse', wParts.join(' · '))}
      ${S.user.isAdmin ? tile('#/admin', 'admin', 'sliders', 'Admin', 'Menu, people, families and settings', '') : ''}
    </div>`)) return;
  S.view = { refresh: () => VIEWS.launcher(S.seq) };
};

/* ============================== warehouse ============================== */
const UNITS_DEFAULT = ['pcs', 'pack', 'box', 'carton', 'bottle', 'can', 'jar', 'bag', 'kg', 'g', 'L', 'ml', 'dozen', 'roll', 'tray'];
S.whCart = {};
const fmtQ = (q) => String(Math.round(Number(q || 0) * 1000) / 1000);
const step = (unit) => 1;

function expiryPill(exp) {
  if (!exp) return '';
  const days = Math.round((Date.parse(exp + 'T12:00:00Z') - Date.parse(S.boot.today + 'T12:00:00Z')) / 86400000);
  if (days < 0) return '<span class="pill danger">Expired</span>';
  if (days <= 7) return `<span class="pill warn">Expires ${days === 0 ? 'today' : days === 1 ? 'tomorrow' : `in ${days} days`}</span>`;
  return `<span class="pill">Exp. ${esc(fmtDay(exp, { day: 'numeric', month: 'short', year: 'numeric' }))}</span>`;
}
const itemThumb = (it) => `<div class="thumb">${it.image ? `<img src="${esc(it.image)}" alt="" loading="lazy">` : '📦'}</div>`;

function pickPhoto(capture = true) {
  return new Promise((resolve) => {
    const inp = document.createElement('input');
    inp.type = 'file';
    inp.accept = 'image/*';
    if (capture) inp.setAttribute('capture', 'environment');
    inp.onchange = () => resolve(inp.files[0] || null);
    inp.click();
  });
}

async function scanPhotoFile(file) {
  toast('Reading the barcode…');
  const image = await resizeImage(file, 2200);
  return api('/warehouse/scan', { method: 'POST', body: { image } });
}

async function typedLookup(code) {
  return api(`/warehouse/lookup?barcode=${encodeURIComponent(code)}`);
}

/* Live scanner: camera preview that reads the barcode by itself.
   Uses the phone's own barcode reader when it has one (Android Chrome); otherwise sends a few
   small frames per second to the server, which reads them. Resolves with the scan result or null. */
function scanFromCamera() {
  return new Promise((resolve) => {
    let stream = null;
    let timer = null;
    let detector = null;
    let busyFrame = false;
    let finished = false;
    let torchOn = false;
    const finish = (result) => {
      if (finished) return;
      finished = true;
      clearInterval(timer);
      if (stream) stream.getTracks().forEach((t) => t.stop());
      if (result && navigator.vibrate) navigator.vibrate(80);
      sheet.close();
      resolve(result);
    };
    const sheet = openSheet({
      title: 'Scan a barcode',
      cls: 'scanner',
      body: `<div class="scan-view"><video id="scan-video" playsinline muted autoplay></video>
          <div class="scan-frame"><i></i></div>
          <div class="scan-hint" id="scan-hint">Starting the camera…</div></div>
        <div class="row" id="scan-type" hidden><input class="input grow" id="scan-code" inputmode="numeric" placeholder="Numbers under the barcode">
          <button class="btn" data-sact="look">Look up</button></div>`,
      foot: `<button class="btn sm secondary" data-sact="torch" id="scan-torch" hidden>💡 Light</button>
        <button class="btn sm secondary" data-sact="photo">${icon('camera')} Take a photo instead</button>
        <button class="btn sm secondary" data-sact="type">Type it</button>`,
      actions: {
        photo: async () => {
          const file = await pickPhoto(true);
          if (!file) return;
          hint('Reading the photo…');
          try { finish(await scanPhotoFile(file)); } catch (e) { hint(e.message); }
        },
        type: () => { $('#scan-type', sheet.el).hidden = false; $('#scan-code', sheet.el).focus(); },
        look: async () => {
          const code = $('#scan-code', sheet.el).value.trim();
          if (!code) return;
          try { finish(await typedLookup(code)); } catch (e) { hint(e.message); }
        },
        torch: async () => {
          const track = stream && stream.getVideoTracks()[0];
          if (!track) return;
          torchOn = !torchOn;
          try { await track.applyConstraints({ advanced: [{ torch: torchOn }] }); } catch (e) { torchOn = false; }
        },
      },
      onClose: () => finish(null),
    });
    const video = $('#scan-video', sheet.el);
    const hint = (text) => { const h = $('#scan-hint', sheet.el); if (h) h.textContent = text; };
    const canvas = document.createElement('canvas');

    const frameDataUrl = () => {
      // the middle of the picture, where the on-screen frame is, at a size the server reads quickly
      const vw = video.videoWidth;
      const vh = video.videoHeight;
      if (!vw || !vh) return null;
      const cw = Math.round(vw * 0.86);
      const ch = Math.round(vh * 0.6);
      const scale = Math.min(1, 1400 / cw);
      canvas.width = Math.round(cw * scale);
      canvas.height = Math.round(ch * scale);
      canvas.getContext('2d').drawImage(video, (vw - cw) / 2, (vh - ch) / 2, cw, ch, 0, 0, canvas.width, canvas.height);
      return canvas.toDataURL('image/jpeg', 0.82);
    };

    const tick = async () => {
      if (finished || busyFrame || video.readyState < 2) return;
      busyFrame = true;
      try {
        if (detector) {
          const codes = await detector.detect(video);
          if (codes.length) { hint('Found it — looking it up…'); finish(await typedLookup(codes[0].rawValue)); }
        } else {
          const image = frameDataUrl();
          if (image) {
            try {
              finish(await api('/warehouse/scan', { method: 'POST', body: { image } }));
            } catch (e) {
              if (e.status !== 422) hint(e.message);  // 422 = no barcode in this frame yet: keep looking
            }
          }
        }
      } catch (e) { /* keep trying */ }
      busyFrame = false;
    };

    (async () => {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        hint('This browser can’t show a live camera. Use “Take a photo instead”.');
        return;
      }
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } } });
      } catch (e) {
        hint(e && e.name === 'NotAllowedError'
          ? 'Camera access is blocked. Allow the camera for this site in your phone settings, or use “Take a photo instead”.'
          : 'Couldn’t open the camera. Use “Take a photo instead”.');
        return;
      }
      if (finished) { stream.getTracks().forEach((t) => t.stop()); return; }
      video.srcObject = stream;
      try { await video.play(); } catch (e) { /* autoplay with muted+playsinline normally works */ }
      const track = stream.getVideoTracks()[0];
      const caps = track && track.getCapabilities ? track.getCapabilities() : {};
      if (caps.torch) $('#scan-torch', sheet.el).hidden = false;
      if ('BarcodeDetector' in window) {
        try {
          const supported = await window.BarcodeDetector.getSupportedFormats();
          const wanted = ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128', 'code_39', 'itf', 'qr_code'].filter((f) => supported.includes(f));
          if (wanted.includes('ean_13')) detector = new window.BarcodeDetector({ formats: wanted });
        } catch (e) { detector = null; }
      }
      hint('Point the camera at the barcode');
      timer = setInterval(tick, detector ? 200 : 650);
    })();
  });
}

function productLine(p) {
  if (!p) return '';
  return [p.brand, p.size].filter(Boolean).map(esc).join(' · ');
}

/* item editor: create (store given) or edit (item given) */
function itemEditor({ item = null, store, units, prefill = {}, existing = [], onSaved }) {
  const st = {
    name: item ? item.name : prefill.name || '', barcode: item ? item.barcode || '' : prefill.barcode || '',
    unit: item ? item.unit : 'pcs', quantity: item ? fmtQ(item.quantity) : '1', minQuantity: item ? fmtQ(item.minQuantity) : '',
    expiry: item ? item.expiry || '' : '', notes: item ? item.notes : '',
    image: undefined, productImage: item ? null : prefill.image || null,
  };
  const current = () => (st.image !== undefined ? st.image : item ? item.image : st.productImage);
  const sheet = openSheet({
    title: item ? 'Edit item' : `Add to ${store.name}`,
    body: '',
    foot: `${item ? `<button class="btn danger-ghost" data-sact="del" style="margin-right:auto">${icon('trash')} Delete</button>` : ''}
      <button class="btn secondary" data-sact="close">Cancel</button><button class="btn" data-sact="save">Save</button>`,
    actions: {
      scan: async (el, _e, s) => {
        keep();
        try {
          const r = await scanFromCamera();
          if (!r) return;
          st.barcode = r.barcode;
          if (r.product) {
            if (!st.name) st.name = r.product.name + (r.product.size ? ` ${r.product.size}` : '');
            if (!current() && r.product.image) st.productImage = r.product.image;
            toast(`Found: ${r.product.name}`);
          } else toast('Barcode read — not in the product databases, so type its name.');
          draw();
        } catch (e) { fail(e); }
      },
      lookup: async (_el, _e, s) => {
        keep();
        if (!st.barcode) { toast('Type the numbers under the barcode first.', { error: true }); return; }
        try {
          const r = await api(`/warehouse/lookup?barcode=${encodeURIComponent(st.barcode)}`);
          if (r.product) {
            if (!st.name) st.name = r.product.name + (r.product.size ? ` ${r.product.size}` : '');
            if (!current() && r.product.image) st.productImage = r.product.image;
            toast(`Found: ${r.product.name}`);
            draw();
          } else toast('Not found in the product databases — type its name.');
        } catch (e) { fail(e); }
      },
      photo: async () => {
        keep();
        const f = await pickPhoto(false);
        if (!f) return;
        try { st.image = await resizeImage(f); draw(); } catch (e) { fail(e); }
      },
      rmphoto: () => { keep(); st.image = null; st.productImage = null; draw(); },
      history: () => historySheet(item, onSaved),
      save: async (el, _e, s) => {
        keep();
        const body = { name: st.name, barcode: st.barcode || null, unit: st.unit, quantity: st.quantity || 0,
          minQuantity: st.minQuantity || 0, expiry: st.expiry || null, notes: st.notes };
        if (st.image !== undefined) body.image = st.image;
        else if (!item && st.productImage) body.useProductImage = true;
        if (!item) {
          // already in this store? offer to add to it instead of making a second one
          const same = existing.find((x) => (st.barcode && x.barcode === st.barcode)
            || (x.name.toLowerCase() === st.name.toLowerCase() && x.unit === st.unit));
          if (same) {
            const pick = await choose({ title: `${same.name} is already in ${store.name}`,
              message: `There are ${fmtQ(same.quantity)} ${same.unit} now. Add ${fmtQ(Number(st.quantity) || 0)} ${st.unit} to it?`,
              options: [{ label: 'Keep separate', value: 'new', cls: 'secondary' }, { label: 'Add to existing', value: 'add' }] });
            if (pick === null) return;
            if (pick === 'add') {
              const q = Number(st.quantity) || 0;
              if (!(q > 0)) { $('#ie-err', s.el).textContent = 'Enter how many you are adding.'; return; }
              try {
                const r = await api(`/warehouse/items/${same.id}/restock`, { method: 'POST', body: { quantity: q, expiry: st.expiry || null } });
                s.close();
                toast(`Added ${fmtQ(q)} ${same.unit} to ${same.name} — now ${fmtQ(r.quantity)}`, { action: { label: 'Undo', fn: () => undoMove(r.moveId, onSaved) } });
                onSaved();
              } catch (e) { $('#ie-err', s.el).textContent = e.message; }
              return;
            }
          }
        }
        busy(el, true);
        try {
          await api(item ? `/warehouse/items/${item.id}` : `/warehouse/stores/${store.id}/items`, { method: item ? 'PUT' : 'POST', body });
          s.close();
          toast(item ? 'Saved' : `Added to ${store.name} ✓`);
          onSaved();
        } catch (e) { busy(el, false); $('#ie-err', s.el).textContent = e.message; }
      },
      del: async (_el, _e, s) => {
        if (!(await ask({ title: `Delete ${item.name}?`, message: 'It will be removed from this store, with its history.', ok: 'Delete', danger: true }))) return;
        try { await api(`/warehouse/items/${item.id}`, { method: 'DELETE', body: {} }); s.close(); toast('Deleted'); onSaved(); } catch (e) { fail(e); }
      },
    },
  });
  function keep() {
    const v = (id) => $(id, sheet.el);
    if (!v('#ie-name')) return;
    st.name = v('#ie-name').value.trim();
    st.barcode = v('#ie-code').value.trim();
    st.unit = v('#ie-unit').value;
    st.quantity = v('#ie-qty').value;
    st.minQuantity = v('#ie-min').value;
    st.expiry = v('#ie-exp').value;
    st.notes = v('#ie-notes').value;
  }
  function draw() {
    const img = current();
    sheet.body(`
      <div class="photo-pick"><div class="thumb">${img ? `<img src="${esc(img)}" alt="">` : '📦'}</div>
        <div class="stack" style="gap:6px"><button class="btn sm secondary" data-sact="photo">${icon('camera')} ${img ? 'Change photo' : 'Add photo'}</button>
        ${img ? '<button class="btn sm ghost" data-sact="rmphoto">Remove photo</button>' : ''}</div></div>
      <div class="field"><label for="ie-code">Barcode (optional)</label>
        <div class="row"><input class="input grow" id="ie-code" inputmode="numeric" autocomplete="off" placeholder="Scan or type it" value="${esc(st.barcode)}">
          <button class="btn sm secondary" data-sact="scan">${icon('scan')} Scan</button>
          <button class="btn sm ghost" data-sact="lookup" title="Look up typed barcode">${icon('search')}</button></div></div>
      <div class="field"><label for="ie-name">Name</label><input class="input" id="ie-name" maxlength="80" placeholder="e.g. Basmati rice" value="${esc(st.name)}"></div>
      <div class="form-grid two">
        <div class="field"><label for="ie-qty">Quantity</label><input class="input" id="ie-qty" type="number" inputmode="decimal" step="any" min="0" value="${esc(st.quantity)}"></div>
        <div class="field"><label for="ie-unit">Unit</label><select class="input" id="ie-unit">${units.map((u) => `<option ${u === st.unit ? 'selected' : ''}>${esc(u)}</option>`).join('')}</select></div>
        <div class="field"><label for="ie-min">Warn me when at or below</label><input class="input" id="ie-min" type="number" inputmode="decimal" step="any" min="0" placeholder="Optional" value="${esc(st.minQuantity === '0' ? '' : st.minQuantity)}"></div>
        <div class="field"><label for="ie-exp">Expiry date (optional)</label><input class="input" id="ie-exp" type="date" value="${esc(st.expiry)}"></div></div>
      <div class="field"><label for="ie-notes">Notes (optional)</label><input class="input" id="ie-notes" maxlength="300" placeholder="e.g. top shelf" value="${esc(st.notes)}"></div>
      ${item ? `<button class="btn sm ghost" data-sact="history" style="align-self:flex-start">${icon('history')} History</button>` : ''}
      <div class="err" id="ie-err"></div>`);
  }
  draw();
  setTimeout(() => { if (!item && !st.name) { const n = $('#ie-name', sheet.el); if (n) n.focus(); } }, 60);
}


function choose({ title, message, options }) {
  return new Promise((resolve) => {
    let picked = false;
    openSheet({
      title, cls: 'small', body: `<p>${esc(message)}</p>`,
      foot: options.map((o, i) => `<button class="btn ${o.cls || ''}" data-sact="pick" data-i="${i}">${esc(o.label)}</button>`).join(''),
      onClose: () => { if (!picked) resolve(null); },
      actions: { pick: (el, _e, s) => { picked = true; s.close(); resolve(options[Number(el.dataset.i)].value); } },
    });
  });
}

async function undoMove(id, after) {
  try {
    const it = await api(`/warehouse/moves/${id}/undo`, { method: 'POST', body: {} });
    toast(`Undone — ${it.name} is back to ${fmtQ(it.quantity)} ${it.unit}`);
    if (after) after();
  } catch (e) { fail(e); }
}

const MOVE_TEXT = { dispensed: 'dispensed', used: 'used', restocked: 'added', added: 'added', undone: 'undo',
  counted: 'quantity changed', sent: 'sent', received: 'received' };
function movesHtml(moves, { attr = 'data-act', names = false } = {}) {
  if (!moves.length) return '<p class="muted">No changes yet.</p>';
  return `<div class="list">${moves.map((m) => `<div class="list-item ${m.undone ? 'undone' : ''}">
      <span class="pill ${m.reason === 'undone' ? 'info' : m.delta > 0 ? 'ok' : m.delta < 0 ? 'warn' : ''}">${m.delta > 0 ? '+' : ''}${fmtQ(m.delta)}${m.unit ? ` ${esc(m.unit)}` : ''}</span>
      <div class="grow">${names ? `<b>${esc(m.name)}</b> ` : ''}<span class="${names ? 'small muted' : ''}">${names ? '' : '<b>'}${esc(MOVE_TEXT[m.reason] || m.reason)}${names ? '' : '</b>'}</span>${m.note ? ` <span class="small muted">· ${esc(m.note)}</span>` : ''}
        <div class="tiny muted">${esc(m.by || '—')} · ${esc(ago(m.at))}${names ? '' : ` · then ${fmtQ(m.after)}`}${m.undone ? ' · undone' : ''}</div></div>
      ${m.undoable ? `<button class="btn sm secondary" ${attr}="undo" data-id="${m.id}">Undo</button>` : ''}</div>`).join('')}</div>`;
}
const recentHtml = (recent) => (recent && recent.length
  ? `<div class="section-title"><h2>Recent changes</h2><span class="count">tap Undo to fix a mistake</span></div><div class="card">${movesHtml(recent, { names: true })}</div>` : '');

function historySheet(item, onChanged) {
  const sheet = openSheet({ title: `History · ${item.name}`, cls: 'small', body: '<div class="loading"><span class="spinner"></span></div>',
    actions: { undo: (el) => undoMove(Number(el.dataset.id), () => { load(); if (onChanged) onChanged(); }) } });
  async function load() {
    try { sheet.body(movesHtml((await api(`/warehouse/items/${item.id}/history`)).moves, { attr: 'data-sact' })); }
    catch (e) { sheet.body(`<p class="err">${esc(e.message)}</p>`); }
  }
  load();
}

/* Add items (mode 'add') or take some out (mode 'out') of one item */
function amountSheet({ item, store, mode, onDone }) {
  const add = mode === 'add';
  let qty = add ? '1' : fmtQ(Math.min(1, item.quantity));
  const n = () => Number(String(qty).replace(',', '.'));
  const label = () => `${icon(add ? 'plus' : 'out')} ${add ? 'Add' : 'Dispense'}${n() > 0 ? ` ${fmtQ(n())} ${esc(item.unit)}` : ''}`;
  const sheet = openSheet({
    title: add ? `Add ${item.name}` : `Dispense ${item.name}`,
    cls: 'small',
    body: '',
    foot: `<button class="btn secondary" data-sact="close">Cancel</button><button class="btn ${add ? 'ok' : ''}" data-sact="go" id="am-go">${label()}</button>`,
    actions: {
      inc: () => set(n() + 1),
      dec: () => { if (n() > 1) set(n() - 1); },
      pick: (el) => set(Number(el.dataset.v)),
      go: async (el, _e, s) => {
        const q = n();
        if (!(q > 0)) { $('#am-err', s.el).textContent = add ? 'Enter how many you are adding.' : 'Enter how many you are taking out.'; return; }
        if (!add && q > item.quantity + 0.0005) { $('#am-err', s.el).textContent = `Only ${fmtQ(item.quantity)} ${item.unit} left.`; return; }
        busy(el, true, add ? 'Adding…' : 'Dispensing…');
        try {
          const body = { quantity: q, note: $('#am-note', s.el).value };
          if (add) body.expiry = $('#am-exp', s.el).value || null;
          const r = await api(`/warehouse/items/${item.id}/${add ? 'restock' : 'dispense'}`, { method: 'POST', body });
          s.close();
          toast(add ? `Added ${fmtQ(q)} ${item.unit} to ${item.name} — now ${fmtQ(r.quantity)}`
            : `Dispensed ${fmtQ(q)} ${item.unit} of ${item.name} — ${fmtQ(r.quantity)} left${r.low ? ' (running low)' : ''}`,
          { action: { label: 'Undo', fn: () => undoMove(r.moveId, onDone) } });
          if (onDone) onDone();
        } catch (e) { busy(el, false); $('#am-err', s.el).textContent = e.message; }
      },
    },
  });
  function set(v) {
    qty = fmtQ(Math.max(0, add ? v : Math.min(item.quantity, v)));
    $('#am-q', sheet.el).value = qty;
    $('#am-go', sheet.el).innerHTML = label();
  }
  const quick = add ? [1, 2, 5, 10] : [1, 2, 5].filter((x) => x < item.quantity);
  sheet.body(`<div class="center"><div class="small muted">${add ? 'How many are you adding?' : 'How many are you taking out?'}</div>
      <div class="tiny muted">Now ${fmtQ(item.quantity)} ${esc(item.unit)} in ${esc(store.icon)} ${esc(store.name)}</div></div>
    <div class="dispense-qty">
      <button class="icon-btn big-step" data-sact="dec" aria-label="Fewer">${icon('minus')}</button>
      <div class="dq-box"><input class="input" id="am-q" type="number" inputmode="decimal" step="any" min="0" value="${esc(qty)}" aria-label="How many"><span>${esc(item.unit)}</span></div>
      <button class="icon-btn big-step" data-sact="inc" aria-label="More">${icon('plus')}</button></div>
    <div class="chips" style="justify-content:center">${quick.map((x) => `<button class="chip" data-sact="pick" data-v="${x}">${add ? '+' : ''}${x}</button>`).join('')}
      ${add ? '' : `<button class="chip" data-sact="pick" data-v="${item.quantity}">All (${fmtQ(item.quantity)})</button>`}</div>
    <div class="field"><label for="am-note">${add ? 'Note (optional)' : "What's it for? (optional)"}</label>
      <input class="input" id="am-note" maxlength="200" placeholder="${add ? 'e.g. bought at Lulu' : 'e.g. Friday dinner'}"></div>
    ${add ? '<div class="field"><label for="am-exp">New expiry date (optional)</label><input class="input" id="am-exp" type="date"></div>' : ''}
    <div class="err" id="am-err"></div>`);
  sheet.el.addEventListener('input', (e) => { if (e.target.id === 'am-q') { qty = e.target.value; $('#am-go', sheet.el).innerHTML = label(); } });
}

/* tapping an item: what do you want to do with it? */
function itemMenu({ item, store, units, existing, onChanged }) {
  openSheet({
    title: item.name,
    cls: 'small',
    body: `<div class="photo-pick">${itemThumb(item)}<div class="grow"><div class="big-q">${fmtQ(item.quantity)} <span>${esc(item.unit)}</span></div>
        <div class="small muted">in ${esc(store.icon)} ${esc(store.name)}</div>
        <div class="row wrap" style="gap:6px;margin-top:4px">${item.low ? '<span class="pill warn">Low</span>' : ''}${expiryPill(item.expiry)}</div></div></div>
      <div class="menu-grid">
        <button class="menu-btn add" data-sact="add">${icon('plus')}<b>Add items</b><span>Bought more</span></button>
        <button class="menu-btn out" data-sact="out" ${item.quantity > 0 ? '' : 'disabled'}>${icon('out')}<b>Dispense</b><span>Take some out</span></button>
        <button class="menu-btn" data-sact="edit">${icon('edit')}<b>Edit details</b><span>Name, unit, photo…</span></button>
        <button class="menu-btn" data-sact="hist">${icon('history')}<b>History</b><span>Changes &amp; undo</span></button>
      </div>`,
    actions: {
      add: (_el, _e, s) => { s.close(); amountSheet({ item, store, mode: 'add', onDone: onChanged }); },
      out: (_el, _e, s) => { s.close(); amountSheet({ item, store, mode: 'out', onDone: onChanged }); },
      edit: (_el, _e, s) => { s.close(); itemEditor({ item, store, units, existing, onSaved: onChanged }); },
      hist: (_el, _e, s) => { s.close(); historySheet(item, onChanged); },
    },
  });
}

function storeEditor(store, onSaved) {
  openSheet({
    title: store ? 'Rename store' : 'New store',
    cls: 'small',
    body: `<p class="small muted">${store ? '' : 'For example Pantry, Freezer, Fridge or Store room. Only your family can see it.'}</p>
      <div class="row"><input class="input sec-emoji" id="se-icon" maxlength="8" value="${esc(store ? store.icon : '📦')}" aria-label="Emoji" style="width:56px;flex:none;text-align:center">
        <input class="input grow" id="se-name" maxlength="40" placeholder="Store name" value="${esc(store ? store.name : '')}"></div>
      <div class="err" id="se-err"></div>`,
    foot: '<button class="btn secondary" data-sact="close">Cancel</button><button class="btn" data-sact="save">Save</button>',
    actions: {
      save: async (el, _e, s) => {
        const body = { name: $('#se-name', s.el).value, icon: $('#se-icon', s.el).value };
        busy(el, true);
        try {
          const r = await api(store ? `/warehouse/stores/${store.id}` : '/warehouse/stores', { method: store ? 'PUT' : 'POST', body });
          s.close();
          onSaved(r);
        } catch (e) { busy(el, false); $('#se-err', s.el).textContent = e.message; }
      },
    },
  });
  setTimeout(() => { const n = $('#se-name'); if (n) n.focus(); }, 60);
}

VIEWS.whStores = async (seq) => {
  const o = await api('/warehouse/overview');
  S.whUnits = o.units;
  const storeTile = (st, href) => `<a class="card store-tile" href="${href}">
      <div class="st-ico">${esc(st.icon)}</div>
      <div class="grow"><h2>${esc(st.name)}</h2><div class="small muted">${plural(st.itemCount, 'item')}</div>
        <div class="row wrap" style="gap:6px;margin-top:6px">${st.lowCount ? `<span class="pill warn">${st.lowCount} low</span>` : ''}${st.expiringCount ? `<span class="pill danger">${st.expiringCount} expiring</span>` : ''}</div></div>
      <span class="mt-go">${icon('chevR')}</span></a>`;
  if (!paint(seq, `
    <div class="page-head"><div><div class="eyebrow">Warehouse · ${esc(myHouse().name)} family</div><h1>My stores</h1></div>
      <div class="row"><button class="btn secondary" data-act="new">${icon('plus')} New store</button>
        ${o.stores.length ? `<a class="btn" href="#/warehouse/dispense">${icon('out')} Dispense</a>` : ''}</div></div>
    <div class="stack">
      ${o.pending ? `<a class="banner info" href="#/warehouse/requests" style="text-decoration:none">${icon('inbox')}<div><b>${plural(o.pending, 'request')} waiting</b> — tap to see</div></a>` : ''}
      ${o.stores.length ? `<div class="store-grid">${o.stores.map((st) => storeTile(st, `#/warehouse/store/${st.id}`)).join('')}</div>`
        : `<div class="card empty"><div class="em">🗄️</div><p><b>No stores yet.</b><br>Create one for each place you keep things — like Pantry, Freezer or Store room. Only your family can see them.</p>
           <p style="margin-top:12px"><button class="btn" data-act="new">${icon('plus')} Create a store</button></p></div>`}
      <div class="section-title"><h2>Shared by everyone</h2></div>
      ${storeTile(o.main, '#/warehouse/main')}
    </div>`)) return;
  S.actions.new = () => storeEditor(null, (st) => { toast(`Created ${st.name} ✓`); go(`/warehouse/store/${st.id}`); });
  S.view = { refresh: () => VIEWS.whStores(S.seq) };
};

function storeView(isMain) {
  return async (seq, id) => {
    let data;
    if (isMain) {
      const o = await api('/warehouse/overview');
      data = await api(`/warehouse/stores/${o.main.id}`);
      data.hasHouse = o.hasHouse;
      data.myStores = o.stores;
    } else {
      data = await api(`/warehouse/stores/${id}`);
    }
    if (seq !== S.seq) return;
    const st = data.store;
    S.whUnits = data.units || UNITS_DEFAULT;
    let q = '';
    let filter = 'all';
    const canRequest = isMain && data.hasHouse;

    const row = (it) => {
      let right;
      if (!isMain) {
        right = `<div class="stepper qty"><button data-act="adj" data-id="${it.id}" data-d="-1" aria-label="Use one">${icon('minus')}</button>
          <div class="val">${fmtQ(it.quantity)}<small>${esc(it.unit)}</small></div>
          <button data-act="adj" data-id="${it.id}" data-d="1" aria-label="Add one">${icon('plus')}</button></div>`;
      } else {
        const inCart = S.whCart[it.id];
        const stock = `<div class="wh-avail"><b>${fmtQ(it.quantity)}</b> <span class="small muted">${esc(it.unit)}</span></div>`;
        right = stock + (!canRequest || it.quantity <= 0 ? '' : inCart
          ? `<div class="stepper qty"><button data-act="cdec" data-id="${it.id}" aria-label="Less">${icon(inCart <= 1 ? 'trash' : 'minus')}</button>
              <div class="val">${fmtQ(inCart)}<small>asked</small></div>
              <button data-act="cinc" data-id="${it.id}" aria-label="More">${icon('plus')}</button></div>`
          : `<button class="btn sm secondary" data-act="cadd" data-id="${it.id}">Request</button>`);
      }
      return `<div class="wh-row">${itemThumb(it)}
        <button class="wh-name" data-act="item" data-id="${it.id}"><div class="pk-name">${esc(it.name)}</div>
          <div class="row wrap" style="gap:6px;margin-top:3px">${it.low ? '<span class="pill warn">Low</span>' : ''}${expiryPill(it.expiry)}${it.quantity <= 0 ? '<span class="pill">Out</span>' : ''}</div></button>
        ${right}</div>`;
    };

    const draw = () => {
      const today = S.boot.today;
      const soon = addDays(today, 7);
      const list = data.items.filter((it) => (!q || it.name.toLowerCase().includes(q) || (it.barcode || '').includes(q))
        && (filter === 'all' || (filter === 'low' && it.low) || (filter === 'exp' && it.expiry && it.expiry <= soon)));
      const nLow = data.items.filter((it) => it.low).length;
      const nExp = data.items.filter((it) => it.expiry && it.expiry <= soon).length;
      $('#wh-filters').innerHTML = [['all', `All <span class="n">${data.items.length}</span>`], ['low', `Low <span class="n">${nLow}</span>`], ['exp', `Expiring <span class="n">${nExp}</span>`]]
        .map(([k, l]) => `<button class="chip ${filter === k ? 'active' : ''}" data-act="filter" data-f="${k}">${l}</button>`).join('');
      $('#wh-list').innerHTML = list.length ? list.map(row).join('')
        : `<div class="empty"><div class="em">${q || filter !== 'all' ? '🔎' : '📦'}</div><p>${q || filter !== 'all' ? 'Nothing matches.' : data.canEdit ? 'No items yet. Tap “Add item”, or scan a barcode.' : 'The main warehouse is empty for now.'}</p></div>`;
      $('#wh-recent').innerHTML = recentHtml(data.recent);
      const n = Object.keys(S.whCart).length;
      const bar = $('#cart-bar');
      if (bar) {
        bar.hidden = !n;
        bar.innerHTML = `<div class="grow small"><b>${plural(n, 'item')}</b> in your request</div><button class="btn" data-act="review">Review &amp; send</button>`;
      }
    };

    if (!paint(seq, `
      <div class="page-head"><div><div class="eyebrow">${isMain ? 'Warehouse · shared by everyone' : `Warehouse · ${esc(myHouse().name)} family`}</div>
        <h1>${esc(st.icon)} ${esc(st.name)}</h1></div>
        <div class="row">${data.canEdit ? `<button class="btn sm secondary" data-act="rename">${icon('edit')} Rename</button>` : ''}
          ${!isMain ? `<button class="btn sm danger-ghost" data-act="delstore">${icon('trash')}</button>` : ''}</div></div>
      ${isMain && !data.canEdit ? `<p class="muted" style="margin:-6px 0 12px">${canRequest ? 'Tap “Request” on what you need; the warehouse manager will send it to one of your stores.' : 'You can browse what is in the main warehouse.'}</p>` : ''}
      <div class="row wrap" style="margin-bottom:10px"><div class="search grow" style="flex-basis:220px">${icon('search')}<input class="input" type="search" data-in="q" placeholder="Search by name or barcode"></div>
        ${data.canEdit ? `<button class="btn secondary" data-act="scanadd">${icon('scan')} Scan</button><button class="btn secondary" data-act="add">${icon('plus')} Add item</button>
          <a class="btn" href="#/warehouse/dispense/${st.id}">${icon('out')} Dispense</a>` : ''}</div>
      <div class="chips" id="wh-filters"></div>
      <div class="card" style="margin-top:6px"><div id="wh-list"></div></div>
      <div id="wh-recent"></div>
      ${isMain ? '<div class="save-bar" id="cart-bar" hidden></div>' : ''}`)) return;
    draw();

    const reload = async () => {
      const fresh = await api(`/warehouse/stores/${st.id}`);
      Object.assign(data, fresh);
      draw();
    };
    const find = (el) => data.items.find((x) => x.id === Number(el.dataset.id));
    S.actions.filter = (el) => { filter = el.dataset.f; draw(); };
    S.inputs.q = (el) => { q = el.value.trim().toLowerCase(); draw(); };
    S.actions.add = () => itemEditor({ store: st, units: S.whUnits, existing: data.items, onSaved: reload });
    S.actions.undo = (el) => undoMove(Number(el.dataset.id), reload);
    S.actions.scanadd = async () => {
      try {
        const r = await scanFromCamera();
        if (!r) return;
        const here = (r.inStores || []).find((x) => x.storeId === st.id);
        if (here) {  // already in this store: add to it
          const it = data.items.find((x) => x.id === here.itemId);
          if (it) amountSheet({ item: it, store: st, mode: 'add', onDone: reload });
          return;
        }
        itemEditor({ store: st, units: S.whUnits, existing: data.items, onSaved: reload,
          prefill: { barcode: r.barcode, name: r.product ? r.product.name + (r.product.size ? ` ${r.product.size}` : '') : '', image: r.product && r.product.image } });
        if (!r.product) toast('Barcode read — type the item name.');
      } catch (e) { fail(e); }
    };
    S.actions.item = (el) => {
      const it = find(el);
      if (data.canEdit) itemMenu({ item: it, store: st, units: S.whUnits, existing: data.items, onChanged: reload });
      else openSheet({ title: it.name, cls: 'small', body: `<div class="photo-pick">${itemThumb(it)}<div><b>${fmtQ(it.quantity)} ${esc(it.unit)}</b> in the main warehouse
          ${it.barcode ? `<div class="tiny muted">Barcode ${esc(it.barcode)}</div>` : ''}${it.notes ? `<div class="small muted">${esc(it.notes)}</div>` : ''}</div></div>` });
    };
    S.actions.adj = async (el) => {
      const it = find(el);
      const d = Number(el.dataset.d);
      if (d < 0 && it.quantity <= 0) return;
      try {
        const r = await api(`/warehouse/items/${it.id}/adjust`, { method: 'POST', body: { delta: d } });
        Object.assign(it, r);
        draw();
        toast(`${d > 0 ? 'Added' : 'Took out'} 1 ${it.unit} of ${it.name} — now ${fmtQ(r.quantity)}`, { action: { label: 'Undo', fn: () => undoMove(r.moveId, reload) } });
      } catch (e) { fail(e); }
    };
    S.actions.cadd = (el) => { S.whCart[Number(el.dataset.id)] = Math.min(1, find(el).quantity) || 1; draw(); };
    S.actions.cinc = (el) => { const it = find(el); S.whCart[it.id] = Math.min(it.quantity, (S.whCart[it.id] || 0) + 1); draw(); };
    S.actions.cdec = (el) => { const id = Number(el.dataset.id); S.whCart[id] = (S.whCart[id] || 0) - 1; if (S.whCart[id] <= 0) delete S.whCart[id]; draw(); };
    S.actions.review = () => requestSheet(data, () => { S.whCart = {}; reload(); });
    S.actions.rename = () => storeEditor(st, (r) => { Object.assign(st, r); toast('Saved'); VIEWS[isMain ? 'whMain' : 'whStore'](S.seq, st.id); });
    S.actions.delstore = async () => {
      if (!(await ask({ title: `Delete ${st.name}?`, message: data.items.length ? `Its ${plural(data.items.length, 'item')} will be deleted too. This can't be undone.` : 'This store is empty.', ok: 'Delete store', danger: true }))) return;
      try { await api(`/warehouse/stores/${st.id}`, { method: 'DELETE', body: {} }); toast('Store deleted'); go('/warehouse'); } catch (e) { fail(e); }
    };
    S.view = { refresh: () => VIEWS[isMain ? 'whMain' : 'whStore'](S.seq, id) };
  };
}
VIEWS.whStore = storeView(false);
VIEWS.whMain = storeView(true);

function requestSheet(data, onSent) {
  const lines = () => Object.entries(S.whCart).map(([id, qty]) => ({ it: data.items.find((x) => x.id === Number(id)), qty })).filter((l) => l.it);
  const sheet = openSheet({
    title: 'Request from the main warehouse',
    body: '',
    foot: '<button class="btn secondary" data-sact="close">Cancel</button><button class="btn" data-sact="send">Send request</button>',
    actions: {
      inc: (el) => { keep(); const l = lines().find((x) => x.it.id === Number(el.dataset.id)); S.whCart[l.it.id] = Math.min(l.it.quantity, l.qty + 1); draw(); },
      dec: (el) => { keep(); const id = Number(el.dataset.id); S.whCart[id] -= 1; if (S.whCart[id] <= 0) delete S.whCart[id]; draw(); },
      send: async (el, _e, s) => {
        keep();
        const ls = lines();
        if (!ls.length) { s.close(); return; }
        busy(el, true, 'Sending…');
        try {
          let toStoreId = Number(form.store);
          if (!toStoreId) {
            const created = await api('/warehouse/stores', { method: 'POST', body: { name: form.newStore || 'Pantry', icon: '🗄️' } });
            toStoreId = created.id;
          }
          await api('/warehouse/requests', { method: 'POST', body: { toStoreId, notes: form.notes,
            lines: ls.map((l) => ({ itemId: l.it.id, quantity: l.qty })) } });
          s.close();
          toast('Request sent — the warehouse manager has been notified ✓');
          onSent();
          go('/warehouse/requests');
        } catch (e) { busy(el, false); $('#rq-err', s.el).textContent = e.message; }
      },
    },
  });
  const form = { store: data.myStores[0] ? String(data.myStores[0].id) : '', newStore: 'Pantry', notes: '' };
  function keep() {
    const v = (id) => $(id, sheet.el);
    if (v('#rq-store')) form.store = v('#rq-store').value;
    if (v('#rq-new')) form.newStore = v('#rq-new').value;
    if (v('#rq-notes')) form.notes = v('#rq-notes').value;
  }
  function draw() {
    const ls = lines();
    sheet.body(`${ls.length ? `<div class="picked">${ls.map((l) => `<div class="pk-row">${itemThumb(l.it)}
        <div class="grow"><div class="pk-name">${esc(l.it.name)}</div><div class="tiny muted">${fmtQ(l.it.quantity)} ${esc(l.it.unit)} available</div></div>
        <div class="stepper"><button data-sact="dec" data-id="${l.it.id}" aria-label="Less">${icon(l.qty <= 1 ? 'trash' : 'minus')}</button>
          <div class="val">${fmtQ(l.qty)}<small>${esc(l.it.unit)}</small></div>
          <button data-sact="inc" data-id="${l.it.id}" aria-label="More">${icon('plus')}</button></div></div>`).join('')}</div>`
      : '<p class="muted">Your request is empty.</p>'}
      <div class="field"><label for="rq-store">Deliver to</label>
        ${data.myStores.length ? `<select class="input" id="rq-store">${data.myStores.map((m) => `<option value="${m.id}" ${String(m.id) === form.store ? 'selected' : ''}>${esc(m.icon)} ${esc(m.name)}</option>`).join('')}</select>`
          : `<input class="input" id="rq-new" maxlength="40" value="${esc(form.newStore)}"><span class="tiny muted">You have no stores yet — this one will be created for your family.</span>`}</div>
      <div class="field"><label for="rq-notes">Note for the warehouse (optional)</label><input class="input" id="rq-notes" maxlength="300" value="${esc(form.notes)}" placeholder="e.g. needed by Thursday"></div>
      <div class="err" id="rq-err"></div>`);
  }
  draw();
}

const REQ_STATUS = { pending: ['warn', 'Waiting'], approved: ['ok', 'Approved'], rejected: ['danger', 'Declined'], cancelled: ['', 'Cancelled'] };
function requestCard(r, { manager = false, mine = false } = {}) {
  const [cls, label] = REQ_STATUS[r.status] || ['', r.status];
  return `<div class="card urgent-card" style="--c:${esc(r.houseColor)}">
    <div class="row between wrap"><span class="house-tag"><span class="dot" style="--c:${esc(r.houseColor)}"></span>${esc(r.houseName)} family</span>
      <span class="pill ${cls}">${label}</span></div>
    <div class="small muted" style="margin-top:2px">${esc(ago(r.createdAt))} · by ${esc(r.requestedBy || '—')} · to ${esc(r.toStoreIcon || '')} ${esc(r.toStoreName || 'deleted store')}</div>
    <ul class="order-items">${r.lines.map((l) => `<li><span>${esc(l.name)}</span><span class="q">${r.status === 'approved' && l.sent !== l.quantity
      ? `<s class="muted">${fmtQ(l.quantity)}</s>&nbsp;${fmtQ(l.sent || 0)}` : fmtQ(l.quantity)} ${esc(l.unit)}${manager && r.status === 'pending' ? ` <span class="tiny muted">(${fmtQ(l.available || 0)} left)</span>` : ''}</span></li>`).join('')}</ul>
    ${r.notes ? `<div class="note">“${esc(r.notes)}”</div>` : ''}
    ${r.decisionNote ? `<div class="banner info" style="margin-top:8px">${icon('warehouse')}<div>${esc(r.decidedBy || 'Warehouse')}: ${esc(r.decisionNote)}</div></div>` : ''}
    ${r.status === 'pending' ? `<div class="row wrap" style="margin-top:12px">
      ${manager ? `<button class="btn sm ok" data-act="approve" data-id="${r.id}">${icon('check')} Approve</button><button class="btn sm danger-ghost" data-act="reject" data-id="${r.id}">Decline</button>` : ''}
      ${mine ? `<button class="btn sm danger-ghost" data-act="cancel" data-id="${r.id}">Cancel request</button>` : ''}</div>` : ''}</div>`;
}

VIEWS.whRequests = async (seq) => {
  const d = await api('/warehouse/requests');
  const all = [...d.waiting, ...d.mine, ...d.handled];
  const myPending = d.mine.filter((r) => r.status === 'pending');
  if (!paint(seq, `
    <div class="page-head"><div><div class="eyebrow">Warehouse</div><h1>Requests</h1></div>
      <a class="btn secondary" href="#/warehouse/main">${icon('warehouse')} Main warehouse</a></div>
    ${d.isManager ? `<div class="section-title" style="margin-top:4px"><h2>Waiting for you</h2><span class="count">${d.waiting.length || ''}</span></div>
      <div class="k-grid cols">${d.waiting.length ? d.waiting.map((r) => requestCard(r, { manager: true, mine: r.houseId === S.user.houseId })).join('') : '<p class="muted">Nothing to approve right now.</p>'}</div>` : ''}
    ${S.user.houseId ? `<div class="section-title"><h2>Your family's requests</h2></div>
      <div class="k-grid cols">${d.mine.length ? d.mine.filter((r) => !(d.isManager && r.status === 'pending')).map((r) => requestCard(r, { mine: true })).join('') || (myPending.length ? '<p class="muted">Your waiting requests are listed above.</p>' : '') : `<div class="card empty"><div class="em">📦</div><p>No requests yet. Open the <a href="#/warehouse/main">main warehouse</a> and tap “Request” on what you need.</p></div>`}</div>` : ''}
    ${d.isManager && d.handled.length ? `<details style="margin-top:18px"><summary class="small muted" style="cursor:pointer">Recently handled (${d.handled.length})</summary>
      <div class="k-grid cols" style="margin-top:10px">${d.handled.map((r) => requestCard(r)).join('')}</div></details>` : ''}`, true)) return;
  const byId = (el) => all.find((r) => r.id === Number(el.dataset.id));
  S.actions.cancel = async (el) => {
    if (!(await ask({ title: 'Cancel this request?', ok: 'Cancel request', danger: true }))) return;
    try { await api(`/warehouse/requests/${el.dataset.id}/cancel`, { method: 'POST', body: {} }); toast('Request cancelled'); VIEWS.whRequests(S.seq); } catch (e) { fail(e); }
  };
  S.actions.reject = async (el) => {
    const note = await ask({ title: 'Decline this request?', message: 'Tell the family why (optional).', ok: 'Decline', danger: true, input: { placeholder: 'e.g. out of stock until next week' } });
    if (note === null) return;
    try { await api(`/warehouse/requests/${el.dataset.id}/reject`, { method: 'POST', body: { note } }); toast('Declined — the family was told'); VIEWS.whRequests(S.seq); } catch (e) { fail(e); }
  };
  S.actions.approve = (el) => {
    const r = byId(el);
    openSheet({
      title: `Send to ${r.houseName} family`,
      body: `<p class="small muted">Change a number to send less (0 = don't send). Stock moves from the main warehouse to their ${esc(r.toStoreName || 'store')}.</p>
        <div class="list">${r.lines.map((l) => `<div class="list-item"><div class="grow"><b>${esc(l.name)}</b>
          <div class="tiny muted">asked ${fmtQ(l.quantity)} ${esc(l.unit)} · ${fmtQ(l.available || 0)} left</div></div>
          <input class="input" style="width:96px" type="number" inputmode="decimal" step="any" min="0" max="${l.available || 0}" data-line="${l.id}" value="${fmtQ(Math.min(l.quantity, l.available || 0))}" aria-label="Send">
          <span class="small muted">${esc(l.unit)}</span></div>`).join('')}</div>
        <div class="field"><label for="ap-note">Note for the family (optional)</label><input class="input" id="ap-note" maxlength="300"></div>
        <div class="err" id="ap-err"></div>`,
      foot: '<button class="btn secondary" data-sact="close">Cancel</button><button class="btn ok" data-sact="go">Approve &amp; send</button>',
      actions: {
        go: async (b, _e, s) => {
          busy(b, true, 'Sending…');
          try {
            await api(`/warehouse/requests/${r.id}/approve`, { method: 'POST', body: { note: $('#ap-note', s.el).value,
              lines: $$('[data-line]', s.el).map((i) => ({ id: Number(i.dataset.line), sent: i.value || 0 })) } });
            s.close();
            toast('Approved — stock moved and the family was told ✓');
            VIEWS.whRequests(S.seq);
          } catch (e) { busy(b, false); $('#ap-err', s.el).textContent = e.message; }
        },
      },
    });
  };
  S.view = { refresh: () => VIEWS.whRequests(S.seq) };
};


/* Dispense: 1) pick a store  2) tap the item  3) say how many */
VIEWS.whDispense = async (seq, storeId) => {
  const o = await api('/warehouse/overview');
  const stores = [...o.stores, ...(o.isManager ? [o.main] : [])];
  const W = { store: null, items: [], item: null, qty: '1', note: '', q: '' };
  const openStore = async (id) => {
    const d = await api(`/warehouse/stores/${id}`);
    W.store = d.store;
    W.items = d.items;
    W.recent = d.recent;
    W.item = null;
    W.q = '';
  };
  if (!storeId && stores.length === 1) storeId = stores[0].id;  // only one store: no need to ask
  if (storeId && stores.some((x) => x.id === Number(storeId))) await openStore(Number(storeId));
  if (seq !== S.seq) return;

  const qtyNum = () => Number(String(W.qty).replace(',', '.'));
  const btnLabel = () => {
    const n = qtyNum();
    return n > 0 ? `${icon('out')} Dispense ${fmtQ(n)} ${esc(W.item.unit)}` : `${icon('out')} Dispense`;
  };

  function draw() {
    let body;
    const step = (n, text) => `<div class="step-note"><span class="step-dot">${n}</span><span>${text}</span></div>`;
    if (!W.store) {
      body = step(1, 'Which store are you taking from?') + (stores.length
        ? `<div class="store-grid">${stores.map((x) => `<button class="card store-tile" data-act="store" data-id="${x.id}">
            <div class="st-ico">${esc(x.icon)}</div><div class="grow"><h2>${esc(x.name)}</h2><div class="small muted">${plural(x.itemCount, 'item')}</div></div>
            <span class="mt-go">${icon('chevR')}</span></button>`).join('')}</div>`
        : `<div class="card empty"><div class="em">🗄️</div><p>You have no stores yet.</p><p style="margin-top:10px"><a class="btn" href="#/warehouse">Create a store</a></p></div>`);
    } else if (!W.item) {
      const list = W.items.filter((it) => !W.q || it.name.toLowerCase().includes(W.q) || (it.barcode || '').includes(W.q));
      body = `<div class="row between wrap" style="margin-bottom:6px">${step(2, `Tap the item you're taking out of <b>${esc(W.store.icon)} ${esc(W.store.name)}</b>`)}
          ${stores.length > 1 ? `<button class="btn sm ghost" data-act="change">Change store</button>` : ''}</div>
        <div class="row" style="margin-bottom:10px"><div class="search grow">${icon('search')}<input class="input" type="search" data-in="dq-search" placeholder="Search" value="${esc(W.q)}"></div>
          <button class="btn secondary" data-act="scan">${icon('scan')} Scan</button></div>
        <div class="card">${list.length ? list.map((it) => `<button class="wh-row pick" data-act="pick" data-id="${it.id}" ${it.quantity > 0 ? '' : 'disabled'}>
            ${itemThumb(it)}<div class="grow"><div class="pk-name">${esc(it.name)}</div>
              <div class="row wrap" style="gap:6px;margin-top:3px">${it.low ? '<span class="pill warn">Low</span>' : ''}${expiryPill(it.expiry)}${it.quantity > 0 ? '' : '<span class="pill">Out</span>'}</div></div>
            <div class="wh-avail"><b>${fmtQ(it.quantity)}</b> <span class="small muted">${esc(it.unit)}</span></div></button>`).join('')
          : `<div class="empty"><div class="em">📦</div><p>${W.q ? 'Nothing matches.' : 'This store is empty.'}</p></div>`}</div>
        ${recentHtml(W.recent)}`;
    } else {
      const it = W.item;
      body = `${step(3, 'How many are you taking out?')}
        <div class="card stack dispense-card">
          <div class="photo-pick">${itemThumb(it)}<div class="grow"><h2>${esc(it.name)}</h2>
            <div class="small muted">${fmtQ(it.quantity)} ${esc(it.unit)} in ${esc(W.store.icon)} ${esc(W.store.name)}</div></div></div>
          <div class="dispense-qty">
            <button class="icon-btn big-step" data-act="dec" aria-label="Fewer">${icon('minus')}</button>
            <div class="dq-box"><input class="input" id="dq" type="number" inputmode="decimal" step="any" min="0" max="${it.quantity}" data-in="dq" value="${esc(W.qty)}" aria-label="How many"><span>${esc(it.unit)}</span></div>
            <button class="icon-btn big-step" data-act="inc" aria-label="More">${icon('plus')}</button></div>
          <div class="chips" style="justify-content:center">${[1, 2, 5].filter((n) => n < it.quantity).map((n) => `<button class="chip" data-act="set" data-v="${n}">${n}</button>`).join('')}
            <button class="chip" data-act="set" data-v="${it.quantity}">All (${fmtQ(it.quantity)})</button></div>
          <div class="field"><label for="dn">What's it for? (optional)</label><input class="input" id="dn" maxlength="200" data-in="dn" value="${esc(W.note)}" placeholder="e.g. Friday dinner"></div>
          <div class="err" id="d-err"></div>
          <div class="row"><button class="btn secondary" data-act="back">Back</button>
            <button class="btn big grow" data-act="go" id="dbtn">${btnLabel()}</button></div>
        </div>`;
    }
    paint(S.seq, `<div class="page-head"><div><div class="eyebrow">Warehouse</div><h1>Dispense</h1>
      <div class="muted">Take items out of a store — the stock goes down straight away.</div></div></div>${body}`);
  }
  draw();

  S.actions.store = async (el) => { try { await openStore(Number(el.dataset.id)); draw(); window.scrollTo(0, 0); } catch (e) { fail(e); } };
  S.actions.change = () => { W.store = null; W.item = null; draw(); };
  S.inputs['dq-search'] = (el) => {
    W.q = el.value.trim().toLowerCase();
    const pos = el.selectionStart;
    draw();
    const again = $('[data-in="dq-search"]');
    if (again) { again.focus(); again.setSelectionRange(pos, pos); }
  };
  S.actions.pick = (el) => {
    W.item = W.items.find((x) => x.id === Number(el.dataset.id));
    W.qty = String(Math.min(1, W.item.quantity));
    W.note = '';
    draw();
    window.scrollTo(0, 0);
  };
  S.actions.scan = async () => {
    try {
      const r = await scanFromCamera();
      if (!r) return;
      let it = W.items.find((x) => x.barcode && x.barcode === r.barcode);
      if (!it) {
        const other = (r.inStores || []).find((x) => stores.some((y) => y.id === x.storeId));
        if (!other) { toast(`${r.product ? r.product.name : 'That product'} isn't in your stores.`, { error: true }); return; }
        await openStore(other.storeId);
        it = W.items.find((x) => x.id === other.itemId);
        toast(`Found in ${other.storeIcon} ${other.storeName}`);
      }
      if (it && it.quantity > 0) { W.item = it; W.qty = String(Math.min(1, it.quantity)); W.note = ''; }
      else if (it) toast(`${it.name} is out of stock here.`, { error: true });
      draw();
    } catch (e) { fail(e); }
  };
  const setQty = (v) => { W.qty = fmtQ(Math.max(0, Math.min(W.item.quantity, v))); draw(); };
  S.actions.inc = () => setQty((qtyNum() || 0) + 1);
  S.actions.dec = () => { const n = qtyNum() || 0; if (n > 1) setQty(n - 1); };
  S.actions.set = (el) => setQty(Number(el.dataset.v));
  S.inputs.dq = (el) => { W.qty = el.value; $('#dbtn').innerHTML = btnLabel(); };
  S.inputs.dn = (el) => { W.note = el.value; };
  S.actions.back = () => { W.item = null; draw(); };
  S.actions.undo = (el) => undoMove(Number(el.dataset.id), async () => { await openStore(W.store.id); draw(); });
  S.actions.go = async (el) => {
    const n = qtyNum();
    const it = W.item;
    if (!(n > 0)) { $('#d-err').textContent = 'Enter how many you are taking out.'; return; }
    if (n > it.quantity + 0.0005) { $('#d-err').textContent = `Only ${fmtQ(it.quantity)} ${it.unit} left.`; return; }
    busy(el, true, 'Dispensing…');
    try {
      const updated = await api(`/warehouse/items/${it.id}/dispense`, { method: 'POST', body: { quantity: n, note: W.note } });
      Object.assign(it, updated);
      const refreshList = async () => { await openStore(W.store.id); draw(); };
      toast(`Dispensed ${fmtQ(n)} ${it.unit} of ${it.name} — ${fmtQ(updated.quantity)} left${updated.low ? ' (running low)' : ''}`,
        { action: { label: 'Undo', fn: () => undoMove(updated.moveId, refreshList) } });
      await refreshList();
      window.scrollTo(0, 0);
    } catch (e) { busy(el, false); $('#d-err').textContent = e.message; }
  };
  // live updates: refresh the item list, but never while someone is typing an amount
  S.view = { refresh: async () => { if (W.store && !W.item) { try { await openStore(W.store.id); draw(); } catch (e) { /* offline */ } } } };
};

VIEWS.whScan = async (seq) => {
  const o = await api('/warehouse/overview');
  S.whUnits = o.units;
  const targets = [...o.stores, ...(o.isManager ? [o.main] : [])];
  let result = null;
  const draw = () => {
    const p = result && result.product;
    paint(S.seq, `
      <div class="page-head"><div><div class="eyebrow">Warehouse</div><h1>Scan a barcode</h1>
        <div class="muted">Point your camera at a barcode to find out what the product is — then add it to a store.</div></div></div>
      <div class="stack">
        <div class="card scan-card">
          <button class="scan-big" data-act="shoot">${icon('scan')}<b>Scan with the camera</b><span class="small muted">Point it at the barcode — it reads it by itself</span></button>
          <div class="row" style="margin-top:12px"><input class="input grow" id="sc-code" inputmode="numeric" placeholder="…or type the numbers under it" value="${esc(result ? result.barcode : '')}">
            <button class="btn secondary" data-act="look">${icon('search')} Look up</button></div></div>
        ${result ? `<div class="card">
          <div class="photo-pick"><div class="thumb">${p && p.image ? `<img src="${esc(p.image)}" alt="">` : '📦'}</div>
            <div class="grow"><h2>${p ? esc(p.name) : 'Unknown product'}</h2>
              ${p ? `<div class="small muted">${productLine(p)}</div>` : '<div class="small muted">Not found in the free product databases. Add it with your own name and the app will remember it.</div>'}
              <div class="tiny muted" style="margin-top:4px">Barcode ${esc(result.barcode)}${p ? ` · from ${esc(p.source)}` : ''}</div></div></div>
          ${(result.inStores || []).length ? `<div class="banner ok" style="margin-top:12px">${icon('box')}<div>${result.inStores.map((x) => `You have <b>${fmtQ(x.quantity)} ${esc(x.unit)}</b> in ${esc(x.storeIcon)} <a href="#/warehouse/${x.kind === 'main' ? 'main' : `store/${x.storeId}`}">${esc(x.storeName)}</a>`).join('<br>')}</div></div>` : ''}
          ${targets.length ? `<div class="field" style="margin-top:14px"><span class="label">Add it to</span><div class="chips">${targets.map((t) => `<button class="chip" data-act="addto" data-id="${t.id}">${esc(t.icon)} ${esc(t.name)}</button>`).join('')}</div></div>`
            : o.hasHouse ? `<p class="small muted" style="margin-top:12px">Create a store in <a href="#/warehouse">My stores</a> to add items.</p>` : ''}
        </div>` : ''}
      </div>`);
  };
  if (seq !== S.seq) return;
  draw();
  S.actions.shoot = async () => {
    try { const r = await scanFromCamera(); if (r) { result = r; draw(); } } catch (e) { fail(e); }
  };
  S.actions.look = async () => {
    const code = $('#sc-code').value.trim();
    if (!code) return;
    try { result = await api(`/warehouse/lookup?barcode=${encodeURIComponent(code)}`); draw(); } catch (e) { fail(e); }
  };
  S.actions.addto = (el) => {
    const t = targets.find((x) => x.id === Number(el.dataset.id));
    const p = result.product;
    const there = (result.inStores || []).find((x) => x.storeId === t.id);
    const back = () => go(t.kind === 'main' ? '/warehouse/main' : `/warehouse/store/${t.id}`);
    if (there) {  // already in that store: add to it
      amountSheet({ item: { id: there.itemId, name: there.name, unit: there.unit, quantity: there.quantity }, store: t, mode: 'add', onDone: back });
      return;
    }
    itemEditor({ store: t, units: S.whUnits, onSaved: back,
      prefill: { barcode: result.barcode, name: p ? p.name + (p.size ? ` ${p.size}` : '') : '', image: p && p.image } });
  };
};

/* ============================== boot ============================== */
async function boot() {
  try {
    S.boot = await api('/bootstrap');
  } catch (e) {
    $('#view').innerHTML = `<div class="empty"><div class="em">📡</div><p>${esc(e.message)}</p>
      <p style="margin-top:12px"><button class="btn secondary" data-act="reload">Try again</button></p></div>`;
    return;
  }
  S.user = S.boot.user;
  if (S.user) {
    S.version = S.boot.version;
    S.menuVersion = S.boot.menuVersion;
    S.actHouse = S.user.houseId;
    await loadMenu();
    renderShell();
    startPolling();
  } else {
    $('#header').hidden = true;
    $('#tabbar').hidden = true;
  }
  await route();
}

boot();
