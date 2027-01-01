'use strict';
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const R = require('../src/engine.js'), demo = require('../src/demo.js');
function rng(seed) { return () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }; }
const int = (r, a, b) => a + Math.floor(r() * (b - a + 1)), pick = (r, a) => a[int(r, 0, a.length - 1)];
/* Az engelli rastgele mahalle: kaba kuvvet bütün onarım kümelerini deneyebilsin */
function town(r, bars = 9) {
  const s = R.blank(), kinds = Object.keys(R.BARS), types = Object.keys(R.TYPES);
  s.edges.forEach((e) => { if (r() < .45) e.t = 'none'; }); for (let i = 0; i < bars; i++) s.edges[int(r, 0, R.EDGES - 1)].t = pick(r, kinds);
  for (let i = 0; i < 4; i++) s.nodes[int(r, 0, R.NODES - 1)] = { k: 'home', p: int(r, 1, 30) }; for (let i = 0; i < 4; i++) s.nodes[int(r, 0, R.NODES - 1)] = { k: pick(r, types), p: 0 };
  s.budget = int(r, 0, 9); s.limit = int(r, 3, 12) * 100; return s;
}
/* Motordan bağımsız erişim: düz genişlik öncelikli arama */
function count(s, fixed) {
  let sum = 0; const open = (e, i) => e.t === 'ok' || (e.t !== 'none' && (!s.avoid.includes(e.t) || fixed.includes(i)));
  s.nodes.forEach((h, i) => { if (h.k !== 'home') return; let at = [i]; const seen = new Set(at), max = Math.floor(s.limit / s.step);
    for (let d = 0; d < max; d++) { const next = []; for (const v of at) R.ENDS.forEach(([a, b], k) => { const u = a === v ? b : b === v ? a : -1; if (u >= 0 && !seen.has(u) && open(s.edges[k], k)) { seen.add(u); next.push(u); } }); at = next; }
    sum += h.p * new Set([...seen].map((v) => s.nodes[v].k).filter((k) => k && k !== 'home')).size; });
  return sum;
}
const sets = (s) => { const b = s.edges.map((e, i) => i).filter((i) => s.edges[i].t !== 'none' && s.edges[i].t !== 'ok' && s.avoid.includes(s.edges[i].t)); return Array.from({ length: 1 << b.length }, (_, m) => b.filter((_, i) => m >> i & 1)).map((f) => ({ f, cost: f.reduce((a, e) => a + s.cost[s.edges[e].t], 0) })); };

test('plan, bütün onarım kümelerini deneyen kaba kuvvetle aynı: en çok erişim, eşitlikte en ucuzu', () => {
  const r = rng(3); let gain = 0;
  for (let k = 0; k < 120; k++) {
    const s = town(r), x = R.solve(s); let best = { v: -1, cost: 0 }; for (const q of sets(s)) { if (q.cost > s.budget) continue; const v = count(s, q.f); if (v > best.v || (v === best.v && q.cost < best.cost)) best = { v, cost: q.cost }; }
    assert.equal(x.after.value, best.v, 'mahalle ' + k); assert.equal(x.plan.cost, best.cost); assert.ok(x.plan.exact); assert.equal(count(s, x.plan.fixes), best.v); if (best.v > x.now.value) gain++;
  }
  assert.ok(gain > 30, String(gain));
});

test('tam eşitliğin en ucuz yolu da kaba kuvvetle aynı', () => {
  const r = rng(8); let n = 0;
  for (let k = 0; k < 80; k++) { const s = town(r), x = R.solve(s), all = sets(s), top = Math.max(...all.map((q) => count(s, q.f))), cheap = Math.min(...all.filter((q) => count(s, q.f) === top).map((q) => q.cost)); if (x.equal) { assert.equal(x.equal.cost, cheap); if (cheap) n++; } }
  assert.ok(n > 20, String(n));
});

test('örnek: birlikte planlamak, tek tek seçmekten çok kişiye ulaşır', () => {
  const x = R.solve(demo()); assert.ok(x.after.value > x.now.value); assert.ok(x.after.value > x.naive.value, `${x.after.value} ${x.naive.value}`); assert.ok(x.plan.cost <= demo().budget); assert.ok(x.plan.works.some((w) => w.alone === 0), 'tek başına işe yaramayan bir onarım planda olmalı');
});

test('bütçe artınca erişim hiç düşmez, sıfır bütçede bugünkü durum', () => {
  const s = demo(); let last = -1; for (const b of [0, 1, 2, 4, 6, 8]) { const x = R.solve({ ...s, budget: b }); assert.ok(x.after.value >= last); last = x.after.value; if (!b) { assert.equal(x.after.value, x.now.value); assert.equal(x.plan.fixes.length, 0); } }
});

test('boş, evsiz ve hedefsiz harita çökmez', () => {
  const s = R.blank(); assert.equal(R.solve(s).now.value, 0); s.nodes[0] = { k: 'home', p: 3 }; assert.equal(R.solve(s).after.value, 0); s.nodes[48] = { k: 'park', p: 0 }; s.limit = 1200; assert.equal(R.solve(s).now.value, 3); s.limit = 1100; assert.equal(R.solve(s).now.value, 0);
});

test('bozuk dosya reddedilir ya da süzülür', () => {
  for (const x of [null, 3, 'a', [], {}, { v: 2 }, { v: 1, edges: [], nodes: [] }]) assert.equal(R.clean(x), null);
  const s = demo(); s.edges[0] = { t: '__proto__', n: 'a\u202eb\u0000' + 'x'.repeat(500) }; s.nodes[0] = { k: 'constructor', p: 1e9 }; s.budget = -5; s.cost = { curb: 'çok' };
  const c = R.clean(s); assert.equal(c.edges[0].t, 'ok'); assert.equal([...c.edges[0].n].length, 60); assert.equal(c.nodes[0].k, ''); assert.equal(c.budget, 0); assert.equal(c.cost.curb, 1); assert.deepEqual(R.clean(demo()), R.clean(R.clean(demo())));
});

test('dilekçe: her onarım bir kez geçer, yeri yazılmayan işaretlenir', () => {
  const s = demo(), x = R.solve(s), t = R.letter(s, x); assert.equal((t.match(/İstenen:/g) || []).length, x.plan.works.length); assert.match(t, /5378 sayılı/); assert.doesNotMatch(t, /undefined|null|NaN/); assert.equal((t.match(/YERİNİ YAZIN/g) || []).length, x.plan.works.filter((w) => !s.edges[w.e].n).length);
});

test('sayfa: katı CSP, tehlikeli çağrı ve dış istek yok', () => {
  const rd = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), h = rd('index.html'); assert.match(h, /default-src 'none'/); assert.match(h, /connect-src 'none'/); assert.doesNotMatch(h, /unsafe|style="|<script>| on[a-z]+="/);
  for (const f of ['src/app.js', 'src/engine.js', 'src/demo.js', 'sw.js']) assert.doesNotMatch(rd(f), /innerHTML|outerHTML|insertAdjacent|eval\(|new Function|document\.write|XMLHttpRequest|WebSocket|sendBeacon/);
});
