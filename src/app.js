'use strict';
(() => {
  const R = window.Rampa, demo = window.RampaDemo, KEY = 'bir-rampa-1', $ = (id) => document.getElementById(id), NS = 'http://www.w3.org/2000/svg', tr = (n) => n.toLocaleString('tr-TR');
  const put = (el, kids) => { for (const k of kids) if (k != null) el.append(k); return el; };
  const H = (tag, a = {}, ...kids) => { const el = document.createElement(tag); for (const k in a) if (k === 'on') el.addEventListener('click', a.on); else if (a[k] != null) el.setAttribute(k, a[k]); return put(el, kids); };
  const S = (tag, a = {}, ...kids) => { const el = document.createElementNS(NS, tag); for (const k in a) el.setAttribute(k, a[k]); return put(el, kids); };
  /* 24 birimlik, elle çizilmiş küçük simgeler */
  const ICON = { curb: 'M3 8h8v8h10', narrow: 'M8 4v16M16 4v16M3 12h2M19 12h2', parked: 'M3 16v-4l3-5h10l3 5h2v4zM7 16v2M17 16v2', steps: 'M3 20v-5h6v-5h6V5h6', steep: 'M3 19h18L21 6z', health: 'M12 5v14M5 12h14', pharmacy: 'M7 5v14M7 5h10M7 12h8M7 19h10', market: 'M5 9h14l-2 10H7zM9 9V7a3 3 0 0 1 6 0v2', stop: 'M6 5h12v12H6zM6 12h12M8 17v2M16 17v2', school: 'M3 10l9-5 9 5-9 5zM7 13v4c3 2 7 2 10 0v-4', park: 'M12 20v-6M12 4a5 5 0 0 1 3 9H9a5 5 0 0 1 3-9z' };
  const PAD = 70, GAP = 100, XY = (i) => [PAD + (i % R.N) * GAP, PAD + Math.floor(i / R.N) * GAP];

  let s, res = null, token = 0, after = false, sel = { kind: 'edge', i: 0 }, cursor = 'n0', tag = '', timer = 0; const undo = [];
  const say = (t) => { $('msg').textContent = ''; clearTimeout(timer); requestAnimationFrame(() => { $('msg').textContent = t; }); timer = setTimeout(() => { $('msg').textContent = ''; }, 5000); };
  const same = (a, b) => JSON.stringify([a.edges, a.nodes]) === JSON.stringify([b.edges, b.nodes]);
  function load() { try { const x = localStorage.getItem(KEY); return x ? R.clean(JSON.parse(x)) : null; } catch { return null; } }
  function store() { try { localStorage.setItem(KEY, JSON.stringify(s)); return true; } catch { return false; } }
  let warned = false;
  /** Her değişiklik buradan geçer: geri alma, saklama, yeniden hesap. Aynı alana art arda yazma tek adım sayılır. */
  function change(fn, t = '') { const old = JSON.stringify(s); fn(); if (JSON.stringify(s) === old) return; if (!t || t !== tag) { undo.push(old); if (undo.length > 100) undo.shift(); } tag = t; if (!store() && !warned) { warned = true; say('Tarayıcı saklamaya izin vermiyor. Kapatmadan önce haritayı dosyaya kaydet.'); } compute(); }

  function compute() {
    const my = ++token, job = R.solving(s); res = null;
    const slice = () => {
      if (my !== token) return; const t = performance.now(); let shown = !!res;
      do { const x = job.next(); if (x.value) res = x.value; if (x.done) { draw(); return; } } while (performance.now() - t < 14);
      if (!shown) draw(); setTimeout(slice, 0);
    };
    slice();
  }

  /* ---- harita ---- */
  const cells = {};
  const icon = (k, x, y, z = 1) => S('path', { class: 'ico', d: ICON[k], transform: `translate(${x - 12 * z} ${y - 12 * z}) scale(${z})` });
  function build() {
    const map = $('map');
    R.ENDS.forEach((_, i) => { cells['e' + i] = S('g', { role: 'button', 'data-k': 'e' + i }); map.append(cells['e' + i]); });
    for (let i = 0; i < R.NODES; i++) { cells['n' + i] = S('g', { role: 'button', 'data-k': 'n' + i }); map.append(cells['n' + i]); }
    const pick = (el) => { const g = el.closest('g[role]'); if (!g) return; const k = g.dataset.k; cursor = k; sel = { kind: k[0] === 'e' ? 'edge' : 'node', i: +k.slice(1) }; draw(); };
    map.addEventListener('click', (e) => pick(e.target));
    map.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(e.target); const f = $('edit').querySelector('button'); if (f) f.focus(); return; }
      const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!d) return; e.preventDefault();
      let [x, y] = spot(cursor); x += d[0]; y += d[1]; if (x % 2 && y % 2) { x += d[0]; y += d[1]; }
      const k = keyAt(x, y); if (!k) return; cells[cursor].setAttribute('tabindex', '-1'); cursor = k; cells[k].setAttribute('tabindex', '0'); cells[k].focus();
    });
  }
  /* 13×13 kafes: çift-çift köşe, tek-çift sokak */
  function spot(k) { const i = +k.slice(1); if (k[0] === 'n') return [i % R.N * 2, Math.floor(i / R.N) * 2]; const [a, b] = R.ENDS[i], p = spot('n' + a), q = spot('n' + b); return [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; }
  function keyAt(x, y) { if (x < 0 || y < 0 || x > 12 || y > 12) return null; if (x % 2 === 0 && y % 2 === 0) return 'n' + (y / 2 * R.N + x / 2); const e = R.ENDS.findIndex((_, i) => { const p = spot('e' + i); return p[0] === x && p[1] === y; }); return e < 0 ? null : 'e' + e; }

  function drawMap() {
    const plan = res ? res.plan.works.map((x) => x.e) : [], fixes = after ? plan : [], P = R.prep(s), w = R.withFix(P.now, fixes), lit = new Set();
    const from = sel.kind === 'node' && s.nodes[sel.i].k === 'home' ? [sel.i] : P.homes.map((h) => h.i);
    for (const h of from) R.area(s, h, fixes).forEach((i) => lit.add(i));
    const got = R.measure(P, w).got, full = R.measure(P, P.walk).got;
    s.edges.forEach((e, i) => {
      const [a, b] = R.ENDS[i], [x1, y1] = XY(a), [x2, y2] = XY(b), mx = (x1 + x2) / 2, my = (y1 + y2) / 2, g = cells['e' + i], n = plan.indexOf(i), done = after && n >= 0, blocks = w[i] > 0 && e.t !== 'none', L = { x1, y1, x2, y2 };
      const on = !blocks && e.t !== 'none' && lit.has(a) && lit.has(b);
      g.replaceChildren(S('line', { ...L, class: 'st ' + (e.t === 'none' ? 'none' : blocks ? 'cut' : on ? 'on' : '') }), S('line', { ...L, class: 'hit' }));
      if (R.BARS[e.t] && !done) g.append(S('circle', { cx: mx, cy: my, r: 18, class: s.avoid.includes(e.t) ? 'bad' : 'idle' }), icon(e.t, mx, my));
      g.append(S('circle', { cx: mx, cy: my, r: 26, class: 'ring' }));
      if (n >= 0) { const dx = done ? 0 : 17, c = S('g', {}, S('circle', { cx: mx + dx, cy: my - dx, r: done ? 18 : 12, class: 'num1' + (done ? ' done' : '') })), t = S('text', { x: mx + dx, y: my - dx + (done ? 7 : 5.5), class: 'frac' }); t.textContent = n + 1; if (!done) t.setAttribute('font-size', '15'); t.style.fontSize = done ? '21px' : '15px'; c.append(t); g.append(c); }
      mark(g, 'e' + i);
      g.setAttribute('aria-label', `${R.street(i)}: ${done ? 'onarıldı' : R.BARS[e.t] || (e.t === 'none' ? 'sokak yok' : 'yol açık')}${e.n ? ', ' + e.n : ''}${n >= 0 && !done ? `, plandaki ${n + 1}. onarım` : ''}`);
    });
    s.nodes.forEach((n, i) => {
      const [x, y] = XY(i), g = cells['n' + i], kids = [S('circle', { cx: x, cy: y, r: 8, class: 'dot' + (lit.has(i) ? ' on' : '') })]; let label = 'boş köşe';
      if (n.k === 'home') { const j = P.homes.findIndex((h) => h.i === i), t = S('text', { x, y: y + 8, class: 'frac' }), a = got[j].length, b = full[j].length; t.textContent = a + '/' + b; kids.push(S('path', { d: `M${x - 24} ${y - 8}L${x} ${y - 30}L${x + 24} ${y - 8}V${y + 20}H${x - 24}Z`, class: 'home' + (a < b / 2 ? ' low' : '') + (sel.kind === 'node' && sel.i === i ? ' pick' : '') }), t); label = `ev, ${n.p} kişi, yürüyenin ulaştığı ${b} yer türünden ${a} tanesine ulaşıyor`; }
      else if (n.k) { kids.push(S('circle', { cx: x, cy: y, r: 22, class: 'srv' }), icon(n.k, x, y, 1.15)); label = R.TYPES[n.k]; }
      kids.push(S('circle', { cx: x, cy: y, r: 24, class: 'hit' }), S('circle', { cx: x, cy: y, r: 32, class: 'ring' })); g.replaceChildren(...kids); mark(g, 'n' + i); g.setAttribute('aria-label', `${R.corner(i)} köşesi: ${label}`);
    });
  }
  function mark(g, k) { const on = sel && k === (sel.kind === 'edge' ? 'e' : 'n') + sel.i; g.classList.toggle('sel', on); g.setAttribute('tabindex', k === cursor ? '0' : '-1'); }

  /* ---- düzenleme ---- */
  let editing = '';
  function drawEdit() {
    const box = $('edit'), id = sel.kind + sel.i, node = sel.kind === 'node', it = node ? s.nodes[sel.i] : s.edges[sel.i], cur = node ? it.k : it.t, sig = id + cur;
    if (editing === sig) { const f = box.querySelector('input'); if (f && f !== document.activeElement) f.value = node ? it.p : it.n; return; }
    const back = box.contains(document.activeElement) && document.activeElement.dataset.o; editing = sig;
    const opts = node ? { '': 'Boş köşe', home: 'Ev', ...R.TYPES } : { ok: 'Yol açık', ...R.BARS, none: 'Sokak yok' };
    box.replaceChildren(H('h3', {}, node ? R.corner(sel.i) + ' köşesinde ne var?' : R.street(sel.i) + ' nasıl?'),
      H('div', { class: 'opts', role: 'group', 'aria-label': 'Seçenekler' }, ...Object.keys(opts).map((k) => H('button', { type: 'button', 'data-o': 'o' + k, 'aria-pressed': String(k === cur), on: () => change(() => { if (node) s.nodes[sel.i] = { k, p: k === 'home' ? it.p || 4 : 0 }; else s.edges[sel.i] = { t: k, n: s.edges[sel.i].n }; }) }, opts[k]))));
    if (node && cur === 'home') { const f = H('input', { type: 'number', min: 1, max: 999, inputmode: 'numeric', id: 'people' }); f.value = it.p; f.addEventListener('input', () => { if (f.value.trim()) change(() => { s.nodes[sel.i].p = R.int(f.value, 1, 999, s.nodes[sel.i].p); }, 'p' + id); }); f.addEventListener('blur', () => { f.value = s.nodes[sel.i].k === 'home' ? s.nodes[sel.i].p : f.value; }); box.append(H('label', {}, 'Burada kaç kişi yaşıyor?', f)); }
    if (!node && R.BARS[cur]) { const f = H('input', { type: 'text', maxlength: R.MAX_NOTE, id: 'place', autocomplete: 'off', placeholder: 'Sokak adı, hangi binanın önü' }); f.value = it.n; const i = sel.i; f.addEventListener('input', () => change(() => { s.edges[i].n = R.note(f.value); }, 'n' + id)); box.append(H('label', {}, 'Tam yeri (dilekçeye yazılır)', f)); }
    if (back) { const f = [...box.querySelectorAll('button')].find((b) => b.dataset.o === back); if (f) f.focus(); }
  }

  /* ---- sonuç ---- */
  function bar(cls, name, v, top) { const p = R.share(v, top), u = H('u'); u.style.width = p + '%'; return H('div', { class: 'bar ' + cls }, H('span', {}, name), H('b', {}, String(p)), H('i', { 'aria-hidden': 'true' }, u)); }
  function drawResult() {
    const who = Object.values(R.PROFILES).find((p) => p.avoid.join() === s.avoid.join()), name = who ? who.name : 'Seçtiğin kişi';
    $('budget').value = s.budget; $('budget').max = Math.max(30, s.budget); $('budget-out').textContent = s.budget + ' puan'; $('budget').setAttribute('aria-valuetext', s.budget + ' puan');
    if (!res) { $('verdict').textContent = 'Hesaplanıyor…'; return; }
    const { walk, now, plan, naive, equal, helped, people } = res, n = plan.works.length, top = walk.value;
    const v = !people ? 'Önce bir ev koy' : !res.types.length ? 'Şimdi gidilecek bir yer koy' : !top ? 'Bu mesafede yürüyen de hiçbir yere varamıyor' : now.value === top ? 'Burada herkes yürüyen kadar gidebiliyor' : !n ? 'Bu bütçe hiçbir yolu açmıyor' : `${n} onarım ${tr(helped)} kişiye yeni bir yer açıyor`;
    $('verdict').textContent = v;
    $('lead').textContent = !top ? 'Haritada bir köşeye dokun, ev ya da eczane, durak, okul gibi bir yer seç.' : `${tr(people)} kişilik mahallede yürüyen birinin gidip dönebildiği her 100 yerden kaçına gidilebiliyor?`;
    $('bars').replaceChildren(...(top ? [bar('c-walk', 'Yürüyen', top, top), bar('c-now', `${name}, bugün`, now.value, top), n && naive.value < plan.value ? bar('c-one', 'Aynı bütçe, onarımlar tek tek seçilirse', naive.value, top) : null, n ? bar('c-plan', 'Aynı bütçe, onarımlar birlikte seçilirse', plan.value, top) : null].filter(Boolean) : []));
    $('equal').textContent = !top || now.value === top ? '' : equal === undefined ? 'Tam eşitliğin bedeli hesaplanıyor…' : !equal ? 'Tam eşitliğin bedeli bu haritada hesaplanamadı.' : equal.exact ? `Yürüyenle tam eşitlik için en az ${equal.cost} puan gerekiyor.` : `Yürüyenle tam eşitlik için ${equal.cost} puan yetiyor; daha ucuzu olabilir, kanıtlanamadı.`;
    $('h-plan').hidden = !n;
    $('plan').replaceChildren(...plan.works.map((x, i) => H('li', {}, H('button', { type: 'button', on: () => { sel = { kind: 'edge', i: x.e }; cursor = 'e' + x.e; draw(); $('plate').scrollIntoView({ block: 'nearest' }); cells[cursor].focus({ preventScroll: true }); } }, H('i', {}, String(i + 1)), H('span', {}, s.edges[x.e].n || R.street(x.e)), H('b', {}, x.cost + ' puan'), H('small', { class: x.alone ? null : 'duo' }, R.FIX[s.edges[x.e].t] + (x.alone ? '' : '. Tek başına kimseye yol açmaz.'))))));
    $('proof').textContent = !n ? '' : (plan.exact ? 'Bu bütçeyle daha iyisi yok: kalan her seçenek hesapla elendi.' : 'Süre sınırına gelindi; daha iyi bir plan olabilir.') + (plan.cost < s.budget ? ` ${s.budget - plan.cost} puan artıyor.` : '');
    const lost = res.left; $('left').textContent = top && lost.length ? `${n ? 'Bu planla bile' : 'Bugün'} hiçbir yere ulaşamayan ${lost.length} ev kalıyor: ${lost.map((h) => `${R.corner(h.i)} (${tr(h.p)} kişi)`).join(', ')}.` : '';
    const miss = plan.works.filter((x) => !s.edges[x.e].n.trim()).length, sample = same(s, demo());
    $('missing').textContent = !n ? 'Planda onarım olunca dilekçe burada hazırlanır.' : sample ? 'Bu metin uydurma örnek mahalleden üretildi, gönderme. Kendi haritanı çizince değişir.' : miss ? `${miss} noktanın tam yeri yazılmamış. Listeden noktaya dokunup sokağını yaz.` : 'Bütün noktaların yeri yazılı.';
    $('letter').hidden = !n; $('letter').value = n ? R.letter(s, res) : ''; $('copy').disabled = !n; $('sample').hidden = !sample;
  }
  function drawSettings() {
    const id = Object.keys(R.PROFILES).find((k) => R.PROFILES[k].avoid.join() === s.avoid.join()) || 'own'; $('who').value = id;
    for (const k in R.BARS) { $('a-' + k).checked = s.avoid.includes(k); const c = $('c-' + k); if (c !== document.activeElement) c.value = s.cost[k]; }
    for (const k of ['limit', 'step']) if ($(k) !== document.activeElement) $(k).value = s[k];
    $('undo').disabled = !undo.length; $('v-now').setAttribute('aria-pressed', String(!after)); $('v-after').setAttribute('aria-pressed', String(after));
  }
  function draw() { drawMap(); drawEdit(); drawResult(); drawSettings(); }

  /* ---- bağlantılar ---- */
  function wire() {
    for (const k in R.PROFILES) $('who').append(H('option', { value: k }, R.PROFILES[k].name)); $('who').append(H('option', { value: 'own' }, 'Kendi seçimim'));
    $('who').addEventListener('change', () => { const p = R.PROFILES[$('who').value]; if (p) change(() => { s.avoid = [...p.avoid]; }); else { $('avoid').scrollIntoView(); $('a-curb').focus(); } });
    for (const k in R.BARS) {
      const a = H('input', { type: 'checkbox', id: 'a-' + k }), c = H('input', { type: 'number', id: 'c-' + k, min: 1, max: 30, inputmode: 'numeric' });
      a.addEventListener('change', () => change(() => { s.avoid = Object.keys(R.BARS).filter((x) => $('a-' + x).checked); })); $('avoid').append(H('label', { class: 'chk' }, a, R.BARS[k]));
      number(c, () => s.cost[k], (v) => { s.cost[k] = v; }, 1, 30); $('costs').append(H('label', { class: 'num' }, R.FIX[k], c));
      $('key').append(H('span', {}, S('svg', { viewBox: '0 0 40 40', 'aria-hidden': 'true' }, S('circle', { cx: 20, cy: 20, r: 18, class: 'bad' }), icon(k, 20, 20)), R.BARS[k]));
    }
    for (const k in R.TYPES) $('key').append(H('span', {}, S('svg', { viewBox: '0 0 40 40', 'aria-hidden': 'true' }, S('circle', { cx: 20, cy: 20, r: 18, class: 'srv' }), icon(k, 20, 20)), R.TYPES[k]));
    $('key').append(H('span', {}, S('svg', { viewBox: '0 0 40 40', 'aria-hidden': 'true' }, S('line', { x1: 4, y1: 20, x2: 36, y2: 20, class: 'st on' })), 'Evlerden gidilebilen yol'), H('span', {}, H('b', {}, '2/6'), 'Evin ulaşabildiği yer türü / yürüyenin ulaştığı'));
    number($('limit'), () => s.limit, (v) => { s.limit = v; }, 100, 5000); number($('step'), () => s.step, (v) => { s.step = v; }, 20, 500);
    $('budget').addEventListener('input', () => change(() => { s.budget = R.int($('budget').value, 0, 60, s.budget); }, 'b'));
    $('v-now').addEventListener('click', () => { after = false; draw(); }); $('v-after').addEventListener('click', () => { after = true; draw(); });
    $('undo').addEventListener('click', () => { if (!undo.length) return; s = R.clean(JSON.parse(undo.pop())); tag = ''; editing = ''; store(); compute(); say('Geri alındı.'); });
    $('zoom').addEventListener('click', () => { const on = $('plate').classList.toggle('big'); $('zoom').setAttribute('aria-pressed', String(on)); if (on) cells[cursor].scrollIntoView({ block: 'nearest', inline: 'center' }); });
    $('empty').addEventListener('click', () => { change(() => { const b = R.blank(); s.edges = b.edges; s.nodes = b.nodes; }); sel = { kind: 'node', i: 0 }; cursor = 'n0'; draw(); say('Boş harita açıldı. Eskisi için Geri al.'); });
    $('demo').addEventListener('click', () => { change(() => { s = demo(); }); draw(); say('Örnek mahalle açıldı. Kendi haritan için Geri al.'); });
    $('copy').addEventListener('click', async () => { try { await navigator.clipboard.writeText($('letter').value); say('Dilekçe kopyalandı.'); } catch { $('letter').focus(); $('letter').select(); say('Kopyalanamadı. Metin seçildi, elle kopyala.'); } });
    $('save').hidden = window.top !== window; $('save').addEventListener('click', () => { const a = H('a', { download: 'mahalle.json', href: URL.createObjectURL(new Blob([JSON.stringify(s)], { type: 'application/json' })) }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); say('Harita kaydedildi: mahalle.json'); });
    $('open').addEventListener('click', () => $('file').click());
    $('file').addEventListener('change', async () => { const f = $('file').files[0]; $('file').value = ''; if (!f) return; let x = null; if (f.size < 2e5) try { x = R.clean(JSON.parse(await f.text())); } catch { x = null; } if (!x) return say('Bu dosya bir mahalle haritası değil. Haritan değişmedi.'); change(() => { s = x; }); say('Harita açıldı. Eskisi için Geri al.'); });
    addEventListener('storage', (e) => { if (e.key !== KEY || !e.newValue) return; const x = load(); if (x) { undo.push(JSON.stringify(s)); s = x; tag = ''; editing = ''; compute(); } });
  }
  function number(el, get, set, lo, hi) { el.addEventListener('input', () => { if (el.value.trim() && +el.value >= lo && +el.value <= hi) change(() => set(R.int(el.value, lo, hi, get())), el.id); }); el.addEventListener('blur', () => { if (el.value.trim()) change(() => set(R.int(el.value, lo, hi, get())), el.id); el.value = get(); }); }

  s = load() || demo(); build(); wire();
  { const h = s.nodes.findIndex((n) => n.k === 'home'); if (h >= 0) cursor = 'n' + h; const e = s.edges.findIndex((x) => R.BARS[x.t] && x.n); if (e >= 0) sel = { kind: 'edge', i: e }; else sel = { kind: 'node', i: Math.max(0, h) }; }
  compute();
  if ('serviceWorker' in navigator && location.protocol === 'https:' || location.hostname === 'localhost') try { navigator.serviceWorker.register('sw.js').catch(() => {}); } catch { /* çevrimdışı kopya olmadan da çalışır */ }
})();
