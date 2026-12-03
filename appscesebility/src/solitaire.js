// Silnik Pasjansa Klondike (dobieranie po 1 karcie). Działa w przeglądarce i w Node (testy).
(function (root) {
  'use strict';
  const SUITS = ['♥', '♦', '♠', '♣'];
  const RANKS = ['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
  const isRed = (c) => c.s < 2;

  function shuffle(a, rnd) {
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function newGame(rnd) {
    rnd = rnd || Math.random;
    const deck = [];
    for (let s = 0; s < 4; s++) for (let r = 1; r <= 13; r++) deck.push({ id: s * 13 + r - 1, s, r, up: false });
    shuffle(deck, rnd);
    const g = { stock: [], waste: [], found: [[], [], [], []], tab: [[], [], [], [], [], [], []], moves: 0, history: [] };
    for (let i = 0; i < 7; i++) {
      for (let j = 0; j <= i; j++) {
        const c = deck.pop();
        c.up = j === i;
        g.tab[i].push(c);
      }
    }
    while (deck.length) g.stock.push(deck.pop());
    return g;
  }

  function snapshot(g) {
    const cp = (arr) => arr.map((c) => ({ id: c.id, s: c.s, r: c.r, up: c.up }));
    return JSON.stringify({ stock: cp(g.stock), waste: cp(g.waste), found: g.found.map(cp), tab: g.tab.map(cp), moves: g.moves });
  }
  function pushHistory(g) {
    g.history.push(snapshot(g));
    if (g.history.length > 300) g.history.shift();
  }
  function undo(g) {
    if (!g.history.length) return false;
    const s = JSON.parse(g.history.pop());
    g.stock = s.stock; g.waste = s.waste; g.found = s.found; g.tab = s.tab; g.moves = s.moves;
    return true;
  }

  const top = (arr) => (arr.length ? arr[arr.length - 1] : null);

  function canFound(g, card, fi) {
    const f = g.found[fi];
    const t = top(f);
    if (!t) return card.r === 1;
    return t.s === card.s && card.r === t.r + 1;
  }
  function canTab(g, card, ti) {
    const t = top(g.tab[ti]);
    if (!t) return card.r === 13;
    return t.up && isRed(t) !== isRed(card) && card.r === t.r - 1;
  }

  // from: {t:'waste'} | {t:'found', i} | {t:'tab', i, idx}
  function cardsAt(g, from) {
    if (from.t === 'waste') return g.waste.length ? [top(g.waste)] : [];
    if (from.t === 'found') return g.found[from.i].length ? [top(g.found[from.i])] : [];
    if (from.t === 'tab') {
      const col = g.tab[from.i];
      const idx = from.idx == null ? col.length - 1 : from.idx;
      if (idx < 0 || idx >= col.length || !col[idx].up) return [];
      const seq = col.slice(idx);
      for (let k = 1; k < seq.length; k++) {
        if (isRed(seq[k]) === isRed(seq[k - 1]) || seq[k].r !== seq[k - 1].r - 1) return [];
      }
      return seq;
    }
    return [];
  }

  function canMove(g, from, to) {
    const cards = cardsAt(g, from);
    if (!cards.length) return false;
    if (to.t === 'found') {
      if (cards.length !== 1) return false;
      if (from.t === 'found' && from.i === to.i) return false;
      return canFound(g, cards[0], to.i);
    }
    if (to.t === 'tab') {
      if (from.t === 'tab' && from.i === to.i) return false;
      return canTab(g, cards[0], to.i);
    }
    return false;
  }

  function doMove(g, from, to) {
    if (!canMove(g, from, to)) return false;
    pushHistory(g);
    let cards;
    if (from.t === 'waste') cards = [g.waste.pop()];
    else if (from.t === 'found') cards = [g.found[from.i].pop()];
    else {
      const col = g.tab[from.i];
      const idx = from.idx == null ? col.length - 1 : from.idx;
      cards = col.splice(idx);
      const t = top(col);
      if (t && !t.up) t.up = true;
    }
    const dest = to.t === 'found' ? g.found[to.i] : g.tab[to.i];
    cards.forEach((c) => { c.up = true; dest.push(c); });
    g.moves++;
    return true;
  }

  function draw(g) {
    if (!g.stock.length && !g.waste.length) return false;
    pushHistory(g);
    if (g.stock.length) {
      const c = g.stock.pop();
      c.up = true;
      g.waste.push(c);
    } else {
      while (g.waste.length) { const c = g.waste.pop(); c.up = false; g.stock.push(c); }
    }
    g.moves++;
    return true;
  }

  function autoFound(g, from) {
    for (let i = 0; i < 4; i++) if (canMove(g, from, { t: 'found', i })) return doMove(g, from, { t: 'found', i });
    return false;
  }

  // Podpowiedź: zwraca {from,to} albo {draw:true} albo null.
  function hint(g) {
    // 1. na stos bazowy
    for (let i = 0; i < 7; i++) {
      if (g.tab[i].length) for (let f = 0; f < 4; f++) if (canMove(g, { t: 'tab', i }, { t: 'found', i: f })) return { from: { t: 'tab', i, idx: g.tab[i].length - 1 }, to: { t: 'found', i: f } };
    }
    for (let f = 0; f < 4; f++) if (canMove(g, { t: 'waste' }, { t: 'found', i: f })) return { from: { t: 'waste' }, to: { t: 'found', i: f } };
    // 2. przesunięcia w kolumnach, które odkrywają kartę
    for (let i = 0; i < 7; i++) {
      const col = g.tab[i];
      const idx = col.findIndex((c) => c.up);
      if (idx < 0) continue;
      if (idx === 0 && col[0].r === 13) continue; // król już na pustym polu
      for (let j = 0; j < 7; j++) {
        if (j === i) continue;
        if (!g.tab[j].length && idx === 0) continue;
        if (canMove(g, { t: 'tab', i, idx }, { t: 'tab', i: j })) return { from: { t: 'tab', i, idx }, to: { t: 'tab', i: j } };
      }
    }
    // 3. z odkrytych na kolumny
    for (let j = 0; j < 7; j++) if (canMove(g, { t: 'waste' }, { t: 'tab', i: j })) return { from: { t: 'waste' }, to: { t: 'tab', i: j } };
    // 4. dobierz
    if (g.stock.length || g.waste.length) return { draw: true };
    return null;
  }

  function isWon(g) { return g.found.every((f) => f.length === 13); }

  const api = { SUITS, RANKS, isRed, newGame, undo, canMove, doMove, draw, autoFound, hint, isWon, cardsAt, top };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Solitaire = api;
})(typeof window !== 'undefined' ? window : globalThis);
