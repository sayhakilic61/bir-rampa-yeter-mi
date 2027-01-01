/* Uydurma örnek mahalle. Sokak adları ve kişi sayıları gerçek bir yere ait değildir. */
(function (root, make) { if (typeof module === 'object' && module.exports) module.exports = make(require('./engine.js')); else root.RampaDemo = make(root.Rampa); })(typeof self === 'undefined' ? this : self, function (R) {
  'use strict';
  const T = { '.': 'ok', x: 'none', c: 'curb', n: 'narrow', p: 'parked', s: 'steps', e: 'steep' };
  const EDGES = 'ccncpnnncx.x...s.x...n.cncc.cncn.n...n.e.cc.nx.pcc.cc..c..ssc.c.n.n..psp.npcp..epxcp';
  const NODES = [[4,"home",17],[7,"market",0],[11,"home",10],[12,"home",31],[14,"home",18],[19,"home",28],[20,"park",0],[22,"home",33],[23,"market",0],[24,"home",27],[29,"home",5],[30,"pharmacy",0],[33,"stop",0],[34,"stop",0],[42,"home",9],[46,"health",0],[47,"school",0]];
  const NOTES = {"23":"İstasyon Caddesi, köprü altı","25":"Pazar Sokak çıkışı","26":"Çınar Sokak, fırının önü","62":"Okul Sokak başı","74":"Dere Caddesi, 14 numaranın önü","82":"Lale Sokak köşesi"};
  return () => { const s = R.blank(); [...EDGES].forEach((c, i) => { s.edges[i] = { t: T[c], n: NOTES[i] || '' }; }); NODES.forEach(([i, k, p]) => { s.nodes[i] = { k, p }; }); return s; };
});
