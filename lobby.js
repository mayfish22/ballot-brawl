// PROTOTYPE - NOT FOR PRODUCTION
// Question: 「打暈對方選民、握手搶過來」的混戰，一局好不好玩？
// Date: 2026-12-28
// 標題、競選總部大廳、候選人名冊／備戰室、捏臉。
'use strict';
const ROSTER = [
  { id: 'ming', name: '阿明', camp: 0, hs: 'messy', eye: 'big', nose: 'none', mouth: 'grin', role: 'support', pers: 'calm', gear: 'band' },
  { id: 'ping', name: '小萍', camp: 1, hs: 'twin', eye: 'big', nose: 'dot', mouth: 'smirk', role: 'ranged', pers: 'show', gear: 'gogg' },
  { id: 'zhi', name: '阿志', camp: 2, hs: 'bowl', eye: 'round', nose: 'dot', mouth: 'plain', role: 'melee', pers: 'hot', gear: 'horn' },
];
const BLANK = () => ({ id: 'mine', name: '新人', camp: 2, stance: 0, hs: null, eye: 'big', nose: 'none', mouth: 'plain', role: 'melee', pers: 'hot', gear: 'band' });
const lookOf = c => ({ s: 1.17, skin: '#f7c79c', hair: c.hs ? HAIRS[c.hs][1] : '#4a2c1d', hs: c.hs || 'bald', eye: c.eye === 'big' ? null : c.eye, nose: c.nose, mouth: c.mouth === 'plain' ? null : c.mouth, top: '#ffffff', sleeve: 1, pants: '#3f6fb0', shoe: '#f5f5f5', sash: 1, gear: c.gear });
const PROFILE = {
  d: { ach: {}, ko: 0, sel: 0, mine: null, mode: 2, hard2: false, win: 0, lose: 0, best: 0, gears: {} },
  load() { try { const v = JSON.parse(localStorage.getItem('bingdela-v1')); if (v && typeof v === 'object') { Object.assign(this.d, v); if (v.hard2 == null) this.d.mode = 2; if (!this.modes[this.d.mode]) this.d.mode = 2; const m = this.d.mine; if (m && !(ROLES[m.role] && PERS[m.pers] && GEARS[m.gear] && EYES[m.eye] && NOSES[m.nose] && MOUTHS[m.mouth])) this.d.mine = null; if (!this.list()[this.d.sel]) this.d.sel = 0; } } catch (e) { /* 無法存檔時照常玩 */ } },
  modes: [['正式選舉 1 對 1', '兩位候選人，每邊 6 位選民'], ['街頭大亂鬥 1 對 1', '空投、事件、中間選民加倍'], ['三腳督 三方混戰', '三營同場，可以暫時結盟']],
  save() { try { localStorage.setItem('bingdela-v1', JSON.stringify(this.d)); } catch (e) { /* 同上 */ } },
  list() { const l = ROSTER.map(c => ({ ...c, gear: GEARS[this.d.gears[c.id]] ? this.d.gears[c.id] : c.gear })); if (this.d.mine) l.push(this.d.mine); return l; },
  me() { return this.list()[this.d.sel]; },
  pickFoe() { const m = this.me(), o = ROSTER.filter(c => c.camp !== m.camp), f = fx() < .5 ? o.reverse() : o; TEAM[0] = CAMPS[m.camp]; f.forEach((c, i) => { TEAM[i + 1] = CAMPS[c.camp]; }); return this.d.mode === 2 ? f : f.slice(0, 1); },
  setGear(g) { const m = this.me(); if (m.id === 'mine') this.d.mine.gear = g; else this.d.gears[m.id] = g; this.save(); },
  record(w, votes) { if (w === 0) this.d.win++; else if (w > 0) this.d.lose++; this.d.best = Math.max(this.d.best, votes); this.save(); },
  rank() { const w = this.d.win; return w >= 20 ? '政壇霸主' : w >= 10 ? '立委熱門' : w >= 4 ? '議員候選' : '里長伯新秀'; },
};
// ---- 共用介面 ----
function panel(x, y, w, h) { box(x, y, w, h, 14, 'rgba(18,30,62,.93)', INK, 9); box(x, y, w, h, 14, null, '#e9b44c', 4); box(x + 7, y + 7, w - 14, h - 14, 9, null, 'rgba(233,180,76,.35)', 1.6); }
function plaque(cx, y, w, s, sub) { box(cx - w / 2, y, w, 74, 18, '#b3262b', INK, 9); box(cx - w / 2, y, w, 74, 18, null, '#ffce5c', 4.5); text(s, cx, y + 31, 32, '#ffe6a0', 'center', INK); text(sub, cx, y + 58, 13, '#ffe6a0'); }
function btn(x, y, w, h, s, o = {}) {
  const c = o.c || ['#2a4c86', '#1a2f5c'], q = ctx.createLinearGradient(0, y, 0, y + h); q.addColorStop(0, c[0]); q.addColorStop(1, c[1]);
  box(x, y, w, h, 12, q, INK, 8); box(x, y, w, h, 12, null, o.on ? '#fff3a8' : '#e9b44c', o.on ? 5 : 3); ctx.fillStyle = 'rgba(255,255,255,.16)'; ctx.beginPath(); ctx.roundRect(x + 6, y + 5, w - 12, h * .32, 7); ctx.fill();
  text(s, x + w / 2, y + h / 2 + (o.sub ? -h * .1 : 1), o.z || h * .42, o.tc || '#fff', 'center', INK); if (o.sub) text(o.sub, x + w / 2, y + h * .8, h * .19, '#ffe27a', 'center', INK); return inBox(x, y, w, h);
}
const RED = ['#ff8a3c', '#cf3325'], GOLD = ['#e8ae3a', '#a86e18'], GREEN = ['#4cc45c', '#1f7f36'];
// 按鈕畫在 draw、點擊在 update 判斷；ui() 記住這一格畫面上有哪些按鈕
let sceneT = 9; // 進到這個畫面多久了：按鈕依序滑進來，滑鼠移上去會放大
let UI = []; const ui = (x, y, w, h, s, fn, o) => { const e = clamp((sceneT - UI.length * .045) / .32, 0, 1), k = 1 - (1 - e) ** 3 * (1 - 1.9 * e), hot = !touchUI && ptr.x >= x && ptr.x <= x + w && ptr.y >= y && ptr.y <= y + h, z = hot ? 1.05 + Math.sin(ut * 10) * .012 : 1; ctx.save(); ctx.translate(x + w / 2 + (x + w / 2 < W / 2 ? -1 : 1) * (1 - k) * 420, y + h / 2); if (hot) ctx.rotate(Math.sin(ut * 9) * .012); ctx.scale(z, z); ctx.translate(-x - w / 2, -y - h / 2); btn(x, y, w, h, s, o); ctx.restore(); UI.push([x, y, w, h, fn]); }, zone = (x, y, w, h, fn) => UI.push([x, y, w, h, fn]);
let click0 = 0;
function uiClick() { if (!click) return; for (let i = UI.length - 1; i >= 0; i--) { const [x, y, w, h, fn] = UI[i]; if (inBox(x, y, w, h)) { click0 = click.x; click = null; sfx.pick(); fn(); return; } } }
let wipeT = 9; const go = s => { scene = s; UI = []; chief.t = 0; sceneT = 0; wipeT = 0; };
function drawWipe() { // 換畫面：三色旗海斜掃過去
  if (wipeT > .5) return; const k = wipeT / .5; CAMPS.forEach((c, i) => { const x = -W * .9 + (k * 2.6 - i * .16) * W, w = W * .9; ctx.fillStyle = i === 2 ? c.l : c.c; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + w, 0); ctx.lineTo(x + w - 160, H); ctx.lineTo(x - 160, H); ctx.fill(); });
}
function rideStep(dt) { // 選單背景：列車一直往前開，日夜輪替，偶爾過山洞
  const T = S.tr, k = ut % 24; S.t = -9e3; T.open = false; T.opp = null; T.v = 1; T.w = 0; T.dist += SPEED * dt; T.view = Math.floor(ut / 12) % 5; T.kind = Math.floor(ut / 24) % 2 ? 'fs' : 'tc'; groundStep(dt, VIEWS[T.view].amp, 1); T.br = []; T.sights = SIGHTS.filter(q => q[0] === T.view).map(([leg, f, name, draw]) => ({ leg, name, draw, d: T.dist + (f * 12 - ut % 12) * SPEED })); T.dark = clamp(Math.min(k - 20, 22 - k) * 3, 0, 1); S.left = tune.match_time * (.62 + .38 * Math.cos(ut * .11)); S.night = clamp((1 - S.left / tune.match_time - .5) / .16, 0, 1);
}
function drawRide(cx, k = 0) { ctx.save(); ctx.translate(-cx + Math.sin(ut * 31) * .7, Math.abs(Math.sin(ut * 6.5)) * -2.5); drawTrip(cx, ut); ctx.restore(); if (k) { ctx.fillStyle = `rgba(18,10,38,${k})`; ctx.fillRect(0, 0, W, H); } ctx.strokeStyle = 'rgba(255,255,255,.34)'; ctx.lineCap = 'round'; for (let i = 0; i < 16; i++) { const l = 130 + i % 5 * 70, x = W + 300 - (ut * (1500 + i % 4 * 420) + i * 377) % (W + 900), y = 118 + (i * 67) % 260; ctx.lineWidth = 2 + i % 3; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + l, y); ctx.stroke(); } }
function brawlShow(cx) { // 標題畫面的群毆：一人衝上去打，一人飛出去，循環
  [['uncle', 'boss', 0, 1, -480, 560, 1.35], ['auntie', 'girl', 1, 2, 300, 556, 1.35], ['rider', 'net', 2, 0, -300, 655, 1.55], ['elder', 'uncle', 0, 1, 360, 662, 1.55]].forEach(([p, q, a, b, x, y, z], i) => {
    const u = (ut * 1.15 + i * .77) % 3, f = i % 2 ? -1 : 1, run = clamp(u / .55, 0, 1), X = cx + x, fly = clamp((u - 1.05) / .85, 0, 1), st = u < .55 ? 'run' : u < .75 ? 'atk1' : u < .93 ? 'atk2' : u < 1.25 ? 'atk3' : 'cheer';
    doll('w' + i, LOOKS[p], st, X - f * (1 - run) * 260, y, z, f, { type: p, team: a, mood: st === 'cheer' ? 'happy' : 'angry', k: st === 'atk1' ? u - .5 : st === 'atk2' ? u - .68 : st === 'atk3' ? u - .9 : 1, prop: 0 });
    const vx = X + f * (62 * z / 1.3 + fly * 250), vy = y - Math.sin(fly * Math.PI) * 150, vs = u < .6 ? 'idle' : u < 1.05 ? 'hurt' : fly < 1 ? 'fall' : 'stun'; doll('v' + i, LOOKS[q], vs, vx, vy, z, -f, { type: q, team: b, mood: vs === 'idle' ? 'angry' : vs === 'stun' ? 'stun' : 'hurt', k: vs === 'fall' ? fly : .5, prop: 0 });
    const hit = [.6, .78, 1.02].find(h => u > h && u < h + .12); if (hit) { const r = 58 * (1 + (u - hit) * 5); ctx.save(); ctx.translate(X + f * 46 * z, y - 74 * z); ctx.rotate(i + hit * 9); shp(ctx, hit > 1 ? '#ffe27a' : '#fff6d0', g => { for (let j = 0; j < 16; j++) { const w = j % 2 ? r * .4 : r; g.lineTo(Math.cos(j * .3927) * w, Math.sin(j * .3927) * w); } g.closePath(); }, 3); ctx.restore(); }
  });
}
function bubble(s, x, y, tx, ty, right = W - 12) { const l = s.split('|'); ctx.font = `900 21px ${FONT}`; const w = Math.max(...l.map(q => ctx.measureText(q).width)) + 36, h = l.length * 30 + 20; x = clamp(x, w / 2 + 12, right - w / 2); box(x - w / 2, y, w, h, 13, '#fffdf4', INK, 4); shp(ctx, '#fffdf4', g => { g.moveTo(tx - 14, y + h - 2); g.lineTo(tx, ty); g.lineTo(tx + 14, y + h - 2); }, 0); ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(tx - 14, y + h); ctx.lineTo(tx, ty); ctx.lineTo(tx + 14, y + h); ctx.stroke(); l.forEach((q, i) => text(q, x, y + 25 + i * 30, 21, INK)); }
const dolls = {};
function doll(id, L, st, x, y, k, face, o = {}) { // 大廳人物：自己記姿勢，平滑過渡
  const a = dolls[id] || (dolls[id] = mkActor({ kind: 'voter' })); if (a.st !== st) set(a, st); a.pers = o.pers; a.type = o.type || id; a.stT = o.k ?? 1; a.gait = ut * 11; ease(a, 1 / 60, ut);
  ctx.fillStyle = 'rgba(30,12,40,.4)'; ctx.beginPath(); ctx.ellipse(x, y + 3, 28 * k, 8 * k, 0, 0, 7); ctx.fill(); ctx.save(); ctx.translate(x, y); ctx.scale(k * face, k); drawPuppet(ctx, L, a.pose, { team: o.team ?? 0, t: ut + a.phase, mood: o.mood || 'normal', campc: o.campc, prop: o.prop === 0 ? null : propFor(ctx, a) }); ctx.restore();
}
function podium(x, y, k = 1) { ctx.save(); ctx.translate(x, y); ctx.scale(k, k); shp(ctx, '#8a5130', g => { g.moveTo(-50, -92); g.lineTo(50, -92); g.lineTo(42, 0); g.lineTo(-42, 0); g.closePath(); }, 4); shp(ctx, '#a9683f', g => g.rect(-57, -104, 114, 15), 4); for (const d of [-1, 1]) { ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(d * 12, -104); ctx.quadraticCurveTo(d * 14, -124, d * 25, -128); ctx.stroke(); shp(ctx, '#3b3540', g => g.ellipse(d * 27, -129, 7, 5, 0, 0, 7), 2); } ctx.restore(); }
function platform(cx, cy, c = '#ffe9a6') { shp(ctx, '#4d3140', g => g.ellipse(cx, cy + 34, 268, 62, 0, 0, 7), 5); shp(ctx, '#a8683f', g => g.ellipse(cx, cy + 14, 246, 54, 0, 0, 7), 4); shp(ctx, c, g => g.ellipse(cx, cy, 238, 50, 0, 0, 7), 4); ctx.globalAlpha = .5; ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(cx, cy, 214, 42, 0, 0, 7); ctx.stroke(); ctx.globalAlpha = 1; for (let i = 0; i < 9; i++) { const a = .25 + i * .33; ctx.fillStyle = Math.floor(ut * 4 + i) % 2 ? '#fff3a8' : '#e08a3a'; ctx.beginPath(); ctx.arc(cx + Math.cos(a) * 257, cy + 38 + Math.sin(a) * 50, 5, 0, 7); ctx.fill(); } }
function spot(cx) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; const q = ctx.createLinearGradient(0, 0, 0, 620); q.addColorStop(0, 'rgba(255,226,150,.36)'); q.addColorStop(1, 'rgba(255,226,150,.04)'); ctx.fillStyle = q; ctx.beginPath(); ctx.moveTo(cx - 60, 0); ctx.lineTo(cx + 60, 0); ctx.lineTo(cx + 235, 620); ctx.lineTo(cx - 235, 620); ctx.fill(); ctx.restore(); }
const HELP = [['方向鍵 / WASD', '移動，連按兩下左右會跑；跑步中按 J 衝撞、按 L 翻滾'], ['J　J　J', '三連打；身邊有暈倒的人時是抓起來，再按 J 丟出去'], ['J　J　K，再按 J', '挑飛對手，跳上去空中追打，第三下砸到地上'], ['空白鍵', '按一下就握手搶票，不用按住'], ['L', '防禦；被打中前一瞬間按下是精準防禦，可反擊'], ['U　／　I', 'U 專屬招式，跳起來也能放　／　I 頭飾大絕招，氣滿才能放'], ['G ／ 1 2 3', '接受或提議結盟，結盟中按住是翻臉　／　選民陣型、選政見卡'], ['上 ／ 上＋K', '靠站時下月台　／　跳上對向來車拉票，下＋K 跳回來才算數']];
const HELP_T = [['左手拖曳', '移動，推到底會跑；跑步中按攻擊衝撞、按防禦翻滾'], ['攻擊', '三連打；身邊有暈倒的人時變成「抓」，再按「丟」'], ['攻擊兩下，再按跳', '挑飛對手，繼續點攻擊空中追打，第三下砸到地上'], ['握手', '點一下就搶票，不用按住'], ['防禦', '被打中前一瞬間按下是精準防禦，可反擊'], ['兩顆招式鈕', '專屬招式，跳起來也能放　／　絕招，氣滿才能放'], ['右上結盟卡', '點一下接受或提議結盟；結盟中按住是翻臉'], ['往上推 ／ 加跳', '靠站時下月台　／　跳上對向來車拉票，往下推＋跳回來才算數']];
function drawHelp(cx, y) { panel(cx - 440, y, 880, 362); text('打暈對方選民搶過來，開票會把票存起來。靠站可下車補血、搶裝備，記得趕上車！', cx, y + 40, 22, '#ffe27a'); (touchUI ? HELP_T : HELP).forEach(([k, s], i) => { const yy = y + 84 + i * 36; text(k, cx - 222, yy, 21, '#ffe27a', 'right'); text(s, cx - 200, yy, 21, '#fff', 'left', null, 700); }); }
// ---- 刻薄里長伯 ----
const chief = { t: 0, s: '', st: 'idle' };
const NAG = ['穿這樣去造勢，|等一下連便當都發不出去！', '握手要握好握滿，|不要像在摸電線桿。', '落後就去找人結盟，|政治不就是這樣嗎？', '年輕人，票是打出來的，|不是滑手機滑出來的。', '選民暈了你還在發呆？|五秒就醒了啦！', '紅凳子撿起來丟啊，|放著等人來坐喔？'];
function chiefSay(s, st = 'idle', d = 3.4) { Object.assign(chief, { s, st, t: d }); }
// ---- 場景 ----
let helpOn = false, wallOn = false, tab = 0, edit = null, shakeN = 0, lastDir = 0, lastSt = 0, dragging = false, shakeT = 0;
const TABS = [['hs', '頭髮', HAIRS], ['eye', '眼睛', EYES], ['nose', '鼻子', NOSES], ['mouth', '嘴巴', MOUTHS], ['role', '定位', ROLES], ['pers', '個性', PERS]];
const stanceCamp = v => v < -.34 ? 0 : v > .34 ? 1 : 2, stanceColor = v => v < 0 ? mix('#f2f7f8', '#2f8fe8', -v) : mix('#f2f7f8', '#35ad4e', v);
const pick = o => { const k = Object.keys(o); return k[Math.floor(Math.random() * k.length)]; };
const LOBBY = {
  title: {
    update(dt) { ut += dt; S.ut = ut; rideStep(dt); music(dt, false); uiClick(); if (scene === 'title' && pressed('Enter', 'Space', 'KeyJ')) { sfx.gong(); go('lobby'); } },
    draw() {
      UI = []; const cx = W / 2; drawRide(ut * 38 % 1700); { const b = (ut * 2.2) % 1; ctx.save(); ctx.translate(cx, 178); ctx.scale(1 + (1 - b) * .05, 1 + (1 - b) * .05); ctx.translate(-cx, -178); } ctx.save(); ctx.translate(cx, 178); ctx.rotate(ut * .16); for (let i = 0; i < 22; i++) { ctx.rotate(Math.PI / 11); ctx.fillStyle = i % 2 ? 'rgba(255,214,90,.5)' : 'rgba(255,120,60,.36)'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-52, -470); ctx.lineTo(52, -470); ctx.fill(); } ctx.restore(); ctx.restore();
      for (const [x, y, r] of [[-470, 130, .5], [455, 110, -.6], [-385, 300, 2.4], [400, 285, .9]]) { ctx.save(); ctx.translate(cx + x, y + Math.sin(ut * 2 + x) * 9); ctx.scale(1.5, 1.5); drawStool(ctx, 0, 0, r + Math.sin(ut + y) * .16); ctx.restore(); }
      const hop = Math.abs(Math.sin(ut * 2.2)) * 16;
      brawlShow(cx);
      doll('tA', lookOf(ROSTER[0]), 'air', cx - 98, 486 - hop, 1.75, 1, { mood: 'angry', team: 0, campc: CAMPS[0].c }); doll('tB', lookOf(ROSTER[1]), 'air', cx + 98, 486 - hop, 1.75, -1, { mood: 'angry', team: 1, campc: CAMPS[1].c });
      ctx.save(); ctx.translate(cx + 2, 400 - hop); ctx.rotate(ut * 2); shp(ctx, '#fff6d0', g => { for (let i = 0; i < 16; i++) { const q = (i % 2 ? 18 : 46) * (1 + Math.sin(ut * 18) * .14); g.lineTo(Math.cos(i * .3927) * q, Math.sin(i * .3927) * q); } g.closePath(); }, 3); ctx.restore();
      { const e = clamp(sceneT / .45, 0, 1), z = (1 + (1 - e) ** 2 * 1.6) * (1 + Math.max(0, .5 - (ut * 2.2) % 1) * .06); ctx.save(); ctx.translate(cx, 122); ctx.rotate(-.035 + Math.sin(ut * 2.2) * .012); ctx.scale(z, z); } ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
      const word = (s, x, z, a, b) => { ctx.font = `900 ${z}px ${FONT}`; ctx.strokeStyle = INK; ctx.lineWidth = 34; ctx.strokeText(s, x, 9); ctx.strokeStyle = '#fff'; ctx.lineWidth = 17; ctx.strokeText(s, x, 0); const q = ctx.createLinearGradient(0, -z / 2, 0, z / 2); q.addColorStop(0, a[0]); q.addColorStop(.48, a[1]); q.addColorStop(.52, b[0]); q.addColorStop(1, b[1]); ctx.fillStyle = q; ctx.fillText(s, x, 0); };
      word('藍綠', -206, 142, ['#a5e2ff', '#3b9df0'], ['#1f7ad6', '#0f4da0']); word('冰的啦', 150, 142, ['#d3ffb8', '#48cc58'], ['#24a044', '#0e6a30']); ctx.restore();
      box(cx - 250, 214, 500, 52, 10, '#c0272c', INK, 9); box(cx - 250, 214, 500, 52, 10, null, '#ffce5c', 4); text('投票派對格鬥遊戲', cx, 241, 32, '#fff3c4', 'center', INK); for (const d of [-1, 1]) { starPath(ctx, cx + d * 190, 240, 15); ctx.fillStyle = '#ffce5c'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke(); }
      const k = 1 + Math.sin(ut * 4.5) * .025, w = 380 * k, h = 104 * k; ui(cx - w / 2, 596 - h / 2, w, h, '開始遊戲', () => { sfx.gong(); go('lobby'); }, { c: RED, z: 48 * k, sub: 'PRESS START' });
      text(`遊戲原型 ${VERSION}，人物均為虛構`, cx, 696, 18, '#fff', 'center', INK);
    },
  },
  lobby: {
    update(dt) { ut += dt; S.ut = ut; rideStep(dt); music(dt, false); chief.t = Math.max(0, chief.t - dt); if (helpOn || wallOn) { if (click || pressed('Enter', 'Escape', 'Space')) { helpOn = wallOn = false; click = null; } return; } uiClick(); if (scene !== 'lobby') return; if (pressed('ArrowLeft', 'KeyA')) diff = Math.max(0, diff - 1); if (pressed('ArrowRight', 'KeyD')) diff = Math.min(2, diff + 1); if (pressed('Enter')) { sfx.gong(); go('lobby'); start(); } if (pressed('Escape')) go('title'); },
    draw() {
      UI = []; const m = PROFILE.me(), C = CAMPS[m.camp], cx = W / 2; TEAM[0] = C; drawRide(900 + Math.sin(ut * .2) * 500, .3);
      // 總部門面
      const hx = cx + 190; shp(ctx, '#8f7a83', g => g.rect(hx, 112, 460, 316), 4); shp(ctx, '#2b2438', g => g.rect(hx + 26, 128, 408, 74), 4); ctx.save(); ctx.beginPath(); ctx.rect(hx + 28, 130, 404, 70); ctx.clip(); const mq = '凍蒜　冰的啦　凍蒜　拜託拜託　'; text(mq + mq, hx + 430 - (ut * 90) % 660, 167, 46, Math.floor(ut * 3) % 6 ? '#ff5a3c' : '#ffd34a', 'left'); ctx.restore(); shp(ctx, '#ffd98c', g => g.rect(hx + 40, 262, 380, 166), 4); ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(hx + 230, 262); ctx.lineTo(hx + 230, 428); ctx.stroke(); box(hx + 90, 212, 280, 42, 6, '#c0272c', '#ffce5c', 4); text('競選總部', hx + 230, 234, 30, '#ffe6a0'); for (const d of [66, 394]) shp(ctx, '#e23a35', g => { for (let i = 0; i < 20; i++) { const q = i % 2 ? 17 : 23; g.lineTo(hx + d + Math.cos(i * .314) * q, 234 + Math.sin(i * .314) * q); } g.closePath(); }, 3);
      ctx.save(); ctx.translate(cx - 285, 0); // 宣傳戰車
      shp(ctx, C.d, g => { g.moveTo(-190, 340); g.lineTo(-120, 340); g.lineTo(-120, 470); g.lineTo(-216, 470); g.lineTo(-216, 400); g.closePath(); }, 4); shp(ctx, '#a9d6e8', g => { g.moveTo(-184, 352); g.lineTo(-134, 352); g.lineTo(-134, 394); g.lineTo(-204, 394); g.closePath(); }, 3); shp(ctx, C.c, g => g.rect(-118, 330, 236, 140), 4); text('宣傳戰車', 0, 386, 38, '#fff', 'center', INK); for (const x of [-70, 40]) shp(ctx, '#d6d9de', g => { g.moveTo(x, 312); g.lineTo(x + 46, 286); g.lineTo(x + 46, 334); g.closePath(); }, 3.4); for (const x of [-168, 66]) { shp(ctx, '#2b2830', g => g.arc(x, 472, 25, 0, 7)); shp(ctx, '#c9c6cc', g => g.arc(x, 472, 10, 0, 7)); } ctx.restore();
      spot(cx); platform(cx, 596);
      [['uncle', -178, 540], ['rider', 172, 536], ['auntie', 246, 520], ['elder', -262, 562]].forEach(([k, x, y]) => doll('l' + k, LOOKS[k], 'cheer', cx + x, y, 1.42, x < 0 ? 1 : -1, { type: k, mood: 'happy', prop: k === 'auntie' ? 1 : 0 }));
      doll('me', lookOf(m), 'idle', cx, 602, 2.55, 1, { pers: m.pers, mood: 'normal', campc: C.c });
      const px = Math.min(W - 158, cx + 420); doll('chief', LOOKS.chief, chief.t > 0 ? 'atk1' : 'idle', px + 24, 454, 1.5, -1, { team: NEU, pers: chief.t > 0 ? null : 'calm', prop: chief.t > 0 ? 0 : 1 }); podium(px - 48, 464, .9); zone(px - 100, 290, 190, 175, () => chiefSay(PROFILE.d.lose > PROFILE.d.win && Math.random() < .5 ? `輸 ${PROFILE.d.lose} 場還笑得出來，|這個心臟可以選總統。` : NAG[Math.floor(Math.random() * NAG.length)])); if (chief.t > 0) bubble(chief.s, px - 40, 196, px + 6, 300);
      // 名片
      panel(18, 16, 408, 112); box(32, 28, 88, 88, 10, C.d, '#e9b44c', 3); ctx.save(); ctx.beginPath(); ctx.roundRect(32, 28, 88, 88, 10); ctx.clip(); ctx.translate(76, 80); ctx.scale(1.5, 1.5); drawHead(ctx, lookOf(m), 'normal', 0, ut); ctx.restore();
      text(m.name, 136, 45, 28, '#fff', 'left'); box(330, 30, 80, 32, 8, C.d, C.l, 2.4); text(C.name, 370, 47, 21, '#fff'); text(PROFILE.rank(), 136, 76, 21, '#ffe27a', 'left'); text(`${PROFILE.d.win} 勝 ${PROFILE.d.lose} 敗　最高 ${PROFILE.d.best} 票`, 136, 105, 20, '#d5def2', 'left', null, 700);
      // 快訊
      const nx = 448, nw = W - nx - 18; box(nx, 26, nw, 48, 8, '#16264d', INK, 8); box(nx, 26, nw, 48, 8, null, '#7f93c4', 3); box(nx + 8, 33, 76, 34, 6, '#d3292e'); text('快訊', nx + 46, 51, 23); ctx.save(); ctx.beginPath(); ctx.rect(nx + 92, 26, nw - 176, 48); ctx.clip(); const news = `歡迎來到藍綠冰的啦競選總部！今日造勢熱度爆棚！　　${m.name}陣營戴上「${GEARS[m.gear].n}」，將使出「${GEARS[m.gear].u}」！　　${m.camp === 2 ? '小草提醒：想挑戰兩倍傷害，可以在備戰室打開小草模式。' : '里長伯：每 30 秒開票一次，開票前記得守住據點。'}　　`; ctx.font = `900 23px ${FONT}`; const len = ctx.measureText(news).width; for (let i = 0; i < 3; i++) text(news, nx + 100 - (ut * 70) % len + i * len, 51, 23, '#fff', 'left'); for (const [a, b] of [[nx + 92, nx + 132], [nx + nw - 84, nx + nw - 124]]) { const q = ctx.createLinearGradient(a, 0, b, 0); q.addColorStop(0, '#16264d'); q.addColorStop(1, 'rgba(22,38,77,0)'); ctx.fillStyle = q; ctx.fillRect(Math.min(a, b), 29, 40, 42); } ctx.restore(); box(W - 98, 34, 68, 32, 6, Math.floor(ut * 2) % 2 ? '#d3292e' : '#8f1d22'); text('LIVE', W - 64, 51, 21);
      // 左側選單
      [['名冊與備戰室', () => go('roster')], ['候選人捏臉', () => openFace()], ['操作說明', () => { helpOn = true; }], [`獎盃牆 ${gotAwards()}/${AWARDS.length}`, () => { wallOn = true; }]].forEach(([s, f], i) => ui(22, 146 + i * 76, 232, 62, s, f, { z: 28 }));
      // 右下：模式、難度、開始
      const bx = W - 366; ui(bx, 474, 348, 58, PROFILE.modes[PROFILE.d.mode][0], () => { PROFILE.d.mode = (PROFILE.d.mode + (click0 < bx + 90 ? 2 : 1)) % 3; PROFILE.save(); }, { z: 27 }); for (const [x, d] of [[bx + 22, -1], [bx + 326, 1]]) { ctx.fillStyle = '#ffce5c'; ctx.beginPath(); ctx.moveTo(x - d * 7, 490); ctx.lineTo(x + d * 9, 503); ctx.lineTo(x - d * 7, 516); ctx.fill(); }
      DIFFS.forEach((d, i) => ui(bx + i * 118, 542, 112, 48, d.n, () => { diff = i; }, { on: diff === i, c: diff === i ? GOLD : null, z: 24 }));
      ui(bx, 602, 348, 100, '開始競選', () => { sfx.gong(); start(); }, { c: RED, z: 46, sub: touchUI ? 'START MATCH' : 'START MATCH（Enter）' });
      text(PROFILE.modes[PROFILE.d.mode][1], bx + 174, 458, 20, '#ffe27a', 'center', INK);
      if (wallOn) { ctx.fillStyle = 'rgba(14,8,28,.78)'; ctx.fillRect(0, 0, W, H); drawAwards(cx); text(touchUI ? '點一下關閉' : '點一下或按 Enter 關閉', cx, 668, 22, '#ffe27a', 'center', INK); }
      if (helpOn) { ctx.fillStyle = 'rgba(14,8,28,.72)'; ctx.fillRect(0, 0, W, H); drawHelp(cx, 160); text(touchUI ? '點一下關閉' : '點一下或按 Enter 關閉', cx, 560, 26, '#ffe27a', 'center', INK); }
    },
  },
  roster: {
    update(dt) { ut += dt; S.ut = ut; rideStep(dt); music(dt, false); uiClick(); if (scene === 'roster' && pressed('Enter', 'Escape')) go('lobby'); const n = PROFILE.list().length; if (pressed('ArrowUp', 'KeyW')) PROFILE.d.sel = (PROFILE.d.sel + n - 1) % n; if (pressed('ArrowDown', 'KeyS')) PROFILE.d.sel = (PROFILE.d.sel + 1) % n; },
    draw() {
      UI = []; const m = PROFILE.me(), l = PROFILE.list(), C = CAMPS[m.camp], cx = W / 2 - 30; TEAM[0] = C; drawRide(1000 + Math.sin(ut * .2) * 400, .42); spot(cx); platform(cx, 612); doll('me', lookOf(m), 'idle', cx, 618, 3, 1, { pers: m.pers, campc: C.c });
      panel(22, 62, 300, 636); plaque(172, 18, 270, '候選人名冊', 'CANDIDATE ROSTER');
      for (let i = 0; i < 4; i++) { const c = l[i], y = 108 + i * 122, on = PROFILE.d.sel === i, q = ctx.createLinearGradient(0, y, 0, y + 110); q.addColorStop(0, on ? '#d79a2c' : '#35568f'); q.addColorStop(1, on ? '#8f5a14' : '#223a69'); box(36, y, 272, 110, 11, c ? q : '#23212e', on ? '#fff3a8' : '#6f82ad', on ? 5 : 3); if (c) { box(45, y + 10, 92, 90, 8, '#fdf0cf', INK, 3); ctx.save(); ctx.beginPath(); ctx.roundRect(45, y + 10, 92, 90, 8); ctx.clip(); ctx.translate(91, y + 62); ctx.scale(1.5, 1.5); drawHead(ctx, { ...lookOf(c), gear: null }, 'normal', NEU, ut); ctx.restore(); text(c.name, 152, y + 37, c.name.length > 3 ? 25 : 32, '#fff', 'left', INK); box(152, y + 62, 76, 34, 8, CAMPS[c.camp].d, CAMPS[c.camp].l, 2.4); text(CAMPS[c.camp].name, 190, y + 80, 22); zone(36, y, 272, 110, () => { PROFILE.d.sel = i; PROFILE.save(); }); } else { text('＋', 172, y + 38, 44, '#ffce5c'); text('新建角色', 172, y + 82, 24, '#ffce5c'); zone(36, y, 272, 110, openFace); } }
      ui(36, 606, 272, 76, '捏臉系統', openFace, { z: 30 });
      const x = W - 372, R = ROLES[m.role]; panel(x, 18, 350, 588); text(`${m.name}候選人`, x + 175, 52, 31, '#ffe6a0'); [['血量', Math.round(tune.hero_hp * (R.hp || 1))], ['專屬招 U', R.k], ['空中招 跳＋U', R.ka], ['握手時間', `${(tune.convert_time * (R.conv || 1)).toFixed(2)} 秒`]].forEach(([k, v], i) => { text(k, x + 30, 92 + i * 34, 24, '#fff', 'left'); text(v, x + 320, 92 + i * 34, 24, '#ffe27a', 'right'); }); text(`定位：${R.n}`, x + 175, 232, 22, '#a9dcff');
      text('備戰室：頭飾決定大絕招', x + 175, 268, 23, '#ffe6a0'); Object.keys(GEARS).forEach((g, i) => { const gx = x + 22 + (i % 2) * 156, gy = 288 + (i >> 1) * 112, on = m.gear === g; box(gx, gy, 148, 104, 10, on ? '#a86e18' : '#223a69', on ? '#fff3a8' : '#6f82ad', on ? 5 : 3); ctx.save(); ctx.beginPath(); ctx.roundRect(gx, gy, 148, 74, 10); ctx.clip(); ctx.translate(gx + 70, gy + 54); ctx.scale(1.08, 1.08); drawHead(ctx, { ...lookOf(m), gear: g }, 'normal', 0, ut); ctx.restore(); text(GEARS[g].n, gx + 74, gy + 88, 20, '#fff', 'center', INK); zone(gx, gy, 148, 104, () => PROFILE.setGear(g)); });
      text(GEARS[m.gear].u, x + 175, 534, 29, '#ffe27a', 'center', INK); const d = GEARS[m.gear].d.split('，'); text(d[0] + (d[1] ? '，' : ''), x + 175, 564, 19, '#fff'); if (d[1]) text(d[1], x + 175, 587, 19, '#fff');
      ui(x, 622, 350, 78, '準備完成', () => go('lobby'), { c: GREEN, z: 36 });
      if (m.camp === 2) ui(cx - 170, 652, 340, 50, `小草模式 傷害兩倍：${PROFILE.d.hard2 ? '開' : '關'}`, () => { PROFILE.d.hard2 = !PROFILE.d.hard2; PROFILE.save(); }, { z: 22, on: PROFILE.d.hard2, c: PROFILE.d.hard2 ? GOLD : null });
    },
  },
  face: {
    update(dt) {
      ut += dt; S.ut = ut; rideStep(dt); music(dt, false); chief.t = Math.max(0, chief.t - dt); shakeT -= dt; if (shakeT <= 0) shakeN = 0; const cx = W / 2 - 20;
      if (inBox(cx - 200, 628, 400, 80)) dragging = true; if (!ptr.down) dragging = false;
      if (dragging) { const v = clamp((ptr.x - cx) / 150, -1, 1), dv = v - lastSt; if (Math.abs(dv) > .05) { const dir = sgn(dv); if (dir !== lastDir) { shakeN++; shakeT = 1.6; } lastDir = dir; lastSt = v; } const o = stanceCamp(edit.stance); edit.stance = v; edit.camp = stanceCamp(v); if (shakeN >= 6) { chiefSay('你是在玩搖桿喔？立場變來變去比翻書還快，|小心兩邊都不討好！', 'hurt', 4); shakeN = 0; sfx.heavy(); S.angry = 4; } else if (o !== edit.camp && !(S.angry > 0)) stanceLine(); }
      S.angry = Math.max(0, (S.angry || 0) - dt); uiClick(); if (scene === 'face' && pressed('Enter')) saveFace(); if (scene === 'face' && pressed('Escape')) go('lobby');
    },
    draw() {
      UI = []; const cx = W / 2 - 20; TEAM[0] = CAMPS[edit.camp]; drawRide(1000 + Math.sin(ut * .2) * 400, .42); spot(cx); platform(cx, 588, mix('#ffe9a6', edit.stance < 0 ? '#6fb6f5' : '#7fd98a', Math.abs(edit.stance) * .7));
      const px = Math.min(cx + 248, W - 360), an = S.angry > 0; doll('chief', LOOKS.chief, an ? 'vatk' : edit.camp === 1 ? 'cheer' : edit.camp === 0 ? 'convert' : 'atk1', px + 30, 520, 1.6, -1, { team: NEU, mood: an ? 'angry' : 'normal', k: .3, prop: 0 }); podium(px - 34, 532, .95); if (an) { ctx.strokeStyle = '#e23a35'; ctx.lineWidth = 5; for (const [a, b] of [[0, 0], [12, 12]]) { ctx.beginPath(); ctx.moveTo(px + 58 + a, 352 + b); ctx.lineTo(px + 72 + a, 346 + b); ctx.stroke(); } }
      TEAM[0] = CAMPS[edit.camp]; doll('edit', lookOf(edit), 'idle', cx, 596, 2.85, 1, { pers: edit.pers, team: 0, campc: stanceColor(edit.stance) }); bubble(chief.t > 0 && chief.s ? chief.s : LINES[edit.camp], px - 40, 180, px + 16, 356, W - 340);
      panel(22, 62, 250, 636); plaque(147, 18, 236, '候選人捏臉', 'FACE CUSTOMIZATION'); TABS.forEach(([, n], i) => ui(38, 110 + i * 79, 218, 66, n, () => { tab = i; }, { on: tab === i, c: tab === i ? GOLD : null, z: 30 })); ui(38, 602, 218, 78, '隨機生成', () => { for (const [k, , o] of TABS) edit[k] = pick(o); }, { c: ['#e2483c', '#8f1d22'], z: 30 });
      const w = 306, x = W - w - 18, [key, name, opt] = TABS[tab], ks = Object.keys(opt); panel(x, 18, w, 588); text(name, x + w / 2, 46, 26, '#ffe6a0');
      if (tab < 4) ks.forEach((k, i) => { const gx = x + 14 + (i % 3) * 94, gy = 68 + (i / 3 | 0) * 132, on = edit[key] === k; box(gx, gy, 88, 124, 9, on ? '#a86e18' : '#fdf0cf', on ? '#fff3a8' : '#6f82ad', on ? 5 : 3); ctx.save(); ctx.beginPath(); ctx.roundRect(gx, gy, 88, 94, 9); ctx.clip(); ctx.translate(gx + 42, gy + 58); ctx.scale(1.18, 1.18); drawHead(ctx, { ...lookOf({ ...edit, [key]: k }), gear: null }, 'normal', NEU, 0); ctx.restore(); const nm = tab ? opt[k].n : opt[k][0]; text(nm, gx + 44, gy + 110, nm.length > 4 ? 16 : 18, on ? '#fff' : INK); zone(gx, gy, 88, 124, () => { edit[key] = k; }); });
      else { const hh = tab === 4 ? 160 : 82; ks.forEach((k, i) => { const y = 72 + i * (hh + 8), on = edit[key] === k; box(x + 16, y, w - 32, hh, 10, on ? '#a86e18' : '#223a69', on ? '#fff3a8' : '#6f82ad', on ? 5 : 3); text(opt[k].n, x + w / 2, y + (tab === 4 ? 40 : 28), 27, '#fff', 'center', INK); const d = tab === 4 ? opt[k].d : [opt[k].d]; d.forEach((s, j) => text(s, x + w / 2, y + (tab === 4 ? 84 : 58) + j * 32, 20, '#ffe9b8')); zone(x + 16, y, w - 32, hh, () => { edit[key] = k; }); }); }
      panel(cx - 262, 638, 524, 62); text('和平', cx - 216, 670, 25, '#a9dcff'); text('本土', cx + 216, 670, 25, '#b5f2b0'); const q = ctx.createLinearGradient(cx - 150, 0, cx + 150, 0); q.addColorStop(0, '#2f8fe8'); q.addColorStop(.5, '#f2f7f8'); q.addColorStop(1, '#35ad4e'); box(cx - 156, 657, 312, 26, 13, q, INK, 4); text('中立', cx, 671, 19, '#4d5a6a'); shp(ctx, '#ffd23d', g => { const sx = cx + edit.stance * 150; g.moveTo(sx, 646); g.lineTo(sx + 15, 670); g.lineTo(sx, 694); g.lineTo(sx - 15, 670); g.closePath(); }, 4);
      ui(x, 622, w, 78, '確認造型', saveFace, { c: GREEN, z: 34 });
    },
  },
};
const LINES = ['哎唷！這才是懂拼經濟的內行人啦！|貨出去、人進來，發大財啦', '有骨氣！台灣人就是要這樣寸土不讓，|守護到底啦！', '是小草呦！想要兩倍的生存難度，|備戰室可以打開小草模式！'];
function stanceLine() { chiefSay(LINES[edit.camp], '', 5); }
function openFace() { edit = PROFILE.d.mine ? { ...PROFILE.d.mine } : BLANK(); if (edit.stance == null) edit.stance = 0; tab = 0; lastSt = edit.stance; go('face'); }
function saveFace() { edit.camp = stanceCamp(edit.stance); PROFILE.d.mine = { ...edit }; PROFILE.d.sel = 3; PROFILE.save(); sfx.win(); go('roster'); }
