// 戰鬥：受擊、浮空、抓丟、感化、主將動作與專屬招式
'use strict';
const OUTSIDE = { kind: 'event', team: -1, face: 1, x: 0, z: 0, y: 0 }; // 宣傳車、鞭炮這類誰都打的東西
const behind = t => clamp((topRival(t) - S.votes[t] - 80) / 320, 0, 1); // 落後越多，集氣與握手越快、打對方選民越痛
const LIFTED = ['held', 'toss'];
const seen = (a, b) => a === hero(0) || b === hero(0); // 只有跟玩家有關的打擊才停格、震動

// ---- 攻擊判定 ----
function strike(a, o) {
  const done = a.hitset = a.hitset || new Set(); let n = 0;
  for (const b of S.actors) {
    if (b === a || !enemy(a.team, b.team) || done.has(b)) continue;
    const dx = (b.x - a.x) * a.face;
    if (dx < (o.back || -14) || dx > o.reach * (a.eq === 'mega' ? 1.25 : 1) || Math.abs(b.z - a.z) > (o.dz || 34) || Math.abs(b.y - a.y) > (o.dy || 70)) continue;
    done.add(b); if (hurt(b, a, o)) n++;
  }
  return n;
}
function blast(a, x, z, r, o) { // 以一點為中心的範圍攻擊
  let n = 0; for (const b of S.actors) if (b !== a && enemy(a.team, b.team) && Math.hypot(b.x - x, (b.z - z) * 1.6) < r && b.y < 120 && hurt(b, a, { ...o, dir: sgn(b.x - x || a.face) })) n++;
  return n;
}
function impact(k) { // k: 0 輕、1 重、2 大
  S.stop = Math.max(S.stop, tune.hitstop * [1, 1.9, 2.8][k]); S.shake = Math.max(S.shake, [3, 11, 20][k]); S.punch = Math.max(S.punch, [0, .1, .22][k]);
}
function parry(b, a, dir) { // 精準防禦：在被打中前一瞬間按下防禦
  b.counter = 1.3; b.inv = .4; b.guard = 100; b.en = Math.min(100, b.en + 10); S.slow = .22; impact(1); sfx.parry();
  pop(b.x, b.z, 150, '精準防禦！', '#8ff0ff', 32); S.rings.push({ x: b.x, z: b.z, y: 60, t: 0, d: .4, r: 150, c: '#8ff0ff' }); burst(b.x - dir * 20, b.z, 64, 18, '#bff6ff', 460);
  if (a.kind !== 'event' && Math.abs(a.x - b.x) < 190 && a.y < 10) { drop(a); set(a, 'hurt'); a.hurtT = 1; a.vx = -dir * 160; a.poise = 0; }
}
function hurt(b, a, o) {
  if (b.inv > 0 || ['dead', 'down', 'stun', ...LIFTED].includes(b.st) || b.team === NEU || !enemy(a.team, b.team)) return false;
  const dir = o.dir || a.face, mine = a.kind === 'hero', me = a === hero(0), px = b.x - dir * 12, py = b.y + 58, air = b.y > 8;
  if (air) { b.jug = (b.jug || 0) + 1; if (b.jug > 12) return false; } else b.jug = 0;
  if (o.air && !air) o = { ...o, launch: 1, spike: 0 };
  if (b.kind === 'hero' && b.st === 'defend' && b.stT < tune.parry_time && !o.unblock && (b.team === 0 || rng() < [0, .12, .3][diff])) { parry(b, a, dir); return true; }
  let dmg = o.dmg * (a.team > 0 && mine ? DIFFS[diff].dmg : 1) * (a.team > 0 && !mine && b.team === 0 ? DIFFS[diff].vd : 1) * campDmg(a, b) * (a.buff > 0 ? 1.3 : 1) * (a.rally > 0 ? 1.25 : 1) * (mine && b.kind === 'voter' ? (1 + .5 * behind(a.team)) * tune.voter_tough : 1) * (air ? Math.max(.4, 1 - .08 * b.jug) : 1);
  if (S.hard2 && b.team === 0 && b.kind === 'hero') dmg *= 2; // 白營：生存難度兩倍
  if (b.eq === 'helmet') dmg *= .7; if (b.kind === 'hero' && o.launch && mine && rng() < .35) dropEq(b, dir);
  if (b.st === 'lag') { dmg *= tune.lag_bonus; if (seen(a, b)) pop(b.x, b.z, 160, '破綻！', '#ffb35c', 24); }
  if (mine && a.counter > 0) { a.counter = 0; dmg *= 2; o = { ...o, launch: 1 }; pop(b.x, b.z, 165, '反擊！', '#8ff0ff', 34); if (me) impact(2); }
  if (mine) { a.en = Math.min(100, a.en + tune.energy_per_hit * (has(a.team, 'rally') ? 2 : 1)); addHate(b.team, a.team, dmg * (b.kind === 'hero' ? .22 : .07)); if (S.ally && S.ally.vs === b.team) for (const t of S.ally.m) addHate(t, a.team, -dmg * .1); }
  if (b.kind === 'hero') b.en = Math.min(100, b.en + .5);
  // 主將防禦
  if (b.kind === 'hero' && b.st === 'defend' && dir !== b.face && !o.unblock) {
    b.guard -= dmg * (o.launch ? 1.5 : 1); b.hp = Math.max(1, b.hp - dmg * .1); b.vx = dir * 90; burst(px, b.z, py, 5, '#bfe8ff', 200); sfx.block(); b.blockT = tune.block_stun; if (mine && a.y <= 0 && /atk|dash/.test(a.st)) lag(a, tune.blocked_lag);
    if (b.guard <= 0) { b.guard = 100; set(b, 'hurt'); b.hurtT = .9; pop(b.x, b.z, 120, '破防！', '#ffd35c', 28); sfx.heavy(); }
    return true;
  }
  if (me) impact(o.launch ? 1 : 0); else if (b === hero(0) && (mine || o.launch)) impact(o.launch ? 1 : 0);
  if (seen(a, b) || o.launch) {
    burst(px, b.z, py, !seen(a, b) ? 3 : o.launch ? 12 : 5, o.launch ? '#ffd35c' : '#fff', o.launch ? 520 : 280);
    if (seen(a, b)) S.rings.push({ x: px, z: b.z, y: py, t: 0, d: o.launch ? .2 : .15, r: o.launch ? 60 : 34, c: o.launch ? '#ffe27a' : '#fff6d0', star: 1 });
    (o.launch ? sfx.heavy : sfx.hit)();
  }
  b.flash = .09; b.lastHurt = 0;
  if (me) addCombo();
  // 忠誠盾：剛收編的中間選民
  if (b.kind === 'voter' && b.shield > 0) {
    b.shield -= mine || a.kind === 'event' ? 1 : a.type === 'net' ? .6 : .25; b.inv = .3; b.vx = dir * 130; 
    if (b.shield <= .01) { b.team = NEU; b.shield = 0; b.hp = b.max; b.inv = .8; set(b, 'idle'); pop(b.x, b.z, 130, '變回中立', '#fff', 22); burst(b.x, b.z, 60, 14, '#d9d9e0'); }
    return true;
  }
  // 地方樁腳：有架勢時打不飛，要先破勢
  if (b.type === 'boss' && b.poise > 0) {
    b.poise -= dmg * (o.launch ? 1.6 : 1); b.poiseT = 4;
    if (b.poise > 0) { dmg *= .7; if (b.hp > dmg) { b.hp -= dmg; b.vx = dir * 25; if (me) dmgPop(b, dmg); return true; } }
    else { pop(b.x, b.z, 150, '破勢！', '#ffd35c', 34); sfx.ko(); if (me) { impact(2); S.slow = .2; } if (!o.launch && b.hp > dmg) { b.hp -= dmg; drop(b); set(b, 'hurt'); b.hurtT = 1.3; b.vx = dir * 70; return true; } }
  }
  b.hp -= dmg; if (seen(a, b)) dmgPop(b, dmg, o.launch);
  const heavy = b.type === 'boss' ? .6 : 1;
  if (b.kind === 'hero') {
    if (b.hp <= 0) {
      b.hp = 0; if (a.team >= 0) { S.stats[a.team].ko++; addHate(b.team, a.team, 30); } if (b.br) b.br.koBy = a.team; set(b, 'fall'); b.ko = 1; dropEq(b, dir); if (b.pk) { if (mine) { a.pk = (a.pk || 0) + b.pk; pop(a.x, a.z, 180, `搶走 ${Math.round(b.pk)} 票！`, '#8fe0ff', 30); } b.pk = b.pkT = 0; } loseLife(b.team); b.vx = dir * 320; b.vy = 460; b.y = Math.max(b.y, 1); drop(b); sfx.ko(); impact(2); S.stop = .2; S.slow = .5; S.flash = .5; S.lines = .6;
      say(`${b.name} 被打倒！`, TEAM[a.team >= 0 ? a.team : b.team].l, 1.4, S.lives[b.team] > 0 ? `剩 ${S.lives[b.team]} 條命，趁現在快去搶票` : '命用完了，之後每次倒下都會賠掉存票'); return true;
    }
    if (!mine && !o.launch) { b.vx += dir * 14; if (b.st === 'convert' || free(b) && !(b.flinchT > 0)) { b.flinchT = 1.2; const c = b.carry; if (!c) { set(b, 'hurt'); b.hurtT = b.st === 'convert' ? .22 : tune.flinch; } } return true; } // 選民的小拳頭只會打斷握手
    b.hits = b.hitsT > 0 ? b.hits + 1 : 1; b.hitsT = 1.1; if (b.hits >= 4) o = { ...o, launch: 1 };
  }
  if (o.launch) {
    drop(b); set(b, 'fall'); b.vx = dir * 400 * (o.push ?? 1) * heavy * (b.role && b.role.kb || 1) * tune.knockback; b.vy = 410 * (o.up || 1) * heavy; b.y = Math.max(b.y, 1); b.face = -dir;
    b.hitBy = a; b.wall = 0; b.bowl = o.chain || a.kind === 'event' ? null : new Set([b]); b.spike = 0; b.bounced = 0; if (o.spike) { b.vy = -950; b.vx = dir * 90; b.spike = 1; }
  } else if (air) { set(b, 'fall'); b.vy = o.jug || 250; b.vx = dir * 46; b.bounced = 0; // 空中追打：打一下浮一下
  } else if (b.kind === 'voter' && b.hp <= 0) stun(b, a.team);
  else {
    if (mine || (b.st !== 'vatk' && b.st !== 'shoot' && b.st !== 'wind')) { drop(b); set(b, 'hurt'); b.hurtT = mine ? tune.hitstun : .16; }
    b.vx = dir * (mine ? 95 : 40) * heavy * tune.knockback; if (mine) b.face = -dir;
  }
  if (b.kind === 'voter' && b.hp <= 0) { b.hp = 0; b.by = a.team; }
  return true;
}
const HYPE = [[6, '熱起來了！'], [12, '全場沸騰！'], [20, '凍蒜！凍蒜！'], [35, '選情爆炸！']];
function addCombo() {
  S.comboN = S.comboT > 0 ? S.comboN + 1 : 1; S.comboT = 1.8; S.comboP = 1; S.heat = Math.max(S.heatT > 0 ? S.heat : 0, S.comboN); S.heatT = 4; S.stats[0].best = Math.max(S.stats[0].best, S.comboN);
  const h = HYPE.find(q => q[0] === S.comboN); if (h) { S.hype = { s: h[1], t: 0 }; sfx.item(); }
}
function dmgPop(b, d, big) { // 同一個人短時間內的傷害加在同一個數字上
  let q = b.dp; if (!q || q.t > .5 || !S.pops.includes(q)) { q = b.dp = { x: b.x, z: b.z, y: 118 * (b.size || 1) + b.y, s: '', c: '#fff', z2: 24, t: 0, n: 0 }; S.pops.push(q); }
  q.n += d; q.s = String(Math.round(q.n)); q.t = 0; q.x = b.x; if (big) { q.c = '#ffd35c'; q.z2 = 34; }
}
function drop(a) {
  if (a.carry) dropCarry(a);
  if (a.holding) { const p = a.holding; a.holding = null; p.st = 'fly'; p.x = a.x; p.z = a.z; p.y = 70; p.vx = 0; p.vy = 80; p.by = null; }
}
function stun(b, by) { if (b.minion) { goHome(b); return; } if (b.team < NEU) S.stats[b.team].down++; set(b, 'stun'); b.hp = 0; b.wake = tune.stun_time; b.by = by; b.poise = 0; if (S.stats[by]) S.stats[by].stun++; if (Math.abs(b.x - hero(0).x) < 700) sfx.stun(); }
function lag(a, t) { set(a, 'lag'); a.lagT = t; a.vx *= .3; a.vz = 0; a.run = 0; } // 硬直：不能動，被打會更痛
function crack(x, z, r) { S.cracks.push({ x, z, r, t: 0, a: fx() * 6 }); burst(x, z, 6, 14, '#d9b99a', 300, 'puff'); burst(x, z, 8, 10, '#8a6a58', 420); }

// 被打飛的人：撞倒同伴、撞上畫面邊緣彈回來
function flyStep(a) {
  if (a.st === 'toss') { tossHit(a); return; }
  if (a.st !== 'fall' || !a.hitBy) return;
  if (a.bowl && Math.abs(a.vx) > 210 && a.y < 100) for (const b of S.actors) {
    if (b.team !== a.team || a.bowl.has(b) || !active(b) || Math.abs(b.x - a.x) > 44 || Math.abs(b.z - a.z) > 34) continue;
    a.bowl.add(b); if (hurt(b, a.hitBy, { dmg: tune.bowl_damage, launch: 1, dir: sgn(a.vx), push: .75, up: .75, chain: 1 })) { if (a.hitBy === hero(0)) addCombo(); }
  }
  const l = Math.max(40, viewL() + 34), r = Math.min(WORLD - 40, viewL() + W / S.zoom - 34);
  if (!a.wall && a.hitBy === hero(0) && (a.x <= l && a.vx < -200 || a.x >= r && a.vx > 200) && a.x > l - 60 && a.x < r + 60) {
    a.wall = 1; a.x = clamp(a.x, l, r); S.glass.push({ s: a.vx < 0 ? -1 : 1, x: a.x, z: a.z, y: a.y + 40, t: 0 }); a.vx *= -.6; a.vy = 470; a.y = Math.max(a.y, 12); a.face *= -1;
    a.hp = Math.max(a.kind === 'hero' ? 1 : 0, a.hp - tune.wall_damage); a.by = 0; a.jug = Math.max(0, (a.jug || 0) - 3); impact(1); sfx.heavy(); pop(a.x, a.z, 130, '撞牆！', '#ffd35c', 30); addCombo();
  }
}
function onSlam(a) { // 被砸到地上
  const by = a.hitBy, x = a.x, z = a.z; a.spike = 0; impact(2); S.slow = .16; sfx.boom(); crack(x, z, 90);
  for (const b of S.actors) if (b !== a && b.team === a.team && active(b) && b.y < 20 && Math.hypot(b.x - x, (b.z - z) * 1.6) < 120) hurt(b, by || OUTSIDE, { dmg: tune.bowl_damage, launch: 1, dir: sgn(b.x - x || 1), push: .6, up: .9, chain: 1 });
}

// ---- 抓起來、丟出去 ----
const canLift = (a, b) => !allied(a.team, b.team) && b.kind === 'voter' && !b.minion && (b.st === 'stun' || b.st === 'gaze' && b.team !== a.team);
function pickUp(a, b) { drop(a); a.carry = b; a.carryT = 0; b.carrier = a; set(b, 'held'); b.inv = 0; set(a, 'idle'); a.run = 0; sfx.pick(); talk(b, ['放我下來！', '我有投票權！', '救命喔！'][Math.floor(fx() * 3)]); if (a.team === 0 && S.tip === 2) S.tip = 3; }
function dropCarry(a) { const b = a.carry; a.carry = null; if (!b) return; b.carrier = null; b.x = a.x + a.face * 30; b.z = a.z; b.y = b.vx = b.vz = b.vy = 0; if (b.hp > 0) set(b, 'idle'); else { set(b, 'stun'); b.wake = Math.max(b.wake || 0, 1.5); } }
function carryStep(a, dt) {
  const b = a.carry; if (!b) return; a.carryT += dt;
  if (!free(a) && !['jump', 'air'].includes(a.st)) { dropCarry(a); return; }
  b.x = a.x; b.z = a.z; b.y = a.y + 90 * (a.size || 1); b.face = a.face; b.vx = b.vy = b.vz = 0;
  if (a.carryT < tune.carry_max) return; // 抓太久：對方掙脫，自己硬直
  a.carry = null; b.carrier = null; b.y = 40; b.hp = Math.max(b.hp, Math.round(b.max * tune.wake_hp)); set(b, 'fall'); b.hitBy = null; b.vx = a.face * 150; b.vy = 160; b.inv = 1; lag(a, tune.escape_lag); a.y = 0; a.vy = 0; pop(b.x, b.z, 150, '掙脫了！', '#ffb3a8', 28); sfx.block();
}
function toss(a) {
  const b = a.carry, f = a.face; a.carry = null; b.carrier = null; set(a, 'throw'); set(b, 'toss'); b.by = a.team; b.thrower = a; b.hitset = new Set(); b.x = a.x + f * 26; b.z = a.z; b.y = a.y + 88; b.vy = 280; b.vz = 0;
  let t = null, d = 460; // 前方有對手就瞄準他，否則丟向自己人
  for (const own of [0, 1]) { for (const q of S.actors) if (q !== b && active(q) && (own ? q.team === a.team && q !== a : enemy(a.team, q.team))) { const dx = (q.x - a.x) * f; if (dx > 40 && dx < d && Math.abs(q.z - a.z) < 95) { d = dx; t = q; } } if (t) break; }
  b.vx = f * (t ? clamp(d / .48, 430, 820) : 640); if (t) b.vz = clamp((t.z - a.z) / .42, -240, 240); sfx.swing(); S.arcs.push({ x: b.x, z: a.z, y: b.y, f, t: 0, d: .2, r: 70, k: 'd', c: TEAM[a.team].l }); talk(a, '接好！');
}
function tossHit(a) {
  if (fx() < .6) S.parts.push({ x: a.x, z: a.z, y: a.y + 20, vx: 0, vy: 20, c: '#fff', t: 0, d: .25, s: 7, kind: 'puff' });
  for (const b of S.actors) {
    if (b === a || !enemy(a.thrower.team, b.team) || a.hitset.has(b) || Math.abs(b.x - a.x) > 48 || Math.abs(b.z - a.z) > 42 || Math.abs(b.y - a.y) > 118) continue;
    a.hitset.add(b); if (hurt(b, a.thrower, { dmg: tune.toss_damage, launch: 1, dir: sgn(a.vx), push: 1.05 }) && a.hitset.size === 3 && a.thrower === hero(0)) { say('全倒！', '#ffe27a', 1.1); S.slow = .3; }
  }
}
function landToss(a) {
  const t = a.thrower, pal = S.actors.find(b => b.kind === 'voter' && b.team === t.team && b !== a && active(b) && b.y < 10 && Math.abs(b.x - a.x) < tune.catch_range && Math.abs(b.z - a.z) < 78);
  a.y = a.vy = a.vz = 0; a.vx *= .3; crack(a.x, a.z, 46);
  if (pal) { a.vx = 0; pal.face = sgn(a.x - pal.x); if (free(pal)) { set(pal, 'cheer'); pal.cheer = .5; } pop(a.x, a.z, 172, '接住了！', '#ffe27a', 28); S.stats[t.team].thr++; doConvert(t, a, 1); }
  else if (a.hp <= 0) { set(a, 'stun'); a.wake = Math.max(a.wake, 2.4); } else set(a, 'down');
}

// ---- 感化 ----
function convertTarget(a) {
  let best = null, bd = 1e9;
  for (const b of S.actors) { if (b.kind !== 'voter' || !grab(b) || b.y > 0 || b.st === 'gaze' && (b.team === a.team || allied(a.team, b.team))) continue; const dx = Math.abs(b.x - a.x), dz = Math.abs(b.z - a.z); if (dx > 92 || dz > 52) continue; const d = dx + dz * 1.4 + (b.team === a.team ? 40 : 0); if (d < bd) { bd = d; best = b; } }
  return best;
}
function convertNeed(a, b) {
  if (b.team === a.team || allied(a.team, b.team)) return .35;
  const lead = leader(), last = (b.team === NEU ? lead.t === a.team ? 1.5 : lead.last === a.team ? .6 : 1 : heads(b.team) <= 2 ? 2.2 : 1) * (desperate(a.team) ? .5 : 1); // 中間選民會倒向落後的人（棄保）；最後兩位死忠最難搶
  const t = b.type === 'boss' ? tune.convert_time_boss : b.type === 'elder' ? tune.convert_time_elder : tune.convert_time;
  const hot = a === hero(0) && S.heatT > 0 ? 1 + S.heat * .08 : 1; // 連段越長，握手越快
  return Math.max(.19, (t - .03 * recruits(a.team)) * (a.role && a.role.conv || 1) * (1 + tune.underdog * headLead(a.team)) * (a.team ? DIFFS[diff].shake : 1) * (1 - .45 * behind(a.team)) * (1 + tune.shake_tire * (a.tire || 0)) * (has(a.team, 'street') ? .65 : 1) * last / hot);
}
function doConvert(a, b, caught) {
  const from = b.team, pal = allied(a.team, b.team), own = b.team === a.team || pal, neu = b.team === NEU, was = b.type === 'passer', gold = !own && inPhoto(b);
  if (!own && !neu) { addHate(b.team, a.team, 8); } if (!own) a.tire = Math.min(3, (a.tire || 0) + 1); else if (pal) addHate(b.team, a.team, -10);
  if (gold && !b.gold && S.ev.n-- > 0) { b.gold = 1; b.max *= 1.5; }
  if (!pal) b.team = a.team; b.hp = Math.round(b.max * (caught || neu || b.gold ? 1 : own ? .6 : tune.shake_hp)); b.shield = was && !own ? 3 : 0; b.inv = tune.loyal_time; b.poise = b.type === 'boss' ? tune.boss_poise : 0; b.slot = S.actors.filter(q => q.kind === 'voter' && q.team === a.team).length; set(b, 'cheer'); b.cheer = .7;
  burst(b.x, b.z, 60, gold ? 34 : 14, gold ? '#ffd23d' : TEAM[a.team].c, 360, 'paper'); S.rings.push({ x: b.x, z: b.z, y: 4, t: 0, d: .45, r: gold ? 170 : 110, c: gold ? '#ffd23d' : TEAM[a.team].l });
  pop(b.x, b.z, 140, pal ? '幫盟友救回來！' : own ? '拉回來了！' : `+${Math.round(b.hp)} 票`, gold ? '#ffd23d' : TEAM[a.team].l, own ? 22 : gold ? 38 : 28); a.en = Math.min(100, a.en + 3); if (!own) S.stats[a.team].conv++; S.stats[a.team].shake++; if (!own && from < NEU) S.stats[from].lost++;
  if (!own && S.left <= tune.night_time) { const gap = topRival(a.team) - S.votes[a.team], n = gap > 0 ? Math.round(Math.min(tune.final_max, tune.final_first + gap * tune.final_gap)) : 0; if (n) { S.bank[a.team] += n; pop(b.x, b.z, 172, `加碼存票 +${n}`, '#ffe27a', 30); } } // 選前之夜：落後的人每握到一人（中立也算）就加碼
  if (a.br && !own) a.br.shakeAt = S.t + DIFFS[a.team ? diff : 1].cd * (1 + clamp((S.votes[a.team] - topRival(a.team)) / 250, 0, 2)); // 電腦搶到人要歇一下，領先越多歇越久
  talk(b, pal ? '盟友真夠意思！' : own ? '我還挺你！' : neu ? '好啦投你！' : ['換人做看看', '我改挺你！', '冰的啦！'][Math.floor(fx() * 3)]);
  a.team === 0 ? sfx.win() : own ? 0 : sfx.lose(); events.push({ type: 'convert', team: a.team });
  if (a.team === 0 && !own) S.tip = Math.max(S.tip, 3);
}

// ---- 主將 ----
const swing = (a, k, r, y = 60) => S.arcs.push({ x: a.x + a.face * 22, z: a.z, y: a.y + y, f: a.face, t: 0, d: .16, r, k, c: TEAM[a.team].l });
function foeAhead(a, reach, dz, up) { let t = null; for (const b of S.actors) if (enemy(a.team, b.team) && active2(b)) { const dx = (b.x - a.x) * a.face; if (dx > -24 && dx < reach && Math.abs(b.z - a.z) < dz && (!up || Math.abs(b.y - a.y) < 130)) { reach = dx; t = b; } } return t; }
const active2 = b => active(b) || b.st === 'fall'; // 浮在空中的也算
function heroStep(a, i, dt) {
  const atk = o => strike(a, o), R = a.role, M = R.mv; a.stT += dt; a.en = Math.min(100, a.en + tune.energy_regen * (R.en || 1) * (1 + 1.2 * behind(a.team)) * (has(a.team, 'rally') ? 2 : 1) * dt); a.tire = Math.max(0, (a.tire || 0) - dt / 4); a.hitsT -= dt; a.wcd = Math.max(0, (a.wcd || 0) - dt); a.counter = Math.max(0, (a.counter || 0) - dt); a.flinchT -= dt; a.blockT = Math.max(0, (a.blockT || 0) - dt);
  if (a.st !== 'defend') a.guard = Math.min(100, a.guard + 26 * dt); if (i.attack) a.buf = .22; a.buf -= dt; if (i.jump) a.jbuf = .2; a.jbuf = (a.jbuf || 0) - dt;
  if (i.ult) { if (a.en >= 100) a.ubuf = .9; else if (a === hero(0)) pop(a.x, a.z, 150, `絕招 ${Math.floor(a.en)}%，還沒集滿`, '#ffb3a8', 20); } a.ubuf = (a.ubuf || 0) - dt; if (i.skill) a.sbuf = .25; a.sbuf = (a.sbuf || 0) - dt;
  if (a.st === 'dead') { a.wake -= dt; if (a.wake <= 0) { a.x = homeX(a.team); a.z = 90; a.y = 260; a.vy = 0; a.vx = 0; a.hp = a.max; a.inv = 2.4; a.ko = 0; a.face = dirOf(a.team); set(a, 'jump'); a.airN = 0; a.pose = null; } return; }
  const spd = (a.st === 'run' ? tune.run_speed : tune.walk_speed) * (a.speedy > 0 ? 1.25 : 1) * (R.spd || 1) * (a.carry ? .72 : 1) * (a.eq === 'shoes' ? 1.18 : 1);
  const nudge = () => { if (!tune.lane_assist) return; const t = foeAhead(a, 140, 62); if (t) { a.z += clamp(t.z - a.z, -300 * dt, 300 * dt); if (Math.abs(t.x - a.x) > 64) a.x += a.face * 230 * dt; } };
  if (free(a)) {
    a.airN = 0; a.follow = 0;
    if (i.taunt) { set(a, 'taunt'); return; }
    const mv = i.mx || i.mz; if (i.mx) a.face = i.mx;
    if (i.run && i.mx) a.run = 1; if (!i.mx || a.carry) a.run = 0;
    if (a.ubuf > 0 && a.en >= 100) { a.ubuf = 0; ult(a); return; }
    if (a.sbuf > 0 && !a.carry) { a.sbuf = 0; if (skill(a, 0)) return; }
    if (i.grab && !a.holding && !a.carry) { const b = convertTarget(a); if (b && canLift(a, b)) { pickUp(a, b); return; } }
    if (i.convert && !a.holding && !a.carry) { const b = convertTarget(a); if (b) { set(a, 'convert'); a.goal = b; a.prog = 0; a.face = sgn(b.x - a.x); return; } }
    if (i.defend && a.carry) { dropCarry(a); return; }
    if (i.defend && !a.holding) { set(a, a.run ? 'roll' : 'defend'); a.combo = ''; if (a.st === 'roll') { a.inv = .34; a.vx = a.face * 470; } return; }
    if (i.jump) { set(a, 'jump'); a.jbuf = 0; a.vy = tune.jump_power; a.y = 1; a.vx = i.mx * spd; a.vz = i.mz * spd * .55; sfx.jump(); return; }
    if (a.buf > 0) {
      a.buf = 0;
      if (a.carry) { toss(a); return; } if (a.holding) { throwStool(a); return; }
      const near = S.actors.some(b => enemy(a.team, b.team) && active(b) && (b.x - a.x) * a.face > -30 && (b.x - a.x) * a.face < 78 && Math.abs(b.z - a.z) < 36);
      if (!near) { // 手邊沒對手時，攻擊鍵用來撿東西、抓人
        const v = convertTarget(a); if (v && canLift(a, v) && v.team !== a.team) { pickUp(a, v); return; }
        const p = S.props.find(p => p.st === 'ground' && Math.abs(p.x - a.x) < 48 && Math.abs(p.z - a.z) < 34); if (p) { p.st = 'held'; a.holding = p; sfx.pick(); return; }
      }
      if (a.run) { set(a, 'dash'); seenMove(a, 'dash'); a.vx = a.face * 520; swing(a, 'h', 60); } else { set(a, 'atk1'); seenMove(a, 'atk'); swing(a, 'h', M.r[0] * .62); } sfx.swing(); return;
    }
    a.vx = i.mx * spd; a.vz = i.mz * spd * .62; const st = mv ? (a.run ? 'run' : 'walk') : 'idle'; if (a.st !== st) set(a, st); a.gait += dt * (st === 'run' ? 17 : 11.5); return;
  }
  const s = a.st, k = a.stT;
  if (a.ubuf > 0 && a.en >= 100 && a.y <= 0 && /^(atk|defend|convert|lag|dash|throw)/.test(s)) { a.ubuf = 0; ult(a); return; } // 大絕可以取消地面動作，按了一定有反應
  if (/^atk/.test(s)) {
    const n = +s[3], q = k / M.t; a.vx *= .8; a.vz = 0; if (q < .1) nudge(); if (i.mx && q < .05) a.face = i.mx;
    if (q > .06 && q < .17) { if (n === 3) { if (q > .1) atk({ dmg: M.d[2], reach: M.r[2], launch: 1, push: M.push || 1 }); } else atk({ dmg: M.d[n - 1], reach: M.r[n - 1] }); }
    const hitOne = a.hitset && a.hitset.size;
    if (n < 3 && q > .1 && hitOne && a.jbuf > 0) { a.jbuf = 0; set(a, 'upper'); swing(a, 'u', 78); sfx.swing(); return; } // 連打中按跳：挑飛
    if (n < 3 && q > .19 && a.buf > 0) { a.buf = 0; if (hitOne || n === 1) { set(a, 'atk' + (n + 1)); swing(a, n === 2 ? 'k' : 'h', M.r[n] * (n === 2 ? .8 : .62)); sfx.swing(); return; } }
    if (q > (n === 3 ? .4 : .29)) { if (n === 3 && !hitOne) lag(a, tune.whiff_lag); else set(a, 'idle'); }
  } else if (s === 'upper') {
    a.vx = a.vz = 0; if (k < .1) nudge(); if (k > .03 && k < .15) atk({ dmg: tune.upper_damage, reach: 92, back: -30, dz: 42, launch: 1, push: .1, up: 1.62 });
    if (k > .15) { if (a.hitset && a.hitset.size) { set(a, 'jump'); a.follow = 1; a.airN = 0; a.vy = 640; a.y = 1; sfx.jump(); } else if (k > .3) lag(a, tune.whiff_lag); }
  } else if (s === 'dash') { a.vz = 0; ghost(a); if (k < .1) nudge(); if (k < .28) atk({ dmg: tune.dash_damage, reach: 82, launch: 1, push: 1.3 }); else a.vx *= .82; if (k > .46) { a.run = 0; if (a.hitset && a.hitset.size) set(a, 'idle'); else lag(a, tune.whiff_lag); } }
  else if (s === 'jump' || s === 'air') {
    if (i.mx && s === 'jump' && !a.follow) { a.face = i.mx; a.vx += (i.mx * tune.walk_speed - a.vx) * dt * 2.5; }
    if (i.skill && !a.carry && skill(a, 1)) return;
    if (a.follow) { const t = foeAhead(a, 170, 70, 1); if (t) { a.vx = clamp((t.x - a.face * 48 - a.x) * 9, -300, 300); a.z += clamp(t.z - a.z, -300 * dt, 300 * dt); } else a.vx *= .95; }
    if (a.buf > 0 && (a.carry || a.holding)) { a.buf = 0; const v = a.vy; a.carry ? toss(a) : throwStool(a); if (a.y > 0) { set(a, 'jump'); a.airN = 9; a.vy = v; } return; }
    if (a.buf > 0 && (a.airN || 0) < 3 && (s === 'jump' || k > .15)) { a.buf = 0; const v = a.vy; if (!a.airN) seenMove(a, 'air'); a.airN = (a.airN || 0) + 1; set(a, 'air'); a.vy = v; swing(a, a.airN === 3 ? 'd' : 'k', a.airN === 3 ? 84 : 62, 46); sfx.swing(); return; }
    if (a.st === 'air' && k > .03 && k < (a.follow ? .15 : .34)) {
      const last = a.airN === 3, n = atk({ dmg: last ? tune.air_damage * 1.3 : a.follow ? tune.jab_damage : tune.air_damage, reach: 86, dy: 105, dz: 44, air: 1, jug: 330, launch: last ? 1 : 0, spike: last ? 1 : 0 });
      if (n && !last) { a.vy = Math.max(a.vy, 240); a.follow = 1; }
    }
  }
  else if (s === 'defend') {
    a.vx *= .8; a.vz = 0; if (a.blockT > 0 && !(a.counter > 0)) return; // 擋招硬直
    // 經典指令：防＋前＋攻＝專屬招、防＋上＋攻＝大絕
    if (i.tapX) { a.face = i.tapX; a.combo = 'f'; } if (i.tapUp) a.combo = 'u';
    if (a.buf > 0) { if (a.combo === 'u' && a.en >= 100) { a.buf = 0; ult(a); return; } if (a.combo === 'f' && skill(a, 0)) { a.buf = 0; return; } if (a.counter > 0) { a.buf = 0; set(a, 'atk1'); swing(a, 'h', 70); return; } a.buf = 0; }
    if (i.jump && i.mx) { set(a, 'roll'); a.face = i.mx; a.inv = .34; a.vx = i.mx * 470; return; }
    if (!i.defend && k > .12 && !(a.blockT > 0)) set(a, 'idle');
  } else if (s === 'roll') { ghost(a); a.vx *= .975; a.vz = i.mz * 120; if (k > .42) { a.run = 0; set(a, 'idle'); } }
  else if (s === 'lag') { a.vx *= .8; if (k > a.lagT) set(a, 'idle'); }
  else if (s === 'taunt') { a.vx = a.vz = 0; if (k > .8) set(a, 'idle'); }
  else if (s === 'throw') { a.vx *= .85; if (k > .34) set(a, 'idle'); }
  else if (s === 'hurt') { a.vx *= .9; a.vz = 0; if (k > a.hurtT) set(a, 'idle'); }
  else if (s === 'convert') {
    a.vx = a.vz = 0; const b = a.goal;
    const ok = b && i.convert && grab(b) && Math.abs(b.x - a.x) < 110 && Math.abs(b.z - a.z) < 66; if (!ok) { set(a, 'idle'); return; }
    a.need = convertNeed(a, b); a.prog += dt; b.hold = .1; if (a.prog >= a.need) { doConvert(a, b); set(a, 'idle'); }
  } else if (s === 'ult') { a.vx = a.vz = 0; a.inv = .2; if (k > .12 && !a.did) { a.did = 1; ultHit(a); } if (k > .7) set(a, 'idle'); }
  else if (SKILL[s]) SKILL[s](a, k, dt, i);
  else if (s === 'down') { a.vx *= .8; if (k > (a.ko ? .8 : .42)) { if (a.ko) { set(a, 'dead'); a.wake = tune.hero_respawn * (S.lives[a.team] > 0 ? 1 : 1.8); burst(a.x, a.z, 30, 20, '#fff', 200, 'puff'); } else { set(a, 'idle'); a.inv = .75; a.hits = 0; } } }
}
function ghost(a) { a.gh = (a.gh || 0) + 1; if (a.gh % 4 === 0 && a.pose) S.ghosts.push({ a, x: a.x, z: a.z, y: a.y, f: a.face, t: 0, pose: JSON.parse(JSON.stringify(a.pose)) }); }

// ---- 專屬招式（依定位）----
function skill(a, air) {
  const cost = tune.wave_cost; if (a.wcd > 0) return false;
  if (a.en < cost) { if (a.team === 0) pop(a.x, a.z, 130, '氣不夠', '#ffb3a8', 18); return false; }
  a.en -= cost; seenMove(a, 'skill'); a.wcd = .6; drop(a); const R = a.role, st = air ? R.sa : R.sk; set(a, st); a.tick = 0; a.follow = 0; a.airN = 9;
  if (st === 'dive') { a.vy = 260; a.vx = a.face * 120; } talk(a, air ? R.kaTalk : R.kTalk); return true;
}
const SKILL = {
  // 近戰：鐵頭衝鋒，一路把人推走；空中：流星踏
  charge(a, k) {
    a.vz = 0; if (k < .16) { a.vx = -a.face * 60; return; } ghost(a); a.inv = Math.max(a.inv, .05);
    if (k < .52) { a.vx = a.face * 760; if (fx() < .7) burst(a.x, a.z, 4, 2, '#e8d3bd', 160, 'puff'); if (strike(a, { dmg: tune.wave_damage * 1.25, reach: 78, back: -20, dz: 44, launch: 1, push: 1.6, up: .85 }) && a === hero(0)) S.lines = .25; } else a.vx *= .8;
    if (k > .62) lag(a, tune.skill_lag);
  },
  dive(a, k) { ghost(a); if (k > .14) { a.vy = -1050; a.vx = a.face * 330; } },
  slam(a, k) { a.vx = a.vz = 0; if (k > .32) set(a, 'idle'); },
  // 支援：應援旋風，把人捲過來再挑飛；空中：飛吻，看呆就能直接抓
  spin(a, k, dt, i) {
    a.vx = i.mx * 130; a.vz = i.mz * 80; ghost(a);
    for (const b of S.actors) if (enemy(a.team, b.team) && active(b) && !(b.poise > 0)) { const d = Math.hypot(b.x - a.x, (b.z - a.z) * 1.4); if (d < 250 && d > 40) { b.x += (a.x - b.x) / d * 300 * dt; b.z += (a.z - b.z) / d * 190 * dt; } }
    if (Math.floor(k / .13) > a.tick) { a.tick++; S.arcs.push({ x: a.x, z: a.z, y: 52, f: a.tick % 2 ? 1 : -1, t: 0, d: .2, r: 104, k: 'h', c: TEAM[a.team].l }); sfx.swing(); blast(a, a.x, a.z, 135, a.tick >= 5 ? { dmg: tune.wave_damage * .8, launch: 1, up: 1.5, push: .25 } : { dmg: tune.wave_damage * .28 }); }
    if (k > .75) lag(a, tune.skill_lag);
  },
  kiss(a, k) { a.vx *= .96; if (k < .2) a.vy = Math.max(a.vy, 40); if (k > .1 && !a.did) { a.did = 1; for (const vz of [-95, 0, 95]) S.shots.push({ kind: 'heart', x: a.x + a.face * 30, z: a.z, y: a.y + 60, vy: -110 - a.y, vx: a.face * 430, vz, team: a.team, by: a, t: 0, life: .8, set: new Set() }); sfx.item(); } },
  // 遠程：三向音波；空中：傳單轟炸
  cast(a, k) { a.vx *= .8; a.vz = 0; if (k > .15 && !a.did) { a.did = 1; for (const vz of [-120, 0, 120]) S.shots.push({ kind: 'wave', x: a.x + a.face * 52, z: a.z, y: 62, vx: a.face * 640, vz, team: a.team, by: a, t: 0, life: 1, set: new Set() }); sfx.wave(); a.vx = -a.face * 170; if (a === hero(0)) impact(1); } if (k > .36) lag(a, tune.skill_lag); },
  leaflet(a, k) { a.vx = -a.face * 60; if (k < .4) a.vy = Math.max(a.vy, 30); if (Math.floor(k / .07) > a.tick && a.tick < 6) { const n = a.tick++; S.shots.push({ kind: 'bill', x: a.x + a.face * 24, z: a.z, y: a.y + 50, vx: a.face * (240 + n * 75), vz: (n % 3 - 1) * 60, vy: -260 - a.y * 1.2, team: a.team, by: a, t: 0, life: 1.2, set: new Set() }); sfx.swing(); } },
};
function heroLand(a) { // 空中招式落地
  const dive = a.st === 'dive', used = a.airN > 0; a.vy = 0; a.vx = 0; a.follow = 0; a.airN = 0; if (!dive) { if (used) lag(a, tune.land_lag); else set(a, 'idle'); burst(a.x, a.z, 3, 4, '#e8d3bd', 90, 'puff'); return; }
  set(a, 'slam'); crack(a.x, a.z, 130); sfx.boom(); if (seen(a) || Math.abs(a.x - hero(0).x) < 300) impact(2); blast(a, a.x, a.z, 165, { dmg: tune.wave_damage * 1.4, launch: 1, up: 1.35, push: .55 });
}
function ult(a) {
  a.en = 0; S.stats[a.team].ult++; drop(a); set(a, 'ult'); a.inv = 1; const G = GEARS[a.gear], w = { band: '大家看這邊！', horn: '凍蒜！', gogg: '吃我雞蛋！', hard: '去海邊吹風！' }[a.gear];
  S.cut = { t: 0, d: a.team ? .6 : .9, a, u: G.u, w }; sfx.cut();
}
function ultHit(a) {
  S.flash = .7; S.lines = .5; S.shake = 24; S.punch = .2; crack(a.x, a.z, 150);
  if (a.gear === 'band') {
    sfx.ult(); S.wheel = { x: a.x, z: a.z, t: 0, d: 4.2, team: a.team }; burst(a.x, a.z, 120, 40, '#ffe27a', 520, 'paper');
    const far = b => Math.hypot(b.x - a.x, (b.z - a.z) * 1.3); // 只迷倒最近的三位，免得一招翻盤
    for (const b of S.actors.filter(b => b.kind === 'voter' && !b.minion && enemy(a.team, b.team) && active(b) && far(b) < 420).sort((p, q) => far(p) - far(q)).slice(0, 3)) { drop(b); set(b, 'gaze'); b.y = 0; b.vy = 0; b.inv = 0; } return;
  }
  if (a.gear === 'gogg') {
    sfx.wave(); for (let i = 0; i < 16; i++) S.shots.push({ kind: 'egg', x: a.x + a.face * (30 + (i % 3) * 14), z: a.z, y: 70, vx: a.face * (400 + (i % 5) * 75), vz: (i - 7.5) * 20, team: a.team, by: a, t: -i * .045, life: .75, set: new Set() });
    return;
  }
  if (a.gear === 'hard') { for (let i = 0; i < 4; i++) S.drops.push({ x: clamp(a.x + a.face * (90 + i * 105), 40, WORLD - 40), z: clamp(a.z + (i % 2 ? 30 : -30), 10, DEPTH), y: 520 + i * 130, by: a, t: 0 }); return; }
  sfx.ult(); for (let i = 0; i < 4; i++) S.rings.push({ x: a.x, z: a.z, y: 10, t: -i * .08, d: .6, r: 420, c: i % 2 ? '#fff' : TEAM[a.team].c }); burst(a.x, a.z, 70, 60, TEAM[a.team].c, 700, 'paper');
  for (const b of S.actors) { const d = Math.hypot(b.x - a.x, (b.z - a.z) * 1.5); if (enemy(a.team, b.team) && d < 340) hurt(b, a, { dmg: tune.ult_damage, launch: 1, dir: sgn(b.x - a.x), push: 1.3, up: 1.4, unblock: 1 }); if (b.team === a.team && b.kind === 'voter' && d < 460) b.rally = 6; }
}
function throwStool(a) { const p = a.holding; a.holding = null; set(a, 'throw'); Object.assign(p, { st: 'fly', by: a, x: a.x + a.face * 20, z: a.z, y: 92 + a.y, vx: a.face * 760 + a.vx * .3, vy: 60, set: new Set() }); let t = null, d = 560; for (const b of S.actors) if (enemy(a.team, b.team) && active(b)) { const dx = (b.x - a.x) * a.face; if (dx > 30 && dx < d && Math.abs(b.z - a.z) < 70) { d = dx; t = b; } } p.vz = t ? (t.z - a.z) / (d / 760) : 0; sfx.swing(); }

// ---- 選民的重招：出手前有明顯預備動作 ----
function voterHeavy(a, b) {
  if (a.hv > 0 || a.st === 'wind' || a.rest > 0) return false; const kind = a.type === 'boss' ? 'pound' : a.type === 'rider' || a.type === 'uncle' ? 'rush' : null; if (!kind) return false;
  const dx = Math.abs(b.x - a.x), dz = Math.abs(b.z - a.z); if (kind === 'pound' ? dx > 105 || dz > 50 : dx < 70 || dx > 330 || dz > 30) return false;
  if (a.minion || S.actors.some(q => q.team === a.team && q.st === 'wind')) return false; // 一次只有一個人蓄力，看得清楚
  a.next = kind; a.face = sgn(b.x - a.x); a.hv = 5 + rng() * 4; set(a, 'wind'); a.vx = a.vz = 0; if (enemy(0, a.team) && Math.abs(a.x - hero(0).x) < 700) sfx.warn(); return true;
}
function voterHeavyStep(a) { // 回傳 true 表示這一格由重招接手
  const k = a.stT;
  if (a.st === 'wind') { a.vx = a.vz = 0; if (k > (a.next === 'pound' ? tune.tell_time * 1.2 : tune.tell_time)) { set(a, a.next); if (a.st === 'rush') sfx.swing(); } return true; }
  if (a.st === 'pound') { a.vx = a.vz = 0; if (k > .08 && !a.did) { a.did = 1; crack(a.x, a.z, 120); sfx.boom(); if (Math.abs(a.x - hero(0).x) < 420) S.shake = Math.max(S.shake, 12); blast(a, a.x, a.z, 135, { dmg: tune.heavy_damage * 1.3, launch: 1, up: 1.1 }); } if (k > .95) set(a, 'idle'); return true; }
  if (a.st === 'rush') { a.vz = 0; if (k < .5) { a.vx = a.face * 560; strike(a, { dmg: tune.heavy_damage, reach: 58, launch: 1, push: .9 }); } else a.vx *= .85; if (a.st === 'rush' && k > .95) set(a, 'idle'); return true; }
  return false;
}
