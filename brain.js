// 電腦主將：像人一樣看、想、出手。它只會用按鍵，規則和玩家完全相同。
//  1 反應延遲：看到的是零點幾秒前的你　2 失誤：越亂越容易出錯　3 意圖：選定目標會堅持幾秒　4 試探：在攻擊距離邊緣進進出出
//  5 個性：每位候選人偏好不同　6 記仇與學習：記得誰打倒他、看多了會防　7 情緒：領先保守、落後冒險、快輸會慌
'use strict';
// site 顧據點、hunt 找主將、harvest 撿選民、brave 膽量、hover 試探時間、reach 喜歡的距離、skill 愛用專屬招、air 愛空中連段、grab 愛抓丟、social 好相處、sly 會翻臉、grudge 記仇、taunt 愛嗆
const PERSONA = {
  ming: { site: .9, hunt: .75, harvest: 1.5, brave: .55, hover: .6, reach: 130, skill: .45, air: .3, grab: .5, social: .95, sly: 0, grudge: .5, taunt: .1, card: ['street', 'money'], say: { cocky: '大家辛苦了！', down: '拜託再給我機會！', panic: '救救我！', rev: '剛剛很痛耶！', learn: '這招我看過了！', taunt: '拜託拜託！' } },
  ping: { site: 1.7, hunt: .55, harvest: .9, brave: .3, hover: 1.3, reach: 300, skill: 1, air: .15, grab: .15, social: .4, sly: .8, grudge: .7, taunt: .5, card: ['build', 'smear'], say: { cocky: '就這樣？', down: '不可能…', panic: '別過來！', rev: '你給我記住！', learn: '老梗，看膩了。', taunt: '打得到我嗎？' } },
  zhi: { site: .7, hunt: 1.5, harvest: .8, brave: 1, hover: .25, reach: 175, skill: 1, air: .5, grab: .3, social: .5, sly: .15, grudge: 1.2, taunt: .25, card: ['rally', 'base'], say: { cocky: '衝到底啦！', down: '還沒完！', panic: '跟你拚了！', rev: '這筆帳現在算！', learn: '又來這招？', taunt: '來啊！' } },
};
const mkBrain = c => ({ P: PERSONA[c.id] || PERSONA[{ support: 'ming', ranged: 'ping', melee: 'zhi' }[c.role]], g: null, gT: 0, rest: .5 + rng() * .8, keys: [], habit: {}, told: {}, map: {}, mapT: 0, stress: 0, mood: '', moodT: 0, koBy: -1, rev: -1, revT: 0, guard: 0, seen: '', aim: 0, ph: 'in', phT: 0, st: 0, mx: 0, mz: 0, lookT: 0, ultT: 0, side: 0 });
const SIGHT = a => S.tr.dark > .5 ? a.eq === 'lamp' ? 420 : 210 : 620; // 大約一個畫面寬；山洞裡一樣看不遠。更遠的只能偶爾瞄小地圖
const REACH = { atk: 118, dash: 175, skill: 420, air: 120 };

// ---- 看：記下每位主將最近不到一秒的動作，電腦只能讀到「剛才」 ----
function remember(q) { const l = q.past || (q.past = []); l.push({ t: S.t, x: q.x, z: q.z, y: q.y, st: q.st, face: q.face, at: S.t - q.stT }); if (l.length > 70) l.shift(); }
function view(q, late) { const l = q.past; if (!l || !l.length) return q; for (let i = l.length - 1; i >= 0; i--) if (l[i].t <= S.t - late) return l[i]; return l[0]; }
const sees = (a, b) => Math.abs(b.x - a.x) < SIGHT(a);
function seenMove(a, k) { // 有人在電腦面前出招：看多了就記得
  for (const q of S.heroes) { const B = q.br; if (q === a || !sees(q, a) || q.st === 'dead') continue; B.habit[k] = Math.min(12, (B.habit[k] || 0) + 1); if (a === hero(0) && learned(B, k) > .2 && !B.told[k]) { B.told[k] = 1; talk(q, B.P.say.learn); } }
}
const learned = (B, k) => clamp(((B.habit[k] || 0) - 3) * .09, 0, .5) * [.5, 1, 1.25][diff];
const late = D => D.react * (.75 + rng() * .6) + (rng() < .12 ? .25 : 0); // 偶爾會恍神
const err = (B, D) => clamp(D.slip * (.35 + 1.9 * B.stress), 0, .85);

// ---- 情緒與壓力 ----
function feel(a, B, D, dt) {
  for (const k in B.habit) B.habit[k] = Math.max(0, B.habit[k] - dt * .05); if ((B.moodT -= dt) > 0) return; B.moodT = .5;
  const near = S.actors.filter(b => enemy(a.team, b.team) && active(b) && Math.hypot(b.x - a.x, b.z - a.z) < 230).length, gap = S.votes[a.team] - topRival(a.team), m = S.left < 25 && gap < -120 ? 'panic' : gap > 130 ? 'cocky' : gap < -130 ? 'down' : '';
  B.stress = clamp(near * .12 + (a.hp < a.max * .35 ? .25 : 0) + (a.lastHurt < 1 ? .2 : 0) + (m === 'panic' ? .35 : 0), 0, 1); B.heat = m === 'panic' ? 1 : m === 'down' ? .6 : m === 'cocky' ? -.5 : 0;
  if (m !== B.mood) { B.mood = m; if (m && S.t - (B.saidT || -20) > 14) { B.saidT = S.t; talk(a, B.P.say[m]); } }
  S.form[a.team] = m === 'cocky' ? 'guard' : B.g && B.g.k === 'hunt' ? 'focus' : 'spread';
}
function glance(a, B) { B.mapT = S.t + 3 + rng() * 2; for (const q of S.heroes) B.map[q.team] = { x: q.x, z: q.z, dead: q.st === 'dead' }; } // 瞄一眼小地圖
const where = (a, B, q) => sees(a, q) ? q : B.map[q.team] || q;

// ---- 想：替每個可能的目標打分數，選了就堅持幾秒 ----
function choose(a, B, D) {
  const P = B.P, o = [], add = (s, g) => o.push([s + (rng() - .5) * 40 * D.judge, g]), far = x => Math.abs(x - a.x), hurtMe = a.hp < a.max * .35, L = leader(), soon = countIn() < 11 ? 16 : 0;
  for (const b of S.actors) {
    if (b.kind === 'hero' || !sees(a, b)) continue; const d = Math.hypot(b.x - a.x, (b.z - a.z) * 1.4);
    if (grab(b) && b.y <= 0) { if (b.st === 'gaze' && b.team === a.team || allied(a.team, b.team) || resting(a, b)) continue; const slow = b.st === 'stun' && d / 215 + convertNeed(a, b) > b.wake + (rng() - .3) * D.judge * 1.5; if (!slow) add(52 * P.harvest - d * .07 - (b.team === a.team ? 14 : 0) + (b.team === NEU ? a.team && diff === 0 ? -34 : 6 : b.team === 0 && a.team && diff === 0 ? 14 : 0), { k: 'harvest', b }); }
    else if (enemy(a.team, b.team) && active(b) && !(b.inv > 1)) add(34 - d * .05 + (100 - b.hp) * .12 - (b.minion ? 12 : 0) + (L.t === b.team ? 5 : 0) - (hurtMe ? 20 * (1 - P.brave) : 0), { k: 'farm', b });
  }
  for (const q of S.heroes) {
    if (!enemy(a.team, q.team) || S.tr.opp && q.z < -4) continue; const w = where(a, B, q); if (w.dead || q.st === 'dead' && sees(a, q)) continue;
    let s = 26 * P.hunt + S.hate[a.team][q.team] * .35 + (L.t === q.team ? 10 : 0) - far(w.x) * .022 + (sees(a, q) && q.hp < q.max * .35 ? 24 : 0) + B.heat * 16 - (hurtMe ? 45 * (1 - P.brave) : 0);
    if (B.rev === q.team && S.t < B.revT) s += 42 * P.grudge; if (S.ally && S.ally.vs === q.team && S.ally.m.includes(a.team)) s += 20; else if (S.heroes.some(p => p !== a && p.br.g && p.br.g.b === q)) s -= 24; if (q === hero(0)) s -= [14, 0, 0][diff]; add(s, { k: 'hunt', b: q });
  }
  for (const s of S.sites) { if (!siteOpen(s) || s.plat && S.tr.left < 4 || allied(s.own, a.team)) continue; if (s.own !== a.team) add(34 * P.site - far(s.x) * .012 + soon, { k: 'site', s }); else if (s.fight) add(36 * P.site - far(s.x) * .015 + soon, { k: 'site', s }); else { if (s.plat) continue; add(13 * P.site - far(s.x) * .02 - B.heat * 20, { k: 'hold', s }); if (hurtMe) add(62 * (1.2 - P.brave) - far(s.x) * .02, { k: 'hold', s }); } }
  if (oppOn() && S.tr.opp.left > 4.5 && !(a.z < -4)) add(26 + P.brave * 26 + B.heat * 14 + (hurtMe ? 16 : 0) - far(clamp(a.x, S.tr.opp.x - 900, S.tr.opp.x + 900)) * .06 - [16, 0, 0][diff], { k: 'hop' });
  const late2 = S.tr.open && S.tr.left < 3.5; for (const q of S.items) if (sees(a, q) && !(q.z < 0 && late2)) { if (q.k === 'bento' ? a.hp < a.max * .8 : !a.eq) add((q.k === 'bento' ? 20 + 62 * (1 - a.hp / a.max) : 40) - far(q.x) * .04, { k: 'item', b: q }); }
  if (S.box && sees(a, S.box)) add(42 - far(S.box.x) * .05, { k: 'box', b: S.box });
  if (S.ally && S.ally.m.includes(a.team)) { const q = S.heroes[S.ally.m.find(t => t !== a.team)], w = where(a, B, q); if (q.st !== 'dead' && far(w.x) > 260) add(20 + P.social * 22, { k: 'help', q }); }
  o.sort((p, q) => q[0] - p[0]); B.g = o.length ? o[0][1] : { k: 'hold', s: S.sites[0] }; B.gT = S.t + (B.g.k === 'harvest' ? 3 : 3.5 + rng() * 3); B.ph = 'in'; B.phT = 0; B.aim = (rng() - .5) * 60 * D.judge; B.st = 0;
}
const resting = (a, b) => b.team !== a.team && S.t < (a.br.shakeAt || 0); // 剛握完手，還不能再搶下一個
function valid(a, g) {
  const b = g.b; if (g.k === 'harvest') return !resting(a, b) && grab(b) && b.st !== 'dead' && !b.gone && !allied(a.team, b.team) && !(b.team === a.team && b.st !== 'stun'); if (g.k === 'farm' || g.k === 'hunt') return !b.gone && !['dead', 'stun', 'held', 'toss'].includes(b.st) && enemy(a.team, b.team);
  if (g.k === 'site') return siteOpen(g.s) && !allied(g.s.own, a.team) && (g.s.own !== a.team || g.s.fight); if (g.k === 'hold') return siteOpen(g.s) && !g.s.plat; if (g.k === 'hop') return a.z >= -4 && oppOn() && S.tr.opp.left > 3.5; if (g.k === 'item') return S.items.includes(b) && (b.k === 'bento' || !a.eq); if (g.k === 'box') return S.box === b; return g.k === 'help' && !!S.ally && g.q.st !== 'dead';
}

// ---- 做 ----
const free2 = a => free(a) && a.y <= 0;
function steer(a, B, i, x, z, tx, tz, run = 230) { // 走路也不會每一格都修正方向
  if (S.t >= B.st) { B.st = S.t + .09 + rng() * .1; const dx = x - a.x, dz = z - a.z; B.mx = Math.abs(dx) > tx ? sgn(dx) : 0; B.mz = Math.abs(dz) > tz ? sgn(dz) : 0; B.go = Math.abs(dx) > run; } i.mx = B.mx; i.mz = B.mz; i.run = B.go;
}
function combo(a, B, D, dir) { // 排好一串按鍵，緊張時會斷掉
  const P = B.P, r = rng(), sk = a.en >= tune.wave_cost && a.en < 92 && rng() < P.skill * .5; let l = r < P.air * D.agg ? [['attack', 0], ['attack', .17], ['jump', .34], ['attack', .6], ['attack', .83], ['attack', 1.06]] : sk && a.role.sk !== 'cast' ? [['attack', 0], ['attack', .18], ['skill', .42]] : [['attack', 0], ['attack', .18], ['attack', .37]];
  if (rng() < err(B, D)) { l = l.slice(0, 1 + Math.floor(rng() * (l.length - 1))); if (rng() < .5) l.push(['attack', l[l.length - 1][1] + .5]); } else if (rng() > .35 + .65 * D.agg) l = l.slice(0, 2);
  B.keys = l.map(([k, t]) => ({ k, t: S.t + t + (t ? (rng() - .5) * .05 : 0), dir: t ? 0 : dir }));
}
function defendSelf(a, B, D) { // 看到（慢半拍的）出手才防；看多了會提早防
  if (!free2(a) && a.st !== 'convert' ) return false;
  for (const q of S.heroes) {
    if (!enemy(a.team, q.team) || Math.abs(q.x - a.x) > 420) continue; const v = view(q, B.late || D.react), dx = a.x - v.x, ax = Math.abs(dx); if (Math.abs(v.z - a.z) > 62 || v.face !== sgn(dx)) continue;
    const k = /^atk|upper/.test(v.st) ? 'atk' : v.st === 'dash' ? 'dash' : ['charge', 'cast', 'spin'].includes(v.st) ? 'skill' : ['air', 'dive'].includes(v.st) ? 'air' : v.st === 'run' && ax < 300 && learned(B, 'dash') > .15 ? 'dash' : null; if (!k || ax > (v.st === 'run' ? 260 : REACH[k])) continue;
    const id = q.team + k + v.at.toFixed(1); if (B.seen === id) continue; B.seen = id; B.late = late(D);
    if (rng() < (D.block + learned(B, k)) * (1 - err(B, D))) { B.keys = []; B.guardF = -v.face; if (k === 'skill' && rng() < .4) { B.side = a.z > DEPTH / 2 ? -1 : 1; B.sideT = S.t + .35; } else B.guard = S.t + .3 + rng() * .35; return true; }
  }
  for (const b of S.actors) if (b.st === 'wind' && enemy(a.team, b.team) && Math.abs(b.x - a.x) < (b.next === 'pound' ? 150 : 300) && Math.abs(b.z - a.z) < 60 && b.stT > (B.late || D.react) && B.seen !== b) { B.seen = b; if (rng() > err(B, D) + .1) { B.side = a.z > DEPTH / 2 ? -1 : 1; B.sideT = S.t + .5; } }
  return false;
}
function duel(a, B, D, i, q, dt) { // 對主將：先進到攻擊距離邊緣，試探、等破綻，再出手
  const P = B.P, v = view(q, B.late || D.react), dx = v.x - a.x, dz = v.z - a.z, ax = Math.abs(dx) + B.aim * .5, az = Math.abs(dz), f = sgn(dx), hold = P.reach, inRange = a.role.sk === 'spin' ? ax < 140 : a.role.sk === 'charge' ? ax > 90 && ax < 340 : ax > 130 && ax < 470;
  if (B.phT > 0) B.phT -= dt; const next = (p, t) => { B.ph = p; B.phT = t; B.aim = (rng() - .5) * 50 * D.judge; };
  if (a.en >= tune.wave_cost && a.en < (P.skill > .8 ? 100 : 80) && inRange && az < 26 + 14 * D.judge && B.ph !== 'back' && rng() < dt * 1.5 * P.skill * D.agg) { i.mx = f; i.mz = 0; B.keys = [{ k: 'skill', t: S.t + .05, dir: f }]; next('back', .4); return; }
  if (B.ph === 'in') { steer(a, B, i, v.x - f * hold, v.z, 24, 16); if (ax < hold + 60) next('dance', (.35 + rng() * 1.1) * (P.hover + .2) * (B.heat > .5 ? .4 : B.heat < 0 ? 1.5 : 1)); return; }
  if (B.ph === 'dance') {
    const open = ['lag', 'throw', 'taunt'].includes(v.st) || /^atk|dash/.test(v.st) && ax > 95 && v.face === -f; // 對方揮空或硬直：衝進去罰
    if (open && ax < 320 && rng() < dt * 14 * D.agg) { next('go', .9); return; }
    if (S.t >= B.st) { B.st = S.t + .22 + rng() * .3; const want = rng() < .3 ? 92 : hold + (rng() - .5) * 70; B.mx = ax > want + 18 ? f : ax < want - 18 ? -f : 0; B.mz = az > 40 ? sgn(dz) : rng() < .35 ? (rng() < .5 ? 1 : -1) : 0; if (ax < 125 && rng() < .12 * D.agg) B.keys = [{ k: 'attack', t: S.t + .02, dir: f }]; } // 偶爾空揮一拳騙人
    i.mx = B.mx; i.mz = B.mz; if (B.phT <= 0) next(P.reach > 250 && ax > 160 && rng() < .7 ? 'dance' : 'go', P.reach > 250 ? .8 + rng() : 1.1); return;
  }
  if (B.ph === 'go') {
    if (ax > 180) { steer(a, B, i, v.x, v.z, 20, 12, 150); return; } if (a.st === 'run' && ax < 150 && az < 30) { B.keys = [{ k: 'attack', t: S.t, dir: f }]; next('back', .3 + rng() * .4); return; }
    if (ax < 88 && az < 28) { combo(a, B, D, f); next('back', .9 + rng() * .4); return; } i.mx = f; i.mz = az > 12 ? sgn(dz) : 0; if (B.phT <= -.6) next('dance', .5); B.phT -= dt; return;
  }
  if (B.phT <= 0 || rng() < dt * P.brave * 2) { next('dance', (.3 + rng() * .8) * (P.hover + .2)); return; } if (a.lastHurt < 1 || rng() < .8) { i.mx = -f; i.mz = B.mz; } // 打完退一步
}
function aiHero(a, dt) {
  const B = a.br, D = DIFFS[a.team ? diff : 1], P = B.P, i = { mx: 0, mz: 0 }; feel(a, B, D, dt); if (S.t > B.mapT && !(S.tr.dark > .5)) glance(a, B);
  if (a.st === 'dead') { if (B.koBy >= 0) { B.rev = B.koBy; B.revT = S.t + 22; B.koBy = -1; B.sayRev = 1; } B.g = null; B.keys = []; return i; }
  if (['hurt', 'fall', 'down'].includes(a.st)) { B.keys = []; B.guard = 0; if (rng() < dt * 2) B.g = null; return i; }
  if (B.sayRev && free2(a)) { B.sayRev = 0; talk(a, P.say.rev); }
  while (B.keys.length && B.keys[0].t <= S.t) { const k = B.keys.shift(); i[k.k] = 1; if (k.dir) i.mx = k.dir; } if (B.keys.length || i.attack || i.skill) return i; // 正在按連段
  if (S.t < B.guard) { if (free(a) && B.guardF) a.face = B.guardF; i.defend = 1; return i; }
  if (defendSelf(a, B, D)) return i; if (S.t < B.sideT) { i.mz = B.side; return i; }
  const dg = danger(a); if (dg) { B.dgT = (B.dgT || 0) + dt; if (B.dodge == null) B.dodge = rng() > D.slip; if (B.dodge && B.dgT > D.react * 1.5 && free(a)) { i.mz = dg; return i; } } else { B.dgT = 0; B.dodge = null; }
  if (a.carry) { const own = S.actors.find(q => q.team === a.team && q.kind === 'voter' && active(q) && Math.abs(q.x - a.x) > 90 && Math.abs(q.x - a.x) < 400), t = S.heroes.find(q => enemy(a.team, q.team) && q.st !== 'dead' && Math.abs(q.x - a.x) < 360) || own; if (t && sgn(t.x - a.x) !== a.face) i.mx = sgn(t.x - a.x); else if (a.carryT > .3 + D.react) i.attack = 1; return i; }
  // 大絕：看準人多才放，但會慢半拍；慌了會亂放
  if (a.en >= 100 && free2(a)) {
    const n = S.actors.filter(q => enemy(a.team, q.team) && active(q) && !(a.gear === 'band' && (q.minion || q.kind === 'hero')) && Math.abs(q.z - a.z) < 130 && (a.gear === 'band' || a.gear === 'horn' ? Math.abs(q.x - a.x) < 270 : (q.x - a.x) * a.face > 20 && (q.x - a.x) * a.face < 420)).length, need = B.mood === 'panic' ? 1 : B.mood === 'cocky' ? 4 : a.gear === 'band' ? 2 : 3;
    if (n >= need) { if (!B.ultT) B.ultT = S.t + late(D); else if (S.t > B.ultT) { B.ultT = 0; i.ult = 1; return i; } } else if (B.ultT && S.t > B.ultT) { B.ultT = 0; if (rng() < err(B, D)) { i.ult = 1; return i; } } else if (B.mood === 'panic' && rng() < dt * .12) { i.ult = 1; return i; }
  }
  if (a.st === 'convert') { i.convert = 1; return i; }
  if (!free2(a)) return i;
  // 靠站：聽到發車鈴才往回走。判斷會有誤差，貪心或緊張時可能趕不上
  if (S.tr.open && a.z < 6) { if (B.stop !== S.tr.i) { B.stop = S.tr.i; B.board = 1.5 + (rng() - .35) * 1.3 * D.judge - P.brave * .3; } if (S.tr.left < B.board + -a.z / 134) { B.g = null; i.mz = 1; return i; } }
  if (S.tr.opp && a.z < -4) { // 在對向車上：貪多久看膽量；有人跟過來就打
    if (B.stop !== S.tr.opp) { B.stop = S.tr.opp; B.board = 1.2 + (1 - P.brave) * 2.2 + (rng() - .35) * 1.4 * D.judge; B.want = 35 + P.brave * 60; } if (S.tr.opp.left < B.board || a.pk > B.want || a.hp < a.max * .2) { B.g = null; i.mz = 1; i.jump = 1; return i; }
    const t = S.heroes.find(q => enemy(a.team, q.team) && q.z < -4 && q.st !== 'dead' && Math.abs(q.x - a.x) < 420); if (t) duel(a, B, D, i, t, dt); return i;
  }
  // 目標：沒了、過期了，先停一下再想
  if (B.g && (S.t > B.gT || !valid(a, B.g))) { B.g = null; B.rest = D.react * (.4 + rng() * .9); } if (!B.g) { if ((B.rest -= dt) > 0) return i; choose(a, B, D); }
  if (S.t > B.lookT) { // 每隔一會兒才注意到身邊的新機會
    B.lookT = S.t + .45 + rng() * .5; B.late = late(D); const g = B.g.k; if (g !== 'harvest' && rng() < .55 * P.harvest) { const b = S.actors.find(q => q.kind === 'voter' && grab(q) && q.y <= 0 && q.team !== a.team && !allied(a.team, q.team) && Math.hypot(q.x - a.x, (q.z - a.z) * 1.4) < 240); if (b && !(b.team === NEU && diff === 0 && a.team) && valid(a, { k: 'harvest', b })) { B.g = { k: 'harvest', b }; B.gT = S.t + 3; } }
    if (B.mood === 'cocky' && a.lastHurt > 3 && rng() < P.taunt * .25 && !S.actors.some(q => enemy(a.team, q.team) && active(q) && Math.abs(q.x - a.x) < 260)) { i.taunt = 1; talk(a, P.say.taunt); return i; }
  }
  const g = B.g, b = g.b, near = S.actors.filter(q => enemy(a.team, q.team) && active(q) && q.y < 40 && Math.abs(q.x - a.x) < 84 && Math.abs(q.z - a.z) < 28).sort((p, q) => Math.abs(p.x - a.x) - Math.abs(q.x - a.x))[0];
  if (near && g.k !== 'harvest' && !(g.k === 'hunt' && near === b) && rng() < dt * 5 * (.4 + D.agg * .6)) { combo(a, B, D, sgn(near.x - a.x)); return i; } // 擋路的先打
  if (g.k === 'harvest') { const ax = Math.abs(b.x - a.x), az = Math.abs(b.z - a.z); if (ax < 66 && az < 34) { if ((B.hes = (B.hes || 0) + dt) < D.react * .5) return i; B.hes = 0; if (b.st === 'stun' && b.team !== a.team && rng() < P.grab) i.grab = 1; i.convert = 1; return i; } steer(a, B, i, b.x, b.z, 48, 16); return i; }
  if (g.k === 'hunt') { if (!sees(a, b)) { const w = where(a, B, b); steer(a, B, i, w.x, w.z ?? 125, 60, 40); if (Math.abs(w.x - a.x) < 80) B.g = null; return i; } duel(a, B, D, i, b, dt); return i; }
  if (g.k === 'farm') { const dx = b.x - a.x + B.aim * .35, ax = Math.abs(dx); if (ax < 84 && Math.abs(b.z - a.z) < 28) { if (rng() < dt * (3 + 5 * D.agg)) combo(a, B, D, sgn(b.x - a.x)); return i; } if (a.en >= tune.wave_cost && a.en < 85 && a.role.sk !== 'spin' && ax > 120 && ax < 380 && Math.abs(b.z - a.z) < 26 && rng() < dt * P.skill * D.agg) { B.keys = [{ k: 'skill', t: S.t, dir: sgn(dx) }]; return i; } steer(a, B, i, b.x - sgn(dx) * 66, b.z, 14, 12); return i; }
  if (g.k === 'site' || g.k === 'hold') {
    const s = g.s; if (!inSite(s, a) || Math.abs(s.x - a.x) > s.r * .7) { steer(a, B, i, s.x + (a.slot0 ??= (rng() - .5) * 120) * (s.plat ? .5 : 1), s.z, 30, s.plat ? 20 : 34); return i; }
    const t = S.heroes.find(q => enemy(a.team, q.team) && q.st !== 'dead' && Math.abs(q.x - a.x) < (P.reach > 250 ? 470 : 250)); if (t) duel(a, B, D, i, t, dt); if (Math.abs(a.x + i.mx * 20 - s.x) > 125) i.mx = 0; return i; // 顧點：不追出圈外
  }
  if (g.k === 'hop') { if (a.z < 26 && Math.abs(a.x - S.tr.opp.x) < OPP_W - 60) { i.mz = -1; i.jump = 1; return i; } steer(a, B, i, clamp(a.x, S.tr.opp.x - 900, S.tr.opp.x + 900), 4, 30, 8); return i; }
  if (g.k === 'item') { steer(a, B, i, b.x, b.z, 12, 9); return i; }
  if (g.k === 'box') { if (b.y > 0) steer(a, B, i, b.x, b.z, 40, 24); else steer(a, B, i, b.x, b.z, 14, 10); return i; }
  if (g.k === 'help') { const w = where(a, B, g.q); steer(a, B, i, w.x, w.z, 140, 50); if (Math.abs(w.x - a.x) < 200) B.g = null; } return i;
}
