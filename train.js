// 列車旅程：行駛、過山洞、靠站、月台、裝備與便當、命數；以及窗外風景
'use strict';
const STOPS = [ // 由南到北；x 是車站背後的街景位置
  { id: 'temple', city: '台南', n: '廟口站', x: 2950, big: 1, perk: '每隔一陣子擲筊求保佑' }, { id: 'park', city: '嘉義', n: '公園站', x: 1050, big: 0, perk: '會吸引中間選民上車' },
  { id: 'market', city: '台中', n: '夜市站', x: 2418, big: 1, perk: '定期吃宵夜，全隊回血' }, { id: 'street', city: '新竹', n: '老街站', x: 3605, big: 0, perk: '定期喝珍奶，全隊加速' },
];
const STOP_AT = [22, 60, 104, 142], TUNNEL_AT = [44, 90, 126], OPP_AT = [79, 163], BRAKE = 3, SPEED = 1100, EDGE = 4; // 以 180 秒一局為準的時刻表
const EQUIP = { mega: ['擴音器', '攻擊距離 +25%', '#ffd35c'], helmet: ['安全帽', '受傷 -30%', '#f6c22b'], shoes: ['球鞋', '跑更快', '#8fe0ff'], lamp: ['頭燈', '山洞看得遠', '#fff3a8'], bento: ['鐵路便當', '回血', '#ffb38a'] };
function resetTrip() {
  const k = tune.match_time / 180, north = PROFILE.d.trips % 2 === 0; PROFILE.d.trips = (PROFILE.d.trips || 0) + 1; const l = north ? STOPS : [...STOPS].reverse(); S.items = []; S.lives = [0, 0, 0].map(() => tune.lives);
  S.tr = { north, from: north ? '高雄' : '台北', to: north ? '台北' : '高雄', v: 1, dist: 0, dark: 0, open: false, i: 0, left: 0, p0: 0, p1: 0, seen: {}, st: l.map((s, i) => ({ ...s, at: STOP_AT[i] * k, dur: s.big ? tune.stop_big : tune.stop_small })), tu: TUNNEL_AT.map(t => t * k), op: OPP_AT.map(t => t * k), opp: null };
  S.tr.st.forEach((s, i) => S.sites.push({ id: s.id, n: s.city + s.n, perk: s.perk, x: WORLD / 2 + (s.big ? 260 : 0), z: -50, r: 120, rz: 46, plat: 1, stop: i }));
}
const tripAhead = () => { const T = S.tr, l = [...T.st.map(s => s.at - BRAKE), ...T.tu, ...T.op.map(t => t - 2)].filter(t => t > S.t); return l.length ? Math.min(...l) - S.t : 99; }; // 離下一個靠站或山洞還有幾秒
const zone2 = () => S.tr.open ? [S.tr.p0, S.tr.p1] : S.tr.opp ? [S.tr.opp.x - OPP_W, S.tr.opp.x + OPP_W] : null; // 車外能站的範圍：月台或對向車
const floorMin = a => { const q = zone2(); if (!q) return 0; if (a.z < -4) return -PLAT; return a.kind === 'hero' && a.x > q[0] && a.x < q[1] && (S.tr.open || a.y > 14 && oppOn()) ? -PLAT : 0; };
const OPP_W = 1150, GAP = 30, oppOn = () => { const o = S.tr.opp; return !!o && o.t > 2 && o.t < 2 + tune.opp_time; };
function outside(a) { // 車外的走位限制：月台隨便走；對向車要跳過去、跳回來
  if (S.tr.opp && a.y > 0 && a.vz && a.st !== 'fall') a.vz = sgn(a.vz) * 215; const q = zone2(); if (!q || a.z >= -4) return; a.x = clamp(a.x, q[0] + 16, q[1] - 16); if (S.tr.open || a.y > 0) return; if (a.z > -GAP / 2 && a.st !== 'dead') a.z = 2; else a.z = Math.min(a.z, -GAP);
}
function remain(s) { // 車站背景離停靠位置還有多遠（像素）
  const d = s.at - S.t, e = S.t - s.at - s.dur, c = SPEED * BRAKE / 2; if (d > BRAKE) return c + SPEED * (d - BRAKE); if (d > 0) return SPEED * d * d / (2 * BRAKE); if (e <= 0) return 0; return e < BRAKE ? -SPEED * e * e / (2 * BRAKE) : -c - SPEED * (e - BRAKE);
}
function tripStep(dt) {
  const T = S.tr, s = T.st.find(q => S.t < q.at + q.dur + BRAKE), once = (k, f) => { if (!T.seen[k]) { T.seen[k] = 1; f(); } }, i = s ? T.st.indexOf(s) : -1; let v = 1;
  if (s) {
    const d = s.at - S.t, e = S.t - s.at - s.dur; T.i = i;
    if (d < 7) once('near' + i, () => { say(`下一站：${s.city}${s.n}`, '#ffe27a', 2, `${s.big ? '大' : '小'}站，停 ${s.dur} 秒。月台有便當和裝備`); sfx.item(); });
    if (d < BRAKE && d > 0) { v = d / BRAKE; once('brake' + i, () => { sfx.brake(); S.shake = Math.max(S.shake, 8); for (const a of S.actors) if (free(a) && a.y <= 0) a.x += 14; }); }
    if (d <= 0 && e < 0) { v = 0; T.left = -e; once('open' + i, () => arrive(s)); if (T.left < EDGE) { once('bell' + i, () => { sfx.horn(); if (hero(0).z < 0) say('要開車了，快上車！', '#ff8a5c', 1.6); }); if (Math.ceil(T.left) !== Math.ceil(T.left + dt)) sfx.tick(); } }
    if (e >= 0) { v = Math.min(1, e / BRAKE); once('go' + i, depart); }
  }
  oppStep(dt); T.v = v; T.dist += v * SPEED * dt;
  let dark = 0; T.tu.forEach((q, j) => { const d = q - S.t; if (d < 3.5 && d > 0) once('tw' + j, () => { say('前方隧道！', '#b9a7ff', 1.6, '一片漆黑，只看得到身邊'); sfx.horn(); }); if (d <= 0 && -d < tune.tunnel_time) dark = Math.min(1, -d * 2.5, (tune.tunnel_time + d) * 2.5); }); T.dark = Math.max(0, dark);
  for (const q of S.items) { q.t += dt; q.vy -= 900 * dt; q.y += q.vy * dt; if (q.y < 0) { q.y = 0; q.vy = 0; } if (q.vx) { q.x = clamp(q.x + q.vx * dt, 60, WORLD - 60); q.vx *= .94; }
    if (q.t < .5) continue; for (const a of S.heroes) if (active(a) && a.y < 40 && !q.got && Math.abs(a.x - q.x) < 36 && Math.abs(a.z - q.z) < 26) {
      if (q.k === 'bento') { if (a.hp >= a.max) continue; a.hp = Math.min(a.max, a.hp + a.max * tune.bento_heal); } else { if (a.eq) continue; a.eq = q.k; } q.got = 1; pop(a.x, a.z, 165, `${EQUIP[q.k][0]}！${EQUIP[q.k][1]}`, EQUIP[q.k][2], 24); if (a === hero(0)) sfx.item(); } }
  S.items = S.items.filter(q => !q.got);
}
const putItem = (k, x, z, vx = 0) => S.items.push({ k, x, z, y: 60, vy: 120, vx, t: 0 });
function arrive(s) {
  const T = S.tr, w = s.big ? 780 : 480, c = WORLD / 2; Object.assign(T, { open: true, p0: c - w, p1: c + w }); say(`${s.city}${s.n}到了！`, '#8be08a', 1.6, '只有主將能下車'); hint('stop', '往上走就能下月台：補血、搶裝備、佔車站，發車前要回到車上', 7);
  const keys = Object.keys(EQUIP).filter(k => k !== 'bento'); for (let i = 0; i < (s.big ? 4 : 2); i++) putItem('bento', T.p0 + 90 + (i + rng() * .6) * (w * 2 - 180) / (s.big ? 4 : 2), -84 + rng() * 60);
  const n = s.big ? 3 : 1; for (let i = 0; i < n; i++) putItem(keys.splice(Math.floor(rng() * keys.length), 1)[0], T.p0 + (i + .5) * w * 2 / n + (rng() - .5) * 120, -80 + rng() * 50);
  if (s.big && S.actors.filter(a => a.team === NEU).length < 3) for (const d of [-420, 420]) { spawnPasser(c + d, 1); S.actors[S.actors.length - 1].z = -55; }
}
// ---- 對向來車：跳過去沿路拜票，跳回來才算數，沒回來就扣一條命 ----
function oppStep(dt) {
  const T = S.tr, j = T.op.findIndex((q, i) => S.t >= q - 2 && !T.seen['op' + i]);
  if (j >= 0) { T.seen['op' + j] = 1; T.opp = { t: 0, x: 9e3, warn: 0 }; say('對向來車！', '#8fe0ff', 2, touchUI ? '往上推＋跳，跳過去沿路拜票' : '按住上＋K，跳過去沿路拜票'); sfx.horn(); hint('opp', '在對向車上待越久票越多，但要跳回來才會存進去，沒回來會扣命', 8); }
  const o = T.opp; if (!o) return; o.t += dt; const h = 2, e = o.t - h, l = e - tune.opp_time; const x = WORLD / 2 + 220 + (e < 0 ? 760 * e * e : -44 * e - (l > 0 ? 760 * l * l : 0)); const dx = o.x > 8e3 ? 0 : x - o.x; o.x = x; o.left = -l;
  if (e < 0) return;
  if (l < 0) { for (const a of S.heroes) if (a.z < -4 && a.st !== 'dead') { a.x += dx; if (a.y <= 0 && active(a)) { a.pkT = (a.pkT || 0) + dt; const was = a.pk || 0; a.pk = Math.min(tune.opp_max, was + (tune.opp_first + a.pkT * 1.6) * dt); if (a === hero(0) && Math.floor(a.pk / 10) > Math.floor(was / 10)) sfx.pick(); } } else if (a.pk && a.y <= 0 && a.st !== 'dead') cashIn(a);
    if (o.left < 3 && !o.warn) { o.warn = 1; sfx.horn(); if (hero(0).z < -4) say('對向車要開走了，快跳回來！', '#ff8a5c', 1.6); } return; }
  if (!o.gone) { o.gone = 1; for (const a of S.heroes) if (a.z < -4) { if (a.y > 0 && a.vz > 0) { a.z = 2; continue; } missed(a, '被對向車載走了！'); } } if (l > 2.2) T.opp = null;
}
function cashIn(a) { const n = Math.round(a.pk); a.pk = a.pkT = 0; if (!n) return; S.bank[a.team] += n; pop(a.x, a.z, 175, `存票 +${n}`, '#8fe0ff', 38); burst(a.x, a.z, 90, 30, '#8fe0ff', 420, 'paper'); if (a === hero(0)) { sfx.win(); say(`帶回 ${n} 票！`, '#8fe0ff', 1.3, '直接存起來，誰也搶不走'); } else toast(a.team, `我從對向車帶回 ${n} 票！`, 2); }
function missed(a, s) {
  drop(a); dropEq(a, 1); a.pk = a.pkT = 0; a.z = 20; a.y = 0; a.vx = a.vy = a.vz = 0; if (a.st === 'dead' || a.ko) return; set(a, 'dead'); loseLife(a.team); a.wake = tune.taxi_time * (S.lives[a.team] > 0 ? 1 : 1.6); if (a.br) a.br.koBy = -1;
  const me = a === hero(0); say((me ? '你' : a.name) + s, me ? '#ff5a4a' : '#8be08a', 2, me ? '扣一條命，正在搭計程車追上來' : '他少一條命，趁現在快搶票'); me ? sfx.lose() : sfx.win();
}
function depart() {
  const T = S.tr; T.open = false; sfx.horn(); S.shake = Math.max(S.shake, 6);
  for (const a of S.actors) { if (a.z >= -6) continue; if (a.kind !== 'hero') { a.z = 12; if (free(a)) set(a, 'idle'); continue; } missed(a, '沒趕上車！'); }
  S.items = S.items.filter(q => q.z >= 0);
}
// ---- 命數與裝備 ----
function loseLife(t) { if (S.lives[t] > 0) { S.lives[t]--; if (t === 0 && !S.lives[0]) hint('life', '命用完了！還能繼續打，但倒下會賠掉存票，復活也更慢'); return; } const n = Math.min(S.bank[t], tune.life_fine); S.bank[t] -= n; if (n) pop(hero(t).x, hero(t).z, 190, `存票 -${n}`, '#ff9d8a', 28); }
function dropEq(a, dir) { if (!a.eq) return; const k = a.eq; a.eq = null; if (a.z >= -PLAT) putItem(k, a.x, clamp(a.z, a.z < 0 ? -PLAT + 10 : 10, DEPTH - 10), dir * 240); if (a === hero(0)) pop(a.x, a.z, 180, `${EQUIP[k][0]}掉了！`, '#ffb3a8', 24); }

// ---- 畫面：天空、遠山、近景、月台、車身 ----
const TS = .82, TY = -20; let views = null; // 車站背景縮小一點，讓出月台
function buildViews() { // 三種沿線風景，各畫一次之後重複貼
  const mk = (w, f) => { const c = document.createElement('canvas'); c.width = w; c.height = 420; const g = c.getContext('2d'); let s = w + 3; f(g, () => (s = (s * 16807) % 2147483647) / 2147483647, w); return c; };
  const hill = (g, w, y, h, c, n) => { g.fillStyle = c; g.beginPath(); g.moveTo(0, 420); for (let x = 0; x <= w; x += 16) g.lineTo(x, y - h * (.5 + .3 * Math.sin(x / w * 6.283 * n) + .2 * Math.sin(x / w * 6.283 * (n * 2 + 1)))); g.lineTo(w, 420); g.fill(); };
  const tree = (g, x, y, k, c = '#3f7d4f') => { g.fillStyle = '#5a3c33'; g.fillRect(x - 4 * k, y - 34 * k, 8 * k, 34 * k); g.fillStyle = c; for (const [a, b, r] of [[-16, -44, 20], [14, -42, 21], [0, -62, 23]]) { g.beginPath(); g.arc(x + a * k, y + b * k, r * k, 0, 7); g.fill(); } };
  const palm = (g, x, y) => { g.strokeStyle = '#6b4a35'; g.lineWidth = 8; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 10, y - 60, x + 4, y - 120); g.stroke(); g.strokeStyle = '#3f8a55'; g.lineWidth = 9; g.lineCap = 'round'; for (let i = 0; i < 6; i++) { const a = -2.9 + i * .52; g.beginPath(); g.moveTo(x + 4, y - 120); g.quadraticCurveTo(x + 4 + Math.cos(a) * 40, y - 150 + Math.sin(a) * 14, x + 4 + Math.cos(a) * 66, y - 104 + Math.sin(a) * 16); g.stroke(); } };
  views = [ // [遠景, 近景]
    [mk(1600, (g, r, w) => { hill(g, w, 330, 130, '#7fa6a0', 2); hill(g, w, 345, 80, '#6b9a7e', 3); }), mk(1600, (g, r, w) => { g.fillStyle = '#8cbf5f'; g.fillRect(0, 330, w, 90); for (let i = 0; i < 9; i++) { g.fillStyle = i % 2 ? '#a5d06c' : '#79ad52'; g.fillRect(0, 332 + i * i * 1.1, w, 3 + i); } for (let i = 0; i < 60; i++) { g.fillStyle = '#d9e58a'; g.fillRect(r() * w, 336 + r() * 60, 12, 3); } for (const x of [130, 980]) { g.fillStyle = '#e8ddc8'; g.fillRect(x, 268, 130, 66); g.fillStyle = '#c4553d'; g.beginPath(); g.moveTo(x - 14, 270); g.lineTo(x + 65, 226); g.lineTo(x + 144, 270); g.fill(); g.fillStyle = '#5b4a63'; g.fillRect(x + 20, 288, 28, 26); g.fillRect(x + 78, 288, 28, 46); } for (const x of [40, 420, 700, 1240, 1500]) tree(g, x, 340, .9); palm(g, 560, 344); palm(g, 860, 340); })],
    [mk(1600, (g, r, w) => { g.fillStyle = '#4f9bc4'; g.fillRect(0, 262, w, 160); g.fillStyle = 'rgba(255,255,255,.4)'; for (let i = 0; i < 90; i++) g.fillRect(r() * w, 268 + r() * 90, 20 + r() * 40, 2); hill(g, w, 270, 30, '#7f9fb5', 1); }), mk(1600, (g, r, w) => { g.fillStyle = '#e5cf9b'; g.fillRect(0, 346, w, 74); g.fillStyle = '#9b8f8a'; for (let x = 0; x < w; x += 52) { g.beginPath(); g.moveTo(x, 372); g.lineTo(x + 14, 336); g.lineTo(x + 32, 334); g.lineTo(x + 48, 372); g.fill(); } for (const x of [210, 520, 1010, 1370]) palm(g, x, 352); g.fillStyle = '#e9ecf0'; g.fillRect(760, 150, 9, 200); g.save(); g.translate(764, 150); for (let i = 0; i < 3; i++) { g.rotate(2.094); g.fillRect(-4, 0, 8, 86); } g.restore(); })],
    [mk(1600, (g, r, w) => { for (let l = 0; l < 2; l++) for (let x = 0; x < w;) { const b = Math.min(w - x, 60 + r() * 90), h = (l ? 90 : 150) + r() * 90; g.fillStyle = l ? '#75688c' : '#9a8fae'; g.fillRect(x, 350 - h, b - 3, h + 70); if (l) for (let yy = 360 - h; yy < 330; yy += 20) for (let xx = x + 8; xx < x + b - 16; xx += 18) { g.fillStyle = r() < .45 ? '#ffdf94' : '#51466a'; g.fillRect(xx, yy, 9, 11); } x += b; } }), mk(1600, (g, r, w) => { g.fillStyle = '#8f8a92'; g.fillRect(0, 336, w, 84); g.fillStyle = '#b9b4ba'; g.fillRect(0, 326, w, 12); for (let x = 40; x < w; x += 200) { g.fillStyle = '#6d6873'; g.fillRect(x, 190, 7, 150); g.fillRect(x, 190, 42, 5); g.fillStyle = '#fff0b8'; g.fillRect(x + 28, 195, 20, 7); } for (const x of [120, 560, 930, 1330]) tree(g, x, 338, .8, '#4a7a5a'); g.fillStyle = '#d23c33'; g.fillRect(640, 232, 150, 60); g.fillStyle = '#fff'; g.font = `900 34px ${FONT}`; g.fillText('凍蒜', 681, 274); g.fillStyle = '#6d6873'; g.fillRect(660, 292, 6, 44); g.fillRect(764, 292, 6, 44); })],
  ]; views.deck = mkDeck();
}
function mkDeck() { // 敞篷造勢列車：五節平台車
  const R = 1.5, c = document.createElement('canvas'); c.width = WORLD * R; c.height = 340 * R; const g = c.getContext('2d'); g.scale(R, R); g.translate(0, -380); const cw = WORLD / 5;
  g.fillStyle = '#2c2732'; g.fillRect(0, 392, WORLD, 262);
  for (let i = 0; i < 5; i++) { const x = i * cw, a = x + 7, w = cw - 14, C = i === 2 ? '#c9543f' : ['#4f7fae', '#5b8f7c', '', '#8a6fa8', '#b98544'][i]; const q = g.createLinearGradient(0, 388, 0, 650); q.addColorStop(0, '#a97f5e'); q.addColorStop(1, '#cfa67c'); g.fillStyle = q; g.fillRect(a, 386, w, 264); g.strokeStyle = 'rgba(80,45,40,.3)'; g.lineWidth = 2; for (let y = 402, k = 0; y < 650; k++, y += 14 + k * 3.2) { g.beginPath(); g.moveTo(a, y); g.lineTo(a + w, y); g.stroke(); for (let xx = a + (k % 2 ? 60 : 130); xx < a + w; xx += 150) { g.beginPath(); g.moveTo(xx, y); g.lineTo(xx, y + 14 + k * 3.2); g.stroke(); } }
    g.fillStyle = C; g.fillRect(a, 386, w, 8); g.fillRect(a, 644, w, 34); g.fillStyle = 'rgba(255,255,255,.3)'; g.fillRect(a, 646, w, 5); g.strokeStyle = INK; g.lineWidth = 4; g.strokeRect(a, 386, w, 292); g.fillStyle = '#ffe9a6'; g.font = `900 20px ${FONT}`; g.fillText(['一車 造勢', '二車 便當', '三車 廣播', '四車 拜票', '五車 車頭'][i], a + 24, 664);
    g.fillStyle = '#8f8a92'; g.fillRect(x - 9, 400, 18, 240); g.strokeStyle = 'rgba(40,24,40,.5)'; for (let y = 410; y < 640; y += 18) { g.beginPath(); g.moveTo(x - 9, y); g.lineTo(x + 9, y); g.stroke(); } } return c;
}
const SKY = [['#5fb4ee', '#d9f1fb'], ['#5a5fa8', '#ffb98a'], ['#10133a', '#3b3a72']];
function tile(c, off, x0, y, w) { const n = c.width; for (let x = x0 - ((off % n) + n) % n; x < x0 + w; x += n) if (x > x0 - n) ctx.drawImage(c, x, y); }
function drawTrip(cx, t) { // 已經平移到世界座標
  if (!views) buildViews(); const T = S.tr, p = 1 - S.left / tune.match_time, k = clamp(p / .55 * 2, 0, 2), i = Math.min(1, Math.floor(k)), f = k - i, x0 = cx - 60, w = W + 120, jig = T.v * Math.sin(t * 38) * .8;
  const q = ctx.createLinearGradient(0, 0, 0, 380); q.addColorStop(0, mix(SKY[i][0], SKY[i + 1][0], f)); q.addColorStop(1, mix(SKY[i][1], SKY[i + 1][1], f)); ctx.fillStyle = q; ctx.fillRect(x0, 0, w, 420);
  const moon = k > 1.35, sx = cx + W * (moon ? .78 : .25 + p * .9), sY = moon ? 150 : 130 + k * 110; ctx.fillStyle = moon ? '#fff6d8' : '#ffe9a0'; ctx.beginPath(); ctx.arc(sx, sY, moon ? 28 : 38, 0, 7); ctx.fill();
  const leg = T.st.findIndex(s => S.t < s.at + s.dur / 2), V = views[T.view ?? [0, 1, 0, 2, 2][leg < 0 ? 4 : leg]]; tile(V[0], T.dist * .12, x0, -20, w); tile(V[1], T.dist * .55, x0, -8, w); if (S.night > 0) { ctx.fillStyle = `rgba(16,14,54,${S.night * .5})`; ctx.fillRect(x0, 100, w, 300); }
  for (const s of T.st) { // 車站與月台
    const r = remain(s), l = WORLD / 2 - s.x * TS + r; if (l > cx + W + 60 || l + TOWN * TS < x0) continue; const a = Math.max(0, x0 - l), b = Math.min(TOWN * TS, x0 + w - l); ctx.drawImage(bgMid, a / TS * 1.5, 0, (b - a) / TS * 1.5, 560 * 1.5, l + a, TY, b - a, 560 * TS);
    const hw = s.big ? 780 : 480, c = WORLD / 2 + r; ctx.fillStyle = '#c9c3bd'; ctx.fillRect(c - hw - 20, 288, hw * 2 + 40, 104); ctx.fillStyle = 'rgba(70,50,70,.16)'; for (let x = c - hw - 20; x < c + hw + 20; x += 74) ctx.fillRect(x, 288, 3, 104); ctx.fillStyle = '#ffd23d'; ctx.fillRect(c - hw - 20, 376, hw * 2 + 40, 9); ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.strokeRect(c - hw - 20, 288, hw * 2 + 40, 104);
    for (const d of [-1, 1]) { const x = c + d * (hw - 130); box(x - 104, 196, 208, 58, 6, '#1d5fa8', INK, 4); text(`${s.city} ${s.n}`, x, 226, 29, '#fff'); for (const e of [-80, 80]) { ctx.fillStyle = '#5b5560'; ctx.fillRect(x + e - 4, 254, 8, 40); } } if (S.night > 0) { ctx.fillStyle = `rgba(20,16,60,${S.night * .38})`; ctx.fillRect(l + a, 60, b - a, 332); }
  }
  if (T.opp) drawOpp(T.opp, t);
  if (T.dark > 0) { ctx.fillStyle = `rgba(14,11,24,${T.dark})`; ctx.fillRect(x0, 0, w, 420); ctx.globalAlpha = T.dark; ctx.fillStyle = '#ffb95c'; for (let x = x0 - (T.dist * .9) % 420; x < x0 + w; x += 420) ctx.fillRect(x, 230, 46, 9); ctx.globalAlpha = 1; }
  ctx.fillStyle = '#4c4550'; ctx.fillRect(x0, 676, w, 60); ctx.fillStyle = '#7a6a60'; for (let x = x0 - T.dist % 46; x < x0 + w; x += 46) ctx.fillRect(x, 690, 26, 12); ctx.fillStyle = '#c9ced6'; ctx.fillRect(x0, 696, w, 5); for (let x = 100; x < WORLD; x += 213) if (x > x0 - 40 && x < x0 + w + 40) { shp(ctx, '#38333f', g => g.arc(x, 684, 17, 0, 7), 4); ctx.strokeStyle = '#8f8a92'; ctx.lineWidth = 4; ctx.beginPath(); const a = T.dist / 17; ctx.moveTo(x - Math.cos(a) * 13, 684 - Math.sin(a) * 13); ctx.lineTo(x + Math.cos(a) * 13, 684 + Math.sin(a) * 13); ctx.stroke(); }
  const a = Math.max(0, x0), b = Math.min(WORLD, x0 + w); ctx.drawImage(views.deck, a * 1.5, 0, (b - a) * 1.5, 510, a, 380 + jig, b - a, 340); if (S.night > 0) { ctx.fillStyle = `rgba(24,16,70,${S.night * .3})`; ctx.fillRect(x0, 386, w, 340); }
}
function drawOpp(o, t) { // 對向列車：平板車加揮手的乘客
  const l = o.x - OPP_W, r = o.x + OPP_W, y0 = sy(-PLAT), jig = Math.sin(t * 44) * 1.2; ctx.save(); ctx.translate(0, jig); ctx.fillStyle = '#2a2530'; ctx.fillRect(l, y0 + 60, r - l, 40);
  for (let i = 0; i < 5; i++) { const w = (r - l) / 5, x = l + i * w; if (x > S.cam + W + 80 || x + w < S.cam - 80) continue; ctx.fillStyle = ['#2f7f9e', '#3a8f86', '#2f7f9e', '#3a8f86', '#d2703c'][i]; ctx.fillRect(x + 5, y0 - 62, w - 10, 62); ctx.fillStyle = '#ffe9b0'; for (let k = 0; k < 6; k++) ctx.fillRect(x + 26 + k * (w - 40) / 6, y0 - 50, 48, 34); for (let k = 0; k < 6; k++) { const px = x + 50 + k * (w - 40) / 6, b = Math.sin(t * 9 + i * 7 + k * 2) * 5; ctx.fillStyle = ['#3a2c28', '#6b4a35', '#8b8f97'][(i + k) % 3]; ctx.beginPath(); ctx.arc(px, y0 - 34 + b * .3, 12, 0, 7); ctx.fill(); ctx.fillStyle = '#f2c9a2'; ctx.beginPath(); ctx.arc(px, y0 - 30 + b * .3, 10, 0, 7); ctx.fill(); ctx.strokeStyle = '#f2c9a2'; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(px + 10, y0 - 20); ctx.lineTo(px + 20 + b, y0 - 44); ctx.stroke(); } ctx.fillStyle = '#b98a5c'; ctx.fillRect(x + 5, y0, w - 10, PLAT - GAP + 12); ctx.fillStyle = '#d8b184'; for (let k = 0; k < 4; k++) ctx.fillRect(x + 5, y0 + 6 + k * 21, w - 10, 13); ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.strokeRect(x + 5, y0 - 62, w - 10, PLAT + 44); } ctx.restore();
  if (oppOn() && hero(0).z >= -4 && hero(0).z < 70 && free(hero(0))) { const h = hero(0), y = 360 + Math.sin(t * 9) * 5; shp(ctx, '#8fe0ff', g => { g.moveTo(h.x, y - 26); g.lineTo(h.x + 20, y); g.lineTo(h.x - 20, y); g.closePath(); }, 3); }
}
function drawRail(cx) { // 車邊欄杆；停靠時月台那段會打開
  const T = S.tr, y = 391; for (let x = Math.max(0, Math.floor((cx - 60) / 80) * 80); x < Math.min(WORLD, cx + W + 60); x += 80) { if (T.open && x + 80 > T.p0 && x < T.p1) continue; ctx.fillStyle = INK; ctx.fillRect(x, y - 40, 80, 10); ctx.fillRect(x, y - 22, 80, 7); ctx.fillStyle = '#e25a48'; ctx.fillRect(x, y - 38, 80, 5); ctx.fillStyle = '#f0e6d4'; ctx.fillRect(x, y - 20, 80, 3); shp(ctx, '#e25a48', g => g.rect(x - 4, y - 44, 9, 46), 2.4); }
  for (let x = 0; x <= WORLD; x += 320) { if (x < cx - 340 || x > cx + W + 40) continue; ctx.fillStyle = INK; ctx.fillRect(x - 5, 232, 10, 160); ctx.fillStyle = '#d8c8a8'; ctx.fillRect(x - 2, 234, 4, 156); if (x === WORLD) break; ctx.strokeStyle = '#4a2c38'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(x, 236); ctx.quadraticCurveTo(x + 160, 290, x + 320, 236); ctx.stroke(); for (let i = 1; i < 5; i++) { const u = i / 5, lx = x + u * 320, ly = 236 + 108 * u * (1 - u) + 12 + Math.sin(S.t * 5 + x + i) * 1.5; if (S.night > .2 || T.dark > 0) { ctx.globalAlpha = .28 * Math.max(S.night, T.dark); ctx.fillStyle = '#ff9a3c'; ctx.beginPath(); ctx.arc(lx, ly, 30, 0, 7); ctx.fill(); ctx.globalAlpha = 1; } shp(ctx, '#e93b30', g => g.ellipse(lx, ly, 11, 10, 0, 0, 7), 2.4); ctx.fillStyle = '#ffb04a'; ctx.fillRect(lx - 3, ly - 6, 5, 12); } }
}
function eqIcon(k, x, y, s = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  if (k === 'mega') shp(ctx, '#ffd35c', g => { g.moveTo(-14, -5); g.lineTo(-2, -6); g.lineTo(14, -14); g.lineTo(14, 14); g.lineTo(-2, 6); g.lineTo(-14, 5); g.closePath(); }, 3);
  else if (k === 'helmet') { shp(ctx, '#f6c22b', g => { g.moveTo(-15, 6); g.quadraticCurveTo(-14, -14, 0, -14); g.quadraticCurveTo(14, -14, 15, 6); g.closePath(); }, 3); shp(ctx, '#f6c22b', g => g.rect(-18, 5, 36, 5), 2.6); }
  else if (k === 'shoes') shp(ctx, '#5cc3f5', g => { g.moveTo(-12, -11); g.lineTo(-1, -11); g.lineTo(3, -2); g.quadraticCurveTo(16, 0, 15, 9); g.lineTo(-13, 9); g.closePath(); }, 3);
  else if (k === 'lamp') { shp(ctx, '#6d6873', g => g.rect(-16, -4, 32, 9), 3); shp(ctx, '#fff3a8', g => g.arc(0, 0, 10, 0, 7), 3); }
  else { shp(ctx, '#c98a4b', g => g.rect(-16, -10, 32, 21), 3); ctx.fillStyle = '#fff'; ctx.fillRect(-13, -7, 15, 15); ctx.fillStyle = '#e23a35'; ctx.beginPath(); ctx.arc(-6, 0, 3, 0, 7); ctx.fill(); ctx.fillStyle = '#6fb44f'; ctx.fillRect(4, -7, 9, 7); ctx.fillStyle = '#ffcf4a'; ctx.fillRect(4, 1, 9, 7); } ctx.restore();
}
function drawItem(q, t) { const y = sy(q.z) - q.y; ctx.fillStyle = 'rgba(45,20,45,.34)'; ctx.beginPath(); ctx.ellipse(q.x, sy(q.z) + 1, 19, 6, 0, 0, 7); ctx.fill(); eqIcon(q.k, q.x, y - 20 + Math.sin(t * 4 + q.x) * 3, 1.15); text(EQUIP[q.k][0], q.x, y - 47, 16, EQUIP[q.k][2], 'center', INK); }
let darkC = null;
function drawDark() { // 山洞：只看得到主將周圍，畫在小張畫布上再放大
  const T = S.tr; if (!(T.dark > 0) || S.cut) return; if (!darkC) darkC = document.createElement('canvas'); const s = .25, w = Math.ceil(W * s), h = H * s; if (darkC.width !== w) { darkC.width = w; darkC.height = h; } const g = darkC.getContext('2d'); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, w, h); g.fillStyle = `rgba(5,3,14,${.95 * T.dark})`; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'destination-out';
  const z = S.zoom; for (const a of S.heroes) { if (a.st === 'dead') continue; const me = a.team === 0 || allied(0, a.team), r = (a.eq === 'lamp' ? 420 : me ? 215 : 0) * z * s; if (!r) continue; const x = (a.x - viewL()) * z * s, y = (540 - S.lift + Math.min(S.pan, (S.zoom - 1) * (540 - S.lift)) + (sy(a.z) - 60 - a.y - 540 + S.lift) * z) * s, q = g.createRadialGradient(x, y, r * .3, x, y, r); q.addColorStop(0, 'rgba(0,0,0,1)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); }
  ctx.drawImage(darkC, 0, 0, W, H);
}
function drawLives(t, x, big) { const n = tune.lives, s = big ? 17 : 11; for (let i = 0; i < n; i++) { const hx = x + s * .6 + i * s * 1.15, y = big ? 78 : 94, q = s * .42; shp(ctx, i < S.lives[t] ? '#ff4d5e' : '#4a4358', g => { g.moveTo(hx, y + q); g.bezierCurveTo(hx - q * 2.2, y - q * .4, hx - q, y - q * 1.7, hx, y - q * .5); g.bezierCurveTo(hx + q, y - q * 1.7, hx + q * 2.2, y - q * .4, hx, y + q); }, 2); } const e = hero(t).eq; if (e) eqIcon(e, x + (big ? 28 : 54), big ? 98 : 92, big ? .62 : .5); }
function drawRoute(t) { // 路線圖：車開到哪、下一站多久、每站是誰的
  const T = S.tr, x0 = W / 2 - 165, w = 330, y = 126, at = s => x0 + w * clamp(s / tune.match_time, 0, 1); box(x0 - 48, y - 17, w + 96, 34, 10, 'rgba(26,18,42,.86)', '#8b7f9c', 2.4); text(T.from, x0 - 25, y + 1, 16, '#d8cfe6'); text(T.to, x0 + w + 25, y + 1, 16, '#d8cfe6'); ctx.fillStyle = '#8b7f9c'; ctx.fillRect(x0, y - 2, w, 4); ctx.fillStyle = '#17121f'; for (const q of T.tu) ctx.fillRect(at(q), y - 6, w * tune.tunnel_time / tune.match_time, 12);
  T.st.forEach((s, i) => { const c = S.sites.find(q => q.stop === i); ctx.fillStyle = ownC(c); ctx.strokeStyle = T.open && T.i === i && Math.floor(t * 6) % 2 ? '#ffe27a' : INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(at(s.at + s.dur / 2), y, s.big ? 10 : 7, 0, 7); ctx.fill(); ctx.stroke(); }); const x = at(S.t); shp(ctx, '#ffe27a', g => { g.moveTo(x - 11, y - 9); g.lineTo(x + 5, y - 9); g.lineTo(x + 12, y); g.lineTo(x + 5, y + 9); g.lineTo(x - 11, y + 9); g.closePath(); }, 2.6);
  const H = hero(0); if (T.opp && H.z < -4 && H.st !== 'dead') { const hot = T.opp.left < 3; text(hot ? `快跳回來！${Math.ceil(Math.max(0, T.opp.left))}` : `沿路拜票 +${Math.floor(H.pk || 0)}`, W / 2, 566, hot ? 50 : 38, hot && Math.floor(t * 8) % 2 ? '#ff5a4a' : '#8fe0ff', 'center', INK); if (hot) text(`+${Math.floor(H.pk || 0)} 票還沒存`, W / 2, 602, 24, '#fff', 'center', INK); }
  if (T.open) { const l = Math.ceil(T.left), hot = l <= EDGE, me = hero(0).z < -4; if (!S.banner || hot) { if (!(me && hot)) box(W / 2 - 118, 146, 236, 28, 8, 'rgba(26,18,42,.8)'); text(me && hot ? `快上車！${l}` : `停靠中，${l} 秒後開車`, W / 2, me && hot ? 570 : 160, me && hot ? 54 : 22, hot && Math.floor(t * 8) % 2 ? '#ff5a4a' : '#ffe27a', 'center', INK); } }
}
