// PROTOTYPE - NOT FOR PRODUCTION
// Question: 「打暈對方選民、握手搶過來」的混戰，一局好不好玩？
// Date: 2026-12-28
'use strict';
const params = new URLSearchParams(location.search);
const tune = new Proxy({}, { get: (_, k) => CONFIG[k].value });
const STEP = 1 / 60, H = 720; let W = 1280, OX = 0; // 寬度跟著螢幕比例變（手機比較寬）
let touchUI = matchMedia('(pointer: coarse)').matches;
const clock = window.GAME_CLOCK || { now: () => performance.now() / 1000 };
let seed = 1, fxSeed = 99;
function rng() { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), seed | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
const fx = () => (fxSeed = (fxSeed * 16807) % 2147483647) / 2147483647; // 只給畫面特效用
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, sgn = v => v < 0 ? -1 : 1;
const events = [];

// ---- 畫布 ----
const canvas = document.getElementById('game'), ctx = canvas.getContext('2d');
let VK = 1;
function fit() {
  W = clamp(Math.round(H * innerWidth / innerHeight), 1280, 1600); OX = (W - 1280) / 2;
  const s = Math.min(innerWidth / W, innerHeight / H), r = Math.min(s * (devicePixelRatio || 1), touchUI ? 1.6 : 2.5);
  canvas.width = Math.round(W * r); canvas.height = Math.round(H * r);
  canvas.style.width = Math.round(W * s) + 'px'; canvas.style.height = Math.round(H * s) + 'px';
  canvas.style.marginTop = Math.max(0, Math.floor((innerHeight - H * s) / 2)) + 'px';
  VK = r; ctx.setTransform(r, 0, 0, r, 0, 0);
}
addEventListener('resize', fit); if (window.ResizeObserver) new ResizeObserver(fit).observe(document.documentElement); fit();
function text(s, x, y, z, c = '#fff', align = 'center', o = null, w = 900) {
  ctx.font = `${w} ${z}px ${FONT}`; ctx.textAlign = align; ctx.textBaseline = 'middle';
  if (o) { ctx.strokeStyle = o; ctx.lineWidth = Math.max(3, z * .2); ctx.lineJoin = 'round'; ctx.strokeText(s, x, y); }
  ctx.fillStyle = c; ctx.fillText(s, x, y);
}
function box(x, y, w, h, r, f, s, lw = 3) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); if (f) { ctx.fillStyle = f; ctx.fill(); } if (s) { ctx.strokeStyle = s; ctx.lineWidth = lw; ctx.stroke(); } }

// ---- 輸入 ----
const down = new Set(), hit = new Set(); let click = null;
const pressed = (...c) => c.some(k => hit.has(k)), held = (...c) => c.some(k => down.has(k));
addEventListener('keydown', e => { startAudio(); if (touchUI && !matchMedia('(pointer: coarse)').matches) touchUI = false; if (!e.repeat) { down.add(e.code); hit.add(e.code); } if (['Space', 'Tab'].includes(e.code) || e.code.startsWith('Arrow')) e.preventDefault(); });
addEventListener('keyup', e => down.delete(e.code));
const ptr = { x: 0, y: 0, down: false }, toXY = e => { const r = canvas.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H }; };
// 觸控：左半邊是浮動搖桿，右半邊是按鈕；用真正的按鍵代碼，規則與鍵盤共用
const stick = { id: null, x0: 0, y0: 0, x: 0, y: 0 }, fingers = new Map();
const PADS = [['KeyJ', '攻擊', 112, 122, 64], ['Space', '握手', 262, 92, 54], ['KeyK', '跳', 246, 208, 44], ['KeyL', '防禦', 84, 258, 44], ['KeyU', '專屬', 180, 306, 42], ['KeyI', '絕招', 296, 312, 46]]; // 距右、距下、半徑
const padAt = p => { let best = null, bd = 1e9; for (const [k, , rx, by, r] of PADS) { const d = Math.hypot(p.x - (W - rx), p.y - (H - by)) - r; if (d < 16 && d < bd) { bd = d; best = k; } } return best; };
function touchDown(e, p) {
  const q = campTouch(p); if (q === 'KeyG') { fingers.set(e.pointerId, q); down.add(q); hit.add(q); return; } if (q) { hit.add(q); return; }
  const k = padAt(p); if (k) { fingers.set(e.pointerId, k); down.add(k); hit.add(k); if (navigator.vibrate) navigator.vibrate(8); return; }
  for (let i = 0; i < 3; i++) if (p.x > 16 + i * 108 && p.x < 118 + i * 108 && p.y > 112 && p.y < 168) { hit.add('Digit' + (i + 1)); return; }
  if (p.x > W - 176 && p.y > 108 && p.y < 172) { hit.add(p.x > W - 90 ? 'KeyP' : 'KeyM'); return; }
  if (p.x < W * .5 && p.y > 180 && stick.id === null) Object.assign(stick, { id: e.pointerId, x0: p.x, y0: p.y, x: 0, y: 0 });
}
function touchUp(e) { const k = fingers.get(e.pointerId); if (k) { fingers.delete(e.pointerId); if (![...fingers.values()].includes(k)) down.delete(k); } if (stick.id === e.pointerId) Object.assign(stick, { id: null, x: 0, y: 0 }); }
function touchClear() { for (const k of fingers.values()) down.delete(k); fingers.clear(); Object.assign(stick, { id: null, x: 0, y: 0 }); }
canvas.addEventListener('pointerdown', e => { e.preventDefault(); startAudio(); const p = toXY(e); if (e.pointerType === 'touch') { if (!touchUI) { touchUI = true; fit(); } goFull(); if (scene === 'play' && !S.intro) { touchDown(e, p); return; } } else if (e.pointerType === 'mouse' && scene === 'play' && !S.intro) return; click = p; Object.assign(ptr, p, { down: true }); });
addEventListener('pointermove', e => { const p = toXY(e); if (stick.id === e.pointerId) { let dx = p.x - stick.x0, dy = p.y - stick.y0; const d = Math.hypot(dx, dy); if (d > 92) { stick.x0 += dx * (1 - 92 / d); stick.y0 += dy * (1 - 92 / d); dx *= 92 / d; dy *= 92 / d; } stick.x = dx / 92; stick.y = dy / 92; } if (ptr.down) Object.assign(ptr, p); });
for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { touchUp(e); ptr.down = false; if (audio && audio.ac.state === 'suspended') audio.ac.resume(); });
addEventListener('contextmenu', e => { if (touchUI) e.preventDefault(); });
let triedFull = false;
function goFull() { if (triedFull || document.fullscreenElement) return; triedFull = true; const el = document.documentElement; try { const q = el.requestFullscreen && el.requestFullscreen(); if (q) q.then(() => screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape')).catch(() => {}); } catch (e) { /* iPhone 不支援全螢幕，照常玩 */ } }
addEventListener('blur', () => { down.clear(); touchClear(); if (scene === 'play') scene = 'pause'; });
const inBox = (x, y, w, h) => click && click.x >= x && click.x <= x + w && click.y >= y && click.y <= y + h;

// ---- 聲音（全部即時合成）----
let audio = null, muted = false, noiseBuf;
function startAudio() {
  if (!audio) {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC && !window.GAME_AUDIO) return;
    const ac = window.GAME_AUDIO || new AC(), out = ac.createGain(); out.gain.value = muted ? 0 : tune.volume; out.connect(ac.destination); audio = { ac, out };
    noiseBuf = ac.createBuffer(1, ac.sampleRate * .5, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (audio.ac.state === 'suspended') audio.ac.resume();
}
function setMuted(m) { muted = m; if (audio) audio.out.gain.value = m ? 0 : tune.volume; }
addEventListener('tune', () => setMuted(muted));
function tone(f, d, type = 'square', v = .2, to = f, at = 0) { if (!audio || muted) return; const t = audio.ac.currentTime + at, o = audio.ac.createOscillator(), g = audio.ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g).connect(audio.out); o.start(t); o.stop(t + d); }
function noise(d, f, v = .3, q = 1) { if (!audio || muted) return; const t = audio.ac.currentTime, s = audio.ac.createBufferSource(), b = audio.ac.createBiquadFilter(), g = audio.ac.createGain(); s.buffer = noiseBuf; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); s.connect(b).connect(g).connect(audio.out); s.start(t); s.stop(t + d); }
const sfx = {
  swing: () => noise(.09, 1500, .12), hit: () => { noise(.09, 900, .5); tone(190, .09, 'square', .16, 70); }, heavy: () => { noise(.2, 420, .8); tone(150, .22, 'sawtooth', .28, 38); },
  block: () => { tone(900, .07, 'triangle', .22, 500); noise(.05, 3000, .2); }, wave: () => { tone(300, .3, 'sawtooth', .18, 900); tone(604, .3, 'square', .08, 1400); }, ult: () => { for (let i = 0; i < 4; i++) tone([262, 330, 392, 523][i], .6, 'sawtooth', .14, [262, 330, 392, 523][i] * 1.02, i * .04); noise(.6, 300, .8); },
  stun: () => { tone(880, .12, 'triangle', .2, 660); tone(660, .16, 'triangle', .2, 440, .1); }, win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, .16, 'square', .13, f, i * .06)), lose: () => [440, 370, 294].forEach((f, i) => tone(f, .2, 'triangle', .22, f, i * .1)),
  whistle: n => { const p = (d, at) => { tone(2780, d, 'sine', .15, 2740, at); tone(2915, d, 'sine', .13, 2880, at); tone(5600, d, 'triangle', .02, 5560, at); }; n === 0 ? p(.12, 0) : n === 1 ? p(.55, 0) : n === 2 ? p(1.1, 0) : (p(.5, 0), p(.14, .62), p(.14, .84)); }, // 列車長的哨子：兩個很近的音高互相打架，就有嗶嗶的顫音
  bird: () => { tone(2300, .09, 'triangle', .12, 1500); tone(1900, .1, 'triangle', .12, 2600, .11); }, horn: () => { for (const f of [311, 370, 466]) tone(f, .7, 'sawtooth', .09, f * .99); }, brake: () => { noise(1.4, 3600, .12, 3); tone(2400, 1.3, 'sine', .03, 1500); }, boom: () => { noise(.35, 140, 1, .7); tone(120, .35, 'sine', .5, 34); }, bang: () => { noise(.12, 1400, .7, .6); tone(180, .1, 'square', .16, 60); }, parry: () => { tone(1500, .22, 'triangle', .3, 2300); tone(2250, .3, 'sine', .2, 3000, .03); noise(.05, 6000, .3); }, warn: () => { tone(740, .1, 'square', .1); tone(740, .1, 'square', .1, 740, .14); }, cut: () => { tone(160, .5, 'sawtooth', .22, 900); noise(.45, 1200, .4); tone(1180, .3, 'square', .1, 1180, .3); }, snap: () => { noise(.03, 5200, .3); noise(.05, 3000, .2); },
  jump: () => tone(260, .12, 'triangle', .14, 520), pick: () => tone(420, .07, 'square', .1, 620), item: () => [660, 880, 1320].forEach((f, i) => tone(f, .12, 'triangle', .2, f, i * .06)), tick: () => tone(1000, .05, 'square', .12), ko: () => { noise(.4, 200, 1); tone(300, .6, 'sawtooth', .3, 40); }, gong: () => { tone(196, 1.2, 'triangle', .4, 180); tone(293, 1, 'sine', .3, 280); noise(.3, 2500, .2); }
};
let beat = 0, beatT = 0;
const LEAD = [0, , 7, , 9, 7, , 5, 7, , , 2, 4, , 2, , 0, , 7, , 9, , 12, , 9, 7, 5, , 2, , , ,], BASS = [0, 0, -3, -3, 5, 5, -5, -5];
function music(dt, fast) { beatT -= dt; if (beatT > 0) return; beatT += 60 / (fast ? 164 : 132) / 2; const i = beat++ % 32, n = LEAD[i]; if (n != null) tone(392 * 2 ** (n / 12), .15, 'square', .032); if (i % 2 === 0) tone(98 * 2 ** (BASS[i >> 2] / 12), .16, 'triangle', .12); if (i % 4 === 0) tone(130, .1, 'sine', .22, 45); if (i % 4 === 2) noise(.05, 5000, .07); if (fast && i % 2) noise(.03, 8000, .05); }

// ---- 角色資料 ----
const TYPES = {
  boss:   { name: '地方樁腳', hp: 150, spd: 118, dmg: 1.5, heavy: 1 },
  rider:  { name: '狂熱死忠粉', hp: 100, spd: 190, dmg: 1.15 },
  girl:   { name: '狂熱死忠粉', hp: 100, spd: 180, dmg: 1 },
  elder:  { name: '銀髮長輩', hp: 120, spd: 92, dmg: .7 },
  net:    { name: '網軍側翼', hp: 65, spd: 145, dmg: 1, ranged: 1 },
  uncle:  { name: '路口阿伯', hp: 100, spd: 130, dmg: 1.2 },
  auntie: { name: '菜市場阿姨', hp: 120, spd: 120, dmg: 1.2 },
  m0: { name: '小兵', hp: 40, spd: 165, dmg: .8 }, m1: { name: '小兵', hp: 40, spd: 165, dmg: .8 }, m2: { name: '小兵', hp: 40, spd: 165, dmg: .8 },
  passer: { name: '中間選民', hp: 100, spd: 140, dmg: .9 },
};
const SQUAD = ['boss', 'rider', 'girl', 'elder', 'net', 'net'], SQUAD3 = ['boss', 'elder', 'rider', 'net']; // 三方時每邊少兩人，畫面才不會太擠
const FORMS = [['guard', '防禦'], ['spread', '散開'], ['focus', '集火']];
const DIFFS = [
  // react 反應秒數、slip 失誤率、judge 判斷誤差、block 擋招率；shake 對手握手倍率、cd 對手搶到人後要歇幾秒、vd 對手選民打你的倍率
  { n: '輕鬆', react: .48, slip: .4, judge: 1.1, agg: .3, block: .06, dmg: .62, vd: .42, shake: 3, cd: 8 },
  { n: '普通', react: .29, slip: .17, judge: .5, agg: .75, block: .3, dmg: .9, vd: .9, shake: 1.6, cd: 3.5 },
  { n: '硬派', react: .21, slip: .07, judge: .2, agg: 1, block: .55, dmg: 1.05, vd: 1, shake: 1.15, cd: 0 },
];
let diff = 1, scene, state, S, foeCands = [];

function mkActor(o) { return Object.assign({ x: 0, z: 0, y: 0, vx: 0, vz: 0, vy: 0, face: 1, st: 'idle', stT: 0, inv: 0, gait: fx() * 6, phase: fx() * 6, flash: 0, cd: 0, think: rng() * .4, shield: 0, hurtT: .3, combo: 0, buff: 0, big: 1, hitset: null, lastHurt: 9 }, o); }
function reset() {
  seed = Number(params.get('seed')) || CONFIG.seed; if (!params.get('seed') && !params.get('manual')) seed = (Date.now() & 0xffffff);
  const cands = [PROFILE.me(), ...foeCands], tri = cands.length > 2; cands.forEach((c, t) => { LOOKS['h' + t] = lookOf(c); });
  S = state = { t: 0, zoom: tune.cam_zoom, fx: 1580, lift: 0, pan: 0, punch: 0, slow: 0, flash: 0, lines: 0, cut: null, hype: null, heat: 0, heatT: 0, arcs: [], ghosts: [], glass: [], cracks: [], ev: null, evT: tune.event_first, sites: [], br: null, hint: null, hinted: {}, deck: [], wheel: null, drops: [], puddles: [], hard2: cands[0].camp === 2 && PROFILE.d.hard2, teams: cands.map((_, t) => t), heroes: [], ...campState(), left: tune.match_time, stop: 0, shake: 0, cam: 0, actors: [], props: [], shots: [], parts: [], pops: [], rings: [], box: null, helpT: [5, 5, 5], neutralT: 7, boxT: 14, form: ['spread', 'spread', 'spread'], stats: [mkStat(), mkStat(), mkStat()], votes: [0, 0, 0], shown: [0, 0, 0], banner: null, tip: 0, night: 0, over: 0, comboN: 0, comboT: 0, score: 0, gained: '', winner: -1 };
  resetField();
  for (const t of S.teams) {
    const d = dirOf(t), hx = tri ? [760, 3240, 2000][t] : t ? 2420 : 1580, who = mkActor({ kind: 'hero', type: 'h' + t, size: tune.hero_size, big: tune.hero_size, name: cands[t].name, role: ROLES[cands[t].role], gear: cands[t].gear, pers: cands[t].pers, team: t, x: hx, z: 120, face: d, hp: tune.hero_hp * (ROLES[cands[t].role].hp || 1), max: tune.hero_hp * (ROLES[cands[t].role].hp || 1), en: 30, guard: 100, hits: 0, hitsT: 0, run: 0, buf: 0, br: mkBrain(cands[t]) }); S.actors.push(who); S.heroes[t] = who;
    (tri ? SQUAD3 : SQUAD).forEach((k, i) => S.actors.push(mkActor({ kind: 'voter', type: k, team: t, home: t, slot: i, x: hx - d * (90 + (i % 3) * 62), z: 45 + (i >> 1) * 78 + (i % 2) * 20, face: d, hp: TYPES[k].hp, max: TYPES[k].hp, poise: k === 'boss' ? tune.boss_poise : 0, size: tune.voter_size * (k === 'boss' ? 1.18 : 1), big: tune.voter_size, hv: 3 + i })));
  }
  for (const [x, z] of [[300, 60], [860, 215], [1240, 40], [1600, 210], [2380, 40], [2760, 210], [3140, 40], [3660, 215]]) S.props.push({ x, z, y: 0, vx: 0, vy: 0, vz: 0, r: 0, st: 'ground', uses: 0 });
  S.fx = hero(0).x; if (tri) Object.assign(S.sites[0], { own: 2, cap: 2, p: 1 }); // 中間那一營先擁有廣播車廂，補償兩面受敵
  count(); S.shown = [...S.votes]; beat = beatT = 0; say('開始催票！', '#ffe27a', 1.8, tri ? '每 30 秒開票一次，存進去的票誰也搶不走' : '每 30 秒開票一次，存進去的票搶不走');
}
const mkStat = () => ({ lost: 0, shake: 0, down: 0, run: 0, ult: 0, miss: 0, stun: 0, conv: 0, ko: 0, best: 0, thr: 0 });
const hero = t => S.heroes[t];
const set = (a, st) => { a.st = st; a.stT = 0; a.hitset = null; a.did = 0; };
const free = a => a.st === 'idle' || a.st === 'walk' || a.st === 'run';
const grab = b => b.st === 'stun' || b.st === 'gaze' || b.team === NEU; // 可以握手的對象
const active = a => !['stun', 'dead', 'down', 'fall', 'held', 'toss'].includes(a.st);
const recruits = t => S.actors.filter(a => a.type === 'passer' && a.team === t).length;
const heads = t => S.actors.filter(a => a.kind === 'voter' && !a.minion && a.team === t).length, headLead = t => Math.max(0, heads(t) - Math.max(...rivals(t).map(heads)));
const desperate = t => S.left <= tune.night_time && topRival(t) - S.votes[t] > tune.comeback_gap;
function say(s, c, d = 1.6, sub) { S.banner = { s, c, t: d, d, sub }; }
function pop(x, z, y, s, c, z2 = 22) { if (Math.abs(x - hero(0).x) > 700) return; if (S.pops.length > 5) S.pops.shift(); for (let i = 0; i < 4 && S.pops.some(p => p.t < .6 && Math.abs(p.x - x) < 105 && Math.abs(sy(p.z) - p.y - sy(z) + y) < 25); i++) y += 26; S.pops.push({ x, z, y, s, c, z2, t: 0 }); }
function burst(x, z, y, n, c, v = 260, kind = 'spark') { for (let i = 0; i < n; i++) { const a = fx() * 6.28, q = v * (.3 + fx() * .7); S.parts.push({ x, z, y, vx: Math.cos(a) * q, vy: Math.sin(a) * q + 60, c, t: 0, d: .25 + fx() * .35, s: 3 + fx() * 5, kind }); } if (S.parts.length > 420) S.parts.splice(0, S.parts.length - 420); }
function talk(a, s) { if (a.kind === 'voter' && (a.minion || S.actors.some(q => q.kind === 'voter' && q.sayT > 0))) return; // 一次只有一個選民講話
  a.say = s; a.sayT = 1.5; }

// ---- 選民 AI ----
function voterStep(a, dt) {
  const T = TYPES[a.type]; a.stT += dt; a.cd -= dt; a.think -= dt; a.rally = Math.max(0, (a.rally || 0) - dt); if (a.hold > 0) a.hold -= dt;
  if (LIFTED.includes(a.st) || a.st === 'dead') return; if (a.lastHurt > 4 && a.hp > 0 && a.st !== 'stun') a.hp = Math.min(a.max, a.hp + tune.voter_heal * dt); a.hv = (a.hv || 0) - dt; if (a.type === 'boss' && (a.poiseT = (a.poiseT || 0) - dt) < 0 && a.st !== 'stun') a.poise = tune.boss_poise;
  const k = a.stT;
  if (a.st === 'stun') { a.vx *= .85; a.vz = 0; if (!(a.hold > 0)) a.wake -= dt; if (a.wake <= 0) { a.hp = Math.round(a.max * tune.wake_hp); a.inv = 1; set(a, 'idle');  } return; }
  if (a.st === 'hurt') { a.vx *= .88; a.vz = 0; if (k > a.hurtT) set(a, 'idle'); return; }
  if (a.st === 'down') { a.vx *= .8; a.vz = 0; if (a.hp <= 0) { if (k > .2) stun(a, a.by); } else if (k > .5) { set(a, 'idle'); a.inv = .5; } return; }
  if (a.st === 'fall') return;
  if (a.st === 'gaze') { a.vx = a.vz = 0; if (a.hold > 0) a.stT -= dt; if (k > 4) set(a, 'idle'); return; }
  if (a.st === 'cheer') { a.vx = a.vz = 0; if (k > (a.cheer || .7)) set(a, 'idle'); return; }
  if (voterHeavyStep(a)) return;
  if (a.st === 'vatk') { a.vx *= .8; a.vz = 0; if (k > .18 && k < .28) strike(a, { dmg: tune.voter_damage * T.dmg * (T.heavy ? 1 : hero(a.team).lastHurt < 2 && a.type !== 'elder' ? 1.3 : 1), reach: 62, dz: 30 }); if (k > .45) set(a, 'idle'); return; }
  if (a.st === 'shoot') { a.vx = a.vz = 0; if (k > .2 && !a.did) { a.did = 1; S.shots.push({ kind: 'key', x: a.x + a.face * 28, z: a.z, y: 58, vx: a.face * 380, team: a.team, by: a, t: 0, life: 1, set: new Set(), ch: '讚噓嗆推酸'[Math.floor(fx() * 5)] }); } if (k > .45) set(a, 'idle'); return; }
  let gx = a.x, gz = a.z, sp = T.spd;
  if (a.team === NEU) { if (a.hold > 0) { a.vx = a.vz = 0; set(a, 'idle'); return; } if (a.think <= 0) { a.think = 1.5 + rng() * 2; a.wx = clamp(a.x + (rng() - .5) * 260, 130, WORLD - 130); a.wz = a.z < 0 ? -80 + rng() * 60 : 30 + rng() * 190; } gx = a.wx ?? gx; gz = a.wz ?? gz; sp = 55; }
  else {
    const L = hero(a.team), f = S.form[a.team], goal = goalFor(a), lead = goal || (L.st === 'dead' ? { x: homeX(a.team), z: 125, face: dirOf(a.team) } : L);
    if (L.lastHurt < 1.5 && (a.type === 'rider' || a.type === 'girl')) sp *= 1.3; if (a.rally > 0) sp *= 1.3; if (L.speedy > 0) sp *= 1.25;
    if (a.think <= 0) {
      a.think = .35 + rng() * .3; a.tgt = null; let best = 1e9; const rng2 = goal ? 270 : f === 'guard' ? 150 : f === 'spread' ? 430 : 620;
      const mob = S.actors.filter(q => q.team === a.team && q.kind === 'voter' && q.tgt && q.tgt.kind === 'hero').length;
      for (const b of S.actors) { if (!enemy(a.team, b.team) || !active(b)) continue; if (b.kind === 'hero' && mob >= 2) continue; if (b.z < -8) continue; const d = Math.hypot(b.x - a.x, (b.z - a.z) * 1.4), hd = goal ? 0 : Math.abs(b.x - lead.x); if (hd > rng2 || d > rng2 + 60) continue; let sc = d + 70 * S.actors.filter(q => q !== a && q.tgt === b && q.team === a.team).length; if (f === 'focus') sc = Math.abs(b.x - lead.x) + Math.abs(b.z - lead.z) + b.hp * .5 - (b === L.lock ? 500 : 0) + (b.kind === 'hero' ? 160 : 0); if (sc < best) { best = sc; a.tgt = b; } }
    }
    const b = a.tgt;
    if (b && active(b) && enemy(a.team, b.team)) {
      if (voterHeavy(a, b)) return;
      const d = sgn(a.x - b.x), rg = T.ranged ? 215 : 46; gx = b.x + d * rg; gz = b.z + (T.ranged ? 0 : ((a.slot % 3) - 1) * 9);
      if (Math.abs(b.x - a.x) < (T.ranged ? 330 : 60) && Math.abs(b.z - a.z) < (T.ranged ? 20 : 26)) { a.face = sgn(b.x - a.x); if (a.cd <= 0) { a.cd = tune.voter_cooldown * (1 + tune.underdog * headLead(a.team)) * (.8 + rng() * .5) * (a.rally > 0 ? .6 : 1); a.vx = 0; set(a, T.ranged ? 'shoot' : 'vatk'); return; } if (Math.abs(gx - a.x) < 30) { a.vx = a.vz = 0; if (a.st !== 'idle') set(a, 'idle'); return; } }
    } else {
      if (goal) { gx = goal.x; gz = goal.z; } else {
      const n = a.slot % 8, an = n * .785 + .4; if (f === 'guard') { gx = lead.x + Math.cos(an) * 92; gz = lead.z + Math.sin(an) * 58; } else { gx = lead.x - lead.face * (70 + (n % 3) * 58); gz = 25 + ((n * 47) % 200); }
      }
    }
  }
  if (a.slot % 2 && danger(a)) gz = a.z + danger(a) * 90; // 一半的人會躲車
  gz = clamp(gz, a.team === NEU && a.z < 0 ? -PLAT : 4, DEPTH - 4); gx = clamp(gx, 60, WORLD - 60); const dx = gx - a.x, dz = gz - a.z, d = Math.hypot(dx, dz);
  if (d < 13) { a.vx = a.vz = 0; if (a.st !== 'idle') set(a, 'idle'); if (a.team < NEU && !a.tgt) a.face = dirOf(a.team); return; }
  if (d > 260) sp *= d > 560 ? 2 : 1.45; a.vx = dx / d * sp; a.vz = dz / d * sp * .8; if (Math.abs(a.vx) > 14) a.face = sgn(a.vx); if (a.st !== 'walk') set(a, 'walk'); a.gait += dt * sp / 15;
}

// ---- 玩家 ----
const tap = { l: -9, r: -9 };
function player(a) {
  const L = held('ArrowLeft', 'KeyA'), R = held('ArrowRight', 'KeyD'), U = held('ArrowUp', 'KeyW'), Dn = held('ArrowDown', 'KeyS'); const pl = pressed('ArrowLeft', 'KeyA'), pr = pressed('ArrowRight', 'KeyD'); let run = held('ShiftLeft', 'ShiftRight');
  if (pl) { if (S.t - tap.l < .28) run = 1; tap.l = S.t; tap.r = -9; } if (pr) { if (S.t - tap.r < .28) run = 1; tap.r = S.t; tap.l = -9; }
  ['Digit1', 'Digit2', 'Digit3'].forEach((k, i) => { if (pressed(k)) { if (S.t - (S.pickAt ?? -9) > 1.2) setForm(i); } }); // 剛選完政見的一瞬間不吃數字鍵，免得連帶換陣型
  allyKey(pressed('KeyG'), held('KeyG'), STEP); if (pressed('KeyQ')) setForm((FORMS.findIndex(f => f[0] === S.form[0]) + 1) % 3);
  const sx = Math.abs(stick.x) > .28 ? sgn(stick.x) : 0, sz = Math.abs(stick.y) > .34 ? sgn(stick.y) : 0; if (Math.abs(stick.x) > .86) run = 1; else if (sx && !run) a.run = 0; // 搖桿推到底就跑
  const ns = sx !== tap.sx && sx || sz !== tap.sz && sz; tap.sx = sx; tap.sz = sz; // 握手：按一下就會自己做完，重新按方向或其他鍵才取消
  const go = pressed('Space', 'KeyO'), stay = a.st === 'convert' && !(pl || pr || ns || pressed('ArrowUp', 'KeyW', 'ArrowDown', 'KeyS', 'KeyJ', 'KeyK', 'KeyL'));
  if (go && free(a) && !a.carry && !convertTarget(a)) pop(a.x, a.z, 150, '靠近暈倒或中立的人再握手', '#ffe27a', 18);
  return { mx: (R ? 1 : 0) - (L ? 1 : 0) || sx, mz: (Dn ? 1 : 0) - (U ? 1 : 0) || sz, run, attack: pressed('KeyJ'), jump: pressed('KeyK'), defend: held('KeyL'), skill: pressed('KeyU'), ult: pressed('KeyI'), convert: go || held('Space', 'KeyO') || stay, tapX: pl ? -1 : pr ? 1 : 0, tapUp: pressed('ArrowUp', 'KeyW') };
}
function setForm(i) { S.form[0] = FORMS[i][0]; const h = hero(0); if (h.st !== 'dead') talk(h, ['圍過來！', '散開打！', '集火那個！'][i]); sfx.pick(); if (S.tip === 3) S.tip = 4; for (const a of S.actors) if (a.team === 0 && a.kind === 'voter') { a.think = 0; a.tgt = null; } }

// ---- 物件 ----
const ITEMS = [['水庫水', '主將回血 40%', '#6fd0ff'], ['萊牛', '10 秒攻擊 +30%', '#ff9d8a'], ['愛心便當', '全隊加速 8 秒', '#ffe07a']];
function worldStep(dt) {
  if (S.wheel && (S.wheel.t += dt) > S.wheel.d) S.wheel = null;
  for (const d of S.drops) { if (d.y > 0) { d.y -= 900 * dt; if (d.y <= 0) { d.y = 0; S.shake = 14; sfx.heavy(); burst(d.x, d.z, 6, 16, '#d9cbb8', 340, 'puff'); crack(d.x, d.z, 130); sfx.boom(); for (const b of S.actors) if (enemy(d.by.team, b.team) && Math.abs(b.x - d.x) < 88 && Math.abs(b.z - d.z) < 62) hurt(b, d.by, { dmg: tune.ult_damage * 1.25, launch: 1, dir: sgn(b.x - d.x || d.by.face), unblock: 1 }); } } else d.t += dt; } S.drops = S.drops.filter(d => d.t < 1.6);
  for (const q of S.puddles) { q.t -= dt; for (const b of S.actors) if (enemy(q.team, b.team) && !q.set.has(b) && !b.shield && b.y <= 0 && b.inv <= 0 && (free(b) || b.st === 'dash') && Math.abs(b.vx) > 20 && Math.abs(b.x - q.x) < 40 && Math.abs(b.z - q.z) < 17) { q.set.add(b); drop(b); set(b, 'fall'); b.vy = 210; b.y = 1; pop(b.x, b.z, 100, '滑倒！', '#ffe27a', 20); } } S.puddles = S.puddles.filter(q => q.t > 0);
  for (const p of S.shots) {
    p.t += dt; if (p.t < 0) continue; p.x += p.vx * dt; if (p.vz) p.z = clamp(p.z + p.vz * dt, -PLAT, DEPTH - 2); const w = p.kind === 'wave', egg = p.kind === 'egg'; if (egg) { p.y = 70 - p.t * p.t * 118; if (p.t >= p.life) { S.puddles.push({ x: p.x, z: p.z, t: 5, team: p.team, set: new Set() }); burst(p.x, p.z, 5, 5, '#ffd84a', 160); } }
    if (p.vy != null) { p.y += p.vy * dt; if (p.y < 14) { p.y = 14; p.vy = 0; if (p.kind === 'bill') { burst(p.x, p.z, 10, 9, '#fff', 300, 'paper'); p.t = 9; sfx.bang(); blast(p.by, p.x, p.z, 66, { dmg: tune.wave_damage * .75, launch: 1, up: .9, push: .5 }); continue; } } }
    if (w && fx() < .5) S.parts.push({ x: p.x - sgn(p.vx) * 20, z: p.z, y: p.y + fx() * 40 - 20, vx: -p.vx * .1, vy: 0, c: TEAM[p.team].l, t: 0, d: .25, s: 5, kind: 'spark' });
    for (const b of S.actors) { if (!enemy(p.team, b.team) || p.set.has(b) || Math.abs(b.x - p.x) > (w ? 44 : 24) || Math.abs(b.z - p.z) > (w ? 40 : 24) || Math.abs(b.y + 55 - p.y) > 80 || p.kind === 'bill') continue; p.set.add(b);
      if (p.kind === 'heart') { if (!active(b) || b.inv > 0) continue; if (b.kind === 'voter' && !b.shield) { drop(b); set(b, 'gaze'); b.stT = 1.4; b.y = b.vy = 0; pop(b.x, b.z, 120, '心動！', '#ff9cc0', 26); burst(b.x, b.z, 70, 12, '#ff9cc0', 260); if (p.by === hero(0)) addCombo(); } else hurt(b, p.by, { dmg: 8, dir: sgn(p.vx) }); continue; }
      if (hurt(b, p.by, w ? { dmg: tune.wave_damage * (p.by.role && p.by.role.wave || 1), launch: 1, dir: sgn(p.vx), push: .9, up: .95 } : egg ? { dmg: 13, dir: sgn(p.vx), unblock: 1 } : { dmg: tune.voter_damage * 1.2, dir: sgn(p.vx) }) && !w) p.t = 9; }
  }
  S.shots = S.shots.filter(p => p.t < p.life && p.x > -60 && p.x < WORLD + 60);
  for (const p of S.props) {
    if (p.st === 'fly') {
      p.x += p.vx * dt; p.z = clamp(p.z + (p.vz || 0) * dt, -PLAT, DEPTH); p.vy -= 700 * dt; p.y += p.vy * dt; p.r += p.vx * dt * .02; if (p.x < 30 || p.x > WORLD - 30) p.vx *= -.4;
      if (p.by && Math.abs(p.vx) > 200) for (const b of S.actors) { if (!enemy(p.by.team, b.team) || p.set.has(b) || Math.abs(b.x - p.x) > 42 || Math.abs(b.z - p.z) > 36 || Math.abs(b.y + 45 - p.y) > 65) continue; p.set.add(b); if (hurt(b, p.by, { dmg: tune.stool_damage, launch: 1, dir: sgn(p.vx) })) { if (p.set.size >= 2) { p.vx *= -.25; p.vy = 180; p.vz = 0; } } }
      if (p.y <= 0) { p.y = 0; if (Math.abs(p.vy) > 160) { p.vy *= -.35; p.vx *= .5; p.vz = 0; } else { p.st = 'ground'; p.r = 0; p.by = null; } }
    }
  }
  S.neutralT -= dt; if (S.neutralT <= 0) { S.neutralT = tune.neutral_every * (PROFILE.d.mode === 1 ? .5 : 1); const n = 1 + (rng() < .5 ? 1 : 0), have = S.actors.filter(a => a.team === NEU).length, sd = rng() < .5 ? 0 : 1; if (S.actors.length < 24) for (let j = 0; j < n && have + j < 3; j++) { const L = (j + sd) % 2; spawnPasser(L ? 1300 : 2700); } }
  for (const t of S.teams) { // 宣傳車補人：不讓任何一邊被清空
    const n = S.actors.filter(a => a.kind === 'voter' && a.team === t && !a.minion).length;
    if (n >= (S.teams.length > 2 ? 2 : tune.reinforce_below - 1)) { S.helpT[t] = Math.max(S.helpT[t], tune.reinforce_every * .5); continue; }
    S.helpT[t] -= dt; if (S.helpT[t] > 0 || S.actors.length >= 24) continue; S.helpT[t] = tune.reinforce_every;
    const k = ['rider', 'uncle', 'auntie', 'net'][Math.floor(rng() * 4)], x = homeX(t); S.actors.push(mkActor({ kind: 'voter', type: k, team: t, slot: n + 1, x, z: 80, face: dirOf(t), hp: TYPES[k].hp, max: TYPES[k].hp, size: tune.voter_size, big: tune.voter_size, inv: 2, sayT: 1.5, say: '我來挺你！' }));
    if (t === 0) say('鐵票趕來支援！', TEAM[0].l, 1.2);
  }
  S.boxT -= dt; if (S.boxT <= 0 && !S.box && !(S.tr.dark > 0)) { S.boxT = tune.airdrop_every * (PROFILE.d.mode === 1 ? .4 : 1); S.box = { x: 500 + rng() * (WORLD - 1000), z: 60 + rng() * 130, y: 520, k: Math.floor(rng() * 3), hp: 999 }; }
  const b = S.box; if (b) { b.y = Math.max(0, b.y - 170 * dt); if (b.y <= 0) for (const t of S.teams) { const h = hero(t); if (S.box && active(h) && h.y < 30 && Math.abs(h.x - b.x) < 42 && Math.abs(h.z - b.z) < 32) { S.box = null; const it = ITEMS[b.k]; pop(h.x, h.z, 150, `${it[0]}！${it[1]}`, it[2], 24); sfx.item(); burst(h.x, h.z, 60, 20, it[2]); if (b.k === 0) h.hp = Math.min(h.max, h.hp + h.max * .4); else if (b.k === 1) h.buff = 10; else h.speedy = 8; } } }
}
function physics(a, dt) {
  a.inv = Math.max(0, a.inv - dt); a.flash -= dt; a.lastHurt += dt; a.buff = Math.max(0, (a.buff || 0) - dt); a.speedy = Math.max(0, (a.speedy || 0) - dt); if (a.sayT) a.sayT = Math.max(0, a.sayT - dt); a.big += ((a.buff > 0 ? 1.2 : 1) * (a.size || 1) - a.big) * dt * 8;
  if (a.st === 'dead' || a.st === 'held') return; flyStep(a);
  a.x += a.vx * dt; a.z += a.vz * dt;
  if (a.y > 0 || a.vy > 0) { a.vy -= tune.gravity * dt * (a.st === 'fall' ? .72 : a.follow ? .8 : 1); a.y += a.vy * dt; if (a.y <= 0) { a.y = 0; if (a.st === 'toss') landToss(a); else if (a.st === 'fall') { if (a.spike) onSlam(a); if (a.vy < -330 && !a.bounced) { a.bounced = 1; a.vy = 170; a.y = 1; a.vx *= .55; burst(a.x, a.z, 4, 5, '#e8d3bd', 120, 'puff'); } else { a.bounced = 0; a.vy = 0; set(a, 'down'); } } else { a.vy = 0; if (['jump', 'air', 'dive', 'kiss', 'leaflet'].includes(a.st)) heroLand(a); } } }
  else if (a.st === 'fall') set(a, 'down');
  if (a.st === 'fall') a.vz = 0; if (a.x < 40 || a.x > WORLD - 40) { a.x = clamp(a.x, 40, WORLD - 40); if (a.st === 'fall' && !a.wall) a.vx *= -.4; } a.z = clamp(a.z, floorMin(a), DEPTH); outside(a);
}
function crowd() { // 厚實碰撞：站著的人會互相推擠
  const A = S.actors; for (let i = 0; i < A.length; i++) for (let j = i + 1; j < A.length; j++) { const a = A[i], b = A[j]; if (a.y > 20 || b.y > 20 || a.st === 'roll' || b.st === 'roll' || !active(a) || !active(b)) continue; const dx = b.x - a.x, dz = (b.z - a.z) * 1.7, d = Math.hypot(dx, dz) || .1, m = a.kind === 'hero' || b.kind === 'hero' ? 48 : a.minion && b.minion ? 36 : 58; if (d >= m) continue; const p = (m - d) * .22, wa = b.type === 'boss' ? 1.4 : a.type === 'boss' ? .6 : a.kind === 'hero' ? .5 : 1, wb = a.type === 'boss' ? 1.4 : b.type === 'boss' ? .6 : b.kind === 'hero' ? .5 : 1; a.x -= dx / d * p * wa; b.x += dx / d * p * wb; a.z -= dz / d * p * wa * .5; b.z += dz / d * p * wb * .5; }
}
function count() { // 票數＝已經開票存起來的＋場上還會被搶的
  const v = [0, 0, 0]; for (const a of S.actors) if (a.kind === 'voter' && a.team < NEU && !a.minion) v[a.team] += Math.max(Math.ceil(a.hp), a.st === 'stun' || LIFTED.includes(a.st) || a.hp <= 0 ? Math.round(a.max * tune.wake_hp) : 0); // 暈倒的人先算四成，被握手搶走才整個換邊
  for (const t of S.teams) v[t] += owned(t) * siteVotes(t); S.float = v; S.votes = v.map((n, t) => n + S.bank[t]); for (const t of S.teams) S.shown[t] += (S.votes[t] - S.shown[t]) * .14;
}
function fxStep(dt) {
  for (const p of S.parts) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy -= (p.kind === 'paper' ? 420 : p.kind === 'puff' ? -40 : 700) * dt; if (p.kind === 'paper') { p.vx *= .97; p.vy = Math.max(p.vy, -110); } if (p.y < 0) { p.y = 0; p.vy = 0; p.vx *= .8; } } S.parts = S.parts.filter(p => p.t < p.d * (p.kind === 'paper' ? 2.4 : 1));
  for (const p of S.pops) p.t += dt; S.pops = S.pops.filter(p => p.t < .95); for (const r of S.rings) r.t += dt; S.rings = S.rings.filter(r => r.t < r.d); S.shake = Math.max(0, S.shake - 40 * dt); if (S.banner && (S.banner.t -= dt) <= 0) S.banner = null;
}
function playStep(dt) {
  camStep(dt);
  if (S.cut) { S.cut.t += dt; fxStep(dt * .15); if (S.cut.t >= S.cut.d) { say(`${S.cut.u}！`, TEAM[S.cut.a.team].l, .9); S.cut = null; } return; }
  if (S.stop > 0) { S.stop -= dt; fxStep(dt * .3); if (pressed('KeyJ')) hero(0).buf = .22; if (pressed('KeyK')) hero(0).jbuf = .2; if (pressed('KeyU')) hero(0).sbuf = .25; if (pressed('KeyI') && hero(0).en >= 100) hero(0).ubuf = .9; return; }
  if (S.slow > 0) { S.slow -= dt; dt *= .3; }
  if (S.over > 0) { S.over -= dt; fxStep(dt); for (const a of S.actors) { ease(a, dt, S.t); } if (S.over <= 0) finish(); return; }
  const pre = Math.ceil(S.left); S.t += dt; S.left = Math.max(0, S.left - dt); const night = S.left <= tune.night_time; S.night = clamp((1 - S.left / tune.match_time - .5) / .16, 0, 1); music(dt, night);
  if (pre > tune.night_time && Math.ceil(S.left) <= tune.night_time) { sfx.gong(); S.trail = leader().t !== 0; say('選前之夜！', '#ffb35c', 2.6, '落後的人每握到一人，都會加碼存票'); }
  if (S.left <= 10 && Math.ceil(S.left) !== pre) sfx.tick();
  const h = hero(0), inp = window.game.auto ? aiHero(h, dt) : player(h);
  // 新手提示推進
  if (S.tip === 0 && S.stats[0].best >= 3) S.tip = 1; if (S.tip === 1 && S.actors.some(a => enemy(0, a.team) && a.st === 'stun')) S.tip = 2; S.tipT = S.tip === S.tipWas ? (S.tipT || 0) + dt : 0; S.tipWas = S.tip; if (S.tip > 2 && S.tip < 5 && S.tipT > 9) S.tip++;
  h.lock = null; let ld = 1e9; for (const b of S.actors) if (enemy(0, b.team) && active(b)) { const d = Math.abs(b.x - h.x) + Math.abs(b.z - h.z) + (b.lastHurt < 1.5 ? -200 : 0) + (b.kind === 'hero' ? 120 : 0); if (d < ld) { ld = d; h.lock = b; } }
  for (const a of S.actors) { if (a.kind === 'hero') { if (a.st === 'fall') a.stT += dt; else heroStep(a, a === h ? inp : aiHero(a, dt), dt); carryStep(a, dt); } else { if (a.st === 'fall') a.stT += dt; voterStep(a, dt); } physics(a, dt); ease(a, dt, S.t); a.calm = a.team === NEU; }
  crowd(); worldStep(dt); count(); campStep(dt); cardStep(dt); fxStep(dt); S.comboT -= dt;
  fieldStep(dt); tripStep(dt); eventStep(dt); count(); S.score = S.votes[0];
  if (S.left <= 0) { S.over = 1.5; say('投票截止！', '#ffe27a', 1.5, '開始開票'); sfx.gong(); }
}
function finish() {
  count();   const me = S.votes[0], m = Math.max(...S.votes), top = S.teams.filter(t => S.votes[t] === m); S.winner = top.length > 1 ? -1 : top[0];
  S.gained = S.winner === 0 ? '當選！' : S.winner < 0 ? '平手，重新驗票！' : me > m * .85 ? '惜敗！' : me > m * .5 ? '落選！' : '慘敗！'; S.rt = 0; scene = 'results'; touchClear(); PROFILE.record(S.winner, me); S.won = giveAwards(S.winner === 0); S.winner === 0 ? sfx.win() : sfx.lose();
  const lines = S.winner === 0 ? ['感謝鄉親相挺！|今晚請大家喝珍奶！', '這份榮耀屬於大家，|明天立刻上工！', '慶祝今晚就好，|明天準時開工！'] : ['不是我們輸了，|是對手太會握手！', '我們虛心接受結果，|下次再戰！', '嘖。|（推麥克風離開）']; S.quote = lines[Math.floor(rng() * 3)].split('|');
}

// ---- 畫面 ----
const sy = z => FLOOR + z;
function mood(a) { return a.st === 'stun' ? 'stun' : ['hurt', 'fall', 'down'].includes(a.st) ? 'hurt' : a.st === 'cheer' || a.st === 'convert' ? 'happy' : a.st === 'sad' ? 'sad' : a.kind === 'hero' || a.tgt || /atk|shoot/.test(a.st) ? 'angry' : 'normal'; }
function drawActor(a, t) {
  if (a.st === 'dead') return; if (!a.pose) ease(a, 1, t); const x = a.x, y = sy(a.z) - a.y;
  ctx.save(); ctx.translate(x, y); ctx.scale(a.face, 1);
  if (a.inv > 0 && a.kind === 'hero' && a.st !== 'roll' && a.st !== 'ult' && Math.floor(t * 20) % 2) ctx.globalAlpha = .55;
  WHITE = a.flash > 0;
  drawPuppet(ctx, LOOKS[a.type], a.pose, { team: a.team, t: t + a.phase, mood: mood(a), prop: propFor(ctx, a), big: a.big }); WHITE = false; ctx.restore();
  if (a.st === 'wind' && a.stT % .16 < .08) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = .5; ctx.fillStyle = '#ff3b2e'; ctx.beginPath(); ctx.ellipse(x, y - 48, 34, 54, 0, 0, 7); ctx.fill(); ctx.restore(); }
  if (a.gold) { ctx.globalAlpha = .7; for (let i = 0; i < 3; i++) { const q = t * 2.4 + i * 2.1; shp(ctx, '#ffd23d', g => { for (let j = 0; j < 10; j++) { const r = j % 2 ? 3 : 7, w = j * .628; g.lineTo(x + Math.cos(q) * 36 + Math.sin(w) * r, y - 50 + Math.sin(q) * 18 - Math.cos(w) * r); } g.closePath(); }, 1.6); } ctx.globalAlpha = 1; }
  if (a.holding) drawStool(ctx, x + a.face * 2, y - 116 * a.big + a.pose.hy, 0);
  if (a.kind === 'voter' && !a.minion && a.inv > .4 && a.team < NEU) { ctx.strokeStyle = TEAM[a.team].l; ctx.globalAlpha = .55 + Math.sin(t * 12) * .25; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(x, y - 48 * a.big, 38 * a.big, 56 * a.big, 0, 0, 7); ctx.stroke(); ctx.globalAlpha = 1; }
}
function drawTags(a, t) {
  if (a.st === 'dead' || a.st === 'toss') return; const x = a.x, y = sy(a.z) - a.y;
  if (a.st === 'wind' && enemy(0, a.team)) text('！', x, y - 134, 48, Math.floor(t * 14) % 2 ? '#ff3b2e' : '#ffe27a', 'center', INK);
  if (a.kind === 'hero' && a.counter > 0) text('反擊！', x, y - 190, 24, '#8ff0ff', 'center', INK);
  const top = y - 114 * a.big;
  if (a.st === 'held') { // 抓握倒數：歸零就會掙脫
    const f = clamp(1 - a.carrier.carryT / tune.carry_max, 0, 1); box(x - 40, top - 2, 80, 12, 6, INK); ctx.fillStyle = f < .35 ? '#ff5a4a' : '#ffe27a'; ctx.fillRect(x - 37, top + 1, 74 * f, 6);
  } else if (a.st === 'stun') {
    for (let i = 0; i < 3; i++) { const an = t * 4 + i * 2.1; ctx.fillStyle = '#ffe27a'; ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x + Math.cos(an) * 22, y - 76 + Math.sin(an) * 7, 5, 0, 7); ctx.fill(); ctx.stroke(); }
    const f = clamp(a.wake / tune.stun_time, 0, 1); box(x - 22, y - 98, 44, 7, 3, INK); ctx.fillStyle = '#ffe27a'; ctx.fillRect(x - 20, y - 96, 40 * f, 3);
  } else if (a.st === 'gaze') { shp(ctx, '#ff7fb0', g => { const q = 9, yy = top; g.moveTo(x, yy + q); g.bezierCurveTo(x - q * 1.7, yy, x - q, yy - q * 1.3, x, yy - q * .4); g.bezierCurveTo(x + q, yy - q * 1.3, x + q * 1.7, yy, x, yy + q); }, 2.4);
  } else if (a.kind === 'voter' && a.team === NEU) { if (Math.abs(x - hero(0).x) < 230) text('中立', x, top, touchUI ? 21 : 16, '#fff', 'center', INK); }
  else if (a.kind === 'voter' && (a.lastHurt < 2 || a === hero(0).lock)) { // 血條只在被打或鎖定時出現
    const w = a.minion ? 30 : 48; box(x - w / 2 - 1, top, w + 2, 9, 4, INK); ctx.fillStyle = TEAM[a.team].c; ctx.fillRect(x - w / 2 + 1, top + 2, Math.max(2, (w - 2) * a.hp / a.max), 5);
    if (a.type === 'boss' && enemy(0, a.team)) { box(x - 25, top + 10, 50, 7, 3, INK); ctx.fillStyle = a.poise > 0 ? '#dfe3ee' : '#ff5a4a'; ctx.fillRect(x - 23, top + 12, 46 * clamp(a.poise / tune.boss_poise, a.poise > 0 ? 0 : 1, 1), 3); }
  } else if (a.kind === 'hero' && a.team === 0) { const by = y - (a.holding ? 178 : 146) * 1.2 + Math.sin(t * 5) * 3; if (!a.carry) shp(ctx, '#ffe27a', g => { g.moveTo(x - 13, by - 8); g.lineTo(x + 13, by - 8); g.lineTo(x, by + 9); g.closePath(); }, 3); }
  if (a.kind === 'hero' && a.team && S.teams.length > 2 && !(a.sayT > 0)) text(a.name + (allied(0, a.team) ? '・盟友' : ''), x, y - 174 - S.heroes.filter(q => q !== a && q.team > a.team && q.st !== 'dead' && Math.abs(q.x - x) < 80 && Math.abs(sy(q.z) - q.y - y) < 40).length * 24, 20, allied(0, a.team) ? '#8be08a' : TEAM[a.team].l, 'center', INK);
  if (a.st === 'lag' && a.kind === 'hero') text('硬直', x, y - 178, 19, '#ffb35c', 'center', INK);
  if (a.sayT > 0) { ctx.font = `900 18px ${FONT}`; const w = ctx.measureText(a.say).width + 22, yy = y - (a.kind === 'hero' ? 196 : 128); box(x - w / 2, yy - 16, w, 31, 9, '#fffdf4', INK, 2.6); text(a.say, x, yy, 18, INK); }
  if (a.st === 'convert' && a.goal) { const b = a.goal, q = clamp(a.prog / (a.need || 1), 0, 1), bx = (a.x + b.x) / 2, by = Math.min(sy(a.z), sy(b.z)) - 176; box(bx - 46, by - 9, 92, 18, 9, INK); box(bx - 43, by - 6, 86 * q, 12, 6, TEAM[a.team].c); text('感化中', bx, by - 22, 17, '#fff', 'center', INK); }
}
function drawWorld(t) {
  const cx = S.cam;
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.clip(); camApply(); ctx.translate(-cx, 0); drawTrip(cx, t);
  const vis = S.actors.filter(a => a.st !== 'dead' && a.x > cx - 120 && a.x < cx + W + 120);
  for (const q of S.sites) if (siteOpen(q) && Math.abs(q.x - cx - W / 2) < W) drawSite(q, t);
  for (const a of vis) { const q = (a.big || 1) / (1 + a.y / 160), y = sy(a.z); ctx.fillStyle = 'rgba(45,20,45,.34)'; ctx.beginPath(); ctx.ellipse(a.x, y + 2, 25 * q * (a.type === 'boss' ? 1.25 : 1), 8 * q, 0, 0, 7); ctx.fill(); if (a.st !== 'stun') { ctx.strokeStyle = TEAM[a.team].c; ctx.lineWidth = a.kind === 'hero' ? 4 : 2.4; ctx.beginPath(); ctx.ellipse(a.x, y + 2, a.kind === 'hero' ? 42 : 25 * (a.big || 1), a.kind === 'hero' ? 14 : 8 * (a.big || 1), 0, 0, 7); if (a === hero(0)) { ctx.globalAlpha = .35; ctx.fillStyle = '#ffe27a'; ctx.fill(); ctx.globalAlpha = 1; } ctx.stroke(); } }
  for (const q of S.cracks) drawCrack(q); if (S.ev && EVENTS[S.ev.k].floor) EVENTS[S.ev.k].floor(S.ev, t); for (const a of vis) drawTell(a, t);
  for (const r of S.rings) if (!r.star && r.t > 0) { const k = r.t / r.d; ctx.globalAlpha = 1 - k; ctx.strokeStyle = r.c; ctx.lineWidth = 12 * (1 - k) + 2; ctx.beginPath(); ctx.ellipse(r.x, sy(r.z) - r.y, r.r * k, r.r * k * .42, 0, 0, 7); ctx.stroke(); ctx.globalAlpha = 1; }
  for (const q of S.puddles) { ctx.globalAlpha = Math.min(.9, q.t); ctx.fillStyle = '#fff8e2'; ctx.beginPath(); ctx.ellipse(q.x, sy(q.z), 40, 13, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#ffc93a'; ctx.beginPath(); ctx.ellipse(q.x + 4, sy(q.z) - 1, 14, 6, 0, 0, 7); ctx.fill(); ctx.globalAlpha = 1; }
  if (S.wheel) drawWheel(S.wheel);
  const L = [...S.drops.map(d => ({ z: d.z, f: () => drawBlock(d) })), ...vis.map(a => ({ z: a.z, f: () => drawActor(a, t) })), ...S.props.filter(p => p.st !== 'held').map(p => ({ z: p.z - .5, f: () => { ctx.fillStyle = 'rgba(45,20,45,.3)'; ctx.beginPath(); ctx.ellipse(p.x, sy(p.z) + 1, 19, 6, 0, 0, 7); ctx.fill(); drawStool(ctx, p.x, sy(p.z) - p.y, p.r); } })), ...S.shots.filter(p => p.t >= 0).map(p => ({ z: p.z + .5, f: () => drawShot(p) }))];
  for (const q of S.ghosts) L.push({ z: q.z - .2, f: () => drawGhost(q) }); if (S.ev && EVENTS[S.ev.k].draw) L.push({ z: EVENTS[S.ev.k].z(S.ev), f: () => EVENTS[S.ev.k].draw(S.ev, t) });
  for (const q of S.sites) if (siteOpen(q)) L.push({ z: q.z - q.rz - 2, f: () => drawFlag(q, t) }); for (const q of S.items) L.push({ z: q.z, f: () => drawItem(q, t) });
  if (S.box) L.push({ z: S.box.z, f: () => drawBox(S.box, t) }); L.sort((a, b) => a.z - b.z).forEach(o => o.f());
  for (const q of S.arcs) drawArc(q); for (const q of S.glass) drawGlass(q);
  for (const r of S.rings) if (r.star) { const k = r.t / r.d; ctx.save(); ctx.translate(r.x, sy(r.z) - r.y); ctx.rotate(r.x); ctx.globalAlpha = 1 - k * .6; shp(ctx, r.c, g => { for (let i = 0; i < 16; i++) { const q = (i % 2 ? .42 : 1) * r.r * (.5 + k * .6), an = i * .3927; g.lineTo(Math.cos(an) * q, Math.sin(an) * q); } g.closePath(); }, 2.4); ctx.restore(); }
  for (const p of S.parts) { const k = p.t / (p.d * (p.kind === 'paper' ? 2.4 : 1)); ctx.globalAlpha = 1 - k; ctx.fillStyle = p.c; const y = sy(p.z) - p.y; if (p.kind === 'paper') { ctx.save(); ctx.translate(p.x, y); ctx.rotate(p.t * 7 + p.s); ctx.fillRect(-5, -3.5, 10, 7 * Math.abs(Math.cos(p.t * 8)) + 1); ctx.restore(); } else { ctx.beginPath(); ctx.arc(p.x, y, p.kind === 'puff' ? p.s * (1 + k * 2) : p.s * (1 - k), 0, 7); ctx.fill(); } } ctx.globalAlpha = 1;
  for (const a of [...vis].sort((a, b) => a.z - b.z)) drawTags(a, t);
  const h = hero(0); if (free(h) && scene === 'play' && !h.carry) {
    const b = convertTarget(h); if (b) { // 兩個動作分兩顆鍵：空白鍵握手、J 抓起來丟
      const lift = canLift(h, b) && b.team !== 0, l = touchUI ? [['握手', '搶票']] : [['空白鍵', b.team === 0 ? '拉回來' : '握手']]; if (lift) l.push([touchUI ? '抓' : 'J', '抓起來']); const w = l.map(([k, s]) => k.length * 15 + s.length * 17 + 30), tot = w.reduce((p, q) => p + q, 8), by = sy(b.z) - 122 + Math.sin(t * 8) * 3; let x = b.x - tot / 2;
      box(x, by - 18, tot, 35, 10, '#fff5cf', INK, 3); x += 7; l.forEach(([k, s], i) => { const kw = k.length * 15 + 10; box(x, by - 11, kw, 22, 5, INK); text(k, x + kw / 2, by + 1, 14, '#fff'); text(s, x + kw + 5, by, 17, '#a3231f', 'left'); x += w[i]; });
    }
  } else if (h.carry && scene === 'play') { const by = sy(h.z) - h.y - 246; box(h.x - 62, by - 17, 124, 34, 10, '#fff5cf', INK, 3); text(touchUI ? '按「丟」丟出去' : 'J 丟出去', h.x, by, 17, '#a3231f'); }
  for (const q of S.heroes) if (q !== h && q.pk > 5 && q.st !== 'dead' && q.x > cx - 60 && q.x < cx + W + 60) text(`+${Math.floor(q.pk)}`, q.x, sy(q.z) - q.y - 205, 24, '#8fe0ff', 'center', INK);
  const pv = 540 - S.lift, topY = pv + (130 - pv - Math.min(S.pan, (S.zoom - 1) * pv)) / S.zoom; // 浮字不蓋到上方資訊列
  for (const p of S.pops) { const k = p.t / .95; ctx.globalAlpha = k > .7 ? (1 - k) / .3 : 1; text(p.s, p.x, Math.max(topY, sy(p.z) - p.y - 42 * (1 - (1 - k) ** 3)), p.z2 * (k < .12 ? 1.45 - k * 3.7 : 1), p.c, 'center', INK); ctx.globalAlpha = 1; }
  ctx.restore();
}
function drawWheel(w) { // 愛情摩天輪
  const k = Math.min(1, w.t * 3, (w.d - w.t) * 3), r = 128 * k, y = sy(w.z) - 205; if (k <= 0) return; ctx.save(); ctx.translate(w.x, y); ctx.lineCap = 'round';
  for (const [c, l] of [[INK, 15], ['#b9a7d8', 8]]) { ctx.strokeStyle = c; ctx.lineWidth = l * k; ctx.beginPath(); ctx.moveTo(-64 * k, 200); ctx.lineTo(0, 0); ctx.lineTo(64 * k, 200); ctx.stroke(); }
  for (const [c, l] of [[INK, 13], ['#ff7fb0', 7]]) { ctx.strokeStyle = c; ctx.lineWidth = l; ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.stroke(); }
  for (let i = 0; i < 8; i++) { const a = i * .7854 + w.t * 1.1, x = Math.cos(a) * r, yy = Math.sin(a) * r; ctx.strokeStyle = '#ffe9b0'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(x, yy); ctx.stroke(); shp(ctx, ['#ffcf3a', '#5cc3f5', '#ff7a6b', '#8be08a'][i % 4], g => g.roundRect(x - 14 * k, yy - 6, 28 * k, 25 * k, 7)); ctx.fillStyle = Math.floor(w.t * 8 + i) % 2 ? '#fff' : '#ffe27a'; ctx.beginPath(); ctx.arc(x, yy - 5, 4, 0, 7); ctx.fill(); }
  shp(ctx, '#f0385c', g => { const q = 22 * k; g.moveTo(0, q); g.bezierCurveTo(-q * 1.6, 0, -q, -q * 1.3, 0, -q * .4); g.bezierCurveTo(q, -q * 1.3, q * 1.6, 0, 0, q); }); ctx.restore();
}
function drawBlock(d) { // 消波塊
  const y = sy(d.z) - d.y; ctx.fillStyle = 'rgba(45,20,45,.35)'; ctx.beginPath(); ctx.ellipse(d.x, sy(d.z) + 2, 62, 17, 0, 0, 7); ctx.fill(); ctx.save(); ctx.globalAlpha = clamp((1.6 - d.t) * 4, 0, 1); ctx.translate(d.x, y - 46); ctx.lineCap = 'round';
  for (const [c, l] of [[INK, 42], ['#9aa0a6', 34]]) { ctx.strokeStyle = c; ctx.lineWidth = l; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-42, 30); ctx.moveTo(0, 0); ctx.lineTo(42, 30); ctx.moveTo(0, 0); ctx.lineTo(0, -46); ctx.stroke(); } ctx.fillStyle = '#c3c8cc'; ctx.beginPath(); ctx.arc(0, 0, 19, 0, 7); ctx.fill(); ctx.restore();
}
function drawShot(p) {
  const y = sy(p.z) - p.y, d = sgn(p.vx); ctx.save(); ctx.translate(p.x, y); ctx.scale(d, 1);
  if (p.kind === 'wave') { const c = TEAM[p.team]; for (let i = 0; i < 4; i++) { ctx.strokeStyle = i ? c.c : '#fff'; ctx.globalAlpha = 1 - i * .2; ctx.lineWidth = 9 - i * 1.6; ctx.beginPath(); ctx.ellipse(-i * 17, 0, 13, 36 - i * 6 + Math.sin(p.t * 40 + i) * 4, 0, -1.45, 1.45); ctx.stroke(); } ctx.globalAlpha = 1; }
  else if (p.kind === 'egg') { ctx.rotate(p.t * 9); shp(ctx, '#fff3dc', g => g.ellipse(0, 0, 11, 8.5, 0, 0, 7)); }
  else if (p.kind === 'heart') { const q = 15 + Math.sin(p.t * 20) * 2; shp(ctx, '#ff5a8c', g => { g.moveTo(0, q); g.bezierCurveTo(-q * 1.7, 0, -q, -q * 1.3, 0, -q * .4); g.bezierCurveTo(q, -q * 1.3, q * 1.7, 0, 0, q); }, 3); }
  else if (p.kind === 'bill') { ctx.rotate(p.t * 11); shp(ctx, '#fff', g => g.rect(-13, -9, 26, 18), 2.6); ctx.fillStyle = TEAM[p.team].d; ctx.fillRect(-9, -5, 9, 10); ctx.fillStyle = '#d8323a'; ctx.fillRect(2, -4, 8, 3); }
  else { ctx.scale(d, 1); ctx.rotate(Math.sin(p.t * 16) * .3); box(-13, -13, 26, 26, 6, '#f4f4f8', INK, 2.6); box(-10, -11, 20, 18, 4, TEAM[p.team].l); text(p.ch, 0, -1, 15, INK); } ctx.restore();
}
function itemIcon(k) { if (k === 0) { shp(ctx, '#5cc3f5', g => { g.moveTo(0, -15); g.quadraticCurveTo(15, 4, 0, 12); g.quadraticCurveTo(-15, 4, 0, -15); }); } else if (k === 1) { shp(ctx, '#d64a45', g => { g.ellipse(0, 0, 15, 11, -.3, 0, 7); }); shp(ctx, '#fff', g => g.ellipse(4, -2, 4, 3, 0, 0, 7), 1.6); } else { shp(ctx, '#c98a4b', g => g.rect(-15, -10, 30, 21)); ctx.fillStyle = '#fff'; ctx.fillRect(-12, -7, 13, 15); ctx.fillStyle = '#e23a35'; ctx.beginPath(); ctx.arc(-5, 0, 3, 0, 7); ctx.fill(); ctx.fillStyle = '#6fb44f'; ctx.fillRect(3, -7, 9, 7); ctx.fillStyle = '#ffcf4a'; ctx.fillRect(3, 1, 9, 7); } }
function drawBox(b, t) { const y = sy(b.z) - b.y; ctx.fillStyle = 'rgba(45,20,45,.35)'; ctx.beginPath(); ctx.ellipse(b.x, sy(b.z), 28, 9, 0, 0, 7); ctx.fill(); if (b.y > 0) { ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.beginPath(); for (const x of [-44, 0, 44]) { ctx.moveTo(b.x + x, y - 104); ctx.lineTo(b.x, y - 44); } ctx.stroke(); shp(ctx, '#fff', g => { g.moveTo(b.x - 48, y - 102); g.quadraticCurveTo(b.x, y - 178, b.x + 48, y - 102); g.quadraticCurveTo(b.x, y - 116, b.x - 48, y - 102); }); shp(ctx, '#e2483c', g => { g.moveTo(b.x - 17, y - 109); g.quadraticCurveTo(b.x, y - 170, b.x + 17, y - 109); g.closePath(); }, 2); } box(b.x - 24, y - 44, 48, 44, 6, '#f1d9a6', INK, 3.2); ctx.save(); ctx.translate(b.x, y - 21); itemIcon(b.k); ctx.restore(); text(ITEMS[b.k][0], b.x, y - 60, 18, ITEMS[b.k][2], 'center', INK); }
function gauge(p, x, y, w, r) { // 血量與氣；r = 靠右對齊
  const f = p.hp / p.max, m = p.en / 100; box(x, y, w, 13, 5, INK); ctx.fillStyle = f < .3 ? '#ff5a4a' : '#ff8d5c'; const w1 = (w - 4) * f, w2 = (w - 4) * m; ctx.fillRect(r ? x + w - 2 - w1 : x + 2, y + 2, w1, 9);
  box(x, y + 17, w, 11, 5, INK); ctx.fillStyle = m >= 1 ? (Math.floor(S.t * 8) % 2 ? '#fff3a8' : '#ffd23d') : '#e7a92d'; ctx.fillRect(r ? x + w - 2 - w2 : x + 2, y + 19, w2, 7); if (m >= 1) text('MAX', r ? x + 24 : x + w - 24, y + 21, 17, '#fff', 'center', INK);
}
function drawHUD(t) {
  const h = hero(0), tri = S.teams.length > 2, bx = 124, bw = W - (tri ? 148 : 248), order = tri ? [0, 2, 1] : [0, 1], tot = Math.max(1, S.shown.reduce((p, q) => p + q, 0));
  ctx.fillStyle = 'rgba(20,14,34,.84)'; ctx.fillRect(0, 0, W, 108);
  box(bx - 4, 34, bw + 8, 28, 8, INK, '#e9b44c', 3); ctx.save(); ctx.beginPath(); ctx.roundRect(bx, 38, bw, 20, 5); ctx.clip(); let x0 = bx; const cuts = [];
  order.forEach((k, i) => { const w = bw * S.shown[k] / tot, s = Math.min(w, bw * S.bank[k] / tot); ctx.fillStyle = TEAM[k].c; ctx.fillRect(x0, 38, w, 20); const sx = i === 0 ? x0 : i === order.length - 1 ? x0 + w - s : x0 + (w - s) / 2; ctx.fillStyle = TEAM[k].d; ctx.fillRect(sx, 38, s, 20); ctx.fillStyle = 'rgba(255,255,255,.28)'; ctx.fillRect(x0, 40, w, 4); x0 += w; if (i < order.length - 1) cuts.push(x0); }); { const g0 = bx + bw * S.shown[0] / tot, g1 = bx + bw * (S.gh || 0); if (g1 > g0 + 2) { ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.fillRect(g0, 38, g1 - g0, 20); } } ctx.restore(); for (const c of cuts) box(c - 4, 29, 8, 38, 3, '#fff', INK, 2.4); // 深色那段＝已經存起來的票
  order.forEach((k, i) => { const x = i === 0 ? bx : i === order.length - 1 ? bx + bw : bx + bw / 2, al = i === 0 ? 'left' : i === order.length - 1 ? 'right' : 'center'; text(`${TEAM[k].name} ${Math.round(S.shown[k])} 票　存 ${S.bank[k]}`, x, 18, tri ? 22 : 24, TEAM[k].l, al, INK); });
  headIn(0, 22, 12, 82); gauge(h, bx, 70, 300); drawLives(0, bx + 308, 1);
  if (tri) [2, 1].forEach((k, i) => { const x = W - 24 - (2 - i) * 216 + 6, F = FEEL(k); headIn(k, x, 66, 38); gauge(hero(k), x + 44, 70, 100); text(F[0], x + 148, 77, 15, F[1], 'left', INK); drawLives(k, x + 148, 0); });
  else { headIn(1, W - 104, 12, 82); gauge(hero(1), bx + bw - 300, 70, 300, 1); drawLives(1, bx + bw - 366, 1); }
  const s = Math.ceil(S.left), hot = s <= tune.night_time, ci = Math.ceil(countIn()); box(W / 2 - 62, 66, 124, 40, 9, '#241a36', '#e9b44c', 3); text(`${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`, W / 2, 87, 28, hot ? '#ff9a5c' : '#fff');
  const near = ci <= 6; text(ci > 90 ? '最後開票' : `開票 ${ci}`, W / 2 - 106, 80, near ? 23 : 19, near && Math.floor(t * 6) % 2 ? '#ff8a5c' : '#ffe27a', 'center', INK);
  if (ci <= 90) text(`${boxSize()} 張`, W / 2 - 106, 99, 14, '#fff', 'center', INK);
  drawRoute(t); const pity = S.teams.filter(desperate); if (pity.length && !S.banner) text(pity.includes(0) ? '悲情牌發動！握手快一倍' : `${TEAM[pity[0]].name}打出悲情牌！`, W / 2, S.tr.open ? 222 : 158, 22, pity.includes(0) ? (Math.floor(t * 6) % 2 ? '#ffe27a' : '#ff9a5c') : TEAM[pity[0]].l, 'center', INK);
  drawHype(); drawVoteFx();
  // 陣型
  if (touchUI) drawTouch(h, t); else FORMS.forEach(([k, n], i) => { const on = S.form[0] === k, x = 20 + i * 86; box(x, 672, 80, 36, 9, on ? TEAM[0].d : 'rgba(26,18,42,.8)', on ? '#fff' : '#8b7f9c', 2.4); text(i + 1, x + 17, 690, 17, on ? '#ffe27a' : '#d8cfe6'); text(n, x + 49, 690, 19, '#fff'); });
  // 招式
  if (!touchUI) [['J', free(h) && !h.carry && (b => b && canLift(h, b) && b.team !== 0)(convertTarget(h)) ? '抓' : h.carry ? '丟' : '攻擊', 1], ['K', '跳', 1], ['L', '防禦', 1], ['U', h.role.ks, h.en >= tune.wave_cost], ['I', GEARS[h.gear].s, h.en >= 100]].forEach(([k, n, ok], i) => { const x = W - 46 - (5 - i) * 84, bw2 = i === 4 ? 98 : 78; ctx.globalAlpha = ok ? 1 : .5; box(x, 672, bw2, 36, 9, i === 4 && ok ? '#c8372f' : 'rgba(26,18,42,.8)', i === 4 && ok ? '#ffe27a' : '#8b7f9c', 2.4); const w3 = n.length > 2; text(k, x + (w3 ? 14 : 17), 690, 18, '#ffe27a'); text(n, x + bw2 / 2 + 10, 690, w3 ? 18 : 19, '#fff'); ctx.globalAlpha = 1; });
  // 小地圖
  const mx = touchUI ? W / 2 - 260 : 296, mw = touchUI ? 520 : W - 784; box(mx - 8, 662, mw + 16, 48, 8, 'rgba(26,18,42,.86)', '#8b7f9c', 2); ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 2; ctx.strokeRect(mx + viewL() / WORLD * mw, 665, W / S.zoom / WORLD * mw, 42); if (S.ev && S.ev.k === 'photo') { ctx.fillStyle = 'rgba(255,210,61,.5)'; ctx.fillRect(mx + (S.ev.x - S.ev.r) / WORLD * mw, 666, S.ev.r * 2 / WORLD * mw, 40); }
  for (const q of S.sites) if (siteOpen(q)) { ctx.globalAlpha = .75; ctx.fillStyle = ownC(q); ctx.fillRect(mx + (q.x - q.r) / WORLD * mw, 667, q.r * 2 / WORLD * mw, 38); ctx.globalAlpha = 1; }
  for (const a of S.actors) { if (a.st === 'dead' || S.tr.dark > .5 && a.team !== 0) continue; const x = mx + a.x / WORLD * mw, y = 676 + a.z / DEPTH * 27; if (a.st === 'stun') { text('?', x, y, 20, '#ffe27a', 'center', INK); continue; } ctx.fillStyle = TEAM[a.team].c; ctx.beginPath(); ctx.arc(x, y, a.kind === 'hero' ? 9 : a.minion ? 2.4 : 4.2, 0, 7); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1; ctx.stroke(); if (a.kind === 'hero') { ctx.strokeStyle = a === h ? '#ffe27a' : '#fff'; ctx.lineWidth = 2.4; ctx.stroke(); } } if (S.box) { ctx.fillStyle = '#ffe27a'; ctx.fillRect(mx + S.box.x / WORLD * mw - 5, 681, 10, 10); }
  const tips = [touchUI ? '左手拖曳走過去，連點「攻擊」打選民' : '方向鍵走過去，按 J 連打選民三下', '繼續打，把對方選民的票打到 0', touchUI ? '有人暈了！靠近點一下「握手」，他就投你' : '有人暈了！靠近按一下空白鍵握手，他就投你', touchUI ? '連打時按「跳」挑飛，再連點攻擊空中追打' : '試試 J、J、K 挑飛，再按 J 空中追打', '紅圈是重招預告：被打中前一瞬間按防禦可以反擊'][S.tip];
  const tip = S.hint ? S.hint.s : tips;
  drawCamp(t);
  if (tip && scene === 'play' && !S.over && !S.pick) { ctx.font = `900 21px ${FONT}`; const w = ctx.measureText(tip).width + 44; box(W / 2 - w / 2, 614, w, 38, 12, 'rgba(26,18,42,.86)', '#ffe27a', 2.4); text(tip, W / 2, 633, 21, '#fff'); }
  if (S.banner) { const B = S.banner, k = B.d - B.t, z = k < .15 ? 1.6 - k * 4 : 1; ctx.globalAlpha = Math.min(1, B.t * 4); const by = S.tr.open ? 68 : 0; ctx.font = `900 48px ${FONT}`; let bw3 = ctx.measureText(B.s).width; if (B.sub) { ctx.font = `900 22px ${FONT}`; bw3 = Math.max(bw3, ctx.measureText(B.sub).width); } const g3 = ctx.createLinearGradient(W / 2 - bw3 / 2 - 60, 0, W / 2 + bw3 / 2 + 60, 0); g3.addColorStop(0, 'rgba(20,12,34,0)'); g3.addColorStop(.14, 'rgba(20,12,34,.74)'); g3.addColorStop(.86, 'rgba(20,12,34,.74)'); g3.addColorStop(1, 'rgba(20,12,34,0)'); ctx.fillStyle = g3; ctx.fillRect(W / 2 - bw3 / 2 - 60, 153 + by, bw3 + 120, B.sub ? 88 : 58); text(B.s, W / 2, 182 + by, 48 * z, B.c, 'center', INK); if (B.sub) text(B.sub, W / 2, 222 + by, 22, '#fff', 'center', INK); ctx.globalAlpha = 1; }
}
function drawTouch(h, t) {
  FORMS.forEach(([k, n], i) => { const on = S.form[0] === k; box(16 + i * 108, 114, 102, 52, 12, on ? TEAM[0].d : 'rgba(26,18,42,.72)', on ? '#ffe27a' : '#8b7f9c', 3); text(n, 67 + i * 108, 141, 26, '#fff'); });
  box(W - 90, 112, 72, 56, 12, 'rgba(26,18,42,.72)', '#8b7f9c', 3); ctx.fillStyle = '#fff'; ctx.fillRect(W - 66, 127, 8, 26); ctx.fillRect(W - 50, 127, 8, 26); box(W - 172, 112, 72, 56, 12, 'rgba(26,18,42,.72)', '#8b7f9c', 3); text(muted ? '靜音' : '聲音', W - 136, 141, 24, muted ? '#ff9d8a' : '#fff');
  const near = free(h) && convertTarget(h) || h.st === 'convert';
  for (const [k, n, rx, by, r] of PADS) { const x = W - rx, y = H - by, on = down.has(k), ok = k === 'KeyU' ? h.en >= tune.wave_cost : k === 'KeyI' ? h.en >= 100 : 1, hot = k === 'Space' && near || k === 'KeyI' && ok; ctx.globalAlpha = ok ? .86 : .42; ctx.beginPath(); ctx.arc(x, y, r * (on ? .92 : 1) + (hot ? Math.sin(t * 9) * 3 : 0), 0, 7); ctx.fillStyle = on ? '#ffe27a' : hot ? '#c8372f' : k === 'KeyJ' ? '#31508f' : 'rgba(26,18,42,.82)'; ctx.fill(); ctx.strokeStyle = hot ? '#ffe27a' : '#fff'; ctx.lineWidth = 4; ctx.stroke(); const s = k === 'KeyI' ? GEARS[h.gear].s : k === 'KeyU' ? h.role.ks : k === 'KeyJ' && h.carry ? '丟' : k === 'KeyJ' && free(h) && near && canLift(h, near) && near.team !== 0 ? '抓' : n; text(s, x, y + 1, s.length > 2 ? 25 : r > 50 ? 34 : 27, on ? INK : '#fff'); ctx.globalAlpha = 1; }
  const a = stick.id !== null, x = a ? stick.x0 : 170, y = a ? stick.y0 : H - 160; ctx.globalAlpha = a ? .8 : .4; ctx.beginPath(); ctx.arc(x, y, 92, 0, 7); ctx.fillStyle = 'rgba(26,18,42,.5)'; ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; ctx.stroke(); ctx.beginPath(); ctx.arc(x + stick.x * 92, y + stick.y * 92, 42, 0, 7); ctx.fillStyle = Math.abs(stick.x) > .86 ? '#ffe27a' : '#fff'; ctx.fill(); ctx.globalAlpha = 1; if (!a) text('移動', x, y, 24, INK);
}
function button(x, y, w, h, s, on, c = '#c8372f') { box(x, y, w, h, 12, on ? c : 'rgba(26,18,42,.85)', on ? '#ffe27a' : '#8b7f9c', 3); text(s, x + w / 2, y + h / 2 + 1, h * .44, '#fff'); }
const SHOW = [];
function showcase(list, dt) { if (SHOW.length !== list.length || SHOW.key !== scene + S.winner) { SHOW.length = 0; SHOW.key = scene + S.winner; list.forEach(o => SHOW.push(mkActor(o))); } for (const a of SHOW) { a.stT += dt; ease(a, dt, S.ut); } }
S = { ut: 0, t: 0 };
let ut = 0;
const start = () => { foeCands = PROFILE.pickFoe(); buildStage(); reset(); touchClear(); scene = 'play'; wipeT = 0; S.intro = params.get('manual') && !params.get('intro') ? 0 : INTRO; if (S.intro) sfx.horn(); };
const KEEP = ['Space', 'KeyO', 'KeyG'];
const scenes = {
  play: { update(dt) { ut += dt; S.ut = ut; if (S.intro > 0) { introStep(dt); return; }
    if (S.pick) ['Digit1', 'Digit2', 'Digit3'].forEach((k, i) => { if (S.pick && pressed(k)) { takeCard(0, S.pick.o[i]); hit.delete(k); } }); // 畫面停格時也收得到選卡
    if (S.stop > 0 || S.cut) { for (const k of KEEP) if (hit.has(k)) (S.keep ||= new Set()).add(k); } else if (S.keep) { for (const k of S.keep) hit.add(k); S.keep = null; } // 停格時按的鍵留到恢復後再算
    if (pressed('KeyP', 'Escape')) { scene = 'pause'; return; } playStep(dt); }, draw() { if (S.intro > 0) { drawIntro(ut); return; } drawWorld(S.t); drawDark(); drawOverlay(S.t); drawHUD(S.t); drawCut(); } },
  pause: { update() { if (pressed('KeyP', 'Escape', 'Enter')) scene = 'play'; if (pressed('KeyR')) start(); if (pressed('KeyT')) scene = 'lobby'; if (inBox(W / 2 - 330, 590, 200, 70)) scene = 'play'; if (inBox(W / 2 - 100, 590, 200, 70)) start(); if (inBox(W / 2 + 130, 590, 200, 70)) { scene = 'lobby'; } }, draw() { drawWorld(S.t); drawHUD(S.t); ctx.fillStyle = 'rgba(20,12,34,.66)'; ctx.fillRect(0, 0, W, H); text('暫停', W / 2, 140, 54, '#fff', 'center', INK); text(`難度：${DIFFS[diff].n}　${PROFILE.modes[PROFILE.d.mode][0]}`, W / 2, 182, 20, '#ffe27a', 'center', INK); text(VERSION, W - 20, 132, 18, '#d8cfe6', 'right'); drawHelp(W / 2, 200); [['繼續 P', '繼續'], ['重開本場 R', '重開本場'], ['回總部 T', '回總部']].forEach(([k, m], i) => button(W / 2 - 330 + i * 230, 590, 200, 70, touchUI ? m : k, i === 0)); } },
  results: {
    update(dt) {
      ut += dt; S.ut = ut; S.rt += dt; const w = S.winner === 0, base = S.actors.filter(a => a.team === 0 && a.kind === 'voter' && !a.minion).slice(0, 6), v = base.map((a, i) => ({ kind: 'voter', type: a.type, team: 0, x: [190, 320, 440, 840, 960, 1090][i], z: 0, st: w ? 'cheer' : 'sad', face: i < 3 ? 1 : -1 }));
      showcase([...v, { kind: 'hero', type: 'h0', team: 0, x: 640, z: 1, st: w ? 'cheer' : 'sad', face: 1 }], dt);
      if (S.rt > .9) { if (pressed('Enter', 'KeyJ') || inBox(OX + 905, 624, 176, 76)) { start(); return; } if (pressed('Escape', 'KeyT') || inBox(OX + 1092, 624, 176, 76)) scene = 'lobby'; }
    },
    draw() {
      const w = S.winner === 0, t = ut; let q = ctx.createLinearGradient(0, 0, 0, H); q.addColorStop(0, w ? '#5a1024' : '#241c3c'); q.addColorStop(1, w ? '#b8342e' : '#3f3558'); ctx.fillStyle = q; ctx.fillRect(0, 0, W, H);
      for (let i = 0; i < 34; i++) { ctx.fillStyle = i % 2 ? 'rgba(0,0,0,.16)' : 'rgba(255,255,255,.04)'; ctx.fillRect(i * 50, 0, 25, 520); } ctx.fillStyle = w ? '#7a4a35' : '#3a3248'; ctx.fillRect(0, 520, W, 200); ctx.fillStyle = 'rgba(255,255,255,.08)'; ctx.fillRect(0, 520, W, 5);
      ctx.save(); ctx.translate(OX, 0); ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (const [x, d] of [[180, 1], [1100, -1]]) { q = ctx.createLinearGradient(x, 0, 640, 520); q.addColorStop(0, 'rgba(255,230,170,.32)'); q.addColorStop(1, 'rgba(255,230,170,0)'); ctx.fillStyle = q; ctx.beginPath(); ctx.moveTo(x - 20, 0); ctx.lineTo(x + 20, 0); ctx.lineTo(640 + 170, 520); ctx.lineTo(640 - 170, 520); ctx.fill(); } ctx.restore();
      for (const [x, s] of [[62, w ? '當選' : '感恩'], [1218, w ? '凍蒜' : '檢討']]) { box(x - 38, 130, 76, 190, 6, '#c9262c', '#ffce5c', 4); text(s[0], x, 184, 52, '#ffe08a'); text(s[1], x, 262, 52, '#ffe08a'); }
      for (const a of SHOW) { const m = a.kind === 'hero', k = m ? 1.95 : 1.5, y = m ? 520 : 545; ctx.save(); ctx.translate(a.x, y); ctx.scale(k * a.face, k); drawPuppet(ctx, LOOKS[a.type], a.pose, { team: 0, t: t + a.phase, mood: w ? 'happy' : 'sad' }); ctx.restore(); if (m) { shp(ctx, '#8a5130', g => { g.moveTo(560, 440); g.lineTo(720, 440); g.lineTo(706, 566); g.lineTo(574, 566); g.closePath(); }, 4); shp(ctx, '#a9683f', g => g.rect(552, 428, 176, 18), 4); for (let i = 0; i < 7; i++) { const x = 586 + i * 18; ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(x, 428); ctx.lineTo(x + (i - 3) * -2, 406); ctx.stroke(); shp(ctx, ['#3b74c4', '#e2483c', '#f2a91c', '#35ad4e'][i % 4], g => g.ellipse(x + (i - 3) * -2, 400, 7, 9, 0, 0, 7), 2.4); } } }
      if (w) for (let i = 0; i < 80; i++) { const x = (i * 173 + Math.sin(t * 1.6 + i) * 40) % W, y = (i * 97 + t * (90 + i % 5 * 22)) % 720; ctx.save(); ctx.translate(x, y); ctx.rotate(t * 3 + i); ctx.fillStyle = ['#ffe27a', '#2f8fe8', '#ff7a6b', '#fff'][i % 4]; ctx.fillRect(-6, -4, 12, 8); ctx.restore(); } else { ctx.strokeStyle = 'rgba(180,205,255,.35)'; ctx.lineWidth = 2; ctx.beginPath(); for (let i = 0; i < 90; i++) { const x = (i * 151) % W, y = (i * 83 + t * 620) % 760 - 30; ctx.moveTo(x, y); ctx.lineTo(x - 5, y + 24); } ctx.stroke(); }
      text(`開票結果：${S.gained}`, 640, 62, 62, w ? '#ffe27a' : '#cfe0ff', 'center', INK);
      const B = S.quote; box(800, 130, 330, 100, 16, '#fffdf4', INK, 4); shp(ctx, '#fffdf4', g => { g.moveTo(822, 214); g.lineTo(752, 262); g.lineTo(862, 228); }, 0); ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(824, 230); ctx.lineTo(752, 262); ctx.lineTo(858, 230); ctx.stroke(); B.forEach((s, i) => text(s, 965, 162 + i * 36, 25, INK));
      const L = [...S.teams].sort((p, q) => S.votes[q] - S.votes[p]), cw = 830 / L.length; box(30, 602, 860, 104, 16, '#241a36', '#e9b44c', 4);
      L.forEach((t, i) => { const x = 45 + cw * (i + .5); if (t === 0) box(x - cw / 2 + 4, 609, cw - 8, 52, 10, 'rgba(255,226,122,.16)'); text(`${i + 1}. ${TEAM[t].name} ${S.votes[t]} 票`, x, 627, L.length > 2 ? 27 : 32, TEAM[t].l); text(`存票 ${S.bank[t]} ＋ 場上 ${S.votes[t] - S.bank[t]}`, x, 651, 15, '#d5def2', 'center', null, 700); });
      const s = S.stats[0]; text(`搶到 ${s.conv} 人　剩 ${S.lives[0]} 條命　丟中隊友懷裡 ${s.thr} 人　打倒對手主將 ${s.ko} 次　最高 ${s.best} 連擊　被搶走 ${s.lost} 人`, 460, 684, 18, '#fff', 'center', null, 700);
      drawUnlock(S.won, S.rt);
      button(905, 630, 176, 66, '再來一局', true); button(1092, 630, 176, 66, '回總部', false); if (!touchUI) { text('Enter', 993, 616, 16, '#ffe27a'); text('Esc', 1180, 616, 16, '#ffe27a'); } ctx.restore();
    },
  },
  figures: { // 所有人物並排，方便檢查造型
    update(dt) { ut += dt; S.ut = ut; showcase(Object.keys(LOOKS).filter(k => !/^m\d/.test(k)).map((k, i) => ({ kind: LOOKS[k].sash ? 'hero' : 'voter', type: k, team: k === 'passer' ? NEU : i % 2, x: 66 + i * 115, z: 0, st: params.get('pose') || 'idle' })), dt); },
    draw() { ctx.fillStyle = '#c9a78b'; ctx.fillRect(0, 0, W, H); SHOW.forEach((a, i) => { for (const [y, s, st] of [[270, 1.7, null], [560, 1.2, ['atk1', 'atk3', 'run', 'stun', 'vatk', 'down', 'shoot', 'cheer', 'gaze', 'idle', 'walk'][i]]]) { ctx.save(); ctx.translate(a.x, y); ctx.scale(s, s); let p = a.pose; if (st) p = poseFor({ st, stT: .2, gait: 1, phase: 0 }, ut); drawPuppet(ctx, LOOKS[a.type], p, { team: a.team, t: ut, mood: st === 'stun' ? 'stun' : 'normal' }); ctx.restore(); } text(TYPES[a.type] ? TYPES[a.type].name : a.type === 'chief' ? '里長伯' : a.type === 'h0' ? '我方主將' : '對手主將', a.x, 312, 17, INK); }); },
  },
};

// ---- 主迴圈：固定步長 ----
function step() { sceneT += STEP; wipeT += STEP; if (pressed('KeyM')) { setMuted(!muted); hit.delete('KeyM'); } scenes[scene].update(STEP); hit.clear(); click = null; }
let last, acc = 0;
function tick() { const n = clock.now(); acc += Math.min(n - last, .25); last = n; while (acc >= STEP) { step(); acc -= STEP; } scenes[scene].draw(); drawWipe(); }
function frame() { tick(); requestAnimationFrame(frame); }
function timer() { if (document.visibilityState === 'visible' && clock.now() - last > .1) tick(); }
Object.assign(scenes, LOBBY);
window.game = { auto: false, get scene() { return scene; }, get state() { return state; }, get events() { return events; }, press(c) { hit.add(c); }, hold(c, on) { on ? down.add(c) : down.delete(c); }, step(n = 1, draw = true) { for (let i = 0; i < n; i++) step(); if (draw) scenes[scene].draw(); } };
PROFILE.load(); foeCands = PROFILE.pickFoe(); buildStage(); reset(); S.ut = 0; scene = params.get('scene') || 'title'; if (scene === 'results') { S.votes = [612, 480, 0]; finish(); }
last = clock.now();
if (params.get('manual') === '1') { scenes[scene].update(STEP); scenes[scene].draw(); } else { requestAnimationFrame(frame); setInterval(timer, 50); }
