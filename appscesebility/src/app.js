'use strict';
const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const store = {
  get(k, d) { try { const v = localStorage.getItem('aps.' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { localStorage.setItem('aps.' + k, JSON.stringify(v)); }
};

/* ---------- ustawienia ---------- */
function applySettings() {
  document.documentElement.dataset.theme = store.get('theme', 'kawa');
  document.documentElement.dataset.size = store.get('size', 'duzy');
  $$('[data-theme-btn]').forEach((b) => b.classList.toggle('on', b.dataset.themeBtn === store.get('theme', 'kawa')));
  $$('[data-size-btn]').forEach((b) => b.classList.toggle('on', b.dataset.sizeBtn === store.get('size', 'duzy')));
  if (typeof renderGame === 'function') renderGame();
}
$$('[data-theme-btn]').forEach((b) => b.onclick = () => { store.set('theme', b.dataset.themeBtn); applySettings(); });
$$('[data-size-btn]').forEach((b) => b.onclick = () => { store.set('size', b.dataset.sizeBtn); applySettings(); });

/* ---------- zegar ---------- */
function tick() {
  const d = new Date();
  const h = d.getHours();
  $('#clock').textContent = d.toLocaleTimeString('pl-PL', { hour: '2-digit', minute: '2-digit' });
  $('#date').textContent = d.toLocaleDateString('pl-PL', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  $('#greet').textContent = h >= 5 && h < 12 ? '☀️ Dzień dobry! Miłego poranka' : h >= 12 && h < 18 ? '🌤️ Dzień dobry! Miłego popołudnia' : '🌙 Dobry wieczór! Czas odpocząć';
}
tick(); setInterval(tick, 1000);

/* ---------- adresy ---------- */
function normalizeUrl(s) {
  s = (s || '').trim();
  if (!s) return null;
  if (/^https?:\/\//i.test(s)) { try { return new URL(s).href; } catch { return null; } }
  if (/\s/.test(s)) return null;
  if (/^(localhost|[\w-]+(\.[\w-]+)+)(:\d+)?(\/.*)?$/i.test(s) && /\.[a-z]{2,}(:\d+)?(\/|$)/i.test(s)) {
    try { return new URL('https://' + s).href; } catch { return null; }
  }
  return null;
}
const hostOf = (u) => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return u; } };

/* ---------- kafelki ---------- */
const DEFAULT_TYG = 'https://24tp.pl';
function tilesData() {
  return [
    { id: 'wp', name: 'WP.pl', sub: 'Wiadomości', icon: '📰', url: 'https://www.wp.pl', c: 'c1' },
    { id: 'tyg', name: 'Tygodnik', sub: hostOf(store.get('tygUrl', DEFAULT_TYG)), icon: '🗞️', url: store.get('tygUrl', DEFAULT_TYG), c: 'c2', edit: true },
    { id: 'tiktok', name: 'TikTok', sub: 'Krótkie filmiki', icon: '🎵', url: 'https://www.tiktok.com', c: 'c3' },
    { id: 'pasjans', name: 'Pasjans', sub: 'Gra w karty', icon: '🃏', game: true, c: 'c2' },
    ...store.get('custom', []).map((t, i) => ({ id: 'c' + i, idx: i, name: t.name, sub: hostOf(t.url), icon: t.icon || '⭐', url: t.url, c: ['c1', 'c2', 'c3'][i % 3], custom: true }))
  ];
}
function renderTiles() {
  const box = $('#tiles');
  box.innerHTML = '';
  tilesData().forEach((t) => {
    const el = document.createElement('div');
    el.className = 'tile ' + t.c;
    el.setAttribute('role', 'button');
    el.tabIndex = 0;
    el.innerHTML = `<div class="ico"></div><div class="nm"></div><div class="sub"></div>`;
    el.querySelector('.ico').textContent = t.icon;
    el.querySelector('.nm').textContent = t.name;
    el.querySelector('.sub').textContent = t.sub;
    const open = () => t.game ? openGame() : openSite(t.url, t.name);
    el.onclick = open;
    el.onkeydown = (e) => { if (e.key === 'Enter') open(); };
    if (t.edit || t.custom) {
      const b = document.createElement('button');
      b.className = 'edit'; b.textContent = '✏️'; b.title = 'Zmień';
      b.onclick = (e) => { e.stopPropagation(); t.edit ? editTyg() : editCustom(t.idx); };
      el.appendChild(b);
    }
    box.appendChild(el);
  });
}

/* ---------- okienko (zamiast prompt) ---------- */
const EMOJIS = ['⭐', '📺', '🎬', '📻', '🛒', '🏦', '⛅', '🍲', '💊', '📖', '✉️', '🎮', '⚽', '🙏', '🌷', '❤️'];
let modalSave = null;
function showModal({ title, name, url, icon, showName = true, showIcon = true, onSave, onDelete }) {
  $('#mTitle').textContent = title;
  $('#mName').value = name || ''; $('#mUrl').value = url || ''; $('#mIcon').value = icon || '⭐';
  $('#lName').classList.toggle('hidden', !showName);
  $('#lIcon').classList.toggle('hidden', !showIcon);
  $('#mErr').textContent = '';
  const btns = $('.dlgBtns');
  btns.querySelector('.del')?.remove();
  if (onDelete) {
    const d = document.createElement('button');
    d.type = 'button'; d.className = 'big del'; d.textContent = '🗑️ Usuń';
    d.style.marginRight = 'auto';
    d.onclick = () => { if (confirm('Na pewno usunąć ten skrót?')) { onDelete(); hideModal(); } };
    btns.prepend(d);
  }
  modalSave = onSave;
  $('#modal').classList.remove('hidden');
  setTimeout(() => (showName ? $('#mName') : $('#mUrl')).focus(), 30);
}
function hideModal() { $('#modal').classList.add('hidden'); modalSave = null; }
$('#emojis').innerHTML = '';
EMOJIS.forEach((e) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = e; b.onclick = () => $('#mIcon').value = e; $('#emojis').appendChild(b); });
$('#mCancel').onclick = hideModal;
$('#modal').onclick = (e) => { if (e.target.id === 'modal') hideModal(); };
$('#modalForm').onsubmit = (e) => {
  e.preventDefault();
  const url = normalizeUrl($('#mUrl').value);
  if (!url) { $('#mErr').textContent = 'Wpisz poprawny adres, np. onet.pl'; return; }
  const name = $('#mName').value.trim();
  if (!$('#lName').classList.contains('hidden') && !name) { $('#mErr').textContent = 'Wpisz nazwę skrótu'; return; }
  modalSave && modalSave({ name, url, icon: $('#mIcon').value.trim() || '⭐' });
  hideModal(); renderTiles();
};
function editTyg() {
  showModal({ title: '✏️ Adres Tygodnika', url: store.get('tygUrl', DEFAULT_TYG), showName: false, showIcon: false,
    onSave: ({ url }) => store.set('tygUrl', url) });
}
function editCustom(i) {
  const list = store.get('custom', []);
  const t = list[i];
  showModal({ title: '✏️ Zmień skrót', name: t.name, url: t.url, icon: t.icon,
    onSave: (v) => { list[i] = v; store.set('custom', list); },
    onDelete: () => { list.splice(i, 1); store.set('custom', list); renderTiles(); } });
}
$('#addBtn').onclick = () => showModal({ title: '＋ Dodaj własny skrót', onSave: (v) => { const l = store.get('custom', []); l.push(v); store.set('custom', l); } });

/* ---------- wyszukiwarka ---------- */
function renderRecent() {
  const box = $('#recent');
  box.innerHTML = '';
  const list = store.get('recent', []);
  list.forEach((q) => {
    const b = document.createElement('button');
    b.className = 'chip'; b.textContent = '🕘 ' + q;
    b.onclick = () => doSearch(q);
    box.appendChild(b);
  });
  if (list.length) {
    const x = document.createElement('button');
    x.className = 'chip x'; x.textContent = '✕ Wyczyść';
    x.onclick = () => { store.set('recent', []); renderRecent(); };
    box.appendChild(x);
  }
}
function doSearch(q) {
  q = q.trim();
  if (!q) return;
  const list = store.get('recent', []).filter((x) => x !== q);
  list.unshift(q); store.set('recent', list.slice(0, 8));
  renderRecent();
  const url = normalizeUrl(q);
  if (url) openSite(url, hostOf(url));
  else openSite('https://duckduckgo.com/?kl=pl-pl&q=' + encodeURIComponent(q), '🔎 ' + q, 'szukaj');
  $('#q').value = '';
}
$('#searchForm').onsubmit = (e) => { e.preventDefault(); doSearch($('#q').value); };

/* ---------- przeglądarka z pamięcią (keep-alive) ---------- */
const views = new Map(); // klucz -> webview
let currentKey = null;
function show(id) {
  $$('.screen').forEach((s) => s.classList.toggle('active', s.id === id));
}
function openSite(url, title, keyOverride) {
  const key = keyOverride || hostOf(url);
  let wv = views.get(key);
  if (!wv) {
    wv = document.createElement('webview');
    wv.setAttribute('partition', 'persist:strony');
    wv.setAttribute('allowpopups', '');
    wv.src = url;
    wv.dataset.url = url;
    wv.addEventListener('page-title-updated', (e) => { if (key === currentKey) $('#siteTitle').textContent = e.title; });
    $('#views').appendChild(wv);
    views.set(key, wv);
  } else if (keyOverride && wv.dataset.url !== url) {
    wv.dataset.url = url; wv.loadURL(url);
  }
  currentKey = key;
  views.forEach((v, k) => v.classList.toggle('on', k === key));
  $('#siteTitle').textContent = title || key;
  const counts = store.get('visits', {});
  counts[key] = (counts[key] || 0) + 1; store.set('visits', counts);
  $('#visits').textContent = `Odwiedzono: ${counts[key]} ${counts[key] === 1 ? 'raz' : 'razy'}`;
  $('#noteText').value = store.get('notes', {})[key] || '';
  show('browser');
}
window.goHome = function () { hideModal(); show('home'); $('#q').focus(); };
$('#backBtn').onclick = goHome;
$$('[data-home]').forEach((b) => b.onclick = goHome);
$('#reloadBtn').onclick = () => views.get(currentKey)?.reload();
$('#navBack').onclick = () => { const v = views.get(currentKey); if (v && v.canGoBack()) v.goBack(); };
$('#noteBtn').onclick = () => $('#notes').classList.toggle('hidden');
$('#noteText').oninput = () => { const n = store.get('notes', {}); n[currentKey] = $('#noteText').value; store.set('notes', n); };
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') { if (!$('#modal').classList.contains('hidden')) hideModal(); else if (!$('#home').classList.contains('active')) goHome(); }
});

/* ---------- Pasjans ---------- */
const S = window.Solitaire;
let game = null;
let sel = null; // {from}
let lastClick = { id: null, t: 0 };
function openGame() {
  if (!game) game = store.get('game', null) ? restore(store.get('game')) : S.newGame();
  show('game'); renderGame();
}
function restore(s) { const g = S.newGame(); Object.assign(g, s, { history: [] }); return g; }
function save() { const { history, ...rest } = game; store.set('game', rest); }
function msg(t, win) {
  const m = $('#gmsg'); m.textContent = t; m.className = 'gmsg show' + (win ? ' win' : '');
  clearTimeout(msg.tm); if (!win) msg.tm = setTimeout(() => m.classList.remove('show'), 2200);
}
function cardEl(c, loc) {
  const el = document.createElement('div');
  if (!c.up) { el.className = 'card back'; el.dataset.loc = loc; return el; }
  el.className = 'card' + (S.isRed(c) ? ' red' : '');
  const r = S.RANKS[c.r], s = S.SUITS[c.s];
  el.innerHTML = `<div class="c1">${r}<small>${s}</small></div><div class="mid">${s}</div><div class="c2">${r}${s}</div>`;
  el.dataset.loc = loc; el.dataset.id = c.id;
  return el;
}
function locToFrom(loc) {
  const p = loc.split(':');
  if (p[0] === 'w') return { t: 'waste' };
  if (p[0] === 'f') return { t: 'found', i: +p[1] };
  if (p[0] === 't') return { t: 'tab', i: +p[1], idx: +p[2] };
  return null;
}
function targetFromEl(el) {
  const t = el && el.closest('[data-target]');
  if (!t) return null;
  const p = t.dataset.target.split(':');
  return p[0] === 'f' ? { t: 'found', i: +p[1] } : { t: 'tab', i: +p[1] };
}
const sameFrom = (a, b) => a && b && a.t === b.t && a.i === b.i && a.idx === b.idx;
function renderGame() {
  if (!game || !$('#game').classList.contains('active')) return;
  const table = $('#table');
  const cwmax = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--cwmax')) || 100;
  const cw = Math.max(48, Math.min(cwmax, (table.clientWidth - 40) / 8.3));
  table.style.setProperty('--cw', cw + 'px');
  // dobieranie
  const st = $('#stock'); st.innerHTML = '';
  st.classList.toggle('empty', !game.stock.length);
  if (game.stock.length) st.appendChild(cardEl({ up: false }, 'stock'));
  // odkryte
  const w = $('#waste'); w.innerHTML = '';
  const wt = S.top(game.waste);
  if (game.waste.length > 1) w.appendChild(cardEl(game.waste[game.waste.length - 2], 'x'));
  if (wt) w.appendChild(cardEl(wt, 'w'));
  // bazowe
  $$('.found').forEach((f) => {
    const i = +f.dataset.f; f.dataset.target = 'f:' + i; f.dataset.suit = '♥♦♠♣'[i]; f.innerHTML = '';
    const t = S.top(game.found[i]); if (t) f.appendChild(cardEl(t, 'f:' + i));
  });
  // kolumny
  const row = $('#tabrow'); row.innerHTML = '';
  game.tab.forEach((col, i) => {
    const c = document.createElement('div');
    c.className = 'col' + (col.length ? '' : ' empty'); c.dataset.target = 't:' + i;
    let y = 0;
    const down = cw * 0.18;
    col.forEach((card, k) => {
      const el = cardEl(card, `t:${i}:${k}`); el.style.top = y + 'px'; c.appendChild(el);
      y += card.up ? cw * 0.34 : down;
    });
    c.style.height = (col.length ? y - (S.top(col).up ? cw * 0.34 : down) + cw * 1.4 : cw * 1.4) + 'px';
    row.appendChild(c);
  });
  // zaznaczenie
  if (sel) {
    $$('.card[data-loc]').forEach((el) => {
      const f = locToFrom(el.dataset.loc);
      if (!f) return;
      if (sameFrom(f, sel) || (sel.t === 'tab' && f.t === 'tab' && f.i === sel.i && f.idx > sel.idx)) el.classList.add('sel');
    });
  }
  $('#gmoves').textContent = `Ruchy: ${game.moves}`;
  if (S.isWon(game)) msg('🎉 Brawo! Wygrana! Kliknij „✨ Nowa gra”', true);
  save();
}
function tryMove(from, to) {
  if (S.doMove(game, from, to)) { sel = null; renderGame(); return true; }
  return false;
}
function handleCardClick(from) {
  const now = Date.now();
  const key = JSON.stringify(from);
  const dbl = lastClick.id === key && now - lastClick.t < 400;
  lastClick = { id: key, t: now };
  if (dbl) { sel = null; if (S.autoFound(game, from)) renderGame(); else renderGame(); return; }
  if (sel) {
    // klik na inną kartę = próba położenia na jej kolumnie/stosie
    const to = from.t === 'tab' ? { t: 'tab', i: from.i } : from.t === 'found' ? { t: 'found', i: from.i } : null;
    if (to && !sameFrom(sel, from) && tryMove(sel, to)) return;
    if (sameFrom(sel, from)) { sel = null; renderGame(); return; }
  }
  sel = S.cardsAt(game, from).length ? from : null;
  renderGame();
}
// sterowanie wskaźnikiem: klik lub przeciąganie
let drag = null;
$('#table').addEventListener('pointerdown', (e) => {
  if (!game) return;
  if (e.target.closest('#stock')) { sel = null; if (S.draw(game)) renderGame(); return; }
  const cardE = e.target.closest('.card[data-loc]');
  if (!cardE) {
    const to = targetFromEl(e.target);
    if (sel && to) { if (!tryMove(sel, to)) { sel = null; renderGame(); } }
    else if (sel) { sel = null; renderGame(); }
    return;
  }
  const from = locToFrom(cardE.dataset.loc);
  if (!from) return;
  drag = { from, x: e.clientX, y: e.clientY, el: cardE, started: false };
});
window.addEventListener('pointermove', (e) => {
  if (!drag) return;
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
  if (!drag.started) {
    if (Math.hypot(dx, dy) < 8) return;
    const cards = S.cardsAt(game, drag.from);
    if (!cards.length) { drag = null; return; }
    drag.started = true;
    const layer = $('#dragLayer'); layer.innerHTML = '';
    layer.style.setProperty('--cw', $('#table').style.getPropertyValue('--cw'));
    const r = drag.el.getBoundingClientRect();
    drag.ox = drag.x - r.left; drag.oy = drag.y - r.top;
    const cw = r.width;
    const hidden = [];
    if (drag.from.t === 'tab') {
      $$(`.card[data-loc^="t:${drag.from.i}:"]`).forEach((el) => { if (locToFrom(el.dataset.loc).idx >= drag.from.idx) hidden.push(el); });
    } else hidden.push(drag.el);
    hidden.forEach((el) => el.style.visibility = 'hidden');
    cards.forEach((c, k) => { const el = cardEl(c, 'drag'); el.style.top = k * cw * 0.34 + 'px'; layer.appendChild(el); });
  }
  const layer = $('#dragLayer');
  layer.style.transform = `translate(${e.clientX - drag.ox}px, ${e.clientY - drag.oy}px)`;
});
window.addEventListener('pointerup', (e) => {
  if (!drag) return;
  const d = drag; drag = null;
  if (!d.started) { handleCardClick(d.from); return; }
  $('#dragLayer').innerHTML = '';
  const under = document.elementFromPoint(e.clientX, e.clientY);
  const to = targetFromEl(under);
  sel = null;
  if (!(to && S.doMove(game, d.from, to))) msg('Tu nie można położyć tej karty');
  renderGame();
});
$('#undoBtn').onclick = () => { sel = null; if (S.undo(game)) renderGame(); else msg('Nie ma czego cofnąć'); };
$('#newBtn').onclick = () => { if (game && game.moves > 0 && !S.isWon(game) && !confirm('Zacząć nową grę?')) return; game = S.newGame(); sel = null; $('#gmsg').className = 'gmsg'; renderGame(); msg('✨ Nowa gra – powodzenia!'); };
$('#hintBtn').onclick = () => {
  const h = S.hint(game);
  if (!h) { msg('Brak ruchów – spróbuj „✨ Nowa gra”'); return; }
  if (h.draw) { msg(game.stock.length ? '💡 Dobierz kartę z talii (lewy górny róg)' : '💡 Kliknij talię, żeby przełożyć karty'); $('#stock').classList.add('hintsrc'); setTimeout(() => $('#stock').classList.remove('hintsrc'), 2500); return; }
  const loc = h.from.t === 'waste' ? 'w' : h.from.t === 'found' ? 'f:' + h.from.i : `t:${h.from.i}:${h.from.idx}`;
  const src = document.querySelector(`.card[data-loc="${loc}"]`);
  const dst = document.querySelector(`[data-target="${h.to.t === 'found' ? 'f' : 't'}:${h.to.i}"]`);
  [src, dst].forEach((el) => { if (el) { el.classList.add('hintsrc'); setTimeout(() => el.classList.remove('hintsrc'), 2500); } });
  msg(h.to.t === 'found' ? '💡 Połóż podświetloną kartę na stosie bazowym' : '💡 Przenieś podświetloną kartę na podświetloną kolumnę');
};
window.addEventListener('resize', () => renderGame());

/* ---------- start ---------- */
applySettings(); renderTiles(); renderRecent();
