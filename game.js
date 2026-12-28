// PROTOTYPE - NOT FOR PRODUCTION
// Question: 「打暈對方選民、握手搶過來」的混戰，2 分鐘一局好不好玩？
// Date: 2026-12-28
'use strict';
const params = new URLSearchParams(location.search);
const tune = new Proxy({}, { get: (_, k) => CONFIG[k].value });
const STEP = 1 / 60, W = 1280, H = 720;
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
  const s = Math.min(innerWidth / W, innerHeight / H), r = s * (devicePixelRatio || 1);
  canvas.width = Math.round(W * r); canvas.height = Math.round(H * r);
  canvas.style.width = Math.round(W * s) + 'px'; canvas.style.height = Math.round(H * s) + 'px';
  canvas.style.marginTop = Math.max(0, Math.floor((innerHeight - H * s) / 2)) + 'px';
  VK = r; ctx.setTransform(r, 0, 0, r, 0, 0);
}
addEventListener('resize', fit); fit();
function text(s, x, y, z, c = '#fff', align = 'center', o = null, w = 900) {
  ctx.font = `${w} ${z}px ${FONT}`; ctx.textAlign = align; ctx.textBaseline = 'middle';
  if (o) { ctx.strokeStyle = o; ctx.lineWidth = Math.max(3, z * .2); ctx.lineJoin = 'round'; ctx.strokeText(s, x, y); }
  ctx.fillStyle = c; ctx.fillText(s, x, y);
}
function box(x, y, w, h, r, f, s, lw = 3) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); if (f) { ctx.fillStyle = f; ctx.fill(); } if (s) { ctx.strokeStyle = s; ctx.lineWidth = lw; ctx.stroke(); } }

// ---- 輸入 ----
const down = new Set(), hit = new Set(); let click = null;
const pressed = (...c) => c.some(k => hit.has(k)), held = (...c) => c.some(k => down.has(k));
addEventListener('keydown', e => { startAudio(); if (!e.repeat) { down.add(e.code); hit.add(e.code); } if (['Space', 'Tab'].includes(e.code) || e.code.startsWith('Arrow')) e.preventDefault(); });
addEventListener('keyup', e => down.delete(e.code));
canvas.addEventListener('pointerdown', e => { startAudio(); const r = canvas.getBoundingClientRect(); click = { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H }; });
addEventListener('blur', () => { down.clear(); if (scene === 'play') scene = 'pause'; });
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
  passer: { name: '中間選民', hp: 100, spd: 140, dmg: .9 },
};
const SQUAD = ['boss', 'rider', 'girl', 'elder', 'net', 'net']; // 合計 600 票
const FORMS = [['guard', '防禦'], ['spread', '散開'], ['focus', '集火']];
const DIFFS = [{ n: '輕鬆', think: .42, agg: .5, dmg: .65, block: .1, conv: .55 }, { n: '普通', think: .24, agg: .8, dmg: .9, block: .3, conv: .85 }, { n: '硬派', think: .12, agg: 1, dmg: 1.1, block: .6, conv: 1 }];
let diff = 1, scene, state, S;

function mkActor(o) { return Object.assign({ x: 0, z: 0, y: 0, vx: 0, vz: 0, vy: 0, face: 1, st: 'idle', stT: 0, inv: 0, gait: fx() * 6, phase: fx() * 6, flash: 0, cd: 0, think: rng() * .4, shield: 0, hurtT: .3, combo: 0, buff: 0, big: 1, hitset: null, lastHurt: 9 }, o); }
function reset() {
  seed = Number(params.get('seed')) || CONFIG.seed; if (!params.get('seed') && !params.get('manual')) seed = (Date.now() & 0xffffff);
  S = state = { t: 0, left: tune.match_time, stop: 0, shake: 0, cam: 0, actors: [], props: [], shots: [], parts: [], pops: [], rings: [], box: null, helpT: [5, 5], neutralT: 7, boxT: 14, form: ['spread', 'spread'], stats: [mkStat(), mkStat()], votes: [600, 600], shown: [600, 600], banner: null, tip: 0, night: 0, over: 0, comboN: 0, comboT: 0, score: 0, gained: '', winner: -1 };
  for (const t of [0, 1]) {
    const d = t ? -1 : 1, hx = t ? 1460 : 740;
    S.actors.push(mkActor({ kind: 'hero', type: t ? 'zhi' : 'ming', name: t ? '阿志' : '阿明', team: t, x: hx, z: 120, face: d, hp: tune.hero_hp, max: tune.hero_hp, en: 30, guard: 100, hits: 0, hitsT: 0, run: 0, buf: 0 }));
    SQUAD.forEach((k, i) => S.actors.push(mkActor({ kind: 'voter', type: k, team: t, home: t, slot: i, x: hx - d * (90 + (i % 3) * 62), z: 45 + (i >> 1) * 78 + (i % 2) * 20, face: d, hp: TYPES[k].hp, max: TYPES[k].hp })));
  }
  for (const [x, z] of [[930, 40], [1010, 205], [1200, 30], [1270, 200], [640, 215], [1560, 215], [420, 60], [1780, 60]]) S.props.push({ x, z, y: 0, vx: 0, vy: 0, vz: 0, r: 0, st: 'ground', uses: 0 });
  S.cam = clamp(740 - 560, 0, WORLD - W); beat = beatT = 0; say('開始催票！', '#ffe27a', 1.4);
}
const mkStat = () => ({ stun: 0, conv: 0, ko: 0, best: 0 });
const hero = t => S.actors[t ? 7 : 0];
const set = (a, st) => { a.st = st; a.stT = 0; a.hitset = null; a.did = 0; };
const free = a => a.st === 'idle' || a.st === 'walk' || a.st === 'run';
const active = a => !['stun', 'dead', 'down', 'fall'].includes(a.st);
const recruits = t => S.actors.filter(a => a.type === 'passer' && a.team === t).length;
const heads = t => S.actors.filter(a => a.kind === 'voter' && a.team === t).length, headLead = t => Math.max(0, heads(t) - heads(1 - t));
const desperate = t => S.left <= tune.night_time && S.votes[1 - t] - S.votes[t] > tune.comeback_gap;
function say(s, c, d = 1.6, sub) { S.banner = { s, c, t: d, d, sub }; }
function pop(x, z, y, s, c, z2 = 22) { S.pops.push({ x, z, y, s, c, z2, t: 0 }); }
function burst(x, z, y, n, c, v = 260, kind = 'spark') { for (let i = 0; i < n; i++) { const a = fx() * 6.28, q = v * (.3 + fx() * .7); S.parts.push({ x, z, y, vx: Math.cos(a) * q, vy: Math.sin(a) * q + 60, c, t: 0, d: .25 + fx() * .35, s: 3 + fx() * 5, kind }); } if (S.parts.length > 420) S.parts.splice(0, S.parts.length - 420); }
function talk(a, s) { a.say = s; a.sayT = 1.5; }

// ---- 攻擊判定 ----
function strike(a, o) {
  a.hitset = a.hitset || new Set(); let n = 0;
  for (const b of S.actors) {
    if (b === a || b.team === a.team || a.hitset.has(b)) continue;
    const dx = (b.x - a.x) * a.face;
    if (dx < (o.back || -14) || dx > o.reach || Math.abs(b.z - a.z) > (o.dz || 34) || Math.abs(b.y - a.y) > (o.dy || 70)) continue;
    a.hitset.add(b); if (hurt(b, a, o)) n++;
  }
  return n;
}
function hurt(b, a, o) {
  if (b.inv > 0 || b.st === 'dead' || b.st === 'down' || b.st === 'stun' || b.team === 2) return false;
  const dir = o.dir || a.face, mine = a.kind === 'hero', px = b.x - dir * 12, py = b.y + 58;
  let dmg = o.dmg * (a.team === 1 && mine ? DIFFS[diff].dmg : 1) * (a.buff > 0 ? 1.3 : 1) * (a.rally > 0 ? 1.25 : 1);
  if (mine) a.en = Math.min(100, a.en + tune.energy_per_hit);
  if (b.kind === 'hero') b.en = Math.min(100, b.en + 1.5);
  // 主將防禦
  if (b.kind === 'hero' && b.st === 'defend' && dir !== b.face && !o.unblock) {
    b.guard -= dmg * (o.launch ? 1.5 : 1); b.hp = Math.max(1, b.hp - dmg * .1); b.vx = dir * 90; burst(px, b.z, py, 5, '#bfe8ff', 200); sfx.block();
    if (b.guard <= 0) { b.guard = 100; set(b, 'hurt'); b.hurtT = .9; pop(b.x, b.z, 120, '破防！', '#ffd35c', 28); sfx.heavy(); }
    return true;
  }
  if (mine || b.kind === 'hero') { S.stop = Math.max(S.stop, tune.hitstop * (o.launch ? 1.7 : 1) * (mine ? 1 : .4)); }
  if (mine) S.shake = Math.max(S.shake, o.launch ? 8 : 2.5);
  burst(px, b.z, py, o.launch ? 14 : mine ? 7 : 2, o.launch ? '#ffd35c' : '#fff', o.launch ? 420 : 260); if (mine) S.rings.push({ x: px, z: b.z, y: py, t: 0, d: .16, r: o.launch ? 52 : 30, c: '#fff6d0', star: 1 });
  if (mine || b.kind === 'hero') (o.launch ? sfx.heavy : sfx.hit)(); b.flash = .09; b.lastHurt = 0;
  if (a.team === 0 && mine) { S.comboN = S.comboT > 0 ? S.comboN + 1 : 1; S.comboT = 1.5; S.stats[0].best = Math.max(S.stats[0].best, S.comboN); }
  // 忠誠盾：剛收編的中間選民
  if (b.kind === 'voter' && b.shield > 0) {
    b.shield -= a.type === 'net' ? 2 : 1; b.inv = .3; b.vx = dir * 130; pop(b.x, b.z, 118, '忠誠-1', '#d9e6ff', 18);
    if (b.shield <= 0) { b.team = 2; b.shield = 0; b.hp = b.max; b.inv = .8; set(b, 'idle'); pop(b.x, b.z, 130, '變回中立', '#fff', 22); burst(b.x, b.z, 60, 14, '#d9d9e0'); }
    return true;
  }
  b.hp -= dmg; if (mine || b.kind === 'hero') pop(b.x + fx() * 20 - 10, b.z, 112 + b.y, String(Math.round(dmg)), o.launch ? '#ffd35c' : '#fff', o.launch ? 28 : 20);
  const heavy = b.type === 'boss' ? .55 : 1;
  if (b.kind === 'hero') {
    if (b.hp <= 0) { b.hp = 0; S.stats[a.team].ko++; set(b, 'fall'); b.ko = 1; b.vx = dir * 260; b.vy = 380; b.y = Math.max(b.y, 1); drop(b); sfx.ko(); S.shake = 14; S.stop = .16; say(`${b.name} 被打倒！`, TEAM[a.team].l, 1.4, `${tune.hero_respawn} 秒後回來，快去搶票`); return true; }
    if (!mine && !o.launch) { b.vx += dir * 14; if (b.st === 'convert') { set(b, 'hurt'); b.hurtT = .22; } return true; } // 選民的小拳頭只會打斷握手
    b.hits = b.hitsT > 0 ? b.hits + 1 : 1; b.hitsT = 1.1; if (b.hits >= 4) o = { ...o, launch: 1 };
  }
  if (o.launch) { drop(b); set(b, 'fall'); b.vx = dir * 330 * (o.push || 1) * heavy * tune.knockback; b.vy = 400 * (o.up || 1) * heavy; b.y = Math.max(b.y, 1); b.face = -dir; }
  else { if (b.kind === 'voter' && b.hp <= 0) stun(b, a.team); else if (mine || !b.heavyPose) { if (mine || (b.st !== 'vatk' && b.st !== 'shoot')) { drop(b); set(b, 'hurt'); b.hurtT = mine ? .38 : .16; } b.vx = dir * (mine ? 95 : 40) * heavy * tune.knockback; if (mine) b.face = -dir; } }
  if (b.kind === 'voter' && b.hp <= 0) { b.hp = 0; b.by = a.team; }
  return true;
}
function drop(a) { if (a.holding) { const p = a.holding; a.holding = null; p.st = 'fly'; p.x = a.x; p.z = a.z; p.y = 70; p.vx = 0; p.vy = 80; p.by = null; } }
function stun(b, by) { set(b, 'stun'); b.hp = 0; b.wake = tune.stun_time; b.by = by; if (by < 2) S.stats[by].stun++; sfx.stun(); pop(b.x, b.z, 100, '暈了！', '#ffe27a', 24); }

// ---- 感化 ----
function convertTarget(a) {
  let best = null, bd = 1e9;
  for (const b of S.actors) { if (b.kind !== 'voter' || !(b.st === 'stun' || b.team === 2) || b.y > 0) continue; const dx = Math.abs(b.x - a.x), dz = Math.abs(b.z - a.z); if (dx > 74 || dz > 46) continue; const d = dx + dz * 1.4 + (b.team === a.team ? 40 : 0); if (d < bd) { bd = d; best = b; } }
  return best;
}
function convertNeed(a, b) {
  if (b.team !== a.team && desperate(a.team)) return .04;
  if (b.team === a.team) return .5;
  const t = b.type === 'boss' ? tune.convert_time_boss : b.type === 'elder' ? tune.convert_time_elder : tune.convert_time;
  return Math.max(.3, t - .15 * recruits(a.team)) * (1 + tune.underdog * headLead(a.team));
}
function doConvert(a, b) {
  const own = b.team === a.team, neu = b.team === 2, was = b.type === 'passer';
  b.team = a.team; b.hp = own ? Math.round(b.max * .6) : b.max; b.shield = was && !own ? 3 : 0; b.inv = tune.loyal_time; b.slot = S.actors.filter(q => q.kind === 'voter' && q.team === a.team).length; set(b, 'cheer'); b.cheer = .7;
  burst(b.x, b.z, 60, 22, TEAM[a.team].c, 330, 'paper'); S.rings.push({ x: b.x, z: b.z, y: 4, t: 0, d: .45, r: 90, c: TEAM[a.team].l });
  pop(b.x, b.z, 140, own ? '拉回來了！' : `+${Math.round(b.hp)} 票`, TEAM[a.team].l, own ? 24 : 34); a.en = Math.min(100, a.en + 8); if (!own) S.stats[a.team].conv++;
  talk(b, own ? '我還挺你！' : neu ? '好啦投你！' : ['換人做看看', '我改挺你！', '冰的啦！'][Math.floor(fx() * 3)]);
  a.team === 0 ? sfx.win() : own ? 0 : sfx.lose(); events.push({ type: 'convert', team: a.team });
  if (a.team === 0 && !own) S.tip = Math.max(S.tip, 3);
}

// ---- 主將 ----
function heroStep(a, i, dt) {
  const atk = o => strike(a, o); a.stT += dt; a.en = Math.min(100, a.en + tune.energy_regen * dt); a.hitsT -= dt; a.wcd = Math.max(0, (a.wcd || 0) - dt);
  if (a.st !== 'defend') a.guard = Math.min(100, a.guard + 26 * dt); if (i.attack) a.buf = .2; a.buf -= dt;
  if (a.st === 'dead') { a.wake -= dt; if (a.wake <= 0) { a.x = a.team ? WORLD - 110 : 110; a.z = 90; a.y = 260; a.vy = 0; a.vx = 0; a.hp = a.max; a.inv = 2.4; a.ko = 0; a.face = a.team ? -1 : 1; set(a, 'jump'); a.pose = null; } return; }
  const spd = (a.st === 'run' ? tune.run_speed : tune.walk_speed) * (a.speedy > 0 ? 1.25 : 1);
  const nudge = () => { if (!tune.lane_assist) return; let t = null, d = 130; for (const b of S.actors) if (b.team !== a.team && b.team !== 2 && active(b)) { const dx = (b.x - a.x) * a.face; if (dx > -10 && dx < d && Math.abs(b.z - a.z) < 62) { d = dx; t = b; } } if (t) { a.z += clamp(t.z - a.z, -240 * dt, 240 * dt); if (d > 52) a.x += a.face * 170 * dt; } };
  if (free(a)) {
    const mv = i.mx || i.mz; if (i.mx) a.face = i.mx;
    if (i.run && i.mx) a.run = 1; if (!i.mx) a.run = 0;
    if (i.ult && a.en >= 100) { ult(a); return; }
    if (i.skill) { if (a.en >= tune.wave_cost && a.wcd <= 0) { cast(a); return; } if (a.team === 0 && a.en < tune.wave_cost) pop(a.x, a.z, 130, '氣不夠', '#ffb3a8', 18); }
    if (i.convert && !a.holding) { const b = convertTarget(a); if (b) { set(a, 'convert'); a.goal = b; a.prog = 0; a.face = sgn(b.x - a.x); return; } }
    if (i.defend && !a.holding) { set(a, a.run ? 'roll' : 'defend'); a.combo = ''; if (a.st === 'roll') { a.inv = .34; a.vx = a.face * 470; } return; }
    if (i.jump) { set(a, 'jump'); a.vy = tune.jump_power; a.y = 1; a.vx = i.mx * spd; a.vz = i.mz * spd * .55; sfx.jump(); return; }
    if (a.buf > 0) {
      a.buf = 0;
      if (a.holding) { throwStool(a); return; }
      const near = S.actors.some(b => b.team !== a.team && b.team !== 2 && active(b) && Math.abs(b.x - a.x) < 85 && Math.abs(b.z - a.z) < 40);
      const p = !near && S.props.find(p => p.st === 'ground' && Math.abs(p.x - a.x) < 48 && Math.abs(p.z - a.z) < 34);
      if (p) { p.st = 'held'; a.holding = p; sfx.pick(); return; }
      if (a.run) { set(a, 'dash'); a.vx = a.face * 480; } else set(a, 'atk1'); sfx.swing(); return;
    }
    a.vx = i.mx * spd; a.vz = i.mz * spd * .62; const st = mv ? (a.run ? 'run' : 'walk') : 'idle'; if (a.st !== st) set(a, st); a.gait += dt * (st === 'run' ? 17 : 11.5); return;
  }
  const s = a.st, k = a.stT;
  if (/^atk/.test(s)) {
    const n = +s[3]; a.vx *= .8; a.vz = 0; if (k < .1) nudge(); if (i.mx && k < .05) a.face = i.mx;
    if (k > .06 && k < .17) { if (n === 3) { if (k > .1) atk({ dmg: tune.finisher_damage, reach: 88, launch: 1 }); } else atk({ dmg: tune.jab_damage, reach: 80 }); }
    if (n < 3 && k > .19 && a.buf > 0) { a.buf = 0; if (a.hitset && a.hitset.size || n === 1) { set(a, 'atk' + (n + 1)); sfx.swing(); return; } }
    if (k > (n === 3 ? .4 : .29)) set(a, 'idle');
  } else if (s === 'dash') { a.vz = 0; if (k < .1) nudge(); if (k < .28) atk({ dmg: tune.dash_damage, reach: 78, launch: 1, push: 1.25 }); else a.vx *= .82; if (k > .46) { a.run = 0; set(a, 'idle'); } }
  else if (s === 'jump' || s === 'air') { if (i.mx && s === 'jump') { a.face = i.mx; a.vx += (i.mx * tune.walk_speed - a.vx) * dt * 2.5; } if (s === 'jump' && a.buf > 0) { a.buf = 0; if (a.holding) throwStool(a); else { const v = a.vy; set(a, 'air'); a.vy = v; sfx.swing(); } } if (a.st === 'air' && k < .34) atk({ dmg: tune.air_damage, reach: 76, launch: 1, dy: 85, dz: 40 }); }
  else if (s === 'defend') {
    a.vx *= .8; a.vz = 0; // 經典指令：防＋前＋攻＝音波、防＋上＋攻＝大絕
    if (i.tapX) { a.face = i.tapX; a.combo = 'f'; } if (i.tapUp) a.combo = 'u';
    if (a.buf > 0) { a.buf = 0; if (a.combo === 'u' && a.en >= 100) { ult(a); return; } if (a.combo === 'f' && a.en >= tune.wave_cost) { cast(a); return; } }
    if (i.jump && i.mx) { set(a, 'roll'); a.face = i.mx; a.inv = .34; a.vx = i.mx * 470; return; }
    if (!i.defend && k > .12) set(a, 'idle');
  } else if (s === 'roll') { a.vx *= .975; a.vz = i.mz * 120; if (k > .42) { a.run = 0; set(a, 'idle'); } }
  else if (s === 'cast') { a.vx *= .8; a.vz = 0; if (k < .1) nudge(); if (k > .15 && !a.did) { a.did = 1; S.shots.push({ kind: 'wave', x: a.x + a.face * 52, z: a.z, y: 62, vx: a.face * 620, team: a.team, by: a, t: 0, life: 1.15, set: new Set() }); sfx.wave(); a.vx = -a.face * 90; } if (k > .42) set(a, 'idle'); }
  else if (s === 'ult') { a.vx = a.vz = 0; a.inv = .2; if (k > .36 && !a.did) { a.did = 1; ultHit(a); } if (k > .9) set(a, 'idle'); }
  else if (s === 'throw') { a.vx *= .85; if (k > .3) set(a, 'idle'); }
  else if (s === 'hurt') { a.vx *= .9; a.vz = 0; if (k > a.hurtT) set(a, 'idle'); }
  else if (s === 'convert') {
    a.vx = a.vz = 0; const b = a.goal, ok = b && i.convert && (b.st === 'stun' || b.team === 2) && Math.abs(b.x - a.x) < 95 && Math.abs(b.z - a.z) < 62;
    if (!ok) { set(a, 'idle'); return; }
    a.need = convertNeed(a, b); a.prog += dt; b.hold = .1; if (a.prog >= a.need) { doConvert(a, b); set(a, 'idle'); }
  } else if (s === 'down') { a.vx *= .8; if (k > (a.ko ? .8 : .42)) { if (a.ko) { set(a, 'dead'); a.wake = tune.hero_respawn; burst(a.x, a.z, 30, 20, '#fff', 200, 'puff'); } else { set(a, 'idle'); a.inv = .75; a.hits = 0; } } }
}
function cast(a) { a.en -= tune.wave_cost; a.wcd = .7; set(a, 'cast'); talk(a, a.team ? '太離譜了！' : '拜託拜託！'); }
function ult(a) { a.en = 0; set(a, 'ult'); a.inv = .5; talk(a, '凍蒜！'); say(a.team ? '阿志：凍蒜！！' : '阿明：凍蒜！！', TEAM[a.team].l, 1.1); S.stop = .12; drop(a); }
function ultHit(a) {
  sfx.ult(); S.shake = 18; for (let i = 0; i < 3; i++) S.rings.push({ x: a.x, z: a.z, y: 10, t: -i * .08, d: .55, r: 330, c: i % 2 ? '#fff' : TEAM[a.team].c }); burst(a.x, a.z, 70, 46, TEAM[a.team].c, 640, 'paper');
  for (const b of S.actors) { const d = Math.hypot(b.x - a.x, (b.z - a.z) * 1.5); if (b.team !== a.team && d < 290) hurt(b, a, { dmg: tune.ult_damage, launch: 1, dir: sgn(b.x - a.x), push: 1.25, up: 1.25, unblock: 1 }); if (b.team === a.team && b.kind === 'voter' && d < 460) b.rally = 6; }
}
function throwStool(a) { const p = a.holding; a.holding = null; set(a, 'throw'); Object.assign(p, { st: 'fly', by: a, x: a.x + a.face * 20, z: a.z, y: 92, vx: a.face * 720 + a.vx * .3, vy: 60, set: new Set() }); let t = null, d = 560; for (const b of S.actors) if (b.team !== a.team && b.team !== 2 && active(b)) { const dx = (b.x - a.x) * a.face; if (dx > 30 && dx < d && Math.abs(b.z - a.z) < 70) { d = dx; t = b; } } p.vz = t ? (t.z - a.z) / (d / 720) : 0; sfx.swing(); }

// ---- 選民 AI ----
function voterStep(a, dt) {
  const T = TYPES[a.type]; a.stT += dt; a.cd -= dt; a.think -= dt; a.rally = Math.max(0, (a.rally || 0) - dt); if (a.hold > 0) a.hold -= dt;
  const k = a.stT;
  if (a.st === 'stun') { a.vx *= .85; a.vz = 0; if (!(a.hold > 0)) a.wake -= dt; if (a.wake <= 0) { a.hp = Math.round(a.max * tune.wake_hp); a.inv = 1; set(a, 'idle'); pop(a.x, a.z, 110, '醒了', '#fff', 18); } return; }
  if (a.st === 'hurt') { a.vx *= .88; a.vz = 0; if (k > a.hurtT) set(a, 'idle'); return; }
  if (a.st === 'down') { a.vx *= .8; a.vz = 0; if (a.hp <= 0) { if (k > .2) stun(a, a.by); } else if (k > .5) { set(a, 'idle'); a.inv = .5; } return; }
  if (a.st === 'fall') return;
  if (a.st === 'cheer') { a.vx = a.vz = 0; if (k > (a.cheer || .7)) set(a, 'idle'); return; }
  if (a.st === 'vatk') { a.vx *= .8; a.vz = 0; if (k > .18 && k < .28) strike(a, { dmg: tune.voter_damage * T.dmg * (T.heavy ? 1 : hero(a.team).lastHurt < 2 && a.type !== 'elder' ? 1.3 : 1), reach: 62, dz: 30 }); if (k > .45) set(a, 'idle'); return; }
  if (a.st === 'shoot') { a.vx = a.vz = 0; if (k > .2 && !a.did) { a.did = 1; S.shots.push({ kind: 'key', x: a.x + a.face * 28, z: a.z, y: 58, vx: a.face * 380, team: a.team, by: a, t: 0, life: 1, set: new Set(), ch: '讚噓嗆推酸'[Math.floor(fx() * 5)] }); } if (k > .45) set(a, 'idle'); return; }
  let gx = a.x, gz = a.z, sp = T.spd;
  if (a.team === 2) { if (a.hold > 0) { a.vx = a.vz = 0; set(a, 'idle'); return; } if (a.think <= 0) { a.think = 1.5 + rng() * 2; a.wx = clamp(a.x + (rng() - .5) * 260, 130, WORLD - 130); a.wz = 30 + rng() * 190; } gx = a.wx ?? gx; gz = a.wz ?? gz; sp = 55; }
  else {
    const L = hero(a.team), f = S.form[a.team], lead = L.st === 'dead' ? { x: WORLD / 2 - (a.team ? -140 : 140), z: 125, face: a.team ? -1 : 1 } : L;
    if (L.lastHurt < 1.5 && (a.type === 'rider' || a.type === 'girl')) sp *= 1.3; if (a.rally > 0) sp *= 1.3; if (L.speedy > 0) sp *= 1.25;
    if (a.think <= 0) {
      a.think = .35 + rng() * .3; a.tgt = null; let best = 1e9; const rng2 = f === 'guard' ? 150 : f === 'spread' ? 430 : 620;
      const mob = S.actors.filter(q => q.team === a.team && q.kind === 'voter' && q.tgt && q.tgt.kind === 'hero').length;
      for (const b of S.actors) { if (b.team === a.team || b.team === 2 || !active(b)) continue; if (b.kind === 'hero' && mob >= 3) continue; const d = Math.hypot(b.x - a.x, (b.z - a.z) * 1.4), hd = Math.abs(b.x - lead.x); if (hd > rng2 || d > rng2 + 60) continue; let sc = d; if (f === 'focus') sc = Math.abs(b.x - lead.x) + Math.abs(b.z - lead.z) + b.hp * .5 - (b === L.lock ? 500 : 0) + (b.kind === 'hero' ? 160 : 0); if (sc < best) { best = sc; a.tgt = b; } }
    }
    const b = a.tgt;
    if (b && active(b) && b.team !== a.team && b.team !== 2) {
      const d = sgn(a.x - b.x), rg = T.ranged ? 215 : 46; gx = b.x + d * rg; gz = b.z + (T.ranged ? 0 : ((a.slot % 3) - 1) * 9);
      if (Math.abs(b.x - a.x) < (T.ranged ? 330 : 60) && Math.abs(b.z - a.z) < (T.ranged ? 20 : 26)) { a.face = sgn(b.x - a.x); if (a.cd <= 0) { a.cd = tune.voter_cooldown * (1 + tune.underdog * headLead(a.team)) * (.8 + rng() * .5) * (a.rally > 0 ? .6 : 1); a.vx = 0; set(a, T.ranged ? 'shoot' : 'vatk'); return; } if (Math.abs(gx - a.x) < 30) { a.vx = a.vz = 0; if (a.st !== 'idle') set(a, 'idle'); return; } }
    } else {
      const n = a.slot % 8, an = n * .785 + .4; if (f === 'guard') { gx = lead.x + Math.cos(an) * 92; gz = lead.z + Math.sin(an) * 58; } else { gx = lead.x - lead.face * (70 + (n % 3) * 58); gz = 25 + ((n * 47) % 200); }
    }
  }
  gz = clamp(gz, 4, DEPTH - 4); gx = clamp(gx, 60, WORLD - 60); const dx = gx - a.x, dz = gz - a.z, d = Math.hypot(dx, dz);
  if (d < 13) { a.vx = a.vz = 0; if (a.st !== 'idle') set(a, 'idle'); if (a.team < 2 && !a.tgt) a.face = a.team ? -1 : 1; return; }
  if (d > 260) sp *= 1.45; a.vx = dx / d * sp; a.vz = dz / d * sp * .8; if (Math.abs(a.vx) > 14) a.face = sgn(a.vx); if (a.st !== 'walk') set(a, 'walk'); a.gait += dt * sp / 15;
}

// ---- 電腦主將 ----
const NONE = { mx: 0, mz: 0 };
function aiHero(a, dt) {
  const D = DIFFS[a.team ? diff : 1], i = { ...NONE }, foe = hero(1 - a.team); a.think -= dt; const go = a.think <= 0; if (go) a.think = D.think * (.7 + rng() * .6);
  if (a.st === 'convert') { i.convert = !(foe.st !== 'dead' && Math.abs(foe.x - a.x) < 80 && Math.abs(foe.z - a.z) < 30 && /atk|dash/.test(foe.st) && go && rng() < D.block); return i; }
  if (a.st === 'defend') { i.defend = a.stT < .45; return i; }
  if (go || !a.plan) {
    let best = 1e9; a.plan = null;
    for (const b of S.actors) {
      if (b === a || b.kind === 'hero' && !active(b)) continue; const d = Math.hypot(b.x - a.x, (b.z - a.z) * 1.4);
      if (b.kind === 'voter' && (b.st === 'stun' || b.team === 2) && b.y <= 0) { if (rng() > D.conv) continue; if (b.st === 'stun' && !desperate(a.team) && d / 215 + convertNeed(a, b) > b.wake + .6) continue; const danger = foe.st !== 'dead' && Math.abs(foe.x - b.x) < 110 ? 130 : 0; const sc = d * .75 - 130 + danger + (b.team === a.team ? 60 : 0); if (sc < best && d < 900) { best = sc; a.plan = { c: 1, b }; } }
      else if (b.team !== a.team && b.team !== 2 && active(b)) { const sc = d + b.hp * .9 + (b.kind === 'hero' ? 70 - (D.agg * 60) : 0); if (sc < best) { best = sc; a.plan = { b }; } }
    }
    if (S.box && S.box.y <= 0 && Math.abs(S.box.x - a.x) < 380 && rng() < D.agg * .7) a.plan = { box: 1, b: S.box };
    const gap = S.votes[a.team] - S.votes[1 - a.team]; S.form[a.team] = gap > 250 && S.left < 40 ? 'guard' : a.plan && a.plan.b.hp < 70 ? 'focus' : 'spread';
  }
  const p = a.plan; if (!p) return i; const b = p.b, dx = b.x - a.x, dz = b.z - a.z, ax = Math.abs(dx), az = Math.abs(dz);
  if (p.box) { i.mx = ax > 12 ? sgn(dx) : 0; i.mz = az > 8 ? sgn(dz) : 0; return i; }
  if (p.c) { if (ax < 62 && az < 34) { i.convert = 1; return i; } i.mx = ax > 45 ? sgn(dx) : 0; i.mz = az > 14 ? sgn(dz) : 0; i.run = ax > 200; return i; }
  if (go) {
    if (/atk|dash/.test(foe.st) && Math.abs(foe.x - a.x) < 100 && Math.abs(foe.z - a.z) < 36 && foe.face === sgn(a.x - foe.x) && rng() < D.block) { a.face = -foe.face; i.defend = 1; return i; }
    const crowd = S.actors.filter(q => q.team === 1 - a.team && active(q) && Math.hypot(q.x - a.x, (q.z - a.z) * 1.5) < 250).length;
    if (a.en >= 100 && crowd >= 3) { i.ult = 1; return i; }
    if (a.en >= 50 && a.en < 90 && ax > 130 && ax < 480 && az < 22 && rng() < D.agg * .5) { a.face = sgn(dx); i.mx = a.face; i.skill = 1; return i; }
  }
  if (a.st === 'run' && ax < 120 && az < 26 && rng() < .2 * D.agg) i.attack = 1;
  if (ax < 82 && az < 26) { if (sgn(dx) !== a.face && free(a)) i.mx = sgn(dx); if (free(a) ? go && rng() < D.agg : a.stT > .15 && rng() < .25 * D.agg) i.attack = 1; if (free(a) && ax < 40) i.mx = -sgn(dx) * 0; }
  else { i.mx = ax > 60 ? sgn(dx) : 0; i.mz = az > 10 ? sgn(dz) : 0; i.run = ax > 260; }
  return i;
}
// ---- 玩家 ----
const tap = { l: -9, r: -9 };
function player(a) {
  const L = held('ArrowLeft', 'KeyA'), R = held('ArrowRight', 'KeyD'), U = held('ArrowUp', 'KeyW'), Dn = held('ArrowDown', 'KeyS'); const pl = pressed('ArrowLeft', 'KeyA'), pr = pressed('ArrowRight', 'KeyD'); let run = held('ShiftLeft', 'ShiftRight');
  if (pl) { if (S.t - tap.l < .28) run = 1; tap.l = S.t; tap.r = -9; } if (pr) { if (S.t - tap.r < .28) run = 1; tap.r = S.t; tap.l = -9; }
  ['Digit1', 'Digit2', 'Digit3'].forEach((k, i) => { if (pressed(k)) setForm(i); }); if (pressed('KeyQ')) setForm((FORMS.findIndex(f => f[0] === S.form[0]) + 1) % 3);
  return { mx: (R ? 1 : 0) - (L ? 1 : 0), mz: (Dn ? 1 : 0) - (U ? 1 : 0), run, attack: pressed('KeyJ'), jump: pressed('KeyK'), defend: held('KeyL'), skill: pressed('KeyU'), ult: pressed('KeyI'), convert: held('Space', 'KeyO'), tapX: pl ? -1 : pr ? 1 : 0, tapUp: pressed('ArrowUp', 'KeyW') };
}
function setForm(i) { S.form[0] = FORMS[i][0]; const h = hero(0); if (h.st !== 'dead') talk(h, ['圍過來！', '散開打！', '集火那個！'][i]); sfx.pick(); if (S.tip === 3) S.tip = 4; for (const a of S.actors) if (a.team === 0 && a.kind === 'voter') { a.think = 0; a.tgt = null; } }

// ---- 物件 ----
const ITEMS = [['水庫水', '主將回血 40%', '#6fd0ff'], ['萊牛', '10 秒攻擊 +30%', '#ff9d8a'], ['愛心便當', '全隊加速 8 秒', '#ffe07a']];
function worldStep(dt) {
  for (const p of S.shots) {
    p.t += dt; p.x += p.vx * dt; const w = p.kind === 'wave';
    if (w && fx() < .5) S.parts.push({ x: p.x - sgn(p.vx) * 20, z: p.z, y: p.y + fx() * 40 - 20, vx: -p.vx * .1, vy: 0, c: TEAM[p.team].l, t: 0, d: .25, s: 5, kind: 'spark' });
    for (const b of S.actors) { if (b.team === p.team || p.set.has(b) || Math.abs(b.x - p.x) > (w ? 44 : 24) || Math.abs(b.z - p.z) > (w ? 40 : 24) || b.y > 90) continue; p.set.add(b); if (hurt(b, p.by, w ? { dmg: tune.wave_damage, launch: 1, dir: sgn(p.vx), push: .9, up: .75 } : { dmg: tune.voter_damage * 1.2, dir: sgn(p.vx) }) && !w) p.t = 9; }
  }
  S.shots = S.shots.filter(p => p.t < p.life && p.x > -60 && p.x < WORLD + 60);
  for (const p of S.props) {
    if (p.st === 'fly') {
      p.x += p.vx * dt; p.z = clamp(p.z + (p.vz || 0) * dt, 2, DEPTH); p.vy -= 700 * dt; p.y += p.vy * dt; p.r += p.vx * dt * .02; if (p.x < 30 || p.x > WORLD - 30) p.vx *= -.4;
      if (p.by && Math.abs(p.vx) > 200) for (const b of S.actors) { if (b.team === p.by.team || p.set.has(b) || Math.abs(b.x - p.x) > 42 || Math.abs(b.z - p.z) > 36 || Math.abs(b.y + 45 - p.y) > 65) continue; p.set.add(b); if (hurt(b, p.by, { dmg: tune.stool_damage, launch: 1, dir: sgn(p.vx) })) { if (p.set.size >= 2) { p.vx *= -.25; p.vy = 180; p.vz = 0; } } }
      if (p.y <= 0) { p.y = 0; if (Math.abs(p.vy) > 160) { p.vy *= -.35; p.vx *= .5; p.vz = 0; } else { p.st = 'ground'; p.r = 0; p.by = null; } }
    }
  }
  S.neutralT -= dt; if (S.neutralT <= 0) { S.neutralT = tune.neutral_every; const n = 1 + (rng() < .5 ? 1 : 0), have = S.actors.filter(a => a.team === 2).length, sd = rng() < .5 ? 0 : 1; if (S.actors.length < 27) for (let j = 0; j < n && have + j < 6; j++) { const L = (j + sd) % 2; S.actors.push(mkActor({ kind: 'voter', type: 'passer', team: 2, slot: 6, calm: 1, x: L ? 190 : WORLD - 190, z: 60 + rng() * 140, hp: 100, max: 100 })); pop(L ? 190 : WORLD - 190, 100, 140, '中間選民來了', '#fff', 20); } }
  for (const t of [0, 1]) { // 宣傳車補人：不讓任何一邊被清空
    const n = S.actors.filter(a => a.kind === 'voter' && a.team === t && a.st !== 'stun').length;
    if (n >= tune.reinforce_below) { S.helpT[t] = Math.max(S.helpT[t], tune.reinforce_every * .5); continue; }
    S.helpT[t] -= dt; if (S.helpT[t] > 0 || S.actors.length >= 27) continue; S.helpT[t] = tune.reinforce_every;
    const k = ['rider', 'girl', 'elder', 'net'][Math.floor(rng() * 4)], x = t ? WORLD - 120 : 120; S.actors.push(mkActor({ kind: 'voter', type: k, team: t, slot: n + 1, x, z: 80, face: t ? -1 : 1, hp: TYPES[k].hp, max: TYPES[k].hp, inv: 2, sayT: 1.5, say: '我來挺你！' }));
    if (t === 0) say('鐵票趕來支援！', TEAM[0].l, 1.2);
  }
  S.boxT -= dt; if (S.boxT <= 0 && !S.box) { S.boxT = tune.airdrop_every; S.box = { x: WORLD / 2 + (rng() - .5) * 240, z: 60 + rng() * 130, y: 520, k: Math.floor(rng() * 3), hp: 999 }; }
  const b = S.box; if (b) { b.y = Math.max(0, b.y - 170 * dt); if (b.y <= 0) for (const t of [0, 1]) { const h = hero(t); if (S.box && active(h) && h.y < 30 && Math.abs(h.x - b.x) < 42 && Math.abs(h.z - b.z) < 32) { S.box = null; const it = ITEMS[b.k]; pop(h.x, h.z, 150, `${it[0]}！${it[1]}`, it[2], 24); sfx.item(); burst(h.x, h.z, 60, 20, it[2]); if (b.k === 0) h.hp = Math.min(h.max, h.hp + h.max * .4); else if (b.k === 1) h.buff = 10; else h.speedy = 8; } } }
}
function physics(a, dt) {
  a.inv = Math.max(0, a.inv - dt); a.flash -= dt; a.lastHurt += dt; a.buff = Math.max(0, (a.buff || 0) - dt); a.speedy = Math.max(0, (a.speedy || 0) - dt); if (a.sayT) a.sayT = Math.max(0, a.sayT - dt); a.big += ((a.buff > 0 ? 1.2 : 1) - a.big) * dt * 8;
  if (a.st === 'dead') return;
  a.x += a.vx * dt; a.z += a.vz * dt;
  if (a.y > 0 || a.vy > 0) { a.vy -= tune.gravity * dt * (a.st === 'fall' ? .72 : 1); a.y += a.vy * dt; if (a.y <= 0) { a.y = 0; if (a.st === 'fall') { if (a.vy < -330 && !a.bounced) { a.bounced = 1; a.vy = 170; a.y = 1; a.vx *= .55; burst(a.x, a.z, 4, 5, '#e8d3bd', 120, 'puff'); } else { a.bounced = 0; a.vy = 0; set(a, 'down'); } } else { a.vy = 0; if (a.st === 'jump' || a.st === 'air') { set(a, 'idle'); a.vx = 0; burst(a.x, a.z, 3, 4, '#e8d3bd', 90, 'puff'); } } } }
  else if (a.st === 'fall') set(a, 'down');
  if (a.st === 'fall') a.vz = 0; if (a.x < 40 || a.x > WORLD - 40) { a.x = clamp(a.x, 40, WORLD - 40); if (a.st === 'fall') a.vx *= -.4; } a.z = clamp(a.z, 0, DEPTH);
}
function crowd() { // 厚實碰撞：站著的人會互相推擠
  const A = S.actors; for (let i = 0; i < A.length; i++) for (let j = i + 1; j < A.length; j++) { const a = A[i], b = A[j]; if (a.y > 20 || b.y > 20 || a.st === 'roll' || b.st === 'roll' || !active(a) || !active(b)) continue; const dx = b.x - a.x, dz = (b.z - a.z) * 1.7, d = Math.hypot(dx, dz) || .1, m = 34; if (d >= m) continue; const p = (m - d) * .22, wa = b.type === 'boss' ? 1.4 : a.type === 'boss' ? .6 : a.kind === 'hero' ? .5 : 1, wb = a.type === 'boss' ? 1.4 : b.type === 'boss' ? .6 : b.kind === 'hero' ? .5 : 1; a.x -= dx / d * p * wa; b.x += dx / d * p * wb; a.z -= dz / d * p * wa * .5; b.z += dz / d * p * wb * .5; }
}
function count() { const v = [0, 0]; for (const a of S.actors) if (a.kind === 'voter' && a.team < 2 && a.st !== 'stun') v[a.team] += Math.ceil(a.hp); S.votes = v; for (const t of [0, 1]) S.shown[t] += (v[t] - S.shown[t]) * .14; }
function fxStep(dt) {
  for (const p of S.parts) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy -= (p.kind === 'paper' ? 420 : p.kind === 'puff' ? -40 : 700) * dt; if (p.kind === 'paper') { p.vx *= .97; p.vy = Math.max(p.vy, -110); } if (p.y < 0) { p.y = 0; p.vy = 0; p.vx *= .8; } } S.parts = S.parts.filter(p => p.t < p.d * (p.kind === 'paper' ? 2.4 : 1));
  for (const p of S.pops) p.t += dt; S.pops = S.pops.filter(p => p.t < .95); for (const r of S.rings) r.t += dt; S.rings = S.rings.filter(r => r.t < r.d); S.shake = Math.max(0, S.shake - 40 * dt); if (S.banner && (S.banner.t -= dt) <= 0) S.banner = null;
}
function playStep(dt) {
  if (S.stop > 0) { S.stop -= dt; fxStep(dt * .3); if (pressed('KeyJ')) hero(0).buf = .2; return; }
  if (S.over > 0) { S.over -= dt; fxStep(dt); for (const a of S.actors) { ease(a, dt, S.t); } if (S.over <= 0) finish(); return; }
  const pre = Math.ceil(S.left); S.t += dt; S.left = Math.max(0, S.left - dt); const night = S.left <= tune.night_time; S.night = clamp(S.night + (night ? dt : -dt) * .6, 0, 1); music(dt, night);
  if (pre > tune.night_time && Math.ceil(S.left) <= tune.night_time) { sfx.gong(); say('選前之夜！', '#ffb35c', 2.2, `落後 ${tune.comeback_gap} 票以上：握手瞬間感化`); }
  if (S.left <= 10 && Math.ceil(S.left) !== pre) sfx.tick();
  const h = hero(0), inp = window.game.auto ? aiHero(h, dt) : player(h);
  // 新手提示推進
  if (S.tip === 0 && S.stats[0].best >= 3) S.tip = 1; if (S.tip === 1 && S.actors.some(a => a.team === 1 && a.st === 'stun')) S.tip = 2; if (S.tip === 4 && S.t > 45) S.tip = 5;
  h.lock = null; let ld = 1e9; for (const b of S.actors) if (b.team === 1 && active(b)) { const d = Math.abs(b.x - h.x) + Math.abs(b.z - h.z) + (b.lastHurt < 1.5 ? -200 : 0) + (b.kind === 'hero' ? 120 : 0); if (d < ld) { ld = d; h.lock = b; } }
  for (const a of S.actors) { if (a.kind === 'hero') { if (a.st === 'fall') a.stT += dt; else heroStep(a, a.team ? aiHero(a, dt) : inp, dt); } else { if (a.st === 'fall') a.stT += dt; voterStep(a, dt); } physics(a, dt); ease(a, dt, S.t); a.calm = a.team === 2; }
  crowd(); worldStep(dt); count(); fxStep(dt); S.comboT -= dt;
  const tx = clamp(h.x + h.face * 70 - W / 2, 0, WORLD - W); S.cam += (tx - S.cam) * (1 - Math.exp(-dt * 4.5)); S.score = S.votes[0];
  if (S.left <= 0) { S.over = 1.5; say('投票截止！', '#ffe27a', 1.5, '開始開票'); sfx.gong(); }
}
function finish() {
  const [a, b] = S.votes; S.winner = a === b ? -1 : a > b ? 0 : 1; S.rt = 0; S.gained = S.winner === 0 ? '當選！' : S.winner === 1 ? '惜敗！' : '平手，重新驗票！'; scene = 'results'; S.winner === 0 ? sfx.win() : sfx.lose();
  const lines = S.winner === 0 ? ['感謝鄉親相挺！|今晚請大家喝珍奶！', '這份榮耀屬於大家，|明天立刻上工！', '慶祝今晚就好，|明天準時開工！'] : ['不是我們輸了，|是對手太會握手！', '我們虛心接受結果，|下次再戰！', '嘖。|（推麥克風離開）']; S.quote = lines[Math.floor(rng() * 3)].split('|');
}

// ---- 畫面 ----
const sy = z => FLOOR + z;
function mood(a) { return a.st === 'stun' ? 'stun' : ['hurt', 'fall', 'down'].includes(a.st) ? 'hurt' : a.st === 'cheer' || a.st === 'convert' ? 'happy' : a.st === 'sad' ? 'sad' : a.kind === 'hero' || a.tgt || /atk|shoot/.test(a.st) ? 'angry' : 'normal'; }
function drawActor(a, t) {
  if (a.st === 'dead') return; if (!a.pose) ease(a, 1, t); const x = a.x, y = sy(a.z) - a.y;
  ctx.save(); ctx.translate(x, y); ctx.scale(a.face, 1);
  if (a.inv > 0 && a.kind === 'hero' && a.st !== 'roll' && a.st !== 'ult' && Math.floor(t * 20) % 2) ctx.globalAlpha = .45;
  if (a.flash > 0) ctx.filter = 'brightness(2.1)';
  drawPuppet(ctx, LOOKS[a.type], a.pose, { team: a.team, t: t + a.phase, mood: mood(a), prop: propFor(ctx, a), big: a.big }); ctx.restore();
  if (a.holding) drawStool(ctx, x + a.face * 2, y - 116 + a.pose.hy, 0);
  if (a.kind === 'voter' && a.inv > .4 && a.team < 2) { ctx.strokeStyle = TEAM[a.team].l; ctx.globalAlpha = .55 + Math.sin(t * 12) * .25; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(x, y - 48, 38, 56, 0, 0, 7); ctx.stroke(); ctx.globalAlpha = 1; }
}
function drawTags(a, t) {
  if (a.st === 'dead') return; const x = a.x, y = sy(a.z) - a.y;
  if (a.kind === 'voter' && a.st === 'stun') {
    for (let i = 0; i < 3; i++) { const an = t * 4 + i * 2.1; text(i % 2 ? '?' : '!', x + Math.cos(an) * 24, y - 82 + Math.sin(an) * 7, 20, '#ffe27a', 'center', INK); }
    const f = clamp(a.wake / tune.stun_time, 0, 1); box(x - 25, y - 106, 50, 8, 4, INK); box(x - 23, y - 104, 46 * f, 4, 2, '#ffe27a');
  } else if (a.kind === 'voter') {
    const top = y - 112; box(x - 25, top, 50, 9, 4, INK); if (a.team < 2) box(x - 23, top + 2, Math.max(2, 46 * a.hp / a.max), 5, 2, TEAM[a.team].c); text(a.team === 2 ? '中立' : Math.ceil(a.hp), x, top - 9, 15, '#fff', 'center', INK);
    for (let i = 0; i < a.shield; i++) { ctx.save(); ctx.translate(x - 12 + i * 12, top - 27); shp(ctx, '#ffd35c', g => { g.moveTo(-5, -5); g.lineTo(5, -5); g.lineTo(5, 1); g.lineTo(0, 6); g.lineTo(-5, 1); g.closePath(); }, 1.8); ctx.restore(); }
  } else if (a.team === 0) { const by = y - (a.holding ? 172 : 142) + Math.sin(t * 5) * 3; shp(ctx, '#ffe27a', g => { g.moveTo(x - 10, by - 6); g.lineTo(x + 10, by - 6); g.lineTo(x, by + 7); g.closePath(); }, 2.6); }
  if (a.sayT > 0) { ctx.font = `900 18px ${FONT}`; const w = ctx.measureText(a.say).width + 22, yy = y - (a.kind === 'hero' ? 172 : 146); box(x - w / 2, yy - 16, w, 31, 9, '#fffdf4', INK, 2.6); text(a.say, x, yy, 18, INK); }
  if (a.st === 'convert' && a.goal) { const b = a.goal, q = clamp(a.prog / (a.need || 1), 0, 1), bx = (a.x + b.x) / 2, by = Math.min(sy(a.z), sy(b.z)) - 138; box(bx - 46, by - 9, 92, 18, 9, INK); box(bx - 43, by - 6, 86 * q, 12, 6, TEAM[a.team].c); text('感化中', bx, by - 22, 17, '#fff', 'center', INK); }
}
function drawWorld(t) {
  const sh = S.shake, cx = S.cam + (sh ? (fx() - .5) * sh : 0), cy = sh ? (fx() - .5) * sh * .6 : 0;
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.clip(); ctx.translate(0, cy); drawStage(ctx, clamp(cx, 0, WORLD - W), S.night); ctx.translate(-cx, 0);
  const vis = S.actors.filter(a => a.st !== 'dead' && a.x > cx - 120 && a.x < cx + W + 120);
  for (const a of vis) { const q = 1 / (1 + a.y / 160), y = sy(a.z); ctx.fillStyle = 'rgba(45,20,45,.34)'; ctx.beginPath(); ctx.ellipse(a.x, y + 2, 25 * q * (a.type === 'boss' ? 1.25 : 1), 8 * q, 0, 0, 7); ctx.fill(); if (a.st !== 'stun') { ctx.strokeStyle = TEAM[a.team].c; ctx.lineWidth = a.kind === 'hero' ? 4 : 2.4; ctx.beginPath(); ctx.ellipse(a.x, y + 2, a.kind === 'hero' ? 33 : 25, a.kind === 'hero' ? 11 : 8, 0, 0, 7); ctx.stroke(); } }
  for (const r of S.rings) if (!r.star && r.t > 0) { const k = r.t / r.d; ctx.globalAlpha = 1 - k; ctx.strokeStyle = r.c; ctx.lineWidth = 12 * (1 - k) + 2; ctx.beginPath(); ctx.ellipse(r.x, sy(r.z) - r.y, r.r * k, r.r * k * .42, 0, 0, 7); ctx.stroke(); ctx.globalAlpha = 1; }
  const L = [...vis.map(a => ({ z: a.z, f: () => drawActor(a, t) })), ...S.props.filter(p => p.st !== 'held').map(p => ({ z: p.z - .5, f: () => { ctx.fillStyle = 'rgba(45,20,45,.3)'; ctx.beginPath(); ctx.ellipse(p.x, sy(p.z) + 1, 19, 6, 0, 0, 7); ctx.fill(); drawStool(ctx, p.x, sy(p.z) - p.y, p.r); } })), ...S.shots.map(p => ({ z: p.z + .5, f: () => drawShot(p) }))];
  if (S.box) L.push({ z: S.box.z, f: () => drawBox(S.box, t) }); L.sort((a, b) => a.z - b.z).forEach(o => o.f());
  for (const r of S.rings) if (r.star) { const k = r.t / r.d; ctx.save(); ctx.translate(r.x, sy(r.z) - r.y); ctx.rotate(r.x); ctx.globalAlpha = 1 - k * .6; shp(ctx, r.c, g => { for (let i = 0; i < 16; i++) { const q = (i % 2 ? .42 : 1) * r.r * (.5 + k * .6), an = i * .3927; g.lineTo(Math.cos(an) * q, Math.sin(an) * q); } g.closePath(); }, 2.4); ctx.restore(); }
  for (const p of S.parts) { const k = p.t / (p.d * (p.kind === 'paper' ? 2.4 : 1)); ctx.globalAlpha = 1 - k; ctx.fillStyle = p.c; const y = sy(p.z) - p.y; if (p.kind === 'paper') { ctx.save(); ctx.translate(p.x, y); ctx.rotate(p.t * 7 + p.s); ctx.fillRect(-5, -3.5, 10, 7 * Math.abs(Math.cos(p.t * 8)) + 1); ctx.restore(); } else { ctx.beginPath(); ctx.arc(p.x, y, p.kind === 'puff' ? p.s * (1 + k * 2) : p.s * (1 - k), 0, 7); ctx.fill(); } } ctx.globalAlpha = 1;
  for (const a of [...vis].sort((a, b) => a.z - b.z)) drawTags(a, t);
  const h = hero(0); if (free(h) && scene === 'play') { const b = convertTarget(h); if (b) { const bx = b.x, by = sy(b.z) - 150 + Math.sin(t * 8) * 3, s = b.team === 0 ? '拉回來' : '握手感化'; box(bx - 74, by - 18, 148, 35, 10, '#fff5cf', INK, 3); box(bx - 67, by - 11, 52, 22, 5, INK); text('空白鍵', bx - 41, by, 14, '#fff'); text(s, bx + 27, by, 18, '#a3231f'); } }
  for (const p of S.pops) { const k = p.t / .95; ctx.globalAlpha = k > .7 ? (1 - k) / .3 : 1; text(p.s, p.x, sy(p.z) - p.y - 42 * (1 - (1 - k) ** 3), p.z2 * (k < .12 ? 1.45 - k * 3.7 : 1), p.c, 'center', INK); ctx.globalAlpha = 1; }
  ctx.restore();
}
function drawShot(p) {
  const y = sy(p.z) - p.y, d = sgn(p.vx); ctx.save(); ctx.translate(p.x, y); ctx.scale(d, 1);
  if (p.kind === 'wave') { const c = TEAM[p.team]; for (let i = 0; i < 4; i++) { ctx.strokeStyle = i ? c.c : '#fff'; ctx.globalAlpha = 1 - i * .2; ctx.lineWidth = 9 - i * 1.6; ctx.beginPath(); ctx.ellipse(-i * 17, 0, 13, 36 - i * 6 + Math.sin(p.t * 40 + i) * 4, 0, -1.45, 1.45); ctx.stroke(); } ctx.globalAlpha = 1; }
  else { ctx.scale(d, 1); ctx.rotate(Math.sin(p.t * 16) * .3); box(-13, -13, 26, 26, 6, '#f4f4f8', INK, 2.6); box(-10, -11, 20, 18, 4, TEAM[p.team].l); text(p.ch, 0, -1, 15, INK); } ctx.restore();
}
function itemIcon(k) { if (k === 0) { shp(ctx, '#5cc3f5', g => { g.moveTo(0, -15); g.quadraticCurveTo(15, 4, 0, 12); g.quadraticCurveTo(-15, 4, 0, -15); }); } else if (k === 1) { shp(ctx, '#d64a45', g => { g.ellipse(0, 0, 15, 11, -.3, 0, 7); }); shp(ctx, '#fff', g => g.ellipse(4, -2, 4, 3, 0, 0, 7), 1.6); } else { shp(ctx, '#c98a4b', g => g.rect(-15, -10, 30, 21)); ctx.fillStyle = '#fff'; ctx.fillRect(-12, -7, 13, 15); ctx.fillStyle = '#e23a35'; ctx.beginPath(); ctx.arc(-5, 0, 3, 0, 7); ctx.fill(); ctx.fillStyle = '#6fb44f'; ctx.fillRect(3, -7, 9, 7); ctx.fillStyle = '#ffcf4a'; ctx.fillRect(3, 1, 9, 7); } }
function drawBox(b, t) { const y = sy(b.z) - b.y; ctx.fillStyle = 'rgba(45,20,45,.35)'; ctx.beginPath(); ctx.ellipse(b.x, sy(b.z), 28, 9, 0, 0, 7); ctx.fill(); if (b.y > 0) { ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.beginPath(); for (const x of [-44, 0, 44]) { ctx.moveTo(b.x + x, y - 104); ctx.lineTo(b.x, y - 44); } ctx.stroke(); shp(ctx, '#fff', g => { g.moveTo(b.x - 48, y - 102); g.quadraticCurveTo(b.x, y - 178, b.x + 48, y - 102); g.quadraticCurveTo(b.x, y - 116, b.x - 48, y - 102); }); shp(ctx, '#e2483c', g => { g.moveTo(b.x - 17, y - 109); g.quadraticCurveTo(b.x, y - 170, b.x + 17, y - 109); g.closePath(); }, 2); } box(b.x - 24, y - 44, 48, 44, 6, '#f1d9a6', INK, 3.2); ctx.save(); ctx.translate(b.x, y - 21); itemIcon(b.k); ctx.restore(); text(ITEMS[b.k][0], b.x, y - 60, 18, ITEMS[b.k][2], 'center', INK); }
function portrait(a, x, y, flip) { ctx.save(); ctx.beginPath(); ctx.roundRect(x, y, 82, 82, 10); ctx.fillStyle = TEAM[a.team].d; ctx.fill(); ctx.save(); ctx.clip(); ctx.translate(x + 41, y + 50); ctx.scale(flip ? -1.45 : 1.45, 1.45); if (a.st === 'dead') ctx.filter = 'grayscale(1)'; drawHead(ctx, LOOKS[a.type], a.st === 'dead' ? 'stun' : a.hp < a.max * .3 ? 'hurt' : 'angry', a.team, S.t); ctx.restore(); ctx.strokeStyle = '#e9b44c'; ctx.lineWidth = 4; ctx.stroke(); ctx.restore(); if (a.st === 'dead') text(Math.ceil(a.wake), x + 41, y + 44, 44, '#fff', 'center', INK); }
function drawHUD(t) {
  const [a, b] = S.shown, h = hero(0), e = hero(1), tot = Math.max(1, a + b), bx = 124, bw = W - 248, mid = bx + bw * clamp(a / tot, .04, .96);
  ctx.fillStyle = 'rgba(20,14,34,.62)'; ctx.fillRect(0, 0, W, 108);
  box(bx - 4, 34, bw + 8, 28, 8, INK, '#e9b44c', 3); ctx.save(); ctx.beginPath(); ctx.roundRect(bx, 38, bw, 20, 5); ctx.clip(); for (const [x, w, c] of [[bx, mid - bx, TEAM[0]], [mid, bx + bw - mid, TEAM[1]]]) { ctx.fillStyle = c.c; ctx.fillRect(x, 38, w, 20); ctx.fillStyle = 'rgba(255,255,255,.3)'; ctx.fillRect(x, 40, w, 5); } ctx.restore(); box(mid - 4, 29, 8, 38, 3, '#fff', INK, 2.4);
  text(`藍營 ${Math.round(a)} 票`, bx, 18, 25, TEAM[0].l, 'left', INK); text(`綠營 ${Math.round(b)} 票`, bx + bw, 18, 25, TEAM[1].l, 'right', INK);
  portrait(h, 22, 12, false); portrait(e, W - 104, 12, true);
  for (const [p, x, r] of [[h, bx, 0], [e, bx + bw - 300, 1]]) { const f = p.hp / p.max, m = p.en / 100; box(x, 70, 300, 13, 5, INK); ctx.fillStyle = f < .3 ? '#ff5a4a' : '#ff8d5c'; const w1 = 296 * f; ctx.fillRect(r ? x + 298 - w1 : x + 2, 72, w1, 9); box(x, 87, 300, 11, 5, INK); ctx.fillStyle = m >= 1 ? (Math.floor(t * 8) % 2 ? '#fff3a8' : '#ffd23d') : '#e7a92d'; const w2 = 296 * m; ctx.fillRect(r ? x + 298 - w2 : x + 2, 89, w2, 7); if (m >= 1) text('MAX', r ? x - 28 : x + 328, 90, 20, '#ffd23d', 'center', INK); }
  const s = Math.ceil(S.left), hot = s <= tune.night_time; box(W / 2 - 62, 66, 124, 40, 9, '#241a36', '#e9b44c', 3); text(`${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`, W / 2, 87, 28, hot ? '#ff9a5c' : '#fff');
  if (desperate(0)) text('悲情牌發動！握手瞬間感化', 280, 126, 21, Math.floor(t * 6) % 2 ? '#ffe27a' : '#ff9a5c', 'center', INK); if (desperate(1)) text('對手悲情牌發動！', W - 230, 126, 21, '#b5f2b0', 'center', INK);
  if (S.comboT > 0 && S.comboN > 1) { text(S.comboN, 62, 168, 52, '#ffd23d', 'center', INK); text('連擊', 118, 178, 24, '#fff', 'center', INK); }
  // 陣型
  FORMS.forEach(([k, n], i) => { const on = S.form[0] === k, x = 20 + i * 86; box(x, 672, 80, 36, 9, on ? TEAM[0].c : 'rgba(26,18,42,.8)', on ? '#fff' : '#8b7f9c', 2.4); text(i + 1, x + 17, 690, 17, on ? '#ffe27a' : '#d8cfe6'); text(n, x + 49, 690, 19, '#fff'); });
  // 招式
  [['J', '攻擊', 1], ['K', '跳', 1], ['L', '防禦', 1], ['U', '音波', h.en >= tune.wave_cost], ['I', '凍蒜', h.en >= 100]].forEach(([k, n, ok], i) => { const x = W - 20 - (5 - i) * 84; ctx.globalAlpha = ok ? 1 : .5; box(x, 672, 78, 36, 9, i === 4 && ok ? '#c8372f' : 'rgba(26,18,42,.8)', i === 4 && ok ? '#ffe27a' : '#8b7f9c', 2.4); text(k, x + 17, 690, 18, '#ffe27a'); text(n, x + 49, 690, 19, '#fff'); ctx.globalAlpha = 1; });
  // 小地圖
  const mx = 420, mw = 400; box(mx - 8, 676, mw + 16, 28, 8, 'rgba(26,18,42,.8)', '#8b7f9c', 2); ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 1.5; ctx.strokeRect(mx + S.cam / WORLD * mw, 679, W / WORLD * mw, 22);
  for (const a of S.actors) { if (a.st === 'dead') continue; const x = mx + a.x / WORLD * mw, y = 682 + a.z / DEPTH * 16; if (a.st === 'stun') { text('?', x, y, 15, '#ffe27a'); continue; } ctx.fillStyle = TEAM[a.team].c; ctx.beginPath(); ctx.arc(x, y, a.kind === 'hero' ? 5 : 3, 0, 7); ctx.fill(); if (a.kind === 'hero') { ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.6; ctx.stroke(); } } if (S.box) { ctx.fillStyle = '#ffe27a'; ctx.fillRect(mx + S.box.x / WORLD * mw - 4, 686, 8, 8); }
  const tips = ['方向鍵走過去，按 J 連打選民三下', '繼續打，把綠營選民的票打到 0', '有人暈了！走過去按住「空白鍵」握手搶票', '搶到了！按 1、2、3 切換選民陣型', '兩側有灰色中間選民，不用打，直接握手'][S.tip];
  if (tips && scene === 'play' && !S.over) { ctx.font = `900 21px ${FONT}`; const w = ctx.measureText(tips).width + 44; box(W / 2 - w / 2, 624, w, 38, 12, 'rgba(26,18,42,.86)', '#ffe27a', 2.4); text(tips, W / 2, 643, 21, '#fff'); }
  if (S.banner) { const B = S.banner, k = B.d - B.t, z = k < .15 ? 1.6 - k * 4 : 1; ctx.globalAlpha = Math.min(1, B.t * 4); text(B.s, W / 2, 196, 56 * z, B.c, 'center', INK); if (B.sub) text(B.sub, W / 2, 244, 24, '#fff', 'center', INK); ctx.globalAlpha = 1; }
}
function button(x, y, w, h, s, on, c = '#c8372f') { box(x, y, w, h, 12, on ? c : 'rgba(26,18,42,.85)', on ? '#ffe27a' : '#8b7f9c', 3); text(s, x + w / 2, y + h / 2 + 1, h * .44, '#fff'); }
const SHOW = [];
function showcase(list, dt) { if (SHOW.length !== list.length || SHOW.key !== scene + S.winner) { SHOW.length = 0; SHOW.key = scene + S.winner; list.forEach(o => SHOW.push(mkActor(o))); } for (const a of SHOW) { a.stT += dt; ease(a, dt, S.ut); } }
S = { ut: 0, t: 0 };
let ut = 0;
const start = () => { reset(); scene = 'play'; };
const scenes = {
  title: {
    update(dt) {
      ut += dt; S.ut = ut; music(dt, false); if (pressed('ArrowLeft', 'KeyA')) diff = Math.max(0, diff - 1); if (pressed('ArrowRight', 'KeyD')) diff = Math.min(2, diff + 1);
      for (let i = 0; i < 3; i++) if (inBox(424 + i * 148, 486, 136, 46)) { diff = i; sfx.pick(); } if (pressed('Enter', 'Space', 'KeyJ') || inBox(490, 548, 300, 62)) { sfx.gong(); start(); return; }
      showcase([['ming', 0, 215, 'idle', 1], ['rider', 0, 118, 'cheer', 1], ['elder', 0, 318, 'cheer', 1], ['zhi', 1, 1065, 'idle', -1], ['boss', 1, 1168, 'cheer', -1], ['net', 1, 962, 'cheer', -1]].map(([type, team, x, st, face]) => ({ kind: LOOKS[type].sash ? 'hero' : 'voter', type, team, x, st, face, z: LOOKS[type].sash ? 175 : 140 })), dt);
    },
    draw() {
      ctx.save(); drawStage(ctx, 460, .55); ctx.restore(); ctx.fillStyle = 'rgba(24,14,40,.42)'; ctx.fillRect(0, 0, W, H);
      for (const a of [...SHOW].sort((a, b) => a.z - b.z)) { ctx.fillStyle = 'rgba(20,8,30,.4)'; ctx.beginPath(); ctx.ellipse(a.x, sy(a.z), 46, 13, 0, 0, 7); ctx.fill(); ctx.save(); ctx.translate(a.x, sy(a.z)); ctx.scale(1.65 * a.face, 1.65); drawPuppet(ctx, LOOKS[a.type], a.pose, { team: a.team, t: ut + a.phase, mood: a.kind === 'hero' ? 'angry' : 'happy' }); ctx.restore(); }
      ctx.save(); ctx.translate(W / 2, 104); ctx.rotate(-.03); ctx.font = `900 104px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; ctx.strokeStyle = INK; ctx.lineWidth = 30; ctx.strokeText('藍綠冰的啦', 0, 0); ctx.strokeStyle = '#ffe27a'; ctx.lineWidth = 14; ctx.strokeText('藍綠冰的啦', 0, 0); const q = ctx.createLinearGradient(-270, 0, 270, 0); q.addColorStop(0, '#2f8fe8'); q.addColorStop(.38, '#2f8fe8'); q.addColorStop(.42, '#35ad4e'); q.addColorStop(1, '#35ad4e'); q.addColorStop(1, '#c8372f'); ctx.fillStyle = q; ctx.fillText('藍綠冰的啦', 0, 0); ctx.restore();
      text('打暈對方選民，握手搶過來。2 分鐘後，票多的贏！', W / 2, 200, 27, '#fff', 'center', INK);
      box(400, 232, 480, 240, 16, 'rgba(26,18,42,.86)', '#e9b44c', 3);
      [['方向鍵 / WASD', '移動，連按兩下左右會跑'], ['J', '攻擊，三連打；跑步中是衝撞'], ['K', '跳，空中按 J 是飛踢'], ['L', '防禦，跑步中是翻滾閃避'], ['空白鍵', '按住：握手感化暈倒或中立的人'], ['U　/　I', '音波　/　大絕「凍蒜」（氣要滿）'], ['1　2　3', '選民陣型：防禦、散開、集火']].forEach(([k, s], i) => { const y = 256 + i * 32; text(k, 548, y, 18, '#ffe27a', 'right'); text(s, 566, y, 18, '#fff', 'left', null, 700); });
      DIFFS.forEach((d, i) => button(424 + i * 148, 486, 136, 46, d.n, diff === i, '#5b4bb0'));
      const p = 1 + Math.sin(ut * 5) * .02; ctx.save(); ctx.translate(W / 2, 579); ctx.scale(p, p); button(-150, -31, 300, 62, '開打（Enter）', true); ctx.restore();
      text('左右鍵選難度　P 暫停　M 靜音　空手靠近紅凳子按 J 可以撿起來丟', W / 2, 636, 18, '#fff', 'center', INK); text('遊戲原型。人物均為虛構', W / 2, 692, 15, '#d8cfe6', 'center', INK);
    },
  },
  play: { update(dt) { if (pressed('KeyP', 'Escape')) { scene = 'pause'; return; } playStep(dt); }, draw() { drawWorld(S.t); drawHUD(S.t); } },
  pause: { update() { if (pressed('KeyP', 'Escape', 'Enter')) scene = 'play'; if (pressed('KeyR')) start(); if (pressed('KeyT')) scene = 'title'; }, draw() { drawWorld(S.t); drawHUD(S.t); ctx.fillStyle = 'rgba(20,12,34,.66)'; ctx.fillRect(0, 0, W, H); text('暫停', W / 2, 290, 76, '#fff', 'center', INK); text('P 繼續　　R 重新開始　　T 回標題', W / 2, 380, 28, '#ffe27a', 'center', INK); } },
  results: {
    update(dt) {
      ut += dt; S.ut = ut; S.rt += dt; const w = S.winner === 0, base = S.actors.filter(a => a.team === 0 && a.kind === 'voter').slice(0, 6), v = base.map((a, i) => ({ kind: 'voter', type: a.type, team: 0, x: [190, 320, 440, 840, 960, 1090][i], z: 0, st: w ? 'cheer' : 'sad', face: i < 3 ? 1 : -1 }));
      showcase([...v, { kind: 'hero', type: 'ming', team: 0, x: 640, z: 1, st: w ? 'cheer' : 'sad', face: 1 }], dt);
      if (S.rt > .9) { if (pressed('Enter', 'KeyJ') || inBox(920, 636, 156, 52)) { start(); return; } if (pressed('Escape', 'KeyT') || inBox(1092, 636, 156, 52)) scene = 'title'; }
    },
    draw() {
      const w = S.winner === 0, t = ut; let q = ctx.createLinearGradient(0, 0, 0, H); q.addColorStop(0, w ? '#5a1024' : '#241c3c'); q.addColorStop(1, w ? '#b8342e' : '#3f3558'); ctx.fillStyle = q; ctx.fillRect(0, 0, W, H);
      for (let i = 0; i < 26; i++) { ctx.fillStyle = i % 2 ? 'rgba(0,0,0,.16)' : 'rgba(255,255,255,.04)'; ctx.fillRect(i * 50, 0, 25, 520); } ctx.fillStyle = w ? '#7a4a35' : '#3a3248'; ctx.fillRect(0, 520, W, 200); ctx.fillStyle = 'rgba(255,255,255,.08)'; ctx.fillRect(0, 520, W, 5);
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (const [x, d] of [[180, 1], [1100, -1]]) { q = ctx.createLinearGradient(x, 0, 640, 520); q.addColorStop(0, 'rgba(255,230,170,.32)'); q.addColorStop(1, 'rgba(255,230,170,0)'); ctx.fillStyle = q; ctx.beginPath(); ctx.moveTo(x - 20, 0); ctx.lineTo(x + 20, 0); ctx.lineTo(640 + 170, 520); ctx.lineTo(640 - 170, 520); ctx.fill(); } ctx.restore();
      for (const [x, s] of [[62, w ? '當選' : '感恩'], [1218, w ? '凍蒜' : '檢討']]) { box(x - 38, 130, 76, 190, 6, '#c9262c', '#ffce5c', 4); text(s[0], x, 184, 52, '#ffe08a'); text(s[1], x, 262, 52, '#ffe08a'); }
      for (const a of SHOW) { const m = a.kind === 'hero', k = m ? 1.95 : 1.5, y = m ? 520 : 545; ctx.save(); ctx.translate(a.x, y); ctx.scale(k * a.face, k); drawPuppet(ctx, LOOKS[a.type], a.pose, { team: 0, t: t + a.phase, mood: w ? 'happy' : 'sad' }); ctx.restore(); if (m) { shp(ctx, '#8a5130', g => { g.moveTo(560, 440); g.lineTo(720, 440); g.lineTo(706, 566); g.lineTo(574, 566); g.closePath(); }, 4); shp(ctx, '#a9683f', g => g.rect(552, 428, 176, 18), 4); for (let i = 0; i < 7; i++) { const x = 586 + i * 18; ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(x, 428); ctx.lineTo(x + (i - 3) * -2, 406); ctx.stroke(); shp(ctx, ['#3b74c4', '#e2483c', '#f2a91c', '#35ad4e'][i % 4], g => g.ellipse(x + (i - 3) * -2, 400, 7, 9, 0, 0, 7), 2.4); } } }
      if (w) for (let i = 0; i < 80; i++) { const x = (i * 173 + Math.sin(t * 1.6 + i) * 40) % W, y = (i * 97 + t * (90 + i % 5 * 22)) % 720; ctx.save(); ctx.translate(x, y); ctx.rotate(t * 3 + i); ctx.fillStyle = ['#ffe27a', '#2f8fe8', '#ff7a6b', '#fff'][i % 4]; ctx.fillRect(-6, -4, 12, 8); ctx.restore(); } else { ctx.strokeStyle = 'rgba(180,205,255,.35)'; ctx.lineWidth = 2; ctx.beginPath(); for (let i = 0; i < 90; i++) { const x = (i * 151) % W, y = (i * 83 + t * 620) % 760 - 30; ctx.moveTo(x, y); ctx.lineTo(x - 5, y + 24); } ctx.stroke(); }
      text(`開票結果：${S.gained}`, W / 2, 62, 62, w ? '#ffe27a' : '#cfe0ff', 'center', INK);
      const B = S.quote; box(800, 130, 330, 100, 16, '#fffdf4', INK, 4); shp(ctx, '#fffdf4', g => { g.moveTo(822, 214); g.lineTo(752, 262); g.lineTo(862, 228); }, 0); ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(824, 230); ctx.lineTo(752, 262); ctx.lineTo(858, 230); ctx.stroke(); B.forEach((s, i) => text(s, 965, 162 + i * 36, 25, INK));
      const k = clamp(S.rt / .9, 0, 1), [a, b] = S.votes; box(30, 606, 860, 96, 16, '#241a36', '#e9b44c', 4); text(`藍營 ${Math.round(a * k)} 票`, 200, 638, 34, TEAM[0].l); text('VS', 460, 638, 30, '#ffe27a'); text(`綠營 ${Math.round(b * k)} 票`, 715, 638, 34, TEAM[1].l);
      const s = S.stats[0]; text(`搶到 ${s.conv} 人　打暈 ${s.stun} 人　打倒對手主將 ${s.ko} 次　最高 ${s.best} 連擊　對手搶走 ${S.stats[1].conv} 人`, 460, 679, 18, '#fff', 'center', null, 700);
      button(920, 636, 156, 52, '再來一局', true); button(1092, 636, 156, 52, '回標題', false); text('Enter', 998, 620, 16, '#ffe27a'); text('Esc', 1170, 620, 16, '#ffe27a');
    },
  },
  figures: { // 所有人物並排，方便檢查造型
    update(dt) { ut += dt; S.ut = ut; showcase(Object.keys(LOOKS).map((k, i) => ({ kind: LOOKS[k].sash ? 'hero' : 'voter', type: k, team: k === 'passer' ? 2 : i % 2, x: 100 + i * 154, z: 0, st: params.get('pose') || 'idle' })), dt); },
    draw() { ctx.fillStyle = '#c9a78b'; ctx.fillRect(0, 0, W, H); SHOW.forEach((a, i) => { for (const [y, s, st] of [[270, 1.7, null], [560, 1.2, ['atk1', 'atk3', 'run', 'stun', 'vatk', 'down', 'shoot', 'cheer'][i]]]) { ctx.save(); ctx.translate(a.x, y); ctx.scale(s, s); let p = a.pose; if (st) p = poseFor({ st, stT: .2, gait: 1, phase: 0 }, ut); drawPuppet(ctx, LOOKS[a.type], p, { team: a.team, t: ut, mood: st === 'stun' ? 'stun' : 'normal' }); ctx.restore(); } text(TYPES[a.type] ? TYPES[a.type].name : a.type === 'ming' ? '阿明（主將）' : '阿志（主將）', a.x, 312, 19, INK); }); },
  },
};

// ---- 主迴圈：固定步長 ----
function step() { if (pressed('KeyM')) { setMuted(!muted); hit.delete('KeyM'); } scenes[scene].update(STEP); hit.clear(); click = null; }
let last, acc = 0;
function tick() { const n = clock.now(); acc += Math.min(n - last, .25); last = n; while (acc >= STEP) { step(); acc -= STEP; } scenes[scene].draw(); }
function frame() { tick(); requestAnimationFrame(frame); }
function timer() { if (document.visibilityState === 'visible' && clock.now() - last > .1) tick(); }
window.game = { auto: false, get scene() { return scene; }, get state() { return state; }, get events() { return events; }, press(c) { hit.add(c); }, hold(c, on) { on ? down.add(c) : down.delete(c); }, step(n = 1, draw = true) { for (let i = 0; i < n; i++) step(); if (draw) scenes[scene].draw(); } };
buildStage(); reset(); S.ut = 0; scene = params.get('scene') || 'title'; if (scene === 'results') { S.votes = [612, 480]; finish(); }
last = clock.now();
if (params.get('manual') === '1') { scenes[scene].update(STEP); scenes[scene].draw(); } else { requestAnimationFrame(frame); setInterval(timer, 50); }
