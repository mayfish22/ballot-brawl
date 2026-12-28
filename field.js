// 大地圖：據點佔領、小兵、大橋（耐久、垮掉、搶修）
'use strict';
const SITES = [['park', '里民公園', 1050], ['temple', '廟口廣場', 2950]], SITE_R = 165, BZ0 = 44, BZ1 = 208; // 橋面的前後範圍
const RMID = (RX0 + RX1) / 2, side = x => x < RMID ? 0 : 1, overRiver = x => x > RX0 && x < RX1;
const canReach = (a, x) => !S.br.down || side(a.x) === side(x); // 橋垮了就到不了對岸
const bankX = (a, off = 34) => side(a.x) ? RX1 + off : RX0 - off;
const nearBank = a => S.br.down && Math.abs(a.x - bankX(a)) < 95;
const inSite = (s, a) => ((a.x - s.x) / SITE_R) ** 2 + ((a.z - s.z) / (SITE_R * .62)) ** 2 < 1;
const owned = t => S.sites.filter(s => s.own === t).length + (S.br.own === t && !S.br.down ? 1 : 0);
const minions = (t, id) => S.actors.filter(a => a.minion && !a.gone && a.team === t && (!id || a.from === id)).length;
function resetField() {
  S.sites = SITES.map(([id, n, x]) => ({ id, n, x, z: 125, own: -1, p: 0, sp: 2, fight: 0 }));
  S.br = { id: 'bridge', n: '民主大橋', x: RMID, z: 125, hp: tune.bridge_hp, own: -1, down: false, rep: [0, 0], t: 0, inv: 0, sp: 2, warn: 0 }; S.hint = null; S.hinted = {};
  for (const t of [0, 1]) LOOKS['m' + t] = { s: 1, w: .95, skin: '#f2c9a2', hair: '#3a2c28', hs: 'cap', capc: TEAM[t].d, top: TEAM[t].c, sleeve: 1, pants: '#4a4d5c', shoe: '#f1efe8' };
}
function hint(k, s, d = 6) { if (S.hinted[k]) return; S.hinted[k] = 1; S.hint = { s, t: d }; }

// ---- 小兵：不算票，只負責搶點、修橋、打架；被打倒就回家 ----
function spawnMinion(s, t) {
  if (minions(t, s.id) >= tune.minion_cap || S.actors.length > 28) return;
  S.actors.push(mkActor({ kind: 'voter', minion: 1, from: s.id, type: 'm' + t, team: t, slot: Math.floor(rng() * 8), x: s.x + (rng() - .5) * 60, z: 40 + rng() * 40, face: t ? -1 : 1, hp: tune.minion_hp, max: tune.minion_hp, size: tune.minion_size, big: .1, inv: .6 }));
  burst(s.x, 50, 20, 8, TEAM[t].c, 200, 'paper');
}
function goHome(a) { a.gone = 1; a.hp = 0; set(a, 'dead'); burst(a.x, a.z, 24, 10, '#fff', 180, 'puff'); }
function goalFor(a) { // 小兵和一半的選民各自守點、搶點、修橋；另一半跟著主將，免得全擠在一起
  if (S.br.down && Math.abs(a.x - bankX(a)) < (a.minion ? 1200 : 420)) return { x: bankX(a, 30 + (a.slot % 3) * 30), z: 62 + (a.slot * 41) % 130, fix: 1 };
  if (!a.minion && (a.slot % 2 === 0 || S.form[a.team] === 'guard')) return null;
  let g = null, d = a.minion ? 1e9 : 900; for (const s of S.sites) if (s.own !== a.team && canReach(a, s.x)) { const q = Math.abs(s.x - a.x); if (q < d) { d = q; g = s; } }
  if (g) return { x: g.x + ((a.slot * 37) % 130 - 65), z: 50 + (a.slot * 53) % 150 };
  if (!a.minion) { const m = S.sites.filter(s => s.own === a.team).sort((p, q) => Math.abs(p.x - a.x) - Math.abs(q.x - a.x))[0]; return m ? { x: m.x + ((a.slot * 37) % 150 - 75), z: 50 + (a.slot * 53) % 150 } : null; }
  return a.minion ? { x: clamp(RMID + (a.team ? 1 : -1) * 300, 60, WORLD - 60), z: 50 + (a.slot * 53) % 150 } : null; // 都佔了就守在橋頭
}
function repairStep(a, dt, rate) { // 修橋中：回傳 false 表示該停手
  a.vx = a.vz = 0; a.face = side(a.x) ? -1 : 1; if (!S.br.down) return false; S.br.rep[a.team] += rate * dt;
  if (Math.floor(a.stT * 3) !== Math.floor((a.stT - dt) * 3)) { burst(a.x + a.face * 26, a.z, 14, 3, '#ffe27a', 160); if (Math.abs(a.x - hero(0).x) < 500 && (a === hero(0) || fx() < .3)) tone(1300, .05, 'triangle', .1, 900); }
  return true;
}

// ---- 大橋 ----
function bridgeHit(x, d) {
  const b = S.br; if (!b || b.down || b.inv > 0 || x < RX0 - 20 || x > RX1 + 20) return; b.hp -= d; b.shake = .25;
  const f = b.hp / tune.bridge_hp; if (f < .66) hint('crack', '大橋裂開了！範圍招打得越多，垮得越快'); if (f < .33 && b.hp > 0 && b.warn < 1) { b.warn = 1; say('大橋快垮了！', '#ff8a5c', 1.4, '快離開橋面'); sfx.warn(); }
  if (b.hp <= 0) collapse();
}
function collapse() {
  const b = S.br; Object.assign(b, { down: true, hp: 0, own: -1, rep: [0, 0], t: 0, warn: 0 }); sfx.boom(); sfx.ko(); if (Math.abs(hero(0).x - RMID) < 1000) { impact(2); S.slow = .5; S.flash = .4; }
  say('大橋垮了！', '#ff8a5c', 2, '修得多的一方，就能佔領大橋'); for (let i = 0; i < 10; i++) burst(RX0 + 20 + i * 42, 60 + (i % 3) * 60, 10, 6, i % 2 ? '#a8683f' : '#d9c8b4', 420, i % 2 ? 'paper' : 'puff');
  for (const a of S.actors) if (overRiver(a.x) && a.y < 60 && !['dead', 'held'].includes(a.st)) splash(a);
  hint('fix', touchUI ? '到橋頭按住「抓・握」修橋，選民和小兵也會來幫忙' : '到橋頭按住空白鍵修橋，選民和小兵也會來幫忙', 8);
}
function splash(a) { // 落水：扣血後被沖回比較近的岸邊
  drop(a); const s = side(a.x); burst(a.x, clamp(a.z, 20, 230), 8, 22, '#bfeaff', 480); S.rings.push({ x: a.x, z: a.z, y: 0, t: 0, d: .5, r: 90, c: '#d9f4ff' }); if (Math.abs(a.x - hero(0).x) < 600) sfx.splash();
  a.x = s ? RX1 + 30 : RX0 - 30; a.vx = s ? 190 : -190; a.vz = 0; a.y = 6; a.vy = 430; a.hitBy = null; a.bowl = null; a.spike = 0; a.bounced = 0; a.follow = 0; a.thrower = null;
  if (a.st !== 'toss' && a.team < 2) { a.hp = Math.max(a.kind === 'hero' ? 1 : 0, a.hp - tune.water_damage); if (a.hp <= 0) a.by = 1 - a.team; } set(a, 'fall'); if (a === hero(0)) pop(a.x, a.z, 120, '落水！', '#bfeaff', 30);
}
function riverStep(a) { // 橋垮時走到岸邊會停下；橋好時只能走橋面
  if (!overRiver(a.x) || a.st === 'held') return; if (!S.br.down) { a.z = clamp(a.z, BZ0, BZ1); return; }
  if (a.y <= 0) { a.x = side(a.x) ? RX1 : RX0; if (Math.abs(a.vx) > 0) a.vx = 0; }
}
function fixed() {
  const b = S.br, [p, q] = b.rep, t = p === q ? -1 : p > q ? 0 : 1; Object.assign(b, { down: false, hp: tune.bridge_hp, own: t, inv: 4, sp: 1.5 }); if (Math.abs(hero(0).x - RMID) < 1200) sfx.item();
  say('大橋修好了！', t < 0 ? '#fff' : TEAM[t].l, 1.8, t < 0 ? '雙方平手，暫時沒人佔領' : `${TEAM[t].name}修得多，佔領大橋`); for (const a of S.actors) if (a.st === 'repair') { set(a, 'cheer'); a.cheer = .6; if (a.kind === 'hero') set(a, 'idle'); }
  for (let i = 0; i < 6; i++) burst(RX0 + 40 + i * 70, 120, 40, 8, t < 0 ? '#fff' : TEAM[t].c, 320, 'paper');
}
function fieldStep(dt) {
  const h = hero(0), b = S.br; if (S.hint && (S.hint.t -= dt) <= 0) S.hint = null; if (S.actors.some(a => a.gone)) S.actors = S.actors.filter(a => !a.gone);
  for (const s of S.sites) {
    const n = [0, 0]; for (const a of S.actors) if (a.team < 2 && active(a) && a.y < 80 && inSite(s, a)) n[a.team] += a.kind === 'hero' ? 2.2 : a.minion ? .7 : 1;
    s.fight = n[0] && n[1] ? 1 : 0; const d = clamp(n[0] - n[1], -3, 3), was = s.own;
    if (d) s.p = clamp(s.p + d * tune.capture_rate * dt, -1, 1); else if (!n[0] && !n[1]) s.p += ((s.own < 0 ? 0 : s.own ? -1 : 1) - s.p) * dt * .4;
    if (s.own === 0 && s.p <= 0 || s.own === 1 && s.p >= 0) s.own = -1; if (s.p >= 1) s.own = 0; if (s.p <= -1) s.own = 1;
    if (s.own !== was && s.own >= 0) { s.sp = 1; say(`${TEAM[s.own].name}佔領${s.n}！`, TEAM[s.own].l, 1.5, `小兵開始集合，多 ${tune.site_votes} 票`); s.own ? sfx.lose() : sfx.win(); burst(s.x, 30, 120, 40, TEAM[s.own].c, 420, 'paper'); }
    if (inSite(s, h)) { if (s.own !== 0) hint('site', `站在圈裡就能佔領；據點會生小兵，還多 ${tune.site_votes} 票`); else if (h.st !== 'dead') h.hp = Math.min(h.max, h.hp + tune.site_heal * dt); }
    if (s.own === 1 && inSite(s, hero(1)) && hero(1).st !== 'dead') hero(1).hp = Math.min(hero(1).max, hero(1).hp + tune.site_heal * dt);
  }
  for (const s of [...S.sites, b]) if (s.own >= 0 && !s.down && (s.sp -= dt) <= 0) { s.sp = tune.minion_every; spawnMinion(s, s.own); }
  b.inv -= dt; b.shake = Math.max(0, (b.shake || 0) - dt);
  if (b.down) { b.t += dt; const slow = b.t > 14 ? .05 : 0; b.rep[0] += slow * dt; b.rep[1] += slow * dt; if (b.rep[0] + b.rep[1] >= 1) fixed(); }
}

// ---- 畫面 ----
const ownC = s => s.own < 0 ? '#e9e4da' : TEAM[s.own].c;
function flag(x, y, s, t, k = 1) { ctx.strokeStyle = INK; ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 150 * k); ctx.stroke(); ctx.strokeStyle = '#e8dcc6'; ctx.lineWidth = 4; ctx.stroke(); const w = Math.sin(t * 4) * 5; shp(ctx, ownC(s), g => { g.moveTo(x + 2, y - 148 * k); g.quadraticCurveTo(x + 34, y - 156 * k + w, x + 70, y - 146 * k); g.lineTo(x + 70, y - 104 * k); g.quadraticCurveTo(x + 34, y - 114 * k + w, x + 2, y - 104 * k); g.closePath(); }, 3.4); }
function drawSite(s, t) {
  const y = sy(s.z), r = SITE_R; ctx.save(); ctx.globalAlpha = .2; ctx.fillStyle = ownC(s); ctx.beginPath(); ctx.ellipse(s.x, y, r, r * .62, 0, 0, 7); ctx.fill(); ctx.globalAlpha = .9; ctx.lineWidth = 7; ctx.strokeStyle = 'rgba(40,24,40,.4)'; ctx.stroke();
  ctx.strokeStyle = s.fight && Math.floor(t * 8) % 2 ? '#ffe27a' : '#fff'; ctx.lineWidth = 3; ctx.setLineDash([20, 12]); ctx.stroke(); ctx.setLineDash([]); if (s.p) { ctx.strokeStyle = TEAM[s.p > 0 ? 0 : 1].c; ctx.lineWidth = 9; ctx.beginPath(); ctx.ellipse(s.x, y, r, r * .62, 0, -1.57, -1.57 + 6.283 * Math.abs(s.p)); ctx.stroke(); } ctx.restore();
}
function drawFlag(s, t) { flag(s.x - 138, sy(8), s, t); text(s.n, s.x - 104, sy(8) - 168, 21, '#fff', 'center', INK); }
function drawBridge(t) { // 河面與橋面（在人物下面）
  const b = S.br, f = b.hp / tune.bridge_hp, y0 = sy(BZ0 - 8), y1 = sy(BZ1 + 10), n = 20, w = (RX1 - RX0) / n, k = b.rep[0] + b.rep[1], jig = b.shake > 0 || (!b.down && f < .33) ? Math.sin(t * 50) * 2.4 : 0;
  ctx.save(); ctx.beginPath(); ctx.rect(RX0, 372, RX1 - RX0, 348); ctx.clip(); ctx.strokeStyle = 'rgba(225,246,255,.5)'; ctx.lineWidth = 4; ctx.lineCap = 'round'; for (let i = 0; i < 30; i++) { const x = RX0 + (i * 97 + t * (26 + i % 4 * 9)) % 480 - 30, y = 384 + (i * 53) % 330; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 14, y - 6, x + 30, y); ctx.stroke(); }
  if (b.down) for (let i = 0; i < 7; i++) { ctx.save(); ctx.translate(RX0 + 50 + i * 54, 470 + (i * 67) % 170 + Math.sin(t * 2 + i) * 5); ctx.rotate(i + Math.sin(t + i) * .1); shp(ctx, '#8a5a38', g => g.rect(-26, -7, 52, 14), 3); ctx.restore(); } ctx.restore();
  ctx.save(); ctx.translate(0, jig); for (const x of [RX0 + 90, RMID, RX1 - 90]) { if (b.down && k < .55) continue; ctx.fillStyle = 'rgba(20,30,60,.35)'; ctx.fillRect(x - 22, y1, 60, 50); shp(ctx, '#8f8a92', g => g.rect(x - 16, y1 - 6, 32, 60), 3.4); }
  for (let i = 0; i < n; i++) { const e = Math.min(i, n - 1 - i), x = RX0 + i * w; if (b.down && e >= Math.max(1.5, k * 10)) continue; const bad = !b.down && (i * 7 % 10) / 10 > f + .12, tilt = bad ? (i % 2 ? 7 : -5) : 0; ctx.fillStyle = INK; ctx.fillRect(x - 1, y0 - 2 + tilt, w + 2, y1 - y0 + 26); ctx.fillStyle = b.down ? '#e0b57c' : bad ? '#a9713f' : i % 2 ? '#c98f58' : '#d39b63'; ctx.fillRect(x + 1, y0 + tilt, w - 2, y1 - y0); ctx.fillStyle = '#7a4a2c'; ctx.fillRect(x + 1, y1 + 2 + tilt, w - 2, 20); if (bad) { ctx.strokeStyle = '#3a2024'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x + 4, y0 + 20 + i * 5); ctx.lineTo(x + w - 5, y0 + 50 + i * 4); ctx.lineTo(x + 5, y0 + 82 + i * 3); ctx.stroke(); } }
  if (!b.down && b.own >= 0) { ctx.globalAlpha = .28; ctx.fillStyle = TEAM[b.own].c; ctx.fillRect(RX0, y0, RX1 - RX0, 16); ctx.fillRect(RX0, y1 - 16, RX1 - RX0, 16); ctx.globalAlpha = 1; } rail(y0 + 4, t); ctx.restore();
}
function rail(y, t) { const b = S.br, k = b.rep[0] + b.rep[1]; for (let i = 0; i <= 7; i++) { const x = RX0 + i * (RX1 - RX0) / 7, e = Math.min(i, 7 - i); if (b.down && e > k * 3.5) continue; if (i < 7 && !(b.down && Math.min(i + 1, 6 - i) > k * 3.5)) { ctx.fillStyle = INK; ctx.fillRect(x, y - 33, 60, 11); ctx.fillStyle = '#d8483a'; ctx.fillRect(x, y - 30.5, 60, 6); } shp(ctx, '#e25a48', g => g.rect(x - 5, y - 38, 10, 40), 2.6); } }
function drawBridgeTop(t) { // 橋名、耐久或搶修進度
  const b = S.br, x = RMID, y = sy(0) - 96, w = 210; flag(RX0 - 14, sy(BZ0) + 2, b, t, .8); flag(RX1 + 14, sy(BZ0) + 2, b, t, .8);
  text(b.down ? '搶修大橋' : b.n, x, y - 22, 23, b.down ? '#ffe27a' : '#fff', 'center', INK); if (!b.down && b.hp >= tune.bridge_hp) return; box(x - w / 2 - 4, y - 8, w + 8, 20, 7, INK);
  if (!b.down) { const f = clamp(b.hp / tune.bridge_hp, 0, 1); ctx.fillStyle = f < .33 ? '#ff5a4a' : f < .66 ? '#ffb13c' : '#8be08a'; ctx.fillRect(x - w / 2, y - 4, w * f, 12); return; }
  const [p, q] = b.rep; ctx.fillStyle = TEAM[0].c; ctx.fillRect(x - w / 2, y - 4, w * Math.min(1, p), 12); ctx.fillStyle = TEAM[1].c; const v = w * Math.min(1, q); ctx.fillRect(x + w / 2 - v, y - 4, v, 12);
}
function drawBadges(t) { // 計時器下方：三個據點現在是誰的
  [S.sites[0], S.br, S.sites[1]].forEach((s, i) => { const x = W / 2 + (i - 1) * 108, y = 126; box(x - 50, y - 15, 100, 30, 9, s.own < 0 ? 'rgba(26,18,42,.82)' : TEAM[s.own].d, s.fight || s.down ? (Math.floor(t * 6) % 2 ? '#ffe27a' : '#ff5a4a') : s.own < 0 ? '#8b7f9c' : TEAM[s.own].l, 2.6); text(s.down ? '搶修中' : ['公園', '大橋', '廟口'][i], x, y + 1, 18, '#fff'); });
}
