const S = require('../src/solitaire.js');
const assert = require('assert');
function rng(seed) { return () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; }; }
function check(g) {
  const all = [...g.stock, ...g.waste, ...g.found.flat(), ...g.tab.flat()];
  assert.strictEqual(all.length, 52);
  assert.strictEqual(new Set(all.map(c => c.id)).size, 52);
  g.found.forEach(f => f.forEach((c, k) => { assert.strictEqual(c.r, k + 1); assert.strictEqual(c.s, f[0].s); }));
  g.tab.forEach(col => { if (col.length) assert.ok(col[col.length - 1].up, 'top card face up'); });
}
let wins = 0, games = 300;
for (let n = 0; n < games; n++) {
  const g = S.newGame(rng(n + 1));
  check(g);
  assert.deepStrictEqual(g.tab.map(c => c.length), [1, 2, 3, 4, 5, 6, 7]);
  assert.strictEqual(g.stock.length, 24);
  let steps = 0, sinceProgress = 0, lastFound = 0;
  while (!S.isWon(g) && steps < 3000 && sinceProgress < 200) {
    const h = S.hint(g);
    if (!h) break;
    if (h.draw) assert.ok(S.draw(g)); else assert.ok(S.doMove(g, h.from, h.to), 'hint move legal');
    check(g);
    steps++;
    const fc = g.found.flat().length;
    if (fc > lastFound) { lastFound = fc; sinceProgress = 0; } else sinceProgress++;
  }
  if (S.isWon(g)) wins++;
  // undo all the way back must restore the deal
  const g2 = S.newGame(rng(n + 1));
  const start = JSON.stringify(g2.tab);
  for (let k = 0; k < 20; k++) { const h = S.hint(g2); if (!h) break; h.draw ? S.draw(g2) : S.doMove(g2, h.from, h.to); }
  while (S.undo(g2)) {}
  assert.strictEqual(JSON.stringify(g2.tab), start);
}
// illegal moves rejected
const g = S.newGame(rng(7));
g.tab[0] = [{ id: 100, s: 0, r: 5, up: true }]; g.tab[1] = [{ id: 101, s: 1, r: 4, up: true }];
assert.ok(!S.canMove(g, { t: 'tab', i: 1 }, { t: 'tab', i: 0 }), 'same colour rejected');
g.tab[1] = [{ id: 101, s: 2, r: 4, up: true }];
assert.ok(S.canMove(g, { t: 'tab', i: 1 }, { t: 'tab', i: 0 }), 'alt colour ok');
console.log(`OK: ${games} gier, auto-gracz wygrał ${wins} (${(100 * wins / games).toFixed(0)}%), wszystkie inwarianty i cofanie OK`);
