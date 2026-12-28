// 列車旅程：行駛、過山洞、靠站、月台、裝備與便當、命數；以及窗外風景
'use strict';
const STOPS = [ // 由南到北
  { id: 'temple', city: '台南', n: '廟口站', big: 1, perk: '每隔一陣子擲筊求保佑' }, { id: 'park', city: '嘉義', n: '公園站', big: 0, perk: '會吸引中間選民上車' },
  { id: 'market', city: '台中', n: '夜市站', big: 1, perk: '定期吃宵夜，全隊回血' }, { id: 'street', city: '新竹', n: '老街站', big: 0, perk: '定期喝珍奶，全隊加速' },
];
const STOP_AT = [22, 60, 104, 142], TUNNEL_AT = [44, 90, 126], OPP_AT = [79, 163], BRAKE = 3, SPEED = 1100, EDGE = 5; // 以 180 秒一局為準的時刻表
const EQUIP = { mega: ['擴音器', '攻擊距離 +25%', '#ffd35c'], helmet: ['安全帽', '受傷 -30%', '#f6c22b'], shoes: ['球鞋', '跑更快', '#8fe0ff'], lamp: ['頭燈', '山洞看得遠', '#fff3a8'], bento: ['鐵路便當', '回血', '#ffb38a'] };
function resetTrip() {
  const k = tune.match_time / 180, north = PROFILE.d.trips % 2 === 0; PROFILE.d.trips = (PROFILE.d.trips || 0) + 1; const l = north ? STOPS : [...STOPS].reverse(); S.items = []; S.lives = [0, 0, 0].map(() => tune.lives);
  S.tr = { north, kind: north ? 'tc' : 'fs', w: 0, el: 0, roll: 0, sight: null, from: north ? '高雄' : '台北', to: north ? '台北' : '高雄', v: 1, dist: 0, dark: 0, open: false, i: 0, left: 0, p0: 0, p1: 0, seen: {}, st: l.map((s, i) => ({ ...s, at: STOP_AT[i] * k, dur: s.big ? tune.stop_big : tune.stop_small })), tu: TUNNEL_AT.map(t => t * k), op: OPP_AT.map(t => t * k), opp: null }; S.tr.sights = sightList(); S.tr.br = BRIDGE_AT.map(t => distAt(t * k)); buildViews(); buildCars();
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
    if (d <= 0 && e < 0) { v = 0; T.left = -e; once('open' + i, () => { arrive(s); sfx.whistle(1); }); if (T.left < EDGE) { once('bell' + i, () => { sfx.whistle(3); if (hero(0).z < 0) say('要開車了，快上車！', '#ff8a5c', 1.6); }); if (Math.ceil(T.left) !== Math.ceil(T.left + dt) && T.left < 3) sfx.whistle(0); } }
    if (e >= 0) { v = Math.min(1, e / BRAKE); once('go' + i, depart); }
  }
  oppStep(dt); T.v = v; T.dist += v * SPEED * dt; T.w += ((T.open || T.opp && T.opp.t > 1 && !T.opp.gone ? 1 : 0) - T.w) * Math.min(1, dt * 9); if (Math.abs(T.w - Math.round(T.w)) < .01) T.w = Math.round(T.w);
  { const near = Math.min(...T.st.map(q => Math.abs(remain(q)))); groundStep(dt, VIEWS[legNow()].amp, clamp((near - 1800) / 3000, 0, 1)); }
  let dark = 0; T.tu.forEach((q, j) => { const d = q - S.t; if (d < 3.5 && d > 0) once('tw' + j, () => { say('前方隧道！', '#b9a7ff', 1.6, '一片漆黑，只看得到身邊'); sfx.horn(); }); if (d <= 0 && -d < tune.tunnel_time) dark = Math.min(1, -d * 2.5, (tune.tunnel_time + d) * 2.5); }); T.dark = Math.max(0, dark);
  for (const q of S.items) { q.t += dt; q.vy -= 900 * dt; q.y += q.vy * dt; if (q.y < 0) { q.y = 0; q.vy = 0; } if (q.vx) { q.x = clamp(q.x + q.vx * dt, 60, WORLD - 60); q.vx *= .94; }
    if (q.t < .5) continue; for (const a of S.heroes) if (active(a) && a.y < 40 && !q.got && Math.abs(a.x - q.x) < 36 && Math.abs(a.z - q.z) < 26) {
      if (q.k === 'bento') { if (a.hp >= a.max) continue; a.hp = Math.min(a.max, a.hp + a.max * tune.bento_heal); } else { if (a.eq) continue; a.eq = q.k; } q.got = 1; pop(a.x, a.z, 165, `${EQUIP[q.k][0]}！${EQUIP[q.k][1]}`, EQUIP[q.k][2], 24); if (a === hero(0)) sfx.item(); } }
  S.items = S.items.filter(q => !q.got);
}
const putItem = (k, x, z, vx = 0) => S.items.push({ k, x, z, y: 60, vy: 120, vx, t: 0 });
function arrive(s) {
  const T = S.tr, w = WORLD / 2 - 14, c = WORLD / 2; Object.assign(T, { open: true, p0: c - w, p1: c + w }); say(`${s.city}${s.n}到了！`, '#8be08a', 1.6, '只有主將能下車'); hint('stop', '每節車廂往上走都能下月台：補血、搶裝備、佔車站，發車前要回到車上', 7);
  const keys = Object.keys(EQUIP).filter(k => k !== 'bento'); for (let i = 0; i < CARS; i++) if (s.big || i % 2 === 0) putItem('bento', i * CAR + 150 + rng() * 500, -84 + rng() * 60); // 每節車廂外都有東西拿
  const n = s.big ? 4 : 2; for (let i = 0; i < n; i++) putItem(keys.splice(Math.floor(rng() * keys.length), 1)[0], T.p0 + (i + .5) * w * 2 / n + (rng() - .5) * 120, -80 + rng() * 50);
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
  S.stats[a.team].miss++; drop(a); dropEq(a, 1); a.pk = a.pkT = 0; a.z = 20; a.y = 0; a.vx = a.vy = a.vz = 0; if (a.st === 'dead' || a.ko) return; set(a, 'dead'); loseLife(a.team); a.wake = tune.taxi_time * (S.lives[a.team] > 0 ? 1 : 1.6); if (a.br) a.br.koBy = -1;
  const me = a === hero(0); say((me ? '你' : a.name) + s, me ? '#ff5a4a' : '#8be08a', 2, me ? '扣一條命，正在搭計程車追上來' : '他少一條命，趁現在快搶票'); me ? sfx.lose() : sfx.win();
}
function depart() {
  const T = S.tr; T.open = false; sfx.whistle(2); sfx.horn(); S.shake = Math.max(S.shake, 6);
  for (const a of S.actors) { if (a.z >= -6) continue; if (a.kind !== 'hero') { a.z = 12; if (free(a)) set(a, 'idle'); continue; } missed(a, '沒趕上車！'); }
  S.items = S.items.filter(q => q.z >= 0);
}
// ---- 命數與裝備 ----
function loseLife(t) { if (S.lives[t] > 0) { S.lives[t]--; if (t === 0 && !S.lives[0]) hint('life', '命用完了！還能繼續打，但倒下會賠掉存票，復活也更慢'); return; } const n = Math.min(S.bank[t], tune.life_fine); S.bank[t] -= n; if (n) pop(hero(t).x, hero(t).z, 190, `存票 -${n}`, '#ff9d8a', 28); }
function dropEq(a, dir) { if (!a.eq) return; const k = a.eq; a.eq = null; if (a.z >= -PLAT) putItem(k, a.x, clamp(a.z, a.z < 0 ? -PLAT + 10 : 10, DEPTH - 10), dir * 240); if (a === hero(0)) pop(a.x, a.z, 180, `${EQUIP[k][0]}掉了！`, '#ffb3a8', 24); }

// ---- 畫面：天空、風景、車站、對向車、車身 ----
const SKY = [['#5fb4ee', '#d9f1fb'], ['#5a5fa8', '#ffb98a'], ['#10133a', '#3b3a72']];
function drawSky(x0, w, cx) {
  const p = 1 - S.left / tune.match_time, k = clamp(p / .55 * 2, 0, 2), i = Math.min(1, Math.floor(k)), f = k - i, q = ctx.createLinearGradient(0, 0, 0, 330); q.addColorStop(0, mix(SKY[i][0], SKY[i + 1][0], f)); q.addColorStop(1, mix(SKY[i][1], SKY[i + 1][1], f)); ctx.fillStyle = q; ctx.fillRect(x0, -60, w, 480);
  const moon = k > 1.35, sx = cx + W * (moon ? .78 : .25 + p * .9), y = moon ? 150 : 130 + k * 110; ctx.fillStyle = moon ? '#fff6d8' : '#ffe9a0'; ctx.beginPath(); ctx.arc(sx, y, moon ? 28 : 38, 0, 7); ctx.fill();
}
function drawTrip(cx, t) { // 已經平移到世界座標
  const T = S.tr, x0 = cx - 60, w = W + 120; if (T.roll) { ctx.translate(cx + W / 2, 500); ctx.rotate(T.roll); ctx.translate(-cx - W / 2, -500); } // 上下坡時整個畫面微微傾斜
  if (T.dark < 1) { drawSky(x0, w, cx); drawLand(x0, w, t); drawBridge(x0, w, cx); drawPoles(x0, w); } if (S.night > 0 && T.dark < 1) { ctx.fillStyle = `rgba(16,14,54,${S.night * .46})`; ctx.fillRect(x0, 90, w, 310); }
  for (const s of T.st) { // 車站：和整列火車一樣長，每節車廂外面都是月台
    const r = remain(s), l = r - STN.M, sw = WORLD + STN.M * 2; if (l > x0 + w || l + sw < x0) continue; const a = Math.max(0, x0 - l), b = Math.min(sw, x0 + w - l), c = STN_ART[s.id]; ctx.drawImage(c, a * STN.R, 0, (b - a) * STN.R, c.height, l + a, STN.y0, b - a, c.height / STN.R);
    if (S.night > 0) { ctx.fillStyle = `rgba(20,16,60,${S.night * .3})`; ctx.fillRect(l + a, 60, b - a, 332); }
  }
  if (T.opp) drawOpp(T.opp, t);
  if (T.dark > 0) { ctx.fillStyle = `rgba(14,11,24,${T.dark})`; ctx.fillRect(x0, -60, w, 480); ctx.globalAlpha = T.dark; ctx.fillStyle = '#ffb95c'; for (let x = x0 - (T.dist * .9) % 420; x < x0 + w; x += 420) ctx.fillRect(x, 290, 46, 9); ctx.globalAlpha = 1; }
  drawWall(x0, w, t); drawDeck(x0, w, t); if (T.open) drawExits(x0, w, t);
}
function drawExits(x0, w, t) { // 每節車廂前後門的下車箭頭
  for (let i = 0; i < CARS; i++) for (const d of [68, CAR - 68]) { const x = i * CAR + d; if (x < x0 || x > x0 + w) continue; const y = 404 - (t * 34 + i * 9) % 22; ctx.globalAlpha = .85; shp(ctx, T_EDGE(), g => { g.moveTo(x, y - 16); g.lineTo(x + 20, y + 2); g.lineTo(x + 8, y + 2); g.lineTo(x + 8, y + 14); g.lineTo(x - 8, y + 14); g.lineTo(x - 8, y + 2); g.lineTo(x - 20, y + 2); g.closePath(); }, 3); ctx.globalAlpha = 1; }
}
const T_EDGE = () => S.tr.left <= EDGE ? '#ff7a5c' : '#ffe27a';
function drawOpp(o, t) { // 對向列車：另一種車型，側板也打開，乘客在窗邊揮手
  const K = KIND[S.tr.kind === 'tc' ? 'fs' : 'tc'];
  const l = o.x - OPP_W, r = o.x + OPP_W, y0 = sy(-PLAT), jig = Math.sin(t * 44) * 1.2; ctx.save(); ctx.translate(0, jig); ctx.fillStyle = '#2a2530'; ctx.fillRect(l, y0 + 60, r - l, 40);
  for (let i = 0; i < 5; i++) { const w = (r - l) / 5, x = l + i * w; if (x > S.cam + W + 80 || x + w < S.cam - 80) continue; shp(ctx, K.roof, g => g.roundRect(x + 5, y0 - 124, w - 10, 16, [9, 9, 0, 0]), 4); ctx.fillStyle = K.body; ctx.fillRect(x + 5, y0 - 110, w - 10, 110); belts(ctx, K, y0 - 32, x + 5, w - 10, .9); for (const q of [x + 10, x + w - 44]) shp(ctx, K.door, g => g.rect(q, y0 - 100, 34, 100), 3); for (let k = 0; k < 6; k++) shp(ctx, '#ffe9b0', g => g.roundRect(x + 52 + k * (w - 104) / 6, y0 - 92, (w - 104) / 6 - 8, 50, 6), 3); for (let k = 0; k < 6; k++) { const px = x + 76 + k * (w - 104) / 6, b = Math.sin(t * 9 + i * 7 + k * 2) * 5; ctx.fillStyle = ['#3a2c28', '#6b4a35', '#8b8f97'][(i + k) % 3]; ctx.beginPath(); ctx.arc(px, y0 - 62 + b * .3, 12, 0, 7); ctx.fill(); ctx.fillStyle = '#f2c9a2'; ctx.beginPath(); ctx.arc(px, y0 - 58 + b * .3, 10, 0, 7); ctx.fill(); ctx.strokeStyle = '#f2c9a2'; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(px + 8, y0 - 48); ctx.lineTo(px + 15 + b, y0 - 72); ctx.stroke(); } ctx.fillStyle = '#b98a5c'; ctx.fillRect(x + 5, y0, w - 10, PLAT - GAP + 12); ctx.fillStyle = '#d8b184'; for (let k = 0; k < 4; k++) ctx.fillRect(x + 5, y0 + 6 + k * 21, w - 10, 13); ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.strokeRect(x + 5, y0 - 110, w - 10, PLAT + 92); } text(`${K.n}　往${S.tr.from}`, clamp(S.cam + W / 2, l + 200, r - 200), y0 - 116, 17, '#ffb347', 'center', INK); ctx.restore();
  if (oppOn() && hero(0).z >= -4 && hero(0).z < 70 && free(hero(0))) { const h = hero(0), y = 360 + Math.sin(t * 9) * 5; shp(ctx, '#8fe0ff', g => { g.moveTo(h.x, y - 26); g.lineTo(h.x + 20, y); g.lineTo(h.x - 20, y); g.closePath(); }, 3); }
}
function eqIcon(k, x, y, s = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  if (k === 'mega') shp(ctx, '#ffd35c', g => { g.moveTo(-14, -5); g.lineTo(-2, -6); g.lineTo(14, -14); g.lineTo(14, 14); g.lineTo(-2, 6); g.lineTo(-14, 5); g.closePath(); }, 3);
  else if (k === 'helmet') { shp(ctx, '#f6c22b', g => { g.moveTo(-15, 6); g.quadraticCurveTo(-14, -14, 0, -14); g.quadraticCurveTo(14, -14, 15, 6); g.closePath(); }, 3); shp(ctx, '#f6c22b', g => g.rect(-18, 5, 36, 5), 2.6); }
  else if (k === 'shoes') shp(ctx, '#5cc3f5', g => { g.moveTo(-12, -11); g.lineTo(-1, -11); g.lineTo(3, -2); g.quadraticCurveTo(16, 0, 15, 9); g.lineTo(-13, 9); g.closePath(); }, 3);
  else if (k === 'lamp') { shp(ctx, '#6d6873', g => g.rect(-16, -4, 32, 9), 3); shp(ctx, '#fff3a8', g => g.arc(0, 0, 10, 0, 7), 3); }
  else { shp(ctx, '#c98a4b', g => g.rect(-16, -10, 32, 21), 3); ctx.fillStyle = '#fff'; ctx.fillRect(-13, -7, 15, 15); ctx.fillStyle = '#e23a35'; ctx.beginPath(); ctx.arc(-6, 0, 3, 0, 7); ctx.fill(); ctx.fillStyle = '#6fb44f'; ctx.fillRect(4, -7, 9, 7); ctx.fillStyle = '#ffcf4a'; ctx.fillRect(4, 1, 9, 7); } ctx.restore();
}
function drawItem(q, t) { const near = Math.abs(q.x - hero(0).x) < 260, y = sy(q.z) - q.y; ctx.fillStyle = 'rgba(45,20,45,.34)'; ctx.beginPath(); ctx.ellipse(q.x, sy(q.z) + 1, 19, 6, 0, 0, 7); ctx.fill(); eqIcon(q.k, q.x, y - 20 + Math.sin(t * 4 + q.x) * 3, 1.15); if (near) text(EQUIP[q.k][0], q.x, y - 47, 16, EQUIP[q.k][2], 'center', INK); }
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
  if (T.open) { // 發車倒數：車站的字幕機
    const l = Math.max(0, Math.ceil(T.left)), hot = l <= EDGE, me = H.z < -4, c = hot ? '#ff5a4a' : '#ffb347', z = hot ? 1 + .1 * Math.max(0, 1 - (l - T.left) * 4) : 1, s = T.st[T.i]; ctx.save(); ctx.translate(W / 2, 176); ctx.scale(z, z); box(-142, -29, 284, 58, 9, '#120e18', hot && Math.floor(t * 6) % 2 ? '#ff5a4a' : '#8b7f9c', 3.4); text(`${s.city}${s.n}`, -128, -11, 17, '#e6dcf2', 'left'); text(hot ? '要開車了！' : '發車倒數', -128, 13, 23, c, 'left'); text(String(l).padStart(2, '0'), 70, 2, 50, c); text('秒', 118, 11, 20, c); ctx.fillStyle = '#3a3346'; ctx.fillRect(-130, 25, 260, 4); ctx.fillStyle = c; ctx.fillRect(-130, 25, 260 * clamp(T.left / s.dur, 0, 1), 4); ctx.restore();
    if (me && hot) text(`快上車！${l}`, W / 2, 570, 54, Math.floor(t * 8) % 2 ? '#ff5a4a' : '#ffe27a', 'center', INK);
  }
}
