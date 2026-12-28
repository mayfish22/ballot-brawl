// PROTOTYPE - NOT FOR PRODUCTION
// Question: 「打暈對方選民、握手搶過來」的混戰，2 分鐘一局好不好玩？
// Date: 2026-12-28
// 所有人物都用程式畫的紙娃娃骨架（之後可換成正式美術）。
'use strict';
const INK = '#2a1a22';
const TEAM = [
  { name: '藍營', c: '#2f8fe8', d: '#1b5fae', l: '#a9dcff' },
  { name: '綠營', c: '#35ad4e', d: '#1e7434', l: '#b5f2b0' },
  { name: '中間選民', c: '#a7a9ad', d: '#6f7278', l: '#e6e7ea' },
];
// 每種人：身形、髮型、衣著各自不同，剪影就分得出來
const LOOKS = {
  ming:   { s: 1.17, skin: '#f7c79c', hair: '#4a2c1d', hs: 'messy', top: '#ffffff', sleeve: 1, pants: '#3f6fb0', shoe: '#f5f5f5', sash: 1 },
  zhi:    { s: 1.17, skin: '#f3c398', hair: '#2b1d1a', hs: 'bowl', glasses: 1, top: '#2f8a46', sleeve: 2, pants: '#3a3d4a', shoe: '#efe9dc', sash: 1 },
  boss:   { s: 1, w: 1.34, skin: '#d9a074', hair: '#1f1716', hs: 'flat', shades: 1, top: '#c9402f', floral: 1, sleeve: 1, pants: '#33343d', shoe: '#5b3a24', chain: 1 },
  rider:  { s: 1, skin: '#eebb8d', hair: '#222', hs: 'helmet', top: '#f2a91c', sleeve: 2, pants: '#2f3440', shoe: '#e9e9e9', pack: 1 },
  girl:   { s: 1, w: .88, skin: '#fbd2ae', hair: '#5a3423', hs: 'pony', top: '#fdfdfd', sleeve: 1, skirt: '#31508f', pants: '#fbd2ae', shoe: '#4a2c1d' },
  elder:  { s: 1, w: 1.08, skin: '#f0c8a4', hair: '#cfd0d6', hs: 'curly', top: '#a55c98', sleeve: 2, pants: '#5d3b56', shoe: '#30282c', old: 1 },
  net:    { s: 1, skin: '#f4d3b5', hair: '#26222e', hs: 'cap', glasses: 1, phones: 1, top: '#565b78', hood: 1, sleeve: 2, pants: '#77808c', shoe: '#c7554d', keyb: 1 },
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
  if (s === 'idle') { const b = Math.sin(t * 5 + ph); p.hy = 1.4 + b * 1.2; p.fa = [.75 + b * .06, 1.5]; p.ba = [.35 - b * .06, 1.7]; if (a.calm) { p.fa = [.1, .25]; p.ba = [-.1, .25]; p.fl = [.1, .05]; p.bl = [-.1, .05]; p.lean = 0; } }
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
  else if (s === 'hurt') { p.lean = -.42; p.fa = [.9, .3]; p.ba = [-.9, .4]; p.head = -.25; p.fl = [.5, .2]; p.bl = [-.3, .5]; }
  else if (s === 'fall') { p.rot = -Math.min(1.5, .5 + k * 3.4); p.fa = [2.2, .3]; p.ba = [-1.7, .3]; p.fl = [.7, .5]; p.bl = [.1, .7]; }
  else if (s === 'down') { p.rot = -1.52; p.fa = [2.4, .1]; p.ba = [-.4, .3]; p.fl = [.2, .5]; p.bl = [-.1, .1]; }
  else if (s === 'stun') { const b = Math.sin(t * 4 + ph); p.hy = 21; p.fl = [1.5, .1]; p.bl = [1.3, .25]; p.fa = [.35, .3]; p.ba = [-.45, .1]; p.lean = b * .13; p.head = b * .28; }
  else if (s === 'convert') { const b = Math.sin(t * 22) * .22; p.fa = [1.25 + b, .2]; p.ba = [1.1 + b, .3]; p.lean = .24; p.hy = 7; p.fl = [.6, .9]; p.bl = [-.5, .7]; }
  else if (s === 'cheer') { const b = Math.sin(t * 9 + ph); p.hy = -Math.abs(b) * 7; p.fa = [2.0 + b * .2, .55]; p.ba = [-2.0 + b * .2, -.55]; p.fl = [.2, .3]; p.bl = [-.2, .3]; }
  else if (s === 'sad') { p.lean = .35; p.head = .4; p.fa = [.15, .1]; p.ba = [.05, .1]; p.fl = [.08, .05]; p.bl = [-.08, .05]; }
  if (a.holding && s !== 'throw' && ['idle', 'walk', 'run', 'jump'].includes(s)) { p.fa = [1.95, .75]; p.ba = [-2.0, -.7]; }
  if (s === 'throw') { p.fa = k < .1 ? [3, .1] : [1.45, .05]; p.ba = k < .1 ? [2.9, .1] : [1.25, .05]; p.lean = k < .1 ? -.25 : .4; p.fl = [.6, .5]; p.bl = [-.6, .1]; }
  return p;
}
function ease(a, dt, t) { // 姿勢平滑過渡
  const g = poseFor(a, t), c = a.pose || (a.pose = JSON.parse(JSON.stringify(g)));
  const fast = /atk|dash|air|cast|throw|shoot|ult|hurt|vatk/.test(a.st) ? 38 : 17;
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
function shp(g, fill, path, lw = 2.6) { g.beginPath(); path(g); g.fillStyle = fill; g.fill(); if (lw) { g.strokeStyle = INK; g.lineWidth = lw; g.lineJoin = 'round'; g.stroke(); } }
function drawHead(g, L, mood, team, t = 0) {
  const r = 22;
  // 後髮
  if (L.hs === 'pony') { const sw = Math.sin(t * 6) * 3; shp(g, L.hair, g => { g.moveTo(-14, -14); g.quadraticCurveTo(-42, -16 + sw, -36, 14 + sw); g.quadraticCurveTo(-26, 8, -14, 2); }); }
  if (L.hs === 'curly') for (const [x, y, q] of [[-20, 2, 9], [-22, -9, 10], [-13, -20, 11], [2, -25, 11], [15, -19, 9]]) shp(g, L.hair, g => g.arc(x, y, q, 0, 7));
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
  else if (!L.shades) for (const x of [ex1, ex2]) { g.fillStyle = '#fff'; g.beginPath(); g.ellipse(x, ey, 4.6, 6, 0, 0, 7); g.fill(); g.lineWidth = 1.6; g.stroke(); g.fillStyle = '#3a2018'; g.beginPath(); g.ellipse(x + 1.2, ey + .6, 3, 4.4, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x + 2.2, ey - 1.6, 1.3, 0, 7); g.fill(); }
  g.strokeStyle = INK; g.lineWidth = 2.8;
  if (mood === 'angry') { g.beginPath(); g.moveTo(ex1 - 5, ey - 9); g.lineTo(ex1 + 4, ey - 6); g.moveTo(ex2 - 3, ey - 6); g.lineTo(ex2 + 4, ey - 9.5); g.stroke(); }
  else if (mood === 'sad') { g.beginPath(); g.moveTo(ex1 - 5, ey - 6); g.lineTo(ex1 + 4, ey - 9); g.moveTo(ex2 - 3, ey - 9); g.lineTo(ex2 + 4, ey - 6); g.stroke(); }
  if (L.shades && mood !== 'stun') { shp(g, '#17171d', g => { g.moveTo(-7, -2); g.lineTo(22, -2); g.lineTo(20, 7); g.lineTo(11, 7); g.lineTo(8, 1); g.lineTo(5, 7); g.lineTo(-5, 7); g.closePath(); }, 2); g.fillStyle = '#6b7690'; g.fillRect(-2, 0, 4, 2); g.fillRect(13, 0, 4, 2); }
  if (L.glasses && mood !== 'stun') { g.lineWidth = 2; g.strokeStyle = '#17131a'; g.beginPath(); g.arc(ex1, ey, 6.8, 0, 7); g.moveTo(ex2 + 6.4, ey); g.arc(ex2, ey, 6.4, 0, 7); g.stroke(); }
  if (L.old) { g.lineWidth = 1.2; g.globalAlpha = .5; g.beginPath(); g.arc(7, 13, 10, .3, .9); g.stroke(); g.globalAlpha = 1; }
  g.strokeStyle = INK; g.lineWidth = 2.2;
  if (mood === 'angry' || mood === 'happy') shp(g, '#8f2430', g => { g.moveTo(3, 11); g.lineTo(15, 11); g.quadraticCurveTo(12, 19, 8, 18); g.quadraticCurveTo(4, 17, 3, 11); }, 2);
  else if (mood === 'hurt' || mood === 'stun') shp(g, '#8f2430', g => g.ellipse(8, 14, 4, 3.4, 0, 0, 7), 2);
  else { g.beginPath(); if (mood === 'sad') g.arc(8, 17, 5, Math.PI * 1.2, Math.PI * 1.8); else { g.moveTo(5, 13); g.lineTo(12, 12); } g.stroke(); }
  // 前髮
  const h = L.hair;
  if (L.hs === 'messy') shp(g, h, g => { g.moveTo(-21, 7); g.lineTo(-28, -4); g.lineTo(-23, -8); g.lineTo(-30, -19); g.lineTo(-19, -19); g.lineTo(-18, -32); g.lineTo(-6, -25); g.lineTo(3, -34); g.lineTo(9, -24); g.lineTo(22, -26); g.lineTo(19, -15); g.lineTo(26, -8); g.lineTo(16, -9); g.lineTo(11, -3); g.lineTo(6, -11); g.lineTo(-1, -3); g.lineTo(-6, -11); g.lineTo(-12, -2); g.lineTo(-14, 8); g.closePath(); });
  if (L.hs === 'bowl') { shp(g, h, g => { g.moveTo(-22, 10); g.quadraticCurveTo(-29, -27, 1, -28); g.quadraticCurveTo(27, -27, 23, -3); g.lineTo(16, -5); g.lineTo(10, -3); g.lineTo(4, -5); g.lineTo(-3, -3); g.lineTo(-10, -4); g.lineTo(-13, 10); g.closePath(); }); g.strokeStyle = '#7a6a86'; g.lineWidth = 2.6; g.beginPath(); g.arc(1, -4, 18, -2.2, -1.2); g.stroke(); }
  if (L.hs === 'flat') shp(g, h, g => { g.moveTo(-21, 3); g.lineTo(-23, -15); g.quadraticCurveTo(-22, -25, -15, -26); g.lineTo(-10, -23); g.lineTo(-5, -27); g.lineTo(1, -24); g.lineTo(7, -27); g.lineTo(12, -24); g.quadraticCurveTo(22, -26, 22, -14); g.lineTo(18, -10); g.lineTo(-12, -10); g.lineTo(-14, 3); g.closePath(); });
  if (L.hs === 'pony') { shp(g, h, g => { g.moveTo(-20, 9); g.quadraticCurveTo(-28, -27, 2, -27); g.quadraticCurveTo(26, -25, 23, 1); g.quadraticCurveTo(15, -4, 12, -13); g.quadraticCurveTo(2, -3, -11, -5); g.lineTo(-13, 9); g.closePath(); }); }
  if (L.hs === 'short') shp(g, h, g => { g.moveTo(-21, 5); g.quadraticCurveTo(-27, -27, 2, -27); g.quadraticCurveTo(25, -26, 22, -6); g.lineTo(12, -12); g.lineTo(-10, -9); g.lineTo(-14, 5); g.closePath(); });
  if (L.hs === 'curly') for (const [x, y, q] of [[-10, -15, 8], [2, -18, 8], [13, -13, 7]]) shp(g, h, g => g.arc(x, y, q, 0, 7), 2);
  if (L.hs === 'cap') { shp(g, h, g => { g.moveTo(-21, 9); g.lineTo(-22, -8); g.lineTo(-11, -8); g.lineTo(-13, 9); g.closePath(); }); shp(g, '#c7554d', g => { g.moveTo(-23, -7); g.quadraticCurveTo(-22, -30, 2, -29); g.quadraticCurveTo(21, -28, 22, -9); g.lineTo(35, -6); g.lineTo(33, -2); g.lineTo(14, -6); g.closePath(); }); }
  if (L.hs === 'helmet') { shp(g, '#f6c22b', g => { g.moveTo(-23, 9); g.quadraticCurveTo(-32, -31, 2, -32); g.quadraticCurveTo(29, -31, 25, -6); g.lineTo(-8, -6); g.lineTo(-10, 12); g.closePath(); }, 3); g.fillStyle = '#fff3b8'; g.beginPath(); g.ellipse(-6, -23, 9, 3.4, -.4, 0, 7); g.fill(); shp(g, '#33435c', g => { g.moveTo(-6, -11); g.lineTo(26, -11); g.lineTo(27, -5); g.lineTo(-7, -5); g.closePath(); }, 2); }
  if (L.phones) { g.strokeStyle = INK; g.lineWidth = 8; g.beginPath(); g.arc(0, -4, 25, -2.7, -1.2); g.stroke(); g.strokeStyle = '#5fe0d0'; g.lineWidth = 4; g.stroke(); shp(g, '#5fe0d0', g => g.ellipse(-16, 3, 6, 9, 0, 0, 7)); }
  // 陣營頭帶
  if (team < 2) { const y = L.hs === 'helmet' ? -14 : -11; shp(g, TEAM[team].c, g => { g.moveTo(-22.5, y); g.quadraticCurveTo(2, y - 5, 23, y - 1); g.lineTo(23, y + 5); g.quadraticCurveTo(2, y + 2, -22.5, y + 7); g.closePath(); }, 2.2); }
}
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
  if (hero) { g.fillStyle = TEAM[team].c; g.beginPath(); g.moveTo(-15, -30); g.lineTo(-6, -30); g.lineTo(16, 2); g.lineTo(10, 9); g.closePath(); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 1.4; g.stroke(); }
  g.restore();
  if (L.chain) { g.strokeStyle = '#ffd23d'; g.lineWidth = 3; g.beginPath(); g.arc(3, -26, 9, .2, 2.9); g.stroke(); }
  g.restore();
  // 頭
  g.save(); g.translate(sx * 1.25 + 1, sy - 18); g.rotate(p.lean * .4 + p.head); drawHead(g, L, o.mood || 'normal', team, t); g.restore();
  arm(p.fa, 7 * W, true);
  g.restore();
}
function propMegaphone(g, tc) { return (x, y, a) => { g.save(); g.translate(x, y); g.rotate(Math.PI / 2 - a); shp(g, '#fff', g => { g.moveTo(-2, -5); g.lineTo(20, -14); g.lineTo(20, 14); g.lineTo(-2, 5); g.closePath(); }); shp(g, tc, g => g.ellipse(21, 0, 5, 14, 0, 0, 7)); g.restore(); }; }
function propFor(g, a) {
  if (a.st === 'cast' || (a.kind === 'hero' && a.st === 'ult')) return propMegaphone(g, TEAM[a.team].c);
  if (a.type === 'elder') return (x, y, an) => { g.save(); g.translate(x, y); g.rotate(-an + 1.2); shp(g, '#fff', g => g.rect(-3, -20, 7, 24), 2); g.fillStyle = '#4b9b3f'; g.fillRect(-2, -25, 5, 9); g.restore(); }; // 青蔥
  if (a.type === 'boss' && a.st === 'vatk') return (x, y, an) => { g.save(); g.translate(x, y); g.rotate(-an + 1.4); shp(g, '#efe9da', g => g.rect(-4, -24, 9, 28), 2.2); g.fillStyle = '#8f897c'; g.fillRect(-2, -18, 5, 2); g.fillRect(-2, -12, 5, 2); g.restore(); }; // 捲報紙
  return null;
}
function drawStool(g, x, y, r = 0) { // 紅塑膠凳
  g.save(); g.translate(x, y); g.rotate(r);
  g.lineCap = 'round'; for (const [c, w] of [[INK, 8], ['#b71f26', 4]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(-8, -20); g.lineTo(-11, -4); g.moveTo(8, -20); g.lineTo(11, -4); g.stroke(); }
  for (const [c, w] of [[INK, 9], ['#e23a35', 5]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(-12, -20); g.lineTo(-15, 0); g.moveTo(12, -20); g.lineTo(15, 0); g.moveTo(-13, -10); g.lineTo(13, -10); g.stroke(); }
  shp(g, '#f0483f', g => { g.moveTo(-15, -28); g.lineTo(15, -28); g.lineTo(17, -20); g.lineTo(-17, -20); g.closePath(); }); g.fillStyle = '#ff8a7a'; g.fillRect(-11, -27, 20, 2.4); g.restore();
}
