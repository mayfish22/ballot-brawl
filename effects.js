// 鏡頭、打擊特效、大絕特寫、場上事件
'use strict';
// ---- 鏡頭 ----
const EXTRA = 230; // 鏡頭可以超出列車兩端多少，看得到車頭
const viewL = () => clamp(S.fx - W / S.zoom / 2, -EXTRA, WORLD + EXTRA - W / S.zoom); // 畫面左緣的世界座標
function camStep(dt) {
  const h = hero(0), e = nearFoe(), near = e.st !== 'dead' && Math.abs(e.x - h.x) < 520, base = tune.cam_zoom * (h.st === 'run' ? .95 : 1) + (S.slow > 0 ? .14 : 0) + (S.cut ? .3 : 0) + S.punch;
  S.punch *= Math.exp(-dt * 7); S.zoom += (Math.min(base, 1.95) - S.zoom) * (1 - Math.exp(-dt * (S.slow > 0 || S.cut ? 14 : 9)));
  const f = S.cut ? S.cut.a.x : h.x + h.face * 60 + (near ? (e.x - h.x) * .18 : 0) + (touchUI ? 80 : 0);
  S.fx += (f - S.fx) * (1 - Math.exp(-dt * (S.cut ? 16 : 5))); S.cam = clamp(S.fx - W / 2, -EXTRA, WORLD + EXTRA - W);
  S.lift += (Math.min(420, Math.max(0, h.y - 50) * 4) - S.lift) * (1 - Math.exp(-dt * 9));
  S.pan += ((h.z < -4 ? 84 : S.tr.open && h.z < 60 || oppOn() ? 46 : 0) - S.pan) * (1 - Math.exp(-dt * 6)); // 下月台、上對向車時鏡頭往上看
  S.flash = Math.max(0, S.flash - dt * 3); S.lines = Math.max(0, S.lines - dt); if (S.hype && (S.hype.t += dt) > 1.3) S.hype = null; S.comboP = Math.max(0, (S.comboP || 0) - dt * 6); S.heatT -= dt;
  for (const k of ['arcs', 'ghosts', 'glass', 'cracks']) { for (const q of S[k]) q.t += dt; } S.arcs = S.arcs.filter(q => q.t < q.d); S.ghosts = S.ghosts.filter(q => q.t < .24); S.glass = S.glass.filter(q => q.t < .7); S.cracks = S.cracks.filter(q => q.t < 1.5).slice(-5);
}
function camApply() { // 以畫面內某一點為中心放大，場景永遠蓋滿畫面
  const z = Math.max(1.001, S.zoom), k = 1 - 1 / z, px = clamp((viewL() - S.cam) / k, 0, W), py = 540 - S.lift, sh = S.shake;
  ctx.translate(px, py + Math.min(S.pan, (z - 1) * py)); ctx.scale(z, z); ctx.translate(-px, -py); if (sh) ctx.translate(px < 60 || px > W - 60 ? 0 : (fx() - .5) * sh, (fx() - .5) * sh * .7);
}

// ---- 打擊特效 ----
function drawCrack(q) {
  ctx.save(); ctx.translate(q.x, sy(q.z)); ctx.scale(1, .42); ctx.globalAlpha = Math.min(.8, (1.5 - q.t) * 1.2); const g = Math.min(1, q.t * 14); ctx.fillStyle = 'rgba(50,26,30,.35)'; ctx.beginPath(); ctx.arc(0, 0, q.r * .5 * g, 0, 7); ctx.fill(); ctx.strokeStyle = '#3a2024'; ctx.lineCap = 'round';
  for (let i = 0; i < 9; i++) { const a = q.a + i * .698, r = q.r * g * (.7 + (i * 7 % 5) * .1); ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a + .16) * r * .5, Math.sin(a + .16) * r * .5); ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); ctx.stroke(); } ctx.restore();
}
function drawArc(q) { // 刀光：月牙形
  const k = q.t / q.d, r = q.r * (.8 + k * .35), rot = { h: 0, k: -.35, u: -1.15, d: .95 }[q.k]; ctx.save(); ctx.translate(q.x, sy(q.z) - q.y); ctx.scale(q.f, q.k === 'h' ? .62 : 1); ctx.rotate(rot); ctx.globalAlpha = 1 - k * k;
  const a0 = -1.55 + k * 1.1, a1 = .7 + k * .7; for (const [c, o, m] of [[q.c, 1, .42], ['#fff', .93, .2]]) { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(0, 0, r * o, a0, a1); ctx.arc(-r * m, 0, r * (o - m * .12), a1 * .82, a0 * .82, true); ctx.closePath(); ctx.fill(); } ctx.restore();
}
function drawGhost(q) { const a = q.a; ctx.save(); ctx.globalAlpha = .34 * (1 - q.t / .24); ctx.translate(q.x, sy(q.z) - q.y); ctx.scale(q.f, 1); drawPuppet(ctx, LOOKS[a.type], q.pose, { team: a.team, t: 0, mood: 'angry', big: a.big }); ctx.restore(); }
function drawGlass(q) { // 撞上畫面邊緣的裂痕
  const x = q.x + q.s * 16, y = sy(q.z) - q.y; ctx.save(); ctx.translate(x, y); ctx.globalAlpha = 1 - q.t / .7; for (const [c, w] of [[INK, 7], ['#fff', 3.4]]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); for (let i = 0; i < 9; i++) { const a = i * .7 + .3, r = 54 + (i * 5 % 4) * 20; ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a + .14) * r * .55, Math.sin(a + .14) * r * .55); ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.stroke(); } ctx.restore();
}
function drawTell(a, t) { // 對手重招預告：地上紅圈或紅色箭頭
  if (enemy(0, a.team) && a.st === 'wind') {
    const k = clamp(a.stT / (tune.tell_time * (a.next === 'pound' ? 1.2 : 1)), 0, 1), y = sy(a.z); ctx.save(); ctx.globalAlpha = .4 + .25 * Math.sin(t * 26); ctx.fillStyle = '#ff3b2e'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 3;
    if (a.next === 'pound') { ctx.beginPath(); ctx.ellipse(a.x, y, 135 * k, 84 * k, 0, 0, 7); ctx.fill(); ctx.beginPath(); ctx.ellipse(a.x, y, 135, 84, 0, 0, 7); ctx.stroke(); }
    else { ctx.translate(a.x, y); ctx.scale(a.face, 1); ctx.beginPath(); ctx.moveTo(20, -20); ctx.lineTo(20 + 240 * k, -20); ctx.lineTo(20 + 240 * k, -36); ctx.lineTo(64 + 240 * k, 0); ctx.lineTo(20 + 240 * k, 36); ctx.lineTo(20 + 240 * k, 20); ctx.lineTo(20, 20); ctx.closePath(); ctx.fill(); ctx.stroke(); } ctx.restore();
  }
}
function speedLines(k, c = '#fff') { ctx.save(); ctx.globalAlpha = k; ctx.fillStyle = c; const cx = W / 2, cy = 400; for (let i = 0; i < 44; i++) { const a = i / 44 * 6.283 + fx() * .1, r = 380 + fx() * 190, w = .012 + fx() * .02; ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * r * 1.25, cy + Math.sin(a) * r * .72); ctx.lineTo(cx + Math.cos(a - w) * 1300, cy + Math.sin(a - w) * 1300); ctx.lineTo(cx + Math.cos(a + w) * 1300, cy + Math.sin(a + w) * 1300); ctx.fill(); } ctx.restore(); }
function drawOverlay(t) { // 在世界之上、介面之下
  if (S.lines > 0) speedLines(Math.min(.75, S.lines * 2)); if (S.flash > 0) { ctx.fillStyle = `rgba(255,250,230,${S.flash * .8})`; ctx.fillRect(0, 0, W, H); }
  if (hero(0).st !== 'dead' && hero(0).hp < hero(0).max * .3) { const q = ctx.createRadialGradient(W / 2, H / 2, 330, W / 2, H / 2, W * .62); q.addColorStop(0, 'rgba(200,20,30,0)'); q.addColorStop(1, `rgba(200,20,30,${.34 + .14 * Math.sin(t * 7)})`); ctx.fillStyle = q; ctx.fillRect(0, 0, W, H); }
}
// 大絕特寫：畫面變暗，色帶、人物、大字切進來
const cutPose = { st: 'ult', stT: 1, gait: 0, phase: 0 };
function drawCut() {
  const C = S.cut; if (!C) return; const k = C.t / C.d, a = C.a, T = TEAM[a.team], d = a.team ? -1 : 1, inn = 1 - (1 - Math.min(1, k * 5)) ** 3, out = Math.max(0, k - .84) / .16;
  ctx.save(); ctx.fillStyle = `rgba(10,5,22,${.74 * Math.min(inn, 1 - out)})`; ctx.fillRect(0, 0, W, H); ctx.translate(-d * (1 - inn) * W + d * out * W, 0);
  const h = 300, y = 220; ctx.beginPath(); ctx.moveTo(-60, y + 46); ctx.lineTo(W + 60, y - 46); ctx.lineTo(W + 60, y + h - 46); ctx.lineTo(-60, y + h + 46); ctx.closePath(); const q = ctx.createLinearGradient(0, 0, W, 0); q.addColorStop(a.team ? 1 : 0, T.d); q.addColorStop(a.team ? 0 : 1, T.l); ctx.fillStyle = q; ctx.fill(); ctx.strokeStyle = '#ffe27a'; ctx.lineWidth = 9; ctx.stroke();
  ctx.save(); ctx.clip(); ctx.fillStyle = 'rgba(255,255,255,.3)'; for (let i = 0; i < 26; i++) { const x = ((i * 197 - C.t * d * -1900 * (1 + i % 3 * .4)) % (W + 500) + W + 500) % (W + 500) - 250; ctx.fillRect(x, 190 + (i * 53 % 370), 190 + i % 4 * 60, 3 + i % 3 * 3); } ctx.restore();
  ctx.save(); ctx.beginPath(); ctx.moveTo(-60, -80); ctx.lineTo(W + 60, -80); ctx.lineTo(W + 60, y + h - 50); ctx.lineTo(-60, y + h + 42); ctx.closePath(); ctx.clip(); ctx.translate(d > 0 ? W * .23 : W * .77, 742 - k * 14); ctx.scale(5.6 * d, 5.6); ctx.fillStyle = 'rgba(0,0,0,.25)'; drawPuppet(ctx, LOOKS[a.type], poseFor(cutPose, 0), { team: a.team, t: C.t * 8, mood: 'angry' }); ctx.restore();
  const tx = d > 0 ? W * .67 : W * .33, z = Math.min(128, 640 / C.u.length) * (1 + Math.max(0, .5 - k * 4)); ctx.save(); ctx.translate(tx, 372); ctx.rotate(-.07); text(C.w, 0, -104, 38, '#fff', 'center', INK); text(C.u, 0, 8, z, '#ffe27a', 'center', INK); ctx.restore(); ctx.restore();
}
function drawHype() {
  if (S.comboT > 0 && S.comboN > 1) { const cy = touchUI ? 236 : 196, p = 1 + (S.comboP || 0) * .35, hot = S.comboN >= 20 ? '#ff5a3c' : S.comboN >= 12 ? '#ff9a3c' : '#ffd23d'; ctx.save(); ctx.translate(78, cy); ctx.rotate(-.08); ctx.scale(p, p); text(S.comboN, 0, 0, 78, hot, 'center', INK); ctx.restore(); text('連擊', 148 + (S.comboN > 9 ? 14 : 0), cy + 16, 30, '#fff', 'center', INK); box(28, cy + 48, 170, 9, 4, INK); ctx.fillStyle = hot; ctx.fillRect(30, cy + 50, 166 * clamp(S.comboT / 1.8, 0, 1), 5); }
  if (S.heatT > 0 && S.heat >= 6 && !(S.comboT > 0)) text('趁熱握手更快！', 112, touchUI ? 232 : 184, 24, '#ffb35c', 'center', INK);
  if (S.hype && !S.banner) { const k = S.hype.t, z = 1 + Math.max(0, .6 - k * 5); ctx.save(); ctx.globalAlpha = Math.min(1, (1.3 - k) * 3); ctx.translate(W / 2, S.tr.open ? 250 : 190); ctx.rotate(-.04); text(S.hype.s, 0, 0, 44 * z, '#ff9a3c', 'center', INK); ctx.restore(); }
}

// ---- 場上事件 ----
const inPhoto = b => S.ev && S.ev.k === 'photo' && S.ev.t > 1 && ((b.x - S.ev.x) / S.ev.r) ** 2 + ((b.z - S.ev.z) / (S.ev.r * .62)) ** 2 < 1;
const EVENTS = {
  birds: {
    start() { const h = hero(0), z0 = clamp(h.z, 40, DEPTH - 40); say('鳥群飛來了！', '#ff8a5c', 1.5, '換個位置，或是蹲低防禦'); return { b: [0, 1, 2, 3, 4].map(i => ({ z: i ? 20 + rng() * (DEPTH - 40) : z0, x: h.x + 760 + i * 130 + rng() * 60, y: 62, up: 0 })), warn: 1.3 }; },
    step(e, dt) {
      if (e.t < e.warn) { if (Math.floor(e.t * 3) !== Math.floor((e.t - dt) * 3)) sfx.bird(); return false; }
      for (const q of e.b) { q.x -= 860 * dt; if (q.up) { q.y += 260 * dt; continue; } for (const a of S.actors) if (Math.abs(a.x - q.x) < 34 && Math.abs(a.z - q.z) < 24 && a.y < 70 && a.team !== NEU && active(a)) { q.up = 1; burst(q.x, a.z, 74, 14, '#fff', 260, 'paper'); if (a.kind === 'hero' && a.st === 'defend') { sfx.block(); break; } if (hurt(a, OUTSIDE, { dmg: tune.bird_damage, dir: -1 }) && a.kind === 'hero' && a.st !== 'dead') { drop(a); set(a, 'hurt'); a.hurtT = .5; pop(a.x, a.z, 160, '被鳥撞到！', '#ffb3a8', 26); sfx.bird(); if (a === hero(0)) impact(1); } break; } }
      return e.b.every(q => q.x < viewL() - 200 || q.y > 500);
    },
    floor(e, t) { if (e.t > e.warn) return; for (const q of e.b) { ctx.globalAlpha = .3 + .16 * Math.sin(t * 18); ctx.fillStyle = '#ff3b2e'; ctx.fillRect(0, sy(q.z) - 13, WORLD, 26); } ctx.globalAlpha = 1; },
    draw(e, t) { if (e.t < e.warn) return; for (const q of e.b) { const y = sy(q.z) - q.y, w = Math.sin(t * 26 + q.z) * 20; ctx.fillStyle = 'rgba(30,12,30,.3)'; ctx.beginPath(); ctx.ellipse(q.x, sy(q.z), 18, 5, 0, 0, 7); ctx.fill(); ctx.save(); ctx.translate(q.x, y); if (q.up) ctx.rotate(q.y * .05); for (const d of [-1, 1]) shp(ctx, d < 0 ? '#c9ced6' : '#eef1f5', g => { g.moveTo(-4, 0); g.lineTo(10 + d * 3, -w * (d < 0 ? .8 : 1) - 8); g.lineTo(16, 2); g.closePath(); }, 2.6); shp(ctx, '#f6f7fa', g => g.ellipse(2, 2, 20, 9, 0, 0, 7), 3); shp(ctx, '#f2a91c', g => { g.moveTo(-17, -2); g.lineTo(-29, 3); g.lineTo(-17, 6); g.closePath(); }, 2.2); ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(-11, -1, 2.4, 0, 7); ctx.fill(); ctx.restore(); } },
    z: () => DEPTH + 5,
  },
  bangs: {
    start() { const h = hero(0), e = nearFoe(), x0 = clamp((h.x + (e.st === 'dead' ? h.x : e.x)) / 2, 480, WORLD - 480), z0 = 70 + rng() * 110, sl = (rng() - .5) * 22; say('鞭炮來了！', '#ff8a5c', 1.5, '紅線上的人都會被炸飛'); return { p: Array.from({ length: 11 }, (_, i) => [x0 + (i - 5) * 78, clamp(z0 + (i - 5) * sl, 16, DEPTH - 16)]), n: 0, warn: 1.5 }; },
    step(e) { while (e.n < 11 && e.t > e.warn + e.n * .14) { const [x, z] = e.p[e.n++]; crack(x, z, 40); burst(x, z, 24, 16, '#e2302c', 460, 'paper'); burst(x, z, 24, 12, '#ffd35c', 420); S.rings.push({ x, z, y: 30, t: 0, d: .24, r: 92, c: '#ffd35c', star: 1 }); if (Math.abs(x - hero(0).x) < 560) S.shake = Math.max(S.shake, 9); sfx.bang(); blast(OUTSIDE, x, z, 76, { dmg: 18, launch: 1, up: 1.15, push: .5 }); } return e.n >= 11; },
    floor(e, t) { ctx.lineCap = 'round'; for (let i = e.n; i < 11; i++) { const [x, z] = e.p[i], y = sy(z); ctx.globalAlpha = .28 + .16 * Math.sin(t * 20 + i); ctx.fillStyle = '#ff3b2e'; ctx.beginPath(); ctx.ellipse(x, y, 62, 28, 0, 0, 7); ctx.fill(); ctx.globalAlpha = 1; for (let j = 0; j < 5; j++) { ctx.save(); ctx.translate(x - 32 + j * 16, y + (j % 2 ? 5 : -5)); ctx.rotate(j % 2 ? .5 : -.5); shp(ctx, '#d8261f', g => g.rect(-4, -9, 8, 18), 2); ctx.restore(); } } if (e.n < 11 && fx() < .6) { const [x, z] = e.p[e.n]; burst(x - 36, z, 6, 2, '#ffe27a', 160); } },
  },
  photo: {
    start() { say('記者連線！', '#ffd23d', 1.8, '圈內前三位搶到的人票數 1.5 倍'); sfx.item(); const q = { x: 700 + rng() * (WORLD - 1400) }; S.hint = { s: '記者在車上連線，在金圈裡搶人，票數 1.5 倍', t: 6 }; return { x: q.x, z: 125, r: 200, fl: 0, dur: 14, n: 3 }; },
    step(e, dt) { e.fl -= dt; if (e.t > 1 && fx() < dt * 1.6) { e.fl = .12; if (Math.abs(e.x - hero(0).x) < 600) sfx.snap(); } return e.t > e.dur; },
    floor(e, t) { const k = Math.min(1, e.t * 2, (e.dur - e.t) * 2), y = sy(e.z); ctx.save(); ctx.globalAlpha = k * .34; ctx.fillStyle = '#ffd23d'; ctx.beginPath(); ctx.ellipse(e.x, y, e.r * k, e.r * .62 * k, 0, 0, 7); ctx.fill(); ctx.globalAlpha = k; ctx.strokeStyle = '#fff3a8'; ctx.lineWidth = 6; ctx.setLineDash([26, 14]); ctx.lineDashOffset = -t * 60; ctx.stroke(); ctx.setLineDash([]); ctx.globalCompositeOperation = 'lighter'; const q = ctx.createLinearGradient(0, y - 420, 0, y); q.addColorStop(0, 'rgba(255,225,120,0)'); q.addColorStop(1, `rgba(255,225,120,${.26 * k})`); ctx.fillStyle = q; ctx.beginPath(); ctx.moveTo(e.x - 60, y - 420); ctx.lineTo(e.x + 60, y - 420); ctx.lineTo(e.x + e.r, y); ctx.lineTo(e.x - e.r, y); ctx.fill(); ctx.restore(); text('票數 x1.5', e.x, sy(0) - 128, 38, '#ffd23d', 'center', INK); },
    draw(e) { const s = 1; for (const d of [-1, 1]) { ctx.save(); ctx.translate(e.x + d * (e.r + 10), sy(4)); ctx.scale(-d * s, s); drawPuppet(ctx, LOOKS.passer, poseFor({ st: 'defend', stT: 1, gait: 0, phase: 0 }, 0), { team: NEU, t: S.t, mood: 'normal', prop: (x, y) => { shp(ctx, '#33333d', g => g.roundRect(x - 6, y - 16, 28, 20, 4), 2.6); shp(ctx, '#8fd3ea', g => g.arc(x + 22, y - 6, 7, 0, 7), 2.4); } }); if (e.fl > 0) { ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.beginPath(); for (let i = 0; i < 16; i++) { const r = i % 2 ? 16 : 52, a = i * .3927; ctx.lineTo(42 + Math.cos(a) * r, -58 + Math.sin(a) * r); } ctx.fill(); } ctx.restore(); } },
    z: () => 3,
  },
};
function eventStep(dt) {
  const e = S.ev; if (e) { e.t += dt; if (EVENTS[e.k].step(e, dt)) S.ev = null; return; }
  if ((S.evT -= dt) > 0 || S.left < 6 || S.tr.v < 1 || S.tr.opp || S.tr.dark > 0 || tripAhead() < 7) return; // 靠站、過山洞時不另外出事件 S.evT = tune.event_every * (PROFILE.d.mode === 1 ? .55 : 1);
  if (!S.deck.length) { S.deck = Object.keys(EVENTS); for (let i = 2; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [S.deck[i], S.deck[j]] = [S.deck[j], S.deck[i]]; } }
  const k = S.deck.pop(); S.ev = { k, t: 0, ...EVENTS[k].start() };
}
const danger = a => { const e = S.ev; return e && (e.k === 'birds' && e.b.some(q => !q.up && Math.abs(a.z - q.z) < 26 && q.x > a.x - 30) ? (a.z > DEPTH - 50 ? -1 : a.z < 50 ? 1 : sgn(a.z - e.b.find(q => Math.abs(a.z - q.z) < 26).z)) : e.k === 'bangs' && e.p.slice(e.n).some(([x, z]) => Math.abs(x - a.x) < 80 && Math.abs(z - a.z) < 58) ? (a.z > DEPTH / 2 ? -1 : 1) : 0); };
