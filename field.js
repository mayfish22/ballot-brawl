// 據點：車上的廣播車廂、沿線車站；佔領後多票、多存票、來小兵
'use strict';
const siteOpen = s => !s.plat || S.tr.open && S.tr.i === s.stop; // 車站只有停靠時碰得到，佔下來就一直是你的
const inSite = (s, a) => siteOpen(s) && ((a.x - s.x) / s.r) ** 2 + ((a.z - s.z) / s.rz) ** 2 < 1;
const owned = t => S.sites.filter(s => s.own === t).length;
const minions = t => S.actors.filter(a => a.minion && !a.gone && a.team === t).length;
function resetField() {
  S.sites = [{ id: 'radio', n: '廣播車廂', x: WORLD / 2, z: 125, r: 165, rz: 102 }]; resetTrip(); S.sites.forEach(s => Object.assign(s, { own: -1, cap: 0, p: 0, sp: 2, fight: 0, gift: 18 })); S.hint = null; S.hinted = {};
  for (const t of [0, 1, 2]) LOOKS['m' + t] = { s: 1, w: .95, skin: '#f2c9a2', hair: '#3a2c28', hs: 'cap', capc: TEAM[t].d, top: TEAM[t].c, sleeve: 1, pants: '#4a4d5c', shoe: '#f1efe8' };
}
function hint(k, s, d = 6) { if (S.hinted[k]) return; S.hinted[k] = 1; S.hint = { s, t: d }; }

// ---- 小兵：不算票，只負責搶點、打架；被打倒就回家 ----
function spawnMinion(t) {
  if (minions(t) >= Math.min(tune.minion_cap, owned(t)) || S.actors.length > 28) return; const x = homeX(t) + (rng() - .5) * 160;
  S.actors.push(mkActor({ kind: 'voter', minion: 1, type: 'm' + t, team: t, slot: Math.floor(rng() * 8), x, z: 40 + rng() * 140, face: dirOf(t), hp: tune.minion_hp, max: tune.minion_hp, size: tune.minion_size, big: .1, inv: .6 })); burst(x, 50, 20, 8, TEAM[t].c, 200, 'paper');
}
function goHome(a) { a.gone = 1; a.hp = 0; set(a, 'dead'); burst(a.x, a.z, 24, 10, '#fff', 180, 'puff'); }
function goalFor(a) { // 小兵和一半的選民去廣播車廂；另一半跟著主將，免得全擠在一起。月台只有主將能下去
  if (!a.minion && (a.slot % 2 === 0 || S.form[a.team] === 'guard')) return null;
  const s = S.sites[0]; if (!a.minion && Math.abs(s.x - a.x) > 900) return null; return { x: s.x + ((a.slot * 37) % 170 - 85), z: 50 + (a.slot * 53) % 150 };
}
function fieldStep(dt) {
  const h = hero(0); if (S.hint && (S.hint.t -= dt) <= 0) S.hint = null; if (S.actors.some(a => a.gone)) S.actors = S.actors.filter(a => !a.gone);
  for (const s of S.sites) {
    if (s.own >= 0 && (s.gift -= dt) <= 0) siteGift(s); if (!siteOpen(s)) { s.fight = 0; continue; }
    const n = [0, 0, 0]; for (const a of S.actors) if (a.team < NEU && active(a) && a.y < 80 && inSite(s, a)) n[a.team] += a.kind === 'hero' ? 2.2 : a.minion ? .7 : 1;
    const m = n.indexOf(Math.max(...n)), foe = Math.max(0, ...n.filter((_, t) => enemy(m, t))), was = s.own; s.fight = foe ? 1 : 0;
    let d = Math.min(3, n[m] - foe) * tune.capture_rate * (has(m, 'build') ? 1.6 : 1) * dt;
    if (n[m] && s.own >= 0 && allied(m, s.own)) d = 0; // 盟友的據點不搶
    if (d > 0) { if (s.own === m || s.own < 0 && s.cap === m) { s.p = Math.min(1, s.p + d); if (s.p >= 1) s.own = m; } else { s.p -= d; if (s.p <= 0) { s.p = -s.p; s.own = -1; s.cap = m; } } }
    else if (!n[m]) s.p += ((s.own < 0 ? 0 : 1) - s.p) * dt * .4;
    if (s.own !== was && s.own >= 0) { s.gift = 5; for (const t of S.teams) if (t !== s.own) addHate(t, s.own, was === t ? 14 : 3); say(`${TEAM[s.own].name}佔領${s.n}！`, TEAM[s.own].l, 1.4, s.perk || '有小兵幫忙，還會定期補氣'); s.own ? sfx.lose() : sfx.win(); burst(s.x, s.z - 60, 120, 40, TEAM[s.own].c, 420, 'paper'); }
    if (inSite(s, h) && s.own !== 0) hint('site', `站在圈裡就能佔領；多 ${siteVotes(0)} 票，開票時也會多存票`);
    for (const q of S.heroes) if (q.st !== 'dead' && inSite(s, q) && (s.own === q.team || allied(s.own, q.team))) q.hp = Math.min(q.max, q.hp + tune.site_heal * dt);
  }
  S.minT = (S.minT || 4) - dt; if (S.minT <= 0) { S.minT = tune.minion_every; for (const t of S.teams) if (owned(t)) spawnMinion(t); }
}

// ---- 畫面 ----
const ownC = s => s.own < 0 ? '#e9e4da' : TEAM[s.own].c;
function flag(x, y, s, t, k = 1) { ctx.strokeStyle = INK; ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 150 * k); ctx.stroke(); ctx.strokeStyle = '#e8dcc6'; ctx.lineWidth = 4; ctx.stroke(); const w = Math.sin(t * 4) * 5; shp(ctx, ownC(s), g => { g.moveTo(x + 2, y - 148 * k); g.quadraticCurveTo(x + 34, y - 156 * k + w, x + 70, y - 146 * k); g.lineTo(x + 70, y - 104 * k); g.quadraticCurveTo(x + 34, y - 114 * k + w, x + 2, y - 104 * k); g.closePath(); }, 3.4); }
function drawSite(s, t) {
  const y = sy(s.z); ctx.save(); ctx.globalAlpha = .2; ctx.fillStyle = ownC(s); ctx.beginPath(); ctx.ellipse(s.x, y, s.r, s.rz, 0, 0, 7); ctx.fill(); ctx.globalAlpha = .9; ctx.lineWidth = 7; ctx.strokeStyle = 'rgba(40,24,40,.4)'; ctx.stroke();
  ctx.strokeStyle = s.fight && Math.floor(t * 8) % 2 ? '#ffe27a' : '#fff'; ctx.lineWidth = 3; ctx.setLineDash([20, 12]); ctx.stroke(); ctx.setLineDash([]); if (s.p > .01) { ctx.strokeStyle = TEAM[s.own >= 0 ? s.own : s.cap].c; ctx.lineWidth = 9; ctx.beginPath(); ctx.ellipse(s.x, y, s.r, s.rz, 0, -1.57, -1.57 + 6.283 * s.p); ctx.stroke(); } ctx.restore();
}
function drawFlag(s, t) { const y = sy(s.z - s.rz), x = s.x - s.r + 27; flag(x, y, s, t, .8); if (!S.heroes.some(q => q.st !== 'dead' && Math.abs(q.x - x - 32) < 95 && Math.abs(sy(q.z) - q.y - 170 - (y - 136)) < 60)) text(s.n, x + 32, y - 136, 21, '#fff', 'center', INK); }
