/* Bir Rampa: hangi onarımlar en çok kapıyı açar? Saf hesap; ekran, ağ ve saklama yok. */
(function (root, make) { if (typeof module === 'object' && module.exports) module.exports = make(); else root.Rampa = make(); })(typeof self === 'undefined' ? this : self, function () {
  'use strict';
  const N = 7, NODES = N * N, HOR = N * (N - 1), EDGES = 2 * HOR, INF = 1e9, MAX_NOTE = 60;
  const BARS = { curb: 'Yüksek kaldırım, rampa yok', narrow: 'Dar ya da direkle kapalı', parked: 'Araç kaldırımı kapatıyor', steps: 'Merdiven', steep: 'Dik yokuş' };
  const FIX = { curb: 'Kaldırıma rampa yap', narrow: 'Geçişi genişlet, engeli taşı', parked: 'Araç girişini engelle', steps: 'Merdivenin yanına rampa yap', steep: 'Eğimi düşür ya da düz bir geçiş aç' };
  const ASK = { curb: 'kaldırıma rampa yapılması', narrow: 'geçişin genişletilmesi, engelin taşınması', parked: 'araçların kaldırıma çıkmasının engellenmesi', steps: 'merdivenin yanına rampa yapılması', steep: 'eğimin düşürülmesi ya da düz bir geçiş açılması' };
  const TYPES = { health: 'Aile sağlığı merkezi', pharmacy: 'Eczane', market: 'Market', stop: 'Durak', school: 'Okul', park: 'Park' };
  const PROFILES = {
    manual: { name: 'Elle sürülen sandalye', avoid: ['curb', 'narrow', 'parked', 'steps', 'steep'] },
    power: { name: 'Akülü sandalye', avoid: ['curb', 'narrow', 'parked', 'steps'] },
    stroller: { name: 'Bebek arabası', avoid: ['narrow', 'parked', 'steps'] },
    walker: { name: 'Yürüteçle yürüyen', avoid: ['curb', 'steps', 'steep'] }
  };
  const COST = { curb: 1, parked: 1, narrow: 2, steps: 5, steep: 8 };
  const ENDS = [];
  for (let r = 0; r < N; r++) for (let c = 0; c < N - 1; c++) ENDS.push([r * N + c, r * N + c + 1]);
  for (let r = 0; r < N - 1; r++) for (let c = 0; c < N; c++) ENDS.push([r * N + c, (r + 1) * N + c]);
  const A = Int32Array.from(ENDS, (x) => x[0]), B = Int32Array.from(ENDS, (x) => x[1]);
  const corner = (i) => 'ABCDEFG'[i % N] + (Math.floor(i / N) + 1);
  const street = (e) => corner(ENDS[e][0]) + ' ile ' + corner(ENDS[e][1]) + ' arası';

  const blank = () => ({ v: 1, edges: Array.from({ length: EDGES }, () => ({ t: 'ok', n: '' })), nodes: Array.from({ length: NODES }, () => ({ k: '', p: 0 })), avoid: [...PROFILES.manual.avoid], step: 100, limit: 1000, budget: 6, cost: { ...COST } });
  const int = (x, lo, hi, def) => { const n = typeof x === 'number' || (typeof x === 'string' && x.trim()) ? Math.round(Number(x)) : NaN; return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : def; };
  const has = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);
  const note = (s) => (typeof s === 'string' ? [...s.replace(/[\s\u0000-\u001f\u007f\u2028\u2029\u202a-\u202e\u2066-\u2069]+/g, ' ')].slice(0, MAX_NOTE).join('') : '');
  /** Dışarıdan gelen haritayı alan alan süzer. Tanınmayan dosyada null döner. */
  function clean(raw) {
    if (!raw || typeof raw !== 'object' || raw.v !== 1 || !Array.isArray(raw.edges) || !Array.isArray(raw.nodes) || raw.edges.length !== EDGES || raw.nodes.length !== NODES) return null;
    const s = blank();
    raw.edges.forEach((e, i) => { if (e && (e.t === 'none' || has(BARS, e.t))) s.edges[i].t = e.t; if (e) s.edges[i].n = note(e.n); });
    raw.nodes.forEach((n, i) => { if (!n) return; if (n.k === 'home') s.nodes[i] = { k: 'home', p: int(n.p, 1, 999, 1) }; else if (has(TYPES, n.k)) s.nodes[i] = { k: n.k, p: 0 }; });
    if (Array.isArray(raw.avoid)) s.avoid = Object.keys(BARS).filter((k) => raw.avoid.includes(k));
    s.step = int(raw.step, 20, 500, s.step); s.limit = int(raw.limit, 100, 5000, s.limit); s.budget = int(raw.budget, 0, 60, s.budget);
    for (const k in COST) s.cost[k] = int(raw.cost && raw.cost[k], 1, 30, COST[k]);
    return s;
  }

  function prep(s) {
    const homes = [], src = {};
    s.nodes.forEach((n, i) => { if (n.k === 'home') homes.push({ i, p: n.p }); else if (n.k) (src[n.k] = src[n.k] || []).push(i); });
    const bar = (t) => t !== 'ok' && t !== 'none' && s.avoid.includes(t);
    return { homes, types: Object.keys(TYPES).filter((t) => src[t]), src, hops: Math.min(NODES - 1, Math.floor(s.limit / s.step)),
      now: Int32Array.from(s.edges, (e) => (e.t === 'none' ? INF : bar(e.t) ? s.cost[e.t] : 0)), walk: Int32Array.from(s.edges, (e) => (e.t === 'none' ? INF : 0)) };
  }
  /** Her köşeden en yakın hedefe, en çok `hops` sokakta, en ucuz onarım bedeli (katmanlı Bellman-Ford). Yol iki yönlü. */
  function reach(from, w, hops, layers) {
    let a = new Int32Array(NODES).fill(INF); for (const i of from) a[i] = 0;
    if (layers) layers.push(a);
    for (let h = 0; h < hops; h++) {
      const b = Int32Array.from(a); let moved = false;
      for (let e = 0; e < EDGES; e++) { const c = w[e]; if (c >= INF) continue; const u = A[e], v = B[e], x = a[u] + c, y = a[v] + c; if (x < b[v]) { b[v] = x; moved = true; } else if (y < b[u]) { b[u] = y; moved = true; } }
      if (!moved) break; a = b; if (layers) layers.push(a);
    }
    return a;
  }
  function pathOf(from, w, hops, at) {
    const L = []; reach(from, w, hops, L); const out = []; let h = L.length - 1, v = at;
    if (L[h][v] >= INF) return null;
    while (h > 0) {
      if (L[h - 1][v] === L[h][v]) { h--; continue; }
      for (let e = 0; e < EDGES; e++) { if (w[e] >= INF) continue; const [x, y] = ENDS[e], u = x === v ? y : y === v ? x : -1; if (u >= 0 && L[h - 1][u] + w[e] === L[h][v]) { out.push(e); v = u; break; } }
      h--;
    }
    return out;
  }
  /** Kişi başına ulaşılan yer türü. value = toplam (kişi × tür). */
  function measure(P, w) {
    const got = P.homes.map(() => []); let value = 0;
    for (const t of P.types) { const d = reach(P.src[t], w, P.hops); P.homes.forEach((h, j) => { if (d[h.i] === 0) { value += h.p; got[j].push(t); } }); }
    return { value, got };
  }
  const withFix = (w, list) => { const x = Int32Array.from(w); for (const e of list) x[e] = 0; return x; };

  /** Dal-sınır, dilimlenebilir üreteç (her 60 adımda ekrana nefes). goal=false: bütçeyle en çok erişim (eşitlikte en ucuzu). goal=true: yürüyenle tam eşitliğin en ucuz yolu. */
  function* hunt(P, budget, goal, maxSteps) {
    const w = Int32Array.from(P.now), open = Uint8Array.from(P.now, (c) => (c > 0 && c < INF ? 1 : 0)), picked = [];
    const top = measure(P, P.walk).value; let best = { value: -1, cost: INF, fixes: [] }, steps = 0, exact = true;
    yield* (function* go(spent) {
      if (steps++ >= maxSteps) { exact = false; return; }
      if (steps % 60 === 0) yield;
      const left = budget - spent; let value = 0, upper = 0, dear = 0, pick = null;
      for (const t of P.types) {
        const d = reach(P.src[t], w, P.hops);
        for (const h of P.homes) { const c = d[h.i]; if (c === 0) { value += h.p; upper += h.p; } else if (c <= left) { upper += h.p; if (c > dear) dear = c; if (!pick || h.p * pick.c > pick.p * c) pick = { p: h.p, c, t, i: h.i }; } }
      }
      if ((!goal || value === top) && (value > best.value || (value === best.value && spent < best.cost))) best = { value, cost: spent, fixes: [...picked] };
      if (!pick || (goal && upper < top) || upper < best.value || (upper === best.value && spent + dear >= best.cost)) return;
      const e = pathOf(P.src[pick.t], w, P.hops, pick.i).find((x) => open[x] && w[x] > 0), c = w[e];
      open[e] = 0; w[e] = 0; picked.push(e); yield* go(spent + c); picked.pop(); w[e] = INF; yield* go(spent); w[e] = c; open[e] = 1;
    })(0);
    return { ...best, exact, steps };
  }
  const drain = (g) => { for (;;) { const x = g.next(); if (x.done) return x.value; } };
  const search = (P, budget, goal, maxSteps) => drain(hunt(P, budget, goal, maxSteps));
  /** Tek tek bakan yaklaşım: her adımda puan başına en çok kazandıran tek onarım. Kıyas için. */
  function oneByOne(P, budget) {
    const fixes = []; let left = budget, w = P.now, v = measure(P, w).value;
    for (;;) { let b = null; for (let e = 0; e < EDGES; e++) { const c = w[e]; if (c <= 0 || c > left) continue; const g = measure(P, withFix(w, [e])).value - v; if (g > 0 && (!b || g / c > b.g / b.c)) b = { e, g, c }; } if (!b) return { value: v, fixes }; fixes.push(b.e); left -= b.c; w = withFix(w, [b.e]); v += b.g; }
  }
  /** Yapım sırası: ara adımlarda da en çok erişim (9 onarıma kadar kesin, sonrası adım adım). */
  function order(P, fixes) {
    const n = fixes.length, val = (l) => measure(P, withFix(P.now, l)).value;
    if (n > 9) { const rest = [...fixes], out = []; while (rest.length) { let b = 0, bv = -1; rest.forEach((e, i) => { const v = val([...out, e]); if (v > bv) { bv = v; b = i; } }); out.push(rest.splice(b, 1)[0]); } return out; }
    const F = 1 << n, sum = new Float64Array(F).fill(-1), last = new Int8Array(F); sum[0] = 0;
    for (let m = 1; m < F; m++) { const v = val(fixes.filter((_, i) => m >> i & 1)); for (let i = 0; i < n; i++) if (m >> i & 1) { const s = sum[m ^ (1 << i)] + v; if (s > sum[m]) { sum[m] = s; last[m] = i; } } }
    const out = []; for (let m = F - 1; m; m ^= 1 << last[m]) out.unshift(fixes[last[m]]); return out;
  }
  /** Önce planı (equal: undefined) üretir, sonra tam eşitliği arar; arayüz ikisinin arasında ekranı tazeler. */
  function* solving(s, { maxSteps = 8000 } = {}) {
    const P = prep(s), walk = measure(P, P.walk), now = measure(P, P.now), plan = yield* hunt(P, s.budget, false, maxSteps), naive = oneByOne(P, s.budget);
    if (naive.value > plan.value) { plan.value = naive.value; plan.fixes = naive.fixes; plan.cost = naive.fixes.reduce((a, e) => a + P.now[e], 0); }
    plan.fixes = order(P, plan.fixes);
    const after = measure(P, withFix(P.now, plan.fixes)); let v = now.value; const acc = [];
    plan.works = plan.fixes.map((e) => { acc.push(e); const x = measure(P, withFix(P.now, acc)).value, r = { e, cost: P.now[e], gain: x - v, alone: measure(P, withFix(P.now, [e])).value - now.value }; v = x; return r; });
    const out = { homes: P.homes, types: P.types, hops: P.hops, walk, now, after, plan, naive, equal: undefined,
      left: P.homes.filter((h, j) => walk.got[j].length && !after.got[j].length),
      helped: P.homes.reduce((a, h, j) => a + (after.got[j].length > now.got[j].length ? h.p : 0), 0), people: P.homes.reduce((a, h) => a + h.p, 0) };
    yield out;
    const eq = yield* hunt(P, INF - 1, true, maxSteps); out.equal = eq.value === walk.value ? { cost: eq.cost, fixes: eq.fixes, exact: eq.exact } : null;
    return out;
  }
  const solve = (s, o) => drain(solving(s, o));
  /** Bir evden, onarım yapmadan gidilebilen köşeler */
  function area(s, home, fixes = []) { const P = prep(s); return reach([home], withFix(P.now, fixes), P.hops).reduce((a, d, i) => (d === 0 ? a.concat(i) : a), []); }
  const share = (a, b) => (b ? (a >= b ? 100 : Math.floor(a / b * 100)) : 0);

  function letter(s, r) {
    const L = r.plan.works.map((x, i) => `${i + 1}. ${s.edges[x.e].n.trim() || '[YERİNİ YAZIN: sokak adı ve kapı no]'}: ${BARS[s.edges[x.e].t].toLocaleLowerCase('tr')}. İstenen: ${ASK[s.edges[x.e].t]}.`);
    return ['[BELEDİYE ADI] BELEDİYE BAŞKANLIĞINA', '', 'Konu: Yaya kaldırımlarında erişilebilirlik', '', 'Mahallemizde aşağıdaki noktalar tekerlekli sandalye, yürüteç ya da bebek arabasıyla geçişi engelliyor. Birlikte ele alındıklarında en çok kişiye yol açacak noktaları, önerilen yapım sırasıyla bilginize sunuyorum:', '', ...L, '',
      '5378 sayılı Engelliler Hakkında Kanun, yaya kaldırımlarının erişilebilir hâle getirilmesini öngörmektedir (geçici madde 2). Bu noktaların yerinde incelenmesini, TS 9111 ve TS 12576 standartlarına uygun hâle getirilmesini ve sonucun tarafıma yazılı olarak bildirilmesini rica ederim.', '', '[TARİH]', '[AD SOYAD, ADRES, İMZA]'].join('\n');
  }
  return { N, NODES, EDGES, ENDS, BARS, FIX, TYPES, PROFILES, COST, INF, MAX_NOTE, corner, street, blank, clean, note, int, prep, reach, pathOf, measure, withFix, search, oneByOne, order, solve, solving, area, share, letter };
});
