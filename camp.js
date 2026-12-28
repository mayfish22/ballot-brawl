// 陣營關係：三方規則、仇恨值、暫時結盟、開票存票、政見卡、據點特產，以及它們的畫面
'use strict';
const rivals = t => S.teams.filter(o => o !== t);
const allied = (a, b) => !!S.ally && a !== b && S.ally.m.includes(a) && S.ally.m.includes(b);
const enemy = (a, b) => a !== b && a !== NEU && b !== NEU && !allied(a, b); // a 可以是 -1（宣傳車、鞭炮，誰都打）
const topRival = t => Math.max(...rivals(t).map(o => S.votes[o]));
const dirOf = t => t === 1 ? -1 : 1, homeX = t => [520, WORLD - 520, WORLD / 2][t];
const nearFoe = () => { const h = hero(0), l = S.heroes.filter(q => q !== h && q.st !== 'dead'); return (l.length ? l : [S.heroes[1]]).reduce((p, q) => Math.abs(q.x - h.x) < Math.abs(p.x - h.x) ? q : p); };
function leader() { const l = [...S.teams].sort((a, b) => S.votes[b] - S.votes[a]); return { t: l[0], gap: S.votes[l[0]] - S.votes[l[1]], last: l[l.length - 1] }; }
const has = (t, k) => t >= 0 && t < NEU && S.cards[t].includes(k);
const siteVotes = t => tune.site_votes + (has(t, 'build') ? 30 : 0);
const grid = () => [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
const campState = () => ({ ally: null, offer: null, allyCd: 12, askT: 20, breakT: 0, hate: grid(), betray: grid(), toast: null, bank: [0, 0, 0], float: [0, 0, 0], counts: 0, countFx: 0, cards: [[], [], []], pick: null });

// ---- 仇恨值：打他、打倒他、搶他的人、搶他的據點都會漲，慢慢會消 ----
function addHate(t, by, n) { if (t >= 0 && by >= 0 && t < NEU && by < NEU && t !== by) S.hate[t][by] = clamp(S.hate[t][by] + n, 0, 100); }
function campDmg(a, b) {
  let m = 1; if (S.ally && S.ally.vs === b.team && S.ally.m.includes(a.team)) m *= tune.ally_bonus;
  if (b.kind === 'voter' && has(b.team, 'base')) m *= .75;
  if (a.kind === 'voter' && b.kind === 'voter') m *= clamp(1 - .09 * (heads(a.team) - heads(b.team)), .5, 1.1); // 人多的一方打人比較輕，避免越贏越快
  return m;
}

// ---- 暫時結盟：只有落後的兩方能結盟，一起對付領先的人 ----
function allyBlock(a, b) { // 不能結盟的原因；可以就回傳空字串
  if (S.teams.length < 3) return '一對一沒有人可以結盟'; if (S.ally) return '已經有人結盟了';
  if (S.left <= tune.ally_end + 5) return '最後關頭，各憑本事'; const L = leader();
  if (L.t === a) return '你正在領先，沒有人想跟你結盟'; if (L.t === b) return '不能跟領先的人結盟';
  if (L.gap < tune.ally_gap) return '票數還很接近，現在不用結盟'; if (S.allyCd > 0) return `先等 ${Math.ceil(S.allyCd)} 秒再談`; return '';
}
const allyPick = () => { const L = leader().t; return rivals(0).find(t => t !== L) ?? 1; }; // 不用選人：對象一定是另一個落後的人
function allyWill(t, o) { // t 願不願意跟 o 結盟，大於 0 就答應
  const vs = leader(), P = S.heroes[t].br.P; return 8 + P.social * 22 + vs.gap / 12 + S.hate[t][vs.t] * .4 - S.hate[t][o] * .75 - (S.betray[t][o] > 0 ? 70 : 0);
}
function toast(t, s, d = 3) { S.toast = { who: t, s, t: d }; }
function ally(a, b) {
  const vs = leader().t; S.ally = { m: [a, b], vs, t: tune.ally_time }; S.offer = null; S.breakT = 0; sfx.item(); const n = t => S.heroes[t].name;
  for (const [p, q] of [[a, b], [b, a]]) S.hate[p][q] *= .4;
  for (const q of S.actors) if (q.kind === 'voter' && (q.team === a || q.team === b)) { q.tgt = null; q.think = rng() * .2; }
  if (a === 0 || b === 0) { const o = a ? a : b; say(`與${n(o)}結盟！`, '#ffe27a', 1.5, `一起對付${n(vs)}，互相打不到，打${n(vs)}更痛`); }
  else say(`${n(a)}和${n(b)}結盟了！`, '#ff8a5c', 1.8, '你領先太多，他們要聯手了'); talk(S.heroes[b], '一起上！');
}
function endAlly(why, by = -1) {
  const A = S.ally; if (!A) return; S.ally = null; S.allyCd = tune.ally_wait; S.breakT = 0;
  if (by >= 0) { const o = A.m.find(t => t !== by); addHate(o, by, 60); S.betray[o][by] = 45; if (S.heroes[by].st !== 'dead') S.heroes[by].buff = Math.max(S.heroes[by].buff || 0, 4); sfx.lose(); if (o) talk(S.heroes[o], '你這個叛徒！'); say(`${S.heroes[by].name}翻臉了！`, '#ff5a4a', 1.5, `${S.heroes[o].name}會記住這件事`); }
  else if (A.m.includes(0)) say('結盟結束', '#ffe27a', 1.2, why); for (const q of S.actors) if (q.kind === 'voter') q.think = 0;
}
function allyKey(tap, hold, dt) { // 玩家只有一顆鍵：接受、提議、按住翻臉
  if (S.teams.length < 3) { if (tap) toast(1, '這是一對一，沒得結盟啦！', 1.5); return; }
  if (S.ally && S.ally.m.includes(0)) { S.breakT = hold ? S.breakT + dt : 0; if (S.breakT > tune.ally_hold) { endAlly('', 0); down.delete('KeyG'); } return; }
  if (!tap) return; if (S.offer && S.offer.to === 0) { ally(S.offer.from, 0); return; } if (S.offer) return;
  const o = allyPick(), no = allyBlock(0, o); if (no) { pop(hero(0).x, hero(0).z, 150, no, '#ffe27a', 20); return; }
  S.offer = { from: 0, to: o, t: .9 + rng() * .6, d: 1.5 }; talk(hero(0), '要不要聯手？'); sfx.pick();
}
function campStep(dt) {
  S.allyCd -= dt; if (S.toast && (S.toast.t -= dt) <= 0) S.toast = null; for (const a of S.teams) for (const b of S.teams) { S.hate[a][b] = Math.max(0, S.hate[a][b] - dt * .9); S.betray[a][b] -= dt; }
  for (const q of S.heroes) remember(q); countStep(dt); defectStep(dt); voteFx(dt); if (S.teams.length < 3) return;
  const A = S.ally, O = S.offer, L = leader(), name = t => S.heroes[t].name;
  if (A) {
    A.t -= dt; const sly = A.m.find(t => (t || window.game.auto) && S.heroes[t].br.P.sly > 0 && S.heroes[t].st !== 'dead');
    if (S.left <= tune.ally_end) endAlly(`最後 ${tune.ally_end} 秒，各憑本事`); else if (A.t <= 0) endAlly('時間到，各走各的'); else if (A.m.some(t => S.votes[t] > S.votes[A.vs])) endAlly(`${name(A.vs)}不再領先，任務完成`);
    else if (A.warn != null) { if ((A.warn -= dt) <= 0) endAlly('', A.by); }
    else if (sly != null && A.t < tune.ally_time - 8 && rng() < dt * .05 * S.heroes[sly].br.P.sly * (S.votes[sly] < S.votes[A.m.find(t => t !== sly)] ? 1.6 : .6)) { A.warn = 1.5; A.by = sly; talk(S.heroes[sly], '不好意思囉…'); if (A.m.includes(0)) sfx.warn(); } // 翻臉前會先露出口風
    return;
  }
  if (O) {
    O.t -= dt; if (allyBlock(O.from, O.to) && !(S.allyCd > 0)) { S.offer = null; return; }
    if (O.to === 0) { if (window.game.auto && O.t < O.d - 1) { if (allyWill(0, O.from) > 0) ally(O.from, 0); else S.offer = null; } else if (O.t <= 0) { S.offer = null; S.askT = 16; } return; } // 不理它就是婉拒，不會被記恨
    if (O.t > 0) return; S.offer = null; if (allyWill(O.to, O.from) > 0) { ally(O.from, O.to); return; }
    S.allyCd = 8; const h = S.hate[O.to][0]; toast(O.to, S.betray[O.to][0] > 0 ? '上次被你背刺，免談！' : h > 35 ? '你剛剛才打我，免談！' : '我自己來就好。'); sfx.block(); return;
  }
  if ((S.askT -= dt) > 0) return; S.askT = 6 + rng() * 6;
  const [p, q] = S.teams.filter(t => t !== L.t); if (allyBlock(p, q)) return;
  if (L.t === 0) { if (L.gap >= tune.ally_gap * [2.5, 1.5, 1][diff] && allyWill(p, q) > 8 && allyWill(q, p) > 8) ally(p, q); return; }
  const o = p || q; if (allyWill(o, 0) > 12) { S.offer = { from: o, to: 0, t: 7, d: 7 }; sfx.item(); talk(S.heroes[o], '要不要聯手？'); }
}

// ---- 開票：每隔一段時間開一箱票，存進去就搶不走 ----
const countIn = () => { const e = tune.count_every, r = S.left % e; return S.left > e ? (r || e) : 99; };
const boxSize = () => tune.count_first + tune.count_grow * S.counts; // 下一箱有幾張票
function shareOut() { // 固定張數按支持度分，差距壓縮過，領先的人也不能一箱吃光
  const L = leader(), smear = S.teams.some(t => t !== L.t && has(t, 'smear')), w = S.teams.map(t => (Math.max(1, S.float[t]) * (1 + tune.count_site * owned(t))) ** tune.count_even * (smear && t === L.t ? .6 : 1)), sum = w.reduce((p, q) => p + q, 0); return w.map(q => Math.round(boxSize() * q / sum));
}
function defectStep(dt) { // 跑票：人多又領先的一營照顧不到每個人，離主將最遠的會變回中間選民
  const L = leader().t; if (heads(L) <= tune.defect_over || S.left < 8) { S.defT = tune.defect_every; return; } if ((S.defT = (S.defT ?? tune.defect_every) - dt * (1 + .25 * (heads(L) - tune.defect_over - 1))) > 0) return; S.defT = tune.defect_every; const h = hero(L);
  const b = S.actors.filter(q => q.kind === 'voter' && !q.minion && q.team === L && free(q) && !(q.inv > 0)).sort((p, q) => Math.abs(q.x - h.x) - Math.abs(p.x - h.x))[0]; if (!b) return; b.team = NEU; b.tgt = null; b.inv = 0; b.shield = 0; b.hold = 0; S.stats[L].run++; set(b, 'idle'); talk(b, '我再想想…'); pop(b.x, b.z, 140, '跑票！', '#ffe27a', 26); burst(b.x, b.z, 60, 10, '#fff', 260, 'paper'); if (L === 0) { sfx.stun(); hint('defect', '人太多顧不到會跑票，靠近他們或再握一次手'); }
}
function countStep(dt) {
  S.countFx = Math.max(0, S.countFx - dt); const e = tune.count_every, n = Math.ceil(S.left / e); if (S.was == null) { S.was = n; return; } if (n === S.was || S.left <= 0) return; S.was = n;
  const add = shareOut(), size = boxSize();
  S.teams.forEach((t, i) => { S.bank[t] += add[i]; }); S.lastAdd = add; S.counts++; S.countFx = 2.6; sfx.gong(); say(`第 ${S.counts} 箱開票`, '#ffe27a', 2, `共 ${size} 張：` + S.teams.map((t, i) => `${TEAM[t].name} 存 ${add[i]}`).join('　')); count();
}

// ---- 場上票的變化：流失或增加都寫出原因，票數條留一段白色殘影 ----
function voteFx(dt) {
  const s = S.stats[0], now = { v: S.float[0], lost: s.lost, conv: s.conv, run: s.run, down: s.down, site: owned(0) }, w = S.vWas; S.vWas = now; const sum = Math.max(1, S.shown.reduce((p, q) => p + q, 0)), sh = S.shown[0] / sum;
  if (S.gh == null || sh >= S.gh) { S.gh = sh; S.ghT = .7; } else if ((S.ghT -= dt) <= 0) S.gh = Math.max(sh, S.gh - dt * .1); if (!w) return;
  const d = now.v - w.v; let c = S.vfx; if (c && (c.t -= dt) <= 0) c = S.vfx = null; if (Math.abs(d) < 6 && now.lost === w.lost && now.conv === w.conv) { if (c) c.n += d; return; }
  if (!c || c.n * d < 0 && Math.abs(c.n) > 30) c = S.vfx = { n: 0, t: 0, lost: 0, conv: 0, run: 0, down: 0, site: 0 }; c.n += d; c.t = 2.4; for (const k of ['lost', 'conv', 'run', 'down', 'site']) c[k] += now[k] - w[k];
}
function drawVoteFx() {
  const c = S.vfx; if (!c || Math.abs(c.n) < 40) return; const bad = c.n < 0, why = (bad ? [[c.down, '人暈倒'], [c.lost, '人被搶走'], [c.run, '人跑票'], [-c.site, '個據點失守']] : [[c.conv, '人被你搶到'], [c.site, '個據點到手']]).filter(q => q[0] > 0).map(q => q.join(' ')).join('、'), s = `場上票 ${bad ? '−' : '+'}${Math.abs(Math.round(c.n))}`, y = touchUI ? 174 : 112;
  ctx.globalAlpha = Math.min(1, c.t * 3); ctx.font = `900 17px ${FONT}`; const w2 = why ? ctx.measureText(why).width + 14 : 0; ctx.font = `900 21px ${FONT}`; const w1 = ctx.measureText(s).width; box(22, y, w1 + w2 + 24, 32, 8, bad ? 'rgba(92,20,30,.92)' : 'rgba(18,66,38,.92)', bad ? '#ff8d7a' : '#8be08a', 2.4); text(s, 34, y + 17, 21, bad ? '#ffd0c4' : '#d6ffd0', 'left'); if (why) text(why, 34 + w1 + 12, y + 17, 17, '#fff', 'left'); ctx.globalAlpha = 1;
}

// ---- 政見卡：不暫停，三選一，沒選會自動挑第一張 ----
const CARDS = {
  street: ['掃街拜票', '握手快 35%'], money: ['發送贈品', '兩位中間選民馬上過來'], smear: ['抹黑文宣', '開票時領先的對手少存四成'],
  rally: ['造勢晚會', '集氣速度加倍'], base: ['鞏固基本盤', '自家選民少受 25% 傷害'], build: ['地方建設', '佔點快 60%，據點多 30 票'],
};
function drawCards(t) { const l = Object.keys(CARDS).filter(k => !S.cards[t].includes(k)); for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l.slice(0, 3); }
function takeCard(t, k) {
  S.cards[t].push(k); if (k === 'money') for (const d of [-90, 90]) spawnPasser(clamp(hero(t).x + d, 100, WORLD - 100), 1);
  if (t === 0) { S.pick = null; S.pickAt = S.t; sfx.item(); pop(hero(0).x, hero(0).z, 165, `${CARDS[k][0]}！`, '#ffe27a', 28); } else toast(t, `我的政見：${CARDS[k][0]}！`, 2.2);
}
function cardStep(dt) {
  if (S.left <= tune.match_time - 40 && !S.cardN || S.left <= tune.match_time - 100 && S.cardN === 1) { S.cardN = (S.cardN || 0) + 1; S.pick = { o: drawCards(0), t: tune.card_time }; sfx.pick(); S.foePick = rivals(0).map((t, i) => ({ t, at: 2 + i * 2.5 + rng() })); }
  for (const q of S.foePick || []) if ((q.at -= dt) <= 0 && !q.done) { q.done = 1; const o = drawCards(q.t), w = S.heroes[q.t].br.P.card; takeCard(q.t, o.find(k => w.includes(k)) || o[0]); }
  if (S.pick && (S.pick.t -= dt) <= 0) takeCard(0, S.pick.o[0]);
}

// ---- 據點特產 ----
function spawnPasser(x, force) {
  if (!force && (S.actors.length >= 26 || S.actors.filter(a => a.team === NEU).length >= 2 || S.teams.reduce((n, t) => n + heads(t), 0) >= (S.teams.length > 2 ? 13 : 13))) return;
  S.actors.push(mkActor({ kind: 'voter', type: 'passer', team: NEU, slot: 6, calm: 1, x, z: 60 + rng() * 140, hp: 100, max: 100, size: tune.voter_size, big: tune.voter_size })); pop(x, 100, 140, '中間選民來了', '#fff', 20);
}
function siteGift(s) { // 每個據點、每座車站給主人的好處不一樣
  s.gift = 22; const h = hero(s.own), put = (m, c) => pop(h.x, h.z, 165, m, c, 24), en = n => { h.en = Math.min(100, h.en + n); };
  if (s.id === 'park') { s.gift = 34; spawnPasser(hero(s.own).x + (rng() - .5) * 300); return; } if (h.st === 'dead') return;
  if (s.id === 'temple') { const r = Math.floor(rng() * 4); if (r === 0) { h.buff = 8; put('聖筊！攻擊 +30%', '#ffb35c'); } else if (r === 1) { en(20); put('聖筊！氣 +20', '#ffe27a'); } else if (r === 2) { h.hp = Math.min(h.max, h.hp + h.max * .2); put('聖筊！回血 20%', '#8be08a'); } else put('笑筊，再等等…', '#d8cfe6'); }
  else if (s.id === 'market') { for (const a of S.actors) if (a.team === s.own && a.st !== 'stun' && a.hp > 0 && a.st !== 'dead') a.hp = Math.min(a.max, a.hp + a.max * .15); put('夜市宵夜！全隊回血', '#8be08a'); }
  else if (s.id === 'street') { h.speedy = 8; put('老街珍奶！全隊加速', '#ffe07a'); } else { en(8); put('廣播放送！氣 +8', '#ffe27a'); }
}

// ---- 畫面 ----
const FEEL = t => allied(0, t) ? ['盟友', '#8be08a'] : S.hate[t][0] > 55 ? ['記恨你', '#ff5a4a'] : S.hate[t][0] > 25 ? ['不爽你', '#ffb35c'] : ['無仇', '#d8cfe6'];
function headIn(t, x, y, s, m) { ctx.save(); ctx.beginPath(); ctx.roundRect(x, y, s, s, s * .14); ctx.fillStyle = TEAM[t].d; ctx.fill(); ctx.save(); ctx.clip(); ctx.translate(x + s / 2, y + s * .61); const k = s / 57; ctx.scale(t ? -k : k, k); const a = S.heroes[t]; if (a.st === 'dead') ctx.globalAlpha = .4; drawHead(ctx, LOOKS[a.type], m || (a.st === 'dead' ? 'stun' : a.hp < a.max * .3 ? 'hurt' : 'angry'), t, S.t); ctx.restore(); ctx.strokeStyle = allied(0, t) ? '#8be08a' : '#e9b44c'; ctx.lineWidth = s > 60 ? 4 : 3; ctx.stroke(); ctx.restore(); if (a.st === 'dead') text(Math.ceil(a.wake), x + s / 2, y + s * .54, s * .54, '#fff', 'center', INK); }
const CARD = () => ({ x: W - 356, y: touchUI ? 180 : 122, w: 338, h: 78 }); // 結盟訊息固定在右上角，不擋戰場
function drawCamp(t) {
  const c = CARD(), O = S.offer, A = S.ally, key = (x, y, s) => { box(x, y, touchUI ? 74 : 34, 32, 7, '#ffe27a', INK, 3); text(touchUI ? s : 'G', x + (touchUI ? 37 : 17), y + 17, touchUI ? 20 : 22, INK); };
  if (O && O.to === 0) {
    const p = 1 + Math.max(0, .3 - (O.d - O.t)) * .4; ctx.save(); ctx.translate(c.x + c.w / 2, c.y + c.h / 2); ctx.scale(p, p); ctx.translate(-c.x - c.w / 2, -c.y - c.h / 2); box(c.x, c.y, c.w, c.h, 12, 'rgba(26,18,42,.93)', '#ffe27a', 4); headIn(O.from, c.x + 9, c.y + 9, 54, 'happy');
    text(`${S.heroes[O.from].name}想結盟`, c.x + 74, c.y + 23, 22, '#ffe27a', 'left'); text(`一起對付${S.heroes[leader().t].name}`, c.x + 74, c.y + 49, 18, '#fff', 'left'); key(c.x + c.w - (touchUI ? 84 : 92), c.y + 18, '接受'); if (!touchUI) text('接受', c.x + c.w - 32, c.y + 35, 19, '#fff'); ctx.fillStyle = '#ffe27a'; ctx.fillRect(c.x + 74, c.y + 67, (c.w - 88) * O.t / O.d, 5); ctx.restore();
  } else if (S.toast) { box(c.x, c.y, c.w, 62, 12, 'rgba(26,18,42,.93)', '#8b7f9c', 3); headIn(S.toast.who, c.x + 7, c.y + 7, 48); text(S.toast.s, c.x + 66, c.y + 32, S.toast.s.length > 12 ? 18 : 20, '#fff', 'left'); }
  else if (S.teams.length > 2 && !S.over) {
    if (A) {
      const me = A.m.includes(0), o = me ? A.m.find(q => q) : 0, n = q => S.heroes[q].name; box(c.x, c.y, c.w, 62, 12, me ? 'rgba(20,60,38,.93)' : 'rgba(80,22,28,.93)', me ? '#8be08a' : '#ff8a5c', 3.4);
      if (me) { headIn(o, c.x + 7, c.y + 7, 48, A.warn != null ? 'angry' : 'happy'); text(A.warn != null ? `${n(o)}怪怪的…` : `盟友：${n(o)}`, c.x + 66, c.y + 21, 20, A.warn != null ? '#ff8a5c' : '#fff', 'left'); text(`對付${n(A.vs)}　剩 ${Math.ceil(A.t)} 秒`, c.x + 66, c.y + 45, 16, '#d6ffd0', 'left'); key(c.x + c.w - (touchUI ? 84 : 106), c.y + 15, '翻臉'); if (!touchUI) text('按住翻臉', c.x + c.w - 36, c.y + 32, 14, '#fff'); if (S.breakT > 0) { ctx.fillStyle = '#ff5a4a'; ctx.fillRect(c.x + 8, c.y + 54, (c.w - 16) * Math.min(1, S.breakT / tune.ally_hold), 5); } }
      else { headIn(A.m[0], c.x + 7, c.y + 7, 48); headIn(A.m[1], c.x + 60, c.y + 7, 48); text('他們聯手對付你', c.x + 120, c.y + 21, 20, '#ffd0b0', 'left'); text(`剩 ${Math.ceil(A.t)} 秒，或等他們內鬨`, c.x + 120, c.y + 45, 16, '#fff', 'left'); }
    } else if (O) { box(c.x + 98, c.y, 240, 44, 12, 'rgba(26,18,42,.9)', '#8b7f9c', 3); text(`${S.heroes[O.to].name}考慮中…`, c.x + 218, c.y + 23, 20, '#fff'); }
    else { const o = allyPick(); if (!allyBlock(0, o)) { box(c.x + 98, c.y, 240, 48, 12, 'rgba(26,18,42,.9)', '#ffe27a', 3); key(c.x + 106, c.y + 8, '結盟'); text(touchUI ? `找${S.heroes[o].name}` : `找${S.heroes[o].name}結盟`, touchUI ? c.x + 252 : c.x + 240, c.y + 25, 20, '#fff'); } }
  }
  if (S.pick) { // 政見卡：在小地圖上方，照常可以移動和打架
    const w = 212, x0 = W / 2 - w * 1.5 - 10, y = 584; text(`選一個政見　${Math.ceil(S.pick.t)}`, W / 2, y - 15, 20, '#ffe27a', 'center', INK);
    S.pick.o.forEach((k, i) => { const x = x0 + i * (w + 10); box(x, y, w, 66, 11, 'rgba(38,26,66,.94)', '#ffe27a', 3); box(x + 8, y + 9, 27, 27, 6, '#ffe27a'); text(i + 1, x + 21.5, y + 23, 20, INK); text(CARDS[k][0], x + 44, y + 23, 21, '#fff', 'left'); text(CARDS[k][1], x + w / 2, y + 50, CARDS[k][1].length > 13 ? 12.5 : 15, '#ffe9b8'); });
  }
}
function campTouch(p) { // 觸控：回傳按到的是哪個鍵
  const c = CARD(); if (S.teams.length > 2 && p.x > c.x - 6 && p.y > c.y - 8 && p.y < c.y + c.h + 6 && (S.offer || S.ally && S.ally.m.includes(0) || !S.ally && !S.toast && p.x > c.x + 90 && !allyBlock(0, allyPick()))) return 'KeyG';
  if (S.pick && p.y > 574 && p.y < 660) { const i = Math.floor((p.x - (W / 2 - 328)) / 222); if (i >= 0 && i < 3) return 'Digit' + (i + 1); } return null;
}
