// PROTOTYPE - NOT FOR PRODUCTION
// Question: 「打暈對方選民、握手搶過來」的混戰，2 分鐘一局好不好玩？
// Date: 2026-12-28
// 所有人物都用程式畫的紙娃娃骨架（之後可換成正式美術）。
'use strict';
const INK = '#2a1a22';
const CAMPS = [
  { name: '藍營', c: '#2f8fe8', d: '#1b5fae', l: '#a9dcff' },
  { name: '綠營', c: '#35ad4e', d: '#1e7434', l: '#b5f2b0' },
  { name: '白營', c: '#f2f7f8', d: '#23938f', l: '#d5fffb' },
];
// 0 = 玩家這邊、1 = 對手、2 = 中間選民；開打前依候選人的立場換色
const TEAM = [CAMPS[0], CAMPS[1], { name: '中間選民', c: '#8d8f96', d: '#5f6269', l: '#e6e7ea' }];
// 每種人：身形、髮型、衣著各自不同，剪影就分得出來
const LOOKS = {
  // 主將 h0（玩家）、h1（對手）由候選人資料即時產生，見 lobby.js
  boss:   { s: 1, w: 1.34, skin: '#d9a074', hair: '#1f1716', hs: 'flat', shades: 1, top: '#c9402f', floral: 1, sleeve: 1, pants: '#33343d', shoe: '#5b3a24', chain: 1 },
  rider:  { s: 1, skin: '#eebb8d', hair: '#222', hs: 'helmet', top: '#f2a91c', sleeve: 2, pants: '#2f3440', shoe: '#e9e9e9', pack: 1 },
  girl:   { s: 1, w: .88, skin: '#fbd2ae', hair: '#5a3423', hs: 'pony', top: '#fdfdfd', sleeve: 1, skirt: '#31508f', pants: '#fbd2ae', shoe: '#4a2c1d' },
  elder:  { s: 1, w: 1.08, skin: '#f0c8a4', hair: '#cfd0d6', hs: 'curly', top: '#a55c98', sleeve: 2, pants: '#5d3b56', shoe: '#30282c', old: 1 },
  net:    { s: 1, skin: '#f4d3b5', hair: '#26222e', hs: 'cap', glasses: 1, phones: 1, top: '#565b78', hood: 1, sleeve: 2, pants: '#77808c', shoe: '#c7554d', keyb: 1 },
  uncle:  { s: 1, w: 1.05, skin: '#e9b48c', hair: '#b9b4b0', hs: 'combover', mouth: 'mustache', top: '#efe6d2', vestc: '#b49a6c', sleeve: 1, pants: '#5b5348', shoe: '#4a3427' },
  auntie: { s: 1, w: 1.16, skin: '#f2c49c', hair: '#4a2b33', hs: 'curly', old: 1, top: '#c9528a', sleeve: 2, pants: '#3f3450', shoe: '#7a3f57' },
  chief:  { s: 1.12, w: .8, skin: '#dcab84', hair: '#c9c9cc', hs: 'combover', eye: 'square', mouth: 'smirk', top: '#f3f0e6', vestc: '#a8905f', sleeve: 1, pants: '#57524a', shoe: '#3a2d25', badge: 1 },
  passer: { s: 1, skin: '#efc49c', hair: '#33302f', hs: 'short', top: '#8b9097', sleeve: 2, pants: '#4c4f57', shoe: '#3a3a3a' },
};
function mix(a, b, t) {
  const p = h => { h = h.replace('#', ''); if (h.length === 3) h = [...h].map(c => c + c).join(''); return [0, 2, 4].map(i => parseInt(h.substr(i, 2), 16)); };
  const x = p(a), y = p(b); return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * t)).join(',')})`;
}
const shadeCache = {};
const shade = c => shadeCache[c] || (shadeCache[c] = mix(c, '#3a1e4a', .28));
const P0 = { fa: [.75, 1.5], ba: [.35, 1.7], fl: [.3, .35], bl: [-.35, .25], lean: .06, hy: 0, rot: 0, head: 0 };
function poseFor(a, t) {
  const s = a.st, k = a.stT, p = { ...P0 };
  const ph = a.phase || 0;
  if (s === 'idle' && a.pers && PERS[a.pers]) { const b = Math.sin(t * 3 + ph); PERS[a.pers].pose(p, b); }
  else if (s === 'gaze') { p.head = -.5; p.lean = -.14; p.fa = [.1, .1]; p.ba = [-.1, .1]; p.fl = [.12, .05]; p.bl = [-.12, .05]; }
  else if (s === 'idle') { const b = Math.sin(t * 5 + ph); p.hy = 1.4 + b * 1.2; p.fa = [.75 + b * .06, 1.5]; p.ba = [.35 - b * .06, 1.7]; if (a.calm) { p.fa = [.1, .25]; p.ba = [-.1, .25]; p.fl = [.1, .05]; p.bl = [-.1, .05]; p.lean = 0; } }
  else if (s === 'walk') { const w = Math.sin(a.gait), c = Math.cos(a.gait); p.fl = [w * .6, Math.max(0, c) * .8 + .1]; p.bl = [-w * .6, Math.max(0, -c) * .8 + .1]; p.fa = [-w * .5 + .3, .9]; p.ba = [w * .5 + .2, .9]; p.hy = Math.abs(c) * 2; p.lean = .1; }
  else if (s === 'run') { const w = Math.sin(a.gait), c = Math.cos(a.gait); p.fl = [w * 1.05 + .15, Math.max(0, c) * 1.5 + .2]; p.bl = [-w * 1.05 + .15, Math.max(0, -c) * 1.5 + .2]; p.fa = [-w * 1.1, 1.5]; p.ba = [w * 1.1, 1.5]; p.hy = -Math.abs(w) * 3; p.lean = .38; }
  else if (s === 'atk1') { p.fa = k < .06 ? [-.4, 2] : [1.52, .05]; p.ba = [.1, 2]; p.lean = .2; p.fl = [.55, .5]; p.bl = [-.6, .1]; p.hy = 4; }
  else if (s === 'atk2') { p.ba = k < .06 ? [-.4, 2] : [1.6, .02]; p.fa = [-.2, 2]; p.lean = .34; p.fl = [.6, .6]; p.bl = [-.7, .05]; p.hy = 5; }
  else if (s === 'atk3') { if (k < .1) { p.fl = [.2, 1.6]; p.lean = .1; } else { p.fl = [1.95, .02]; p.lean = -.42; } p.bl = [-.12, .1]; p.fa = [-.7, .5]; p.ba = [.6, 1.8]; }
  else if (s === 'dash') { p.lean = .75; p.fa = [1.5, .1]; p.ba = [1.25, .1]; p.fl = [.5, .9]; p.bl = [-1.1, .15]; p.hy = 6; }
  else if (s === 'jump') { p.fl = [.7, 1.4]; p.bl = [.1, 1.2]; p.fa = [1.9, .7]; p.ba = [-.8, .6]; }
  else if (s === 'air') { p.fl = [1.45, .02]; p.bl = [.5, 1.9]; p.lean = -.35; p.fa = [-.8, .6]; p.ba = [.8, 1.5]; }
  else if (s === 'defend') { p.fa = [1.05, 1.75]; p.ba = [1.2, 1.7]; p.lean = -.08; p.hy = 6; p.fl = [.5, .8]; p.bl = [-.5, .5]; }
  else if (s === 'roll') { p.rot = k / .42 * Math.PI * 2; p.hy = 12; p.fl = [1.7, 2]; p.bl = [1.5, 2]; p.fa = [1.4, 1.4]; p.ba = [1.4, 1.4]; p.lean = .4; }
  else if (s === 'cast') { p.fa = k < .14 ? [.5, 2.1] : [1.55, .12]; p.ba = [-.5, .5]; p.lean = k < .14 ? -.18 : .22; p.fl = [.6, .5]; p.bl = [-.7, .05]; p.hy = 4; }
  else if (s === 'shoot') { p.fa = k < .2 ? [-.9, 1] : [1.7, .1]; p.ba = [.6, 1.4]; p.lean = k < .2 ? -.2 : .3; }
  else if (s === 'vatk') { p.fa = k < .18 ? [2.1, .5] : [1.25, .1]; p.ba = [.2, 1.6]; p.lean = k < .18 ? -.15 : .3; p.fl = [.5, .4]; }
  else if (s === 'ult') { if (k < .35) { p.fa = [.5, 2.2]; p.ba = [.5, 2.2]; p.hy = 9; p.fl = [.8, 1.3]; p.bl = [-.5, 1.1]; } else { p.fa = [2.0, .6]; p.ba = [-2.0, -.6]; p.hy = -3; p.fl = [.35, .05]; p.bl = [-.35, .05]; p.lean = -.12; } }
  else if (s === 'upper') { if (k < .05) { p.fa = [-.5, 1.4]; p.hy = 11; p.fl = [.7, 1.1]; p.bl = [-.6, .8]; p.lean = .3; } else { p.fa = [2.9, .1]; p.ba = [-.6, 1.2]; p.lean = -.18; p.hy = -5; p.fl = [.9, 1.5]; p.bl = [-.2, .1]; } }
  else if (s === 'charge') { if (k < .16) { p.lean = -.25; p.hy = 8; p.fa = [-.6, 1.6]; p.ba = [-.9, 1.4]; p.fl = [.7, 1]; } else { const w = Math.sin(t * 34); p.lean = 1.05; p.head = -.25; p.fa = [-1.1, .3]; p.ba = [-1.3, .2]; p.fl = [w * 1.1, .8]; p.bl = [-w * 1.1, .8]; p.hy = 8; } }
  else if (s === 'dive') { if (k < .14) { p.fl = [1.5, 2.1]; p.bl = [1.2, 2]; p.fa = [2.7, .3]; p.ba = [-2.6, -.3]; } else { p.fl = [.35, .02]; p.bl = [.15, .05]; p.fa = [2.6, .1]; p.ba = [-2.5, -.1]; p.lean = -.15; } }
  else if (s === 'slam' || s === 'pound') { p.hy = 15; p.fl = [1.2, 1.7]; p.bl = [-.5, 1.3]; p.lean = .5; p.fa = [.5, .1]; p.ba = [-.9, .3]; }
  else if (s === 'spin') { const w = Math.sin(t * 40); p.fa = [1.57 * w, .05]; p.ba = [-1.57 * w, -.05]; p.fl = [.4, .1]; p.bl = [-.4, .1]; p.lean = w * .12; p.hy = -4; }
  else if (s === 'kiss') { p.fa = k < .1 ? [1.6, 2.1] : [1.7, .1]; p.ba = [-.9, .8]; p.fl = [.5, .3]; p.bl = [-.7, 1.7]; p.lean = .12; }
  else if (s === 'leaflet') { const w = Math.sin(k * 45); p.fa = [1.4 + w * .9, .1]; p.ba = [1.4 - w * .9, .1]; p.fl = [.9, 1.4]; p.bl = [.2, 1.3]; p.lean = .2; }
  else if (s === 'wind') { const b = Math.sin(t * 60) * .05; p.fa = [2.8 + b, .3]; p.ba = [2.5 - b, .4]; p.lean = -.32 + b; p.hy = 5; p.fl = [.6, .5]; p.bl = [-.5, .3]; if (a.next === 'rush') { p.fa = [-.8, 1.5]; p.ba = [-1, 1.3]; p.lean = .45 + b; p.hy = 10; } }
  else if (s === 'rush') { const w = Math.sin(t * 32); p.lean = .8; p.fa = [1.5, .1]; p.ba = [1.3, .1]; p.fl = [w, .8]; p.bl = [-w, .8]; p.hy = 5; }
  else if (s === 'lag') { p.lean = .5; p.head = .2; p.hy = 9; p.fa = [.35, .1]; p.ba = [.1, .1]; p.fl = [.6, .7]; p.bl = [-.5, .5]; }
  else if (s === 'repair') { const b = Math.abs(Math.sin(t * 9 + ph)); p.fa = [2.5 - b * 1.7, .4]; p.ba = [.7, .8]; p.lean = .15 + b * .3; p.hy = 8; p.fl = [.6, .8]; p.bl = [-.5, .6]; }
  else if (s === 'held') { const w = Math.sin(t * 16 + ph) * .5; p.rot = -1.5; p.fa = [1.8 + w, .3]; p.ba = [-1.6 - w, .4]; p.fl = [.5 + w, .6]; p.bl = [-.3 - w, .5]; }
  else if (s === 'toss') { p.rot = -1.5; p.fa = [2.9, .1]; p.ba = [2.7, .1]; p.fl = [.2, .1]; p.bl = [-.1, .1]; }
  else if (s === 'hurt') { p.lean = -.42; p.fa = [.9, .3]; p.ba = [-.9, .4]; p.head = -.25; p.fl = [.5, .2]; p.bl = [-.3, .5]; }
  else if (s === 'fall') { p.rot = -Math.min(1.5, .5 + k * 3.4); p.fa = [2.2, .3]; p.ba = [-1.7, .3]; p.fl = [.7, .5]; p.bl = [.1, .7]; }
  else if (s === 'down') { p.rot = -1.52; p.fa = [2.4, .1]; p.ba = [-.4, .3]; p.fl = [.2, .5]; p.bl = [-.1, .1]; }
  else if (s === 'stun') { const b = Math.sin(t * 4 + ph); p.hy = 21; p.fl = [1.5, .1]; p.bl = [1.3, .25]; p.fa = [.35, .3]; p.ba = [-.45, .1]; p.lean = b * .13; p.head = b * .28; }
  else if (s === 'convert') { const b = Math.sin(t * 22) * .22; p.fa = [1.25 + b, .2]; p.ba = [1.1 + b, .3]; p.lean = .24; p.hy = 7; p.fl = [.6, .9]; p.bl = [-.5, .7]; }
  else if (s === 'cheer') { const b = Math.sin(t * 9 + ph); p.hy = -Math.abs(b) * 7; p.fa = [2.0 + b * .2, .55]; p.ba = [-2.0 + b * .2, -.55]; p.fl = [.2, .3]; p.bl = [-.2, .3]; }
  else if (s === 'sad') { p.lean = .35; p.head = .4; p.fa = [.15, .1]; p.ba = [.05, .1]; p.fl = [.08, .05]; p.bl = [-.08, .05]; }
  if ((a.holding || a.carry) && s !== 'throw' && ['idle', 'walk', 'run', 'jump'].includes(s)) { p.fa = [1.95, .75]; p.ba = [-2.0, -.7]; }
  if (s === 'throw') { p.fa = k < .1 ? [3, .1] : [1.45, .05]; p.ba = k < .1 ? [2.9, .1] : [1.25, .05]; p.lean = k < .1 ? -.25 : .4; p.fl = [.6, .5]; p.bl = [-.6, .1]; }
  return p;
}
function ease(a, dt, t) { // 姿勢平滑過渡
  const g = poseFor(a, t), c = a.pose || (a.pose = JSON.parse(JSON.stringify(g)));
  const fast = /atk|dash|air|upper|charge|dive|slam|spin|kiss|leaflet|wind|rush|pound|toss|cast|throw|shoot|ult|hurt|vatk/.test(a.st) ? 38 : 17;
  const k = 1 - Math.exp(-dt * fast);
  for (const n of ['fa', 'ba', 'fl', 'bl']) for (let i = 0; i < 2; i++) c[n][i] += (g[n][i] - c[n][i]) * k;
  for (const n of ['lean', 'hy', 'head']) c[n] += (g[n] - c[n]) * k;
  c.rot = a.st === 'roll' ? g.rot : (Math.abs(c.rot) > 3 ? g.rot : c.rot + (g.rot - c.rot) * k);
}
function limb(g, x, y, a1, a2, l1, l2, w, c1, c2, end) {
  const kx = x + Math.sin(a1) * l1, ky = y + Math.cos(a1) * l1, ex = kx + Math.sin(a2) * l2, ey = ky + Math.cos(a2) * l2;
  g.lineCap = g.lineJoin = 'round';
  g.strokeStyle = INK; g.lineWidth = w + 5; g.beginPath(); g.moveTo(x, y); g.lineTo(kx, ky); g.lineTo(ex, ey); g.stroke();
  g.strokeStyle = c2; g.lineWidth = w; g.beginPath(); g.moveTo(kx, ky); g.lineTo(ex, ey); g.stroke();
  g.strokeStyle = c1; g.beginPath(); g.moveTo(x, y); g.lineTo(kx, ky); g.stroke();
  if (end) end(ex, ey, a2);
  return [ex, ey, a2];
}
let WHITE = false; // 被打中的瞬間整個人變白（不用濾鏡，手機才跑得順）
function shp(g, fill, path, lw = 2.6) { if (WHITE) fill = '#fff'; g.beginPath(); path(g); g.fillStyle = fill; g.fill(); if (lw) { g.strokeStyle = INK; g.lineWidth = lw; g.lineJoin = 'round'; g.stroke(); } }
function drawHead(g, L, mood, team, t = 0) {
  const r = 22; if (L.hs === 'bald' || L.hs === 'combover') shp(g, L.skin, g => g.ellipse(-20, 4, 5, 7, 0, 0, 7), 2.6);
  // 後髮
  if (L.hs === 'pony') { const sw = Math.sin(t * 6) * 3; shp(g, L.hair, g => { g.moveTo(-14, -14); g.quadraticCurveTo(-42, -16 + sw, -36, 14 + sw); g.quadraticCurveTo(-26, 8, -14, 2); }); }
  if (L.hs === 'curly') for (const [x, y, q] of [[-20, 2, 9], [-22, -9, 10], [-13, -20, 11], [2, -25, 11], [15, -19, 9]]) shp(g, L.hair, g => g.arc(x, y, q, 0, 7));
  if (L.hs === 'twin') for (const d of [-1, 1]) { const sw = Math.sin(t * 6 + d) * 3; shp(g, L.hair, g => { g.moveTo(d * 17, -14); g.quadraticCurveTo(d * 42, -20 + sw, d * 37, 18 + sw); g.quadraticCurveTo(d * 30, 26 + sw, d * 25, 12); g.quadraticCurveTo(d * 26, 0, d * 15, -4); }); shp(g, '#ff6f91', g => g.arc(d * 21, -12, 4.5, 0, 7), 2); }
  if (L.hs === 'afro') for (let i = 0; i < 11; i++) { const an = 2.5 + i * .44; shp(g, L.hair, g => g.arc(Math.cos(an) * 25, -9 + Math.sin(an) * 23, 13, 0, 7)); g.fillStyle = L.hair; g.beginPath(); g.ellipse(0, -9, 27, 25, 0, 0, 7); g.fill(); }
  // 頭巾尾巴
  if (team < 2 && L.hs !== 'helmet') { const w = Math.sin(t * 9) * 4; shp(g, TEAM[team].c, g => { g.moveTo(-19, -9); g.lineTo(-38, -4 + w); g.lineTo(-33, 3 + w); g.lineTo(-19, -3); }, 2.2); }
  // 臉
  shp(g, L.skin, g => g.ellipse(1, 0, r, r - 1, 0, 0, 7), 3);
  g.save(); g.beginPath(); g.ellipse(1, 0, r - 1.4, r - 2.4, 0, 0, 7); g.clip();
  g.fillStyle = shade(L.skin); g.globalAlpha = .45; g.beginPath(); g.ellipse(-9, 9, 17, 17, 0, 0, 7); g.ellipse(4, 1, 20, 18, 0, 0, 7, true); g.fill('evenodd'); g.globalAlpha = 1; g.restore();
  // 五官（面向右側 3/4）
  const ex1 = 1, ex2 = 14, ey = 3;
  g.strokeStyle = INK; g.fillStyle = INK; g.lineCap = 'round'; g.lineWidth = 2.4;
  if (mood === 'hurt') { for (const x of [ex1, ex2]) { g.beginPath(); g.moveTo(x - 4, ey - 4); g.lineTo(x + 3, ey); g.lineTo(x - 4, ey + 4); g.stroke(); } }
  else if (mood === 'stun') { for (const x of [ex1, ex2]) { g.lineWidth = 1.8; g.beginPath(); for (let i = 0; i < 16; i++) { const a = i * .75 + t * 6, q = i * .34; g.lineTo(x + Math.cos(a) * q, ey + Math.sin(a) * q); } g.stroke(); } }
  else if (mood === 'happy' || (L.old && mood !== 'angry')) { for (const x of [ex1, ex2]) { g.beginPath(); g.arc(x, ey + 2, 4, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); } }
  else if (mood === 'sad') { for (const x of [ex1, ex2]) { g.beginPath(); g.arc(x, ey - 1, 4, .2, Math.PI - .2); g.stroke(); } g.fillStyle = '#7fd0ff'; g.beginPath(); g.ellipse(ex1 - 2, ey + 8, 2.4, 4, 0, 0, 7); g.fill(); }
  else if (L.eye && EYES[L.eye] && EYES[L.eye].draw) EYES[L.eye].draw(g, ex1, ex2, ey);
  else if (!L.shades) for (const x of [ex1, ex2]) { g.fillStyle = '#fff'; g.beginPath(); g.ellipse(x, ey, 4.6, 6, 0, 0, 7); g.fill(); g.lineWidth = 1.6; g.stroke(); g.fillStyle = '#3a2018'; g.beginPath(); g.ellipse(x + 1.2, ey + .6, 3, 4.4, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x + 2.2, ey - 1.6, 1.3, 0, 7); g.fill(); }
  g.strokeStyle = INK; g.lineWidth = 2.8;
  if (mood === 'angry') { g.beginPath(); g.moveTo(ex1 - 5, ey - 9); g.lineTo(ex1 + 4, ey - 6); g.moveTo(ex2 - 3, ey - 6); g.lineTo(ex2 + 4, ey - 9.5); g.stroke(); }
  else if (mood === 'sad') { g.beginPath(); g.moveTo(ex1 - 5, ey - 6); g.lineTo(ex1 + 4, ey - 9); g.moveTo(ex2 - 3, ey - 9); g.lineTo(ex2 + 4, ey - 6); g.stroke(); }
  if (L.shades && mood !== 'stun') { shp(g, '#17171d', g => { g.moveTo(-7, -2); g.lineTo(22, -2); g.lineTo(20, 7); g.lineTo(11, 7); g.lineTo(8, 1); g.lineTo(5, 7); g.lineTo(-5, 7); g.closePath(); }, 2); g.fillStyle = '#6b7690'; g.fillRect(-2, 0, 4, 2); g.fillRect(13, 0, 4, 2); }
  if (L.glasses && mood !== 'stun') { g.lineWidth = 2; g.strokeStyle = '#17131a'; g.beginPath(); g.arc(ex1, ey, 6.8, 0, 7); g.moveTo(ex2 + 6.4, ey); g.arc(ex2, ey, 6.4, 0, 7); g.stroke(); }
  if (L.eye === 'square' && mood !== 'stun') { g.lineWidth = 2; g.strokeStyle = '#17131a'; g.strokeRect(ex1 - 6.5, ey - 6.5, 12, 13); g.strokeRect(ex2 - 5.5, ey - 6.5, 12, 13); }
  if (L.eye === 'round' && mood !== 'stun') { g.lineWidth = 2; g.strokeStyle = '#17131a'; g.beginPath(); g.arc(ex1, ey, 6.8, 0, 7); g.moveTo(ex2 + 6.4, ey); g.arc(ex2, ey, 6.4, 0, 7); g.stroke(); }
  if (L.nose && NOSES[L.nose]) NOSES[L.nose].draw(g);
  if (L.old) { g.lineWidth = 1.2; g.globalAlpha = .5; g.beginPath(); g.arc(7, 13, 10, .3, .9); g.stroke(); g.globalAlpha = 1; }
  g.strokeStyle = INK; g.lineWidth = 2.2;
  if (mood === 'angry' || mood === 'happy') shp(g, '#8f2430', g => { g.moveTo(3, 11); g.lineTo(15, 11); g.quadraticCurveTo(12, 19, 8, 18); g.quadraticCurveTo(4, 17, 3, 11); }, 2);
  else if (mood === 'hurt' || mood === 'stun') shp(g, '#8f2430', g => g.ellipse(8, 14, 4, 3.4, 0, 0, 7), 2);
  else if (mood !== 'sad' && L.mouth && MOUTHS[L.mouth].draw) MOUTHS[L.mouth].draw(g);
  else { g.beginPath(); if (mood === 'sad') g.arc(8, 17, 5, Math.PI * 1.2, Math.PI * 1.8); else { g.moveTo(5, 13); g.lineTo(12, 12); } g.stroke(); }
  if (L.mouth === 'mustache') shp(g, L.hs === 'bald' ? '#3a2a24' : L.hair, g => { g.moveTo(8, 8); g.quadraticCurveTo(0, 7, -3, 13); g.quadraticCurveTo(4, 14, 8, 11); g.quadraticCurveTo(14, 14, 19, 12); g.quadraticCurveTo(15, 7, 8, 8); }, 1.8);
  if (L.mouth === 'goatee') shp(g, '#3a2a24', g => { g.moveTo(3, 17); g.lineTo(13, 17); g.lineTo(9, 26); g.closePath(); }, 1.8);
  // 前髮
  const h = L.hair;
  if (L.hs === 'bald') { g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.ellipse(-6, -14, 6, 3, -.5, 0, 7); g.fill(); }
  if (L.hs === 'combover') { shp(g, h, g => { g.moveTo(-21, 8); g.quadraticCurveTo(-27, -4, -20, -12); g.lineTo(-13, -9); g.lineTo(-13, 7); g.closePath(); }, 2.4); g.strokeStyle = h; g.lineWidth = 2.4; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(-15, -13 - i * 2); g.quadraticCurveTo(0, -27 - i * 2, 15, -15 - i * 2); g.stroke(); } }
  if (L.hs === 'side') { shp(g, h, g => { g.moveTo(-21, 7); g.quadraticCurveTo(-29, -20, -10, -26); g.quadraticCurveTo(8, -35, 22, -20); g.quadraticCurveTo(25, -12, 21, -6); g.quadraticCurveTo(8, -8, -8, -17); g.quadraticCurveTo(-13, -6, -14, 7); g.closePath(); }); g.strokeStyle = '#8d8093'; g.lineWidth = 2.2; g.beginPath(); g.arc(2, -8, 17, -1.9, -.8); g.stroke(); }
  if (L.hs === 'wavy') shp(g, h, g => { g.moveTo(-20, 11); g.quadraticCurveTo(-32, 0, -25, -11); g.quadraticCurveTo(-26, -29, -6, -27); g.quadraticCurveTo(2, -33, 11, -27); g.quadraticCurveTo(28, -26, 24, -9); g.quadraticCurveTo(28, 0, 22, 4); g.quadraticCurveTo(21, -8, 8, -17); g.quadraticCurveTo(0, -5, -12, -2); g.quadraticCurveTo(-11, 5, -14, 11); g.closePath(); });
  if (L.hs === 'twin') shp(g, h, g => { g.moveTo(-20, 8); g.quadraticCurveTo(-28, -27, 1, -28); g.quadraticCurveTo(27, -26, 23, 2); g.lineTo(18, -5); g.lineTo(12, -4); g.lineTo(5, -6); g.lineTo(-3, -4); g.lineTo(-11, -5); g.lineTo(-13, 8); g.closePath(); });
  if (L.hs === 'afro') shp(g, h, g => { g.moveTo(-21, 4); g.quadraticCurveTo(-24, -24, 2, -24); g.quadraticCurveTo(25, -22, 22, -6); g.quadraticCurveTo(4, -14, -12, -6); g.lineTo(-14, 4); g.closePath(); }, 0);
  if (L.hs === 'punk') { shp(g, '#e8447a', g => { g.moveTo(-22, 0); g.lineTo(-37, -8); g.lineTo(-24, -14); g.lineTo(-31, -30); g.lineTo(-14, -24); g.lineTo(-10, -44); g.lineTo(1, -26); g.lineTo(13, -42); g.lineTo(15, -22); g.lineTo(27, -28); g.lineTo(20, -11); g.quadraticCurveTo(0, -17, -16, -8); g.closePath(); }); }
  if (L.hs === 'pomp') { shp(g, h, g => { g.moveTo(-21, 7); g.quadraticCurveTo(-28, -18, -12, -23); g.quadraticCurveTo(4, -45, 30, -31); g.quadraticCurveTo(37, -20, 22, -14); g.quadraticCurveTo(2, -10, -13, -9); g.lineTo(-14, 7); g.closePath(); }); g.strokeStyle = '#fff2b0'; g.lineWidth = 2.6; g.beginPath(); g.arc(12, -22, 12, -2.6, -.9); g.stroke(); }
  if (L.hs === 'messy') shp(g, h, g => { g.moveTo(-21, 7); g.lineTo(-28, -4); g.lineTo(-23, -8); g.lineTo(-30, -19); g.lineTo(-19, -19); g.lineTo(-18, -32); g.lineTo(-6, -25); g.lineTo(3, -34); g.lineTo(9, -24); g.lineTo(22, -26); g.lineTo(19, -15); g.lineTo(26, -8); g.lineTo(16, -9); g.lineTo(11, -3); g.lineTo(6, -11); g.lineTo(-1, -3); g.lineTo(-6, -11); g.lineTo(-12, -2); g.lineTo(-14, 8); g.closePath(); });
  if (L.hs === 'bowl') { shp(g, h, g => { g.moveTo(-22, 10); g.quadraticCurveTo(-29, -27, 1, -28); g.quadraticCurveTo(27, -27, 23, -3); g.lineTo(16, -5); g.lineTo(10, -3); g.lineTo(4, -5); g.lineTo(-3, -3); g.lineTo(-10, -4); g.lineTo(-13, 10); g.closePath(); }); g.strokeStyle = '#7a6a86'; g.lineWidth = 2.6; g.beginPath(); g.arc(1, -4, 18, -2.2, -1.2); g.stroke(); }
  if (L.hs === 'flat') shp(g, h, g => { g.moveTo(-21, 3); g.lineTo(-23, -15); g.quadraticCurveTo(-22, -25, -15, -26); g.lineTo(-10, -23); g.lineTo(-5, -27); g.lineTo(1, -24); g.lineTo(7, -27); g.lineTo(12, -24); g.quadraticCurveTo(22, -26, 22, -14); g.lineTo(18, -10); g.lineTo(-12, -10); g.lineTo(-14, 3); g.closePath(); });
  if (L.hs === 'pony') { shp(g, h, g => { g.moveTo(-20, 9); g.quadraticCurveTo(-28, -27, 2, -27); g.quadraticCurveTo(26, -25, 23, 1); g.quadraticCurveTo(15, -4, 12, -13); g.quadraticCurveTo(2, -3, -11, -5); g.lineTo(-13, 9); g.closePath(); }); }
  if (L.hs === 'short') shp(g, h, g => { g.moveTo(-21, 5); g.quadraticCurveTo(-27, -27, 2, -27); g.quadraticCurveTo(25, -26, 22, -6); g.lineTo(12, -12); g.lineTo(-10, -9); g.lineTo(-14, 5); g.closePath(); });
  if (L.hs === 'curly') for (const [x, y, q] of [[-10, -15, 8], [2, -18, 8], [13, -13, 7]]) shp(g, h, g => g.arc(x, y, q, 0, 7), 2);
  if (L.hs === 'cap') { shp(g, h, g => { g.moveTo(-21, 9); g.lineTo(-22, -8); g.lineTo(-11, -8); g.lineTo(-13, 9); g.closePath(); }); shp(g, L.capc || '#c7554d', g => { g.moveTo(-23, -7); g.quadraticCurveTo(-22, -30, 2, -29); g.quadraticCurveTo(21, -28, 22, -9); g.lineTo(35, -6); g.lineTo(33, -2); g.lineTo(14, -6); g.closePath(); }); }
  if (L.hs === 'helmet') { shp(g, '#f6c22b', g => { g.moveTo(-23, 9); g.quadraticCurveTo(-32, -31, 2, -32); g.quadraticCurveTo(29, -31, 25, -6); g.lineTo(-8, -6); g.lineTo(-10, 12); g.closePath(); }, 3); g.fillStyle = '#fff3b8'; g.beginPath(); g.ellipse(-6, -23, 9, 3.4, -.4, 0, 7); g.fill(); shp(g, '#33435c', g => { g.moveTo(-6, -11); g.lineTo(26, -11); g.lineTo(27, -5); g.lineTo(-7, -5); g.closePath(); }, 2); }
  if (L.phones) { g.strokeStyle = INK; g.lineWidth = 8; g.beginPath(); g.arc(0, -4, 25, -2.7, -1.2); g.stroke(); g.strokeStyle = '#5fe0d0'; g.lineWidth = 4; g.stroke(); shp(g, '#5fe0d0', g => g.ellipse(-16, 3, 6, 9, 0, 0, 7)); }
  // 陣營頭帶
  if (team < 2) { const y = L.hs === 'helmet' ? -14 : -11; shp(g, TEAM[team].c, g => { g.moveTo(-22.5, y); g.quadraticCurveTo(2, y - 5, 23, y - 1); g.lineTo(23, y + 5); g.quadraticCurveTo(2, y + 2, -22.5, y + 7); g.closePath(); }, 2.2); if (L.gear && GEARS[L.gear].draw) GEARS[L.gear].draw(g, team, t); }
}

// ---- 捏臉零件（設計稿最終每類 70 款，原型先做一部分）----
const HAIRS = { messy: ['刺蝟頭', '#4a2c1d'], side: ['旁分油頭', '#231c22'], wavy: ['中分微捲', '#5a3a28'], bowl: ['鍋蓋頭', '#2b1d1a'], flat: ['平頭', '#1f1716'], pomp: ['飛機頭', '#e9bb3f'], combover: ['地中海', '#6b625e'], twin: ['雙馬尾', '#54303a'], pony: ['馬尾', '#6b3d26'], afro: ['爆炸頭', '#6a3b22'], punk: ['龐克頭', '#e8447a'], curly: ['阿嬤捲', '#8f6bb8'] };
const eyeBase = (g, x, y, k = 1) => { g.fillStyle = '#fff'; g.lineWidth = 1.6; g.beginPath(); g.ellipse(x, y, 4.6 * k, 6 * k, 0, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#3a2018'; g.beginPath(); g.ellipse(x + 1.2, y + .6, 3, 4.4, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x + 2.2, y - 1.6, 1.3, 0, 7); g.fill(); };
const starPath = (g, x, y, r) => { g.beginPath(); for (let i = 0; i < 10; i++) { const q = i % 2 ? r * .45 : r, a = i * .628 - 1.57; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); };
const EYES = {
  big: { n: '大眼' }, round: { n: '圓框眼鏡' }, square: { n: '粗框眼鏡' },
  smile: { n: '瞇瞇眼', draw(g, a, b, y) { for (const x of [a, b]) { g.beginPath(); g.arc(x, y + 2, 4.4, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); } } },
  sleepy: { n: '厭世眼', draw(g, a, b, y) { for (const x of [a, b]) { eyeBase(g, x, y); g.fillStyle = '#d99f78'; g.fillRect(x - 6, y - 7.5, 12, 7); g.strokeStyle = INK; g.lineWidth = 2.4; g.beginPath(); g.moveTo(x - 5.5, y); g.lineTo(x + 5.5, y); g.stroke(); } } },
  shades: { n: '墨鏡', draw(g, a, b, y) { shp(g, '#17171d', g => { g.moveTo(-7, -2); g.lineTo(22, -2); g.lineTo(20, 7); g.lineTo(11, 7); g.lineTo(8, 1); g.lineTo(5, 7); g.lineTo(-5, 7); g.closePath(); }, 2); g.fillStyle = '#8b97b5'; g.fillRect(-2, 0, 4, 2); g.fillRect(13, 0, 4, 2); } },
  heart: { n: '愛心眼', draw(g, a, b, y) { for (const x of [a, b]) shp(g, '#f0385c', g => { g.moveTo(x, y + 6); g.bezierCurveTo(x - 9, y - 1, x - 5, y - 8, x, y - 2); g.bezierCurveTo(x + 5, y - 8, x + 9, y - 1, x, y + 6); }, 1.6); } },
  star: { n: '星星眼', draw(g, a, b, y) { for (const x of [a, b]) { starPath(g, x, y, 7); g.fillStyle = '#ffcf3a'; g.fill(); g.lineWidth = 1.6; g.stroke(); } } },
  sharp: { n: '銳利眼', draw(g, a, b, y) { for (const x of [a, b]) { shp(g, '#fff', g => { g.moveTo(x - 5, y - 3); g.lineTo(x + 5, y - 1); g.lineTo(x + 4, y + 4); g.lineTo(x - 4, y + 4); g.closePath(); }, 1.8); g.fillStyle = INK; g.beginPath(); g.arc(x + 1.5, y + 1, 2.6, 0, 7); g.fill(); } } },
};
const NOSES = {
  none: { n: '小巧', draw() {} }, dot: { n: '自然', draw(g) { g.strokeStyle = INK; g.lineWidth = 1.8; g.beginPath(); g.arc(9, 8, 1.8, .2, 2.6); g.stroke(); } },
  garlic: { n: '蒜頭鼻', draw(g) { shp(g, '#efae82', g => g.ellipse(8.5, 7.5, 4.6, 3.6, 0, 0, 7), 1.8); } }, hook: { n: '鷹鉤鼻', draw(g) { shp(g, '#efb48a', g => { g.moveTo(7, 0); g.quadraticCurveTo(17, 5, 10, 11); g.lineTo(6, 8); g.closePath(); }, 1.8); } },
  wax: { n: '蓮霧鼻', draw(g) { shp(g, '#e8604f', g => { g.moveTo(8, 1); g.quadraticCurveTo(16, 8, 11, 11); g.lineTo(5, 11); g.quadraticCurveTo(1, 8, 8, 1); }, 1.8); } },
  tape: { n: 'OK 繃', draw(g) { g.save(); g.translate(8, 6); g.rotate(-.12); shp(g, '#f6d9a8', g => g.roundRect(-7, -2.6, 14, 5.4, 2.4), 1.6); g.fillStyle = '#d9a86a'; g.fillRect(-2, -1.4, 4, 3); g.restore(); } }, ring: { n: '鼻環', draw(g) { g.strokeStyle = '#c99a1c'; g.lineWidth = 2; g.beginPath(); g.arc(9, 9, 2.8, -.6, 3.8); g.stroke(); } },
};
const MOUTHS = {
  plain: { n: '平常心' }, mustache: { n: '八字鬍' }, goatee: { n: '山羊鬍' },
  grin: { n: '露齒笑', draw(g) { shp(g, '#fff', g => { g.moveTo(1, 11); g.lineTo(16, 11); g.quadraticCurveTo(13, 19, 8, 18); g.quadraticCurveTo(3, 18, 1, 11); }, 2); g.lineWidth = 1; g.beginPath(); g.moveTo(3, 14); g.lineTo(15, 14); g.stroke(); } },
  smirk: { n: '歪嘴笑', draw(g) { g.lineWidth = 2.4; g.beginPath(); g.moveTo(3, 14); g.quadraticCurveTo(10, 16, 16, 9); g.stroke(); } },
  shout: { n: '咆哮', draw(g) { shp(g, '#8f2430', g => g.ellipse(8, 14.5, 6, 5, 0, 0, 7), 2); g.fillStyle = '#ff8f8f'; g.beginPath(); g.ellipse(8, 17, 3.4, 1.8, 0, 0, 7); g.fill(); } },
  tongue: { n: '吐舌頭', draw(g) { g.beginPath(); g.moveTo(3, 12); g.quadraticCurveTo(9, 15, 15, 11); g.stroke(); shp(g, '#ff7f8f', g => { g.moveTo(8, 13); g.lineTo(14, 12); g.quadraticCurveTo(16, 21, 11, 20); g.quadraticCurveTo(8, 19, 8, 13); }, 1.8); } },
  lips: { n: '紅唇', draw(g) { shp(g, '#e0304f', g => { g.moveTo(3, 13); g.quadraticCurveTo(6, 9, 8.5, 11.5); g.quadraticCurveTo(11, 9, 14, 13); g.quadraticCurveTo(8.5, 19, 3, 13); }, 1.6); } },
};
const ROLES = { melee: { n: '近戰衝鋒型', d: ['血量 +25%', '被擊退距離減半'], hp: 1.25, kb: .5, mv: { d: [9, 10, 19], r: [96, 100, 112], t: 1 }, sk: 'charge', sa: 'dive', k: '鐵頭衝鋒', ka: '流星踏', ks: '衝鋒', kTalk: '衝啊！', kaTalk: '下去！' }, ranged: { n: '遠程干擾型', d: ['音波傷害 +40%', '集氣速度 +50%'], wave: 1.4, en: 1.5, mv: { d: [7, 8, 15], r: [94, 98, 166], t: 1.05, push: 1.5 }, sk: 'cast', sa: 'leaflet', k: '三向音波', ka: '傳單轟炸', ks: '音波', kTalk: '拜託拜託！', kaTalk: '看政見！' }, support: { n: '支援控場型', d: ['感化加快 25%', '跑速 +10%'], conv: .75, spd: 1.1, mv: { d: [6, 7, 14], r: [118, 118, 130], t: .78 }, sk: 'spin', sa: 'kiss', k: '應援旋風', ka: '飛吻', ks: '旋風', kTalk: '轉起來！', kaTalk: '愛你喔！' } };
const PERS = {
  hot: { n: '熱血衝鋒', d: '弓箭步，握拳待命', pose(p, b) { p.fa = [1.1, 1.7 + b * .08]; p.ba = [-.5, 1.3]; p.fl = [.6, .6]; p.bl = [-.6, .15]; p.lean = .2; p.hy = 5 + b; } },
  calm: { n: '成熟穩重', d: '抬頭挺胸，雙手交疊', pose(p, b) { p.fa = [.12, .95]; p.ba = [.5, .8]; p.fl = [.12, .02]; p.bl = [-.12, .02]; p.lean = -.05; p.hy = b * .6; } },
  bold: { n: '大膽狂野', d: '雙腳張開，雙手叉腰', pose(p, b) { p.fa = [-.75, 1.75]; p.ba = [-1.05, 2.1]; p.fl = [.45, .02]; p.bl = [-.45, .02]; p.lean = -.1; p.head = -.08; p.hy = 1 + b; } },
  shy: { n: '懦弱社恐', d: '縮著身體，隨時道歉', pose(p, b) { p.fa = [.45, 2]; p.ba = [.6, 1.9]; p.fl = [.12, .4]; p.bl = [.02, .3]; p.lean = .2; p.head = .22; p.hy = 4 + Math.abs(b) * 2; } },
  show: { n: '浮誇綜藝', d: '三七步，比搖滾手勢', pose(p, b) { p.fa = [1.95 + b * .15, .55]; p.ba = [-.6, 1.5]; p.fl = [.5, .05]; p.bl = [-.05, .05]; p.lean = -.14; p.head = b * .1; } },
  lazy: { n: '厭世躺平', d: '重心後仰，垮肩膀', pose(p, b) { p.fa = [-.12, .35]; p.ba = [-.3, .3]; p.fl = [.42, .1]; p.bl = [.02, .08]; p.lean = -.26; p.head = .16 + b * .04; p.hy = 2; } },
};
// 頭飾決定大絕招
const GEARS = {
  band: { n: '熱血頭帶', u: '愛情摩天輪', s: '摩天輪', d: '附近選民抬頭看呆 4 秒，直接就能握手搶走' },
  horn: { n: '大聲公髮箍', u: '凍蒜聲浪', s: '凍蒜', d: '震飛四周所有對手，己方選民士氣大振', draw(g, tm) { shp(g, '#fff', g => { g.moveTo(-4, -30); g.lineTo(-4, -22); g.lineTo(4, -20); g.lineTo(20, -14); g.lineTo(20, -40); g.closePath(); }, 2.4); shp(g, TEAM[tm].c, g => g.ellipse(20, -27, 4, 13, 0, 0, 7), 2.4); } },
  gogg: { n: '抗爭護目鏡', u: '萬蛋齊發', s: '蛋洗', d: '連丟 16 顆雞蛋，地上的蛋液會讓對手滑倒', draw(g) { for (const x of [0, 14]) { shp(g, '#e8e2d2', g => g.ellipse(x, -11, 8, 7, 0, 0, 7), 2.4); shp(g, '#7fd6ea', g => g.ellipse(x, -11, 5, 4.4, 0, 0, 7), 1.6); } } },
  hard: { n: '工地安全帽', u: '海景消波塊', s: '消波塊', d: '前方砸下四座消波塊，傷害最高', draw(g) { shp(g, '#f6c22b', g => { g.moveTo(-25, -12); g.quadraticCurveTo(-24, -40, 1, -40); g.quadraticCurveTo(25, -39, 26, -13); g.lineTo(33, -10); g.lineTo(32, -7); g.quadraticCurveTo(0, -14, -25, -8); g.closePath(); }, 3); g.fillStyle = '#fff3b8'; g.beginPath(); g.ellipse(-7, -31, 7, 3, -.5, 0, 7); g.fill(); } },
};

// (0,0) = 腳底中心，面向右
function drawPuppet(g, L, p, o) {
  const team = o.team, t = o.t || 0, W = L.w || 1, hero = L.sash;
  const leg = hero ? 15 : 12.5, hipY = -(leg * 2 + 3) + Math.max(0, p.hy) + Math.min(0, p.hy);
  g.save(); g.scale(L.s * (o.big || 1), L.s * (o.big || 1));
  if (p.rot) { const cy = hipY - 14; if (Math.abs(p.rot) <= 1.6) { const q = Math.min(1, -p.rot / 1.5); g.translate(q * 34, -q * 13); g.rotate(p.rot); } else { g.translate(0, cy); g.rotate(p.rot); g.translate(0, -cy); } }
  const foot = (x, y, a) => { g.save(); g.translate(x, y); g.rotate(-a * .55); shp(g, L.shoe, g => { g.moveTo(-6, -4); g.lineTo(4, -4); g.quadraticCurveTo(13, -2, 13, 4); g.lineTo(-6, 4); g.closePath(); }, 2.4); g.restore(); };
  const pantTop = L.pants, bare = L.skirt;
  const lw = 10 * (W > 1.2 ? 1.15 : 1);
  // 軀幹座標：以髖為原點傾斜
  const sx = Math.sin(p.lean) * 25, sy = hipY - Math.cos(p.lean) * 23;
  const hand = f => (x, y, a) => { shp(g, L.skin, g => g.arc(x, y, 5.6, 0, 7), 2.4); if (f) f(x, y, a); };
  const arm = (d, x, front) => { const sl = L.sleeve === 2 ? L.top : L.skin; const c = front ? L.top : shade(L.top); return limb(g, sx + x, sy + 3, d[0], d[0] + d[1], 11.5, 12, 8.5, c, front ? sl : shade(sl), hand(front ? o.prop : null)); };
  if (L.pack) { g.save(); g.translate(sx - 17, sy + 6); g.rotate(p.lean); shp(g, '#ffce3a', g => g.rect(-14, -14, 22, 27), 2.8); g.fillStyle = '#d8890f'; g.fillRect(-12, 4, 18, 4); g.restore(); }
  arm(p.ba, -6 * W, false);
  limb(g, -5 * W, hipY, p.bl[0], p.bl[0] - p.bl[1], leg, leg, lw, shade(pantTop), shade(bare ? L.skin : pantTop), foot);
  limb(g, 5 * W, hipY, p.fl[0], p.fl[0] - p.fl[1], leg, leg, lw, pantTop, bare ? L.skin : pantTop, foot);
  // 身體
  g.save(); g.translate(0, hipY); g.rotate(p.lean);
  const bw = 13.5 * W;
  if (L.skirt) shp(g, L.skirt, g => { g.moveTo(-11, -8); g.lineTo(11, -8); g.lineTo(18, 9); g.lineTo(-17, 9); g.closePath(); });
  shp(g, L.top, g => { g.moveTo(-bw + 2, -26); g.quadraticCurveTo(0, -30, bw - 2, -26); g.quadraticCurveTo(bw + 2, -12, bw - 1, L.skirt ? -5 : 4); g.quadraticCurveTo(0, L.skirt ? -2 : 8, -bw + 1, L.skirt ? -5 : 4); g.quadraticCurveTo(-bw - 2, -12, -bw + 2, -26); }, 3);
  g.save(); g.clip(); g.fillStyle = shade(L.top); g.globalAlpha = .5; g.fillRect(-bw - 3, -32, bw * .75, 44); g.globalAlpha = 1;
  if (L.floral) { g.fillStyle = '#ffd76a'; for (const [x, y] of [[-10, -18], [2, -8], [11, -19], [-4, 0], [13, -3]]) for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(x + Math.cos(i * 1.26) * 3, y + Math.sin(i * 1.26) * 3, 1.9, 0, 7); g.fill(); } }
  if (L.hood) { g.fillStyle = shade(L.top); g.fillRect(-2, -14, 13, 9); }
  if (L.vestc) { g.fillStyle = L.vestc; g.fillRect(-20, -32, 15, 44); g.fillRect(6, -32, 16, 44); }
  if (team < 2 && !hero && !L.badge && !L.capc) { g.fillStyle = TEAM[team].c; g.fillRect(-24, -32, 17, 44); g.fillRect(8, -32, 17, 44); g.fillStyle = '#fff'; g.fillRect(-7, -32, 2.4, 44); g.fillRect(6, -32, 2.4, 44); } // 競選背心：一眼看出是哪一邊的
  if (hero) { g.fillStyle = o.campc || TEAM[team].c; g.fillRect(-20, -32, 12, 44); g.fillRect(9, -32, 14, 44); g.fillStyle = '#d8323a'; g.fillRect(-8, -32, 2, 44); g.fillRect(8, -32, 2, 44); g.fillStyle = o.campc || TEAM[team].c; g.beginPath(); g.moveTo(-15, -30); g.lineTo(-6, -30); g.lineTo(16, 2); g.lineTo(10, 9); g.closePath(); g.fill(); g.strokeStyle = '#d8323a'; g.lineWidth = 1.8; g.stroke(); }
  g.restore();
  if (L.badge) { g.strokeStyle = '#c33'; g.lineWidth = 2; g.beginPath(); g.moveTo(-4, -27); g.lineTo(2, -12); g.lineTo(8, -27); g.stroke(); shp(g, '#fff', g => g.rect(-3, -13, 10, 11), 1.8); g.fillStyle = '#4b84c4'; g.fillRect(-1, -11, 6, 4); }
  if (L.chain) { g.strokeStyle = '#ffd23d'; g.lineWidth = 3; g.beginPath(); g.arc(3, -26, 9, .2, 2.9); g.stroke(); }
  g.restore();
  // 頭
  g.save(); g.translate(sx * 1.25 + 1, sy - 18); g.rotate(p.lean * .4 + p.head); drawHead(g, L, o.mood || 'normal', team, t); g.restore();
  arm(p.fa, 7 * W, true);
  g.restore();
}
function propMegaphone(g, tc) { return (x, y, a) => { g.save(); g.translate(x, y); g.rotate(Math.PI / 2 - a); shp(g, '#fff', g => { g.moveTo(-2, -5); g.lineTo(20, -14); g.lineTo(20, 14); g.lineTo(-2, 5); g.closePath(); }); shp(g, tc, g => g.ellipse(21, 0, 5, 14, 0, 0, 7)); g.restore(); }; }
function propFor(g, a) {
  if (a.st === 'repair') return (x, y, an) => { g.save(); g.translate(x, y); g.rotate(-an + 1.5); shp(g, '#a8683f', g => g.rect(-3, -26, 6, 30), 2.2); shp(g, '#9aa0a6', g => g.rect(-12, -36, 24, 13), 2.6); g.restore(); }; // 鐵鎚
  if (a.st === 'cast' || (a.kind === 'hero' && a.st === 'ult')) return propMegaphone(g, TEAM[a.team].c);
  if (a.type === 'auntie') return (x, y) => { g.save(); g.translate(x, y); shp(g, '#fff', g => { g.moveTo(-11, 4); g.lineTo(11, 4); g.lineTo(13, 24); g.lineTo(-13, 24); g.closePath(); }, 2.4); ['#d8323a', '#2f8fe8', '#35ad4e'].forEach((c, i) => { g.fillStyle = c; g.fillRect(-10, 7 + i * 5.5, 20, 3); }); g.strokeStyle = INK; g.lineWidth = 2; g.beginPath(); g.arc(0, 4, 6, Math.PI, 0); g.stroke(); g.restore(); }; // 茄芷袋
  if (a.type === 'chief') return (x, y) => { shp(g, '#cfd6dc', g => g.roundRect(x - 5, y - 12, 12, 15, 2), 2.2); g.strokeStyle = INK; g.lineWidth = 2; g.beginPath(); g.arc(x + 9, y - 5, 4, -1.4, 1.4); g.stroke(); }; // 保溫杯
  if (a.type === 'elder') return (x, y, an) => { g.save(); g.translate(x, y); g.rotate(-an + 1.2); shp(g, '#fff', g => g.rect(-3, -20, 7, 24), 2); g.fillStyle = '#4b9b3f'; g.fillRect(-2, -25, 5, 9); g.restore(); }; // 青蔥
  if (a.type === 'uncle' || a.type === 'boss' && a.st === 'vatk') return (x, y, an) => { g.save(); g.translate(x, y); g.rotate(-an + 1.4); shp(g, '#efe9da', g => g.rect(-4, -24, 9, 28), 2.2); g.fillStyle = '#8f897c'; g.fillRect(-2, -18, 5, 2); g.fillRect(-2, -12, 5, 2); g.restore(); }; // 捲報紙
  return null;
}
function drawStool(g, x, y, r = 0) { // 紅塑膠凳
  g.save(); g.translate(x, y); g.rotate(r);
  g.lineCap = 'round'; for (const [c, w] of [[INK, 8], ['#b71f26', 4]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(-8, -20); g.lineTo(-11, -4); g.moveTo(8, -20); g.lineTo(11, -4); g.stroke(); }
  for (const [c, w] of [[INK, 9], ['#e23a35', 5]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(-12, -20); g.lineTo(-15, 0); g.moveTo(12, -20); g.lineTo(15, 0); g.moveTo(-13, -10); g.lineTo(13, -10); g.stroke(); }
  shp(g, '#f0483f', g => { g.moveTo(-15, -28); g.lineTo(15, -28); g.lineTo(17, -20); g.lineTo(-17, -20); g.closePath(); }); g.fillStyle = '#ff8a7a'; g.fillRect(-11, -27, 20, 2.4); g.restore();
}
