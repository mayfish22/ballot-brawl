// PROTOTYPE - NOT FOR PRODUCTION
// Question: 「打暈對方選民、握手搶過來」的混戰，2 分鐘一局好不好玩？
// Date: 2026-12-28
// 公園、大橋、廟口：背景先畫到暫存畫布，之後每格只貼圖。
'use strict';
const WORLD = 4000, RX0 = 1790, RX1 = 2210, FLOOR = 392, DEPTH = 250;
const FONT = '"Noto Sans TC","Microsoft JhengHei","PingFang TC","WenQuanYi Zen Hei",sans-serif';
const FAR = 2600; let bgFar, bgMid; // 遠景比畫面動得慢
const LAMPS = [];
function buildStage() {
  const R = 1.5, mk = w => { const c = document.createElement('canvas'); c.width = w * R; c.height = 720 * R; const g = c.getContext('2d'); g.scale(R, R); return [c, g]; };
  let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const T = (g, str, x, y, z, c, o) => { g.font = `900 ${z}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; if (o) { g.strokeStyle = o; g.lineWidth = z * .2; g.lineJoin = 'round'; g.strokeText(str, x, y); } g.fillStyle = c; g.fillText(str, x, y); };
  // ---- 遠景：黃昏天空與公寓
  let g; [bgFar, g] = mk(FAR);
  let q = g.createLinearGradient(0, 0, 0, 400); q.addColorStop(0, '#4d5fa8'); q.addColorStop(.45, '#d98a8c'); q.addColorStop(.8, '#ffc98a'); g.fillStyle = q; g.fillRect(0, 0, FAR, 720);
  g.fillStyle = '#ffe9b8'; g.beginPath(); g.arc(1180, 210, 46, 0, 7); g.fill(); g.globalAlpha = .25; g.beginPath(); g.arc(1180, 210, 74, 0, 7); g.fill(); g.globalAlpha = 1;
  g.fillStyle = 'rgba(255,226,205,.5)'; for (let i = 0; i < 12; i++) { const x = rnd() * FAR, y = 70 + rnd() * 120; for (let j = 0; j < 5; j++) { g.beginPath(); g.ellipse(x + j * 26, y + (j % 2) * 6, 34, 9, 0, 0, 7); g.fill(); } }
  g.fillStyle = '#86658f'; const X = 900; g.fillRect(X - 3, 34, 6, 44); g.fillRect(X - 12, 74, 24, 26); for (let i = 0; i < 8; i++) { g.beginPath(); g.moveTo(X - 24, 100 + i * 24); g.lineTo(X + 24, 100 + i * 24); g.lineTo(X + 17, 124 + i * 24); g.lineTo(X - 17, 124 + i * 24); g.fill(); } g.fillRect(X - 30, 290, 60, 110); // 台北 101 剪影
  for (let l = 0; l < 2; l++) for (let x = -20; x < FAR;) { const w = 70 + rnd() * 90, h = (l ? 130 : 190) + rnd() * 90; g.fillStyle = l ? '#6d5677' : '#a57a90'; g.fillRect(x, 400 - h, w - (l ? 4 : 0), h); if (l) { for (let yy = 410 - h; yy < 380; yy += 24) for (let xx = x + 9; xx < x + w - 18; xx += 21) { g.fillStyle = rnd() < .4 ? '#ffd98a' : '#4d3d5e'; g.fillRect(xx, yy, 11, 13); } if (rnd() < .5) { g.fillStyle = '#87a4ad'; g.fillRect(x + w / 2 - 11, 386 - h, 22, 15); } } x += w; }
  // ---- 主景
  [bgMid, g] = mk(WORLD);
  q = g.createLinearGradient(0, 372, 0, 720); q.addColorStop(0, '#b08d79'); q.addColorStop(.25, '#c9a78b'); q.addColorStop(1, '#a5836f'); g.fillStyle = q; g.fillRect(0, 372, WORLD, 348);
  g.strokeStyle = 'rgba(90,55,55,.17)'; g.lineWidth = 2;
  for (let i = 0, y = 392; y < 720; i++, y += 20 + i * 7) { g.beginPath(); g.moveTo(0, y); g.lineTo(WORLD, y); g.stroke(); const y2 = Math.min(720, y + 20 + (i) * 7 + 0); for (let x = (i % 2) * 45; x < WORLD; x += 90) { g.beginPath(); g.moveTo(x, y); g.lineTo(x - 10, y2); g.stroke(); } }
  for (let i = 0; i < 80; i++) { g.fillStyle = rnd() < .5 ? 'rgba(255,235,205,.13)' : 'rgba(80,45,60,.1)'; g.beginPath(); g.ellipse(rnd() * WORLD, 410 + rnd() * 300, 20 + rnd() * 60, 5 + rnd() * 10, 0, 0, 7); g.fill(); }
  for (let i = 0; i < 26; i++) { g.save(); g.translate(rnd() * WORLD, 405 + rnd() * 300); g.rotate(rnd() * 3); g.fillStyle = ['#f7f1e3', '#f3b9b3', '#bcdcf2', '#c4e6bb'][i % 4]; g.globalAlpha = .4; g.fillRect(-7, -4, 14, 8); g.restore(); }
  // 公園草地
  g.fillStyle = '#8fae72'; g.beginPath(); g.moveTo(690, 392); g.lineTo(1410, 392); g.quadraticCurveTo(1480, 560, 1390, 720); g.lineTo(710, 720); g.quadraticCurveTo(620, 560, 690, 392); g.fill(); g.strokeStyle = '#d9cdb0'; g.lineWidth = 9; g.stroke(); g.strokeStyle = 'rgba(60,100,60,.35)'; g.lineWidth = 3; for (let i = 0; i < 70; i++) { const x = 720 + rnd() * 660, y = 410 + rnd() * 290; g.beginPath(); g.moveTo(x - 5, y - 7); g.lineTo(x, y); g.lineTo(x + 6, y - 8); g.stroke(); }
  // 圍牆
  g.fillStyle = '#8d5a4c'; g.fillRect(0, 300, WORLD, 80); g.fillStyle = '#a96e58'; for (let y = 304; y < 378; y += 13) for (let x = (y % 2) * 14; x < WORLD; x += 30) g.fillRect(x, y, 27, 10);
  shp(g, '#c8643a', g => g.rect(-5, 288, WORLD + 10, 15)); g.fillStyle = '#e08850'; for (let x = 0; x < WORLD; x += 16) g.fillRect(x, 290, 8, 11);
  // 樹
  for (const x of [160, 700, 800, 1330, 1420, 1640, 2560, 3410, 3780]) { g.fillStyle = '#5a3c33'; g.fillRect(x - 8, 230, 16, 90); for (const [dx, dy, r, c] of [[-34, -10, 40, '#3c6b4b'], [30, -4, 42, '#3c6b4b'], [0, -36, 46, '#4f8557'], [-14, -44, 24, '#6aa365']]) { g.fillStyle = c; g.beginPath(); g.arc(x + dx, 240 + dy, r, 0, 7); g.fill(); } }
  // 廟
  g.save(); g.translate(2950, 0);
  shp(g, '#b9a392', g => { g.moveTo(-250, 392); g.lineTo(-228, 372); g.lineTo(228, 372); g.lineTo(250, 392); g.closePath(); }); shp(g, '#cdb8a5', g => g.rect(-222, 358, 444, 15));
  shp(g, '#93362e', g => g.rect(-205, 214, 410, 145)); g.fillStyle = '#5d1f24'; g.fillRect(-60, 236, 120, 122); q = g.createLinearGradient(0, 240, 0, 358); q.addColorStop(0, '#ffca63'); q.addColorStop(1, '#b5552c'); g.fillStyle = q; g.fillRect(-48, 246, 96, 112);
  g.fillStyle = '#7b2a28'; g.fillRect(-26, 290, 52, 68); g.fillStyle = '#ffd97a'; g.fillRect(-18, 298, 36, 6); g.beginPath(); g.arc(0, 325, 11, 0, 7); g.fill();
  for (const x of [-140, 140]) { shp(g, '#d8a35a', g => g.arc(x, 290, 34, 0, 7)); g.strokeStyle = '#7b2a28'; g.lineWidth = 5; for (let i = -2; i < 3; i++) { g.beginPath(); g.moveTo(x + i * 12, 262); g.lineTo(x + i * 12, 318); g.stroke(); } }
  for (const x of [-198, -84, 84, 198]) { shp(g, '#c23a31', g => g.rect(x - 12, 210, 24, 150)); g.strokeStyle = '#ffce5c'; g.lineWidth = 3.4; g.beginPath(); for (let y = 218; y < 352; y += 3) g.lineTo(x + Math.sin(y / 11) * 8, y); g.stroke(); }
  const roof = (w, y, h) => { shp(g, '#d9692f', g => { g.moveTo(-w, y + h); g.quadraticCurveTo(-w - 26, y + h - 6, -w - 46, y + h - 34); g.quadraticCurveTo(-w * .7, y + h - 18, -w * .62, y); g.quadraticCurveTo(0, y + 14, w * .62, y); g.quadraticCurveTo(w * .7, y + h - 18, w + 46, y + h - 34); g.quadraticCurveTo(w + 26, y + h - 6, w, y + h); g.quadraticCurveTo(0, y + h + 10, -w, y + h); }, 4); g.strokeStyle = '#a8431f'; g.lineWidth = 3; for (let x = -w * .9; x < w * .92; x += 17) { g.beginPath(); g.moveTo(x * .64, y + 9); g.lineTo(x, y + h + 2); g.stroke(); } g.strokeStyle = '#ffcf6b'; g.lineWidth = 6; g.beginPath(); g.moveTo(-w, y + h + 1); g.quadraticCurveTo(0, y + h + 11, w, y + h + 1); g.stroke(); };
  roof(238, 148, 66); shp(g, '#93362e', g => g.rect(-120, 118, 240, 38)); roof(150, 74, 48);
  // 屋脊雙龍
  for (const d of [-1, 1]) { g.save(); g.scale(d, 1); for (const [c, w] of [[INK, 15], ['#3aa38a', 9]]) { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(88, 76); g.bezierCurveTo(74, 36, 58, 84, 42, 52); g.lineTo(26, 48); g.stroke(); } g.fillStyle = '#ffd35c'; for (const [x, y] of [[74, 58], [58, 62], [40, 44]]) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + 4, y - 11); g.lineTo(x + 9, y); g.fill(); } g.restore(); } shp(g, '#ff9a3c', g => g.arc(0, 52, 9, 0, 7));
  shp(g, '#26304f', g => g.rect(-78, 206, 156, 36), 4); g.strokeStyle = '#ffd35c'; g.lineWidth = 2.5; g.strokeRect(-73, 211, 146, 26); T(g, '投開票所', 0, 225, 23, '#ffe08a');
  g.restore();
  // 店面
  const shop = (x, w, wall, sign, col, awn) => { shp(g, wall, g => g.rect(x, 150, w, 232), 3); for (let i = 0; i < 2; i++) { shp(g, '#5b4a63', g => g.rect(x + 22 + i * (w / 2 - 6), 166, w / 2 - 38, 42), 2.4); g.fillStyle = '#ffdf9a'; g.fillRect(x + 27 + i * (w / 2 - 6), 171, w / 2 - 66, 32); } q = g.createLinearGradient(0, 270, 0, 380); q.addColorStop(0, '#ffdc92'); q.addColorStop(1, '#c9763f'); g.fillStyle = q; g.fillRect(x + 12, 272, w - 24, 108); shp(g, col, g => g.rect(x + 4, 216, w - 8, 38), 3.4); T(g, sign, x + w / 2, 236, 25, '#fff', 'rgba(0,0,0,.35)'); for (let i = 0; i < w / 22; i++) shp(g, i % 2 ? '#fff4e2' : awn, g => { g.moveTo(x + i * 22, 256); g.lineTo(x + i * 22 + 22, 256); g.lineTo(x + i * 22 + 22, 280); g.arc(x + i * 22 + 11, 280, 11, 0, Math.PI); g.closePath(); }, 1.8); };
  shop(270, 200, '#c9b09a', '阿吉冰果室', '#1d8a96', '#2aa7b2'); shop(2330, 176, '#b99a92', '鹽酥雞', '#d23c33', '#e2483c'); shop(3510, 190, '#cbb79c', '珍奶大王', '#8a5a34', '#c98a4b'); shop(480, 180, '#b9a3a0', '大腸包小腸', '#7a4fa0', '#a678c8'); shop(1460, 170, '#c4b08e', '古早味雞排', '#c9862a', '#f0b040');
  for (const [x, w] of [[294, 70], [380, 66]]) { shp(g, '#9d6b48', g => g.rect(x, 340, w, 40)); for (let i = 0; i < 4; i++) { shp(g, ['#ff8f6b', '#ffe07a', '#9be08d', '#ff9cc0'][i], g => g.rect(x + 7 + i * 15, 324, 10, 16), 1.8); } }
  shp(g, '#d8d8dc', g => g.rect(2354, 332, 128, 48)); for (let i = 0; i < 7; i++) shp(g, '#c98232', g => g.ellipse(2370 + i * 16, 330, 10, 6, i, 0, 7), 1.8);
  // 圈票處藍布簾
  for (const x of [3236, 3320]) { shp(g, '#dfe6ee', g => g.rect(x, 262, 78, 120)); shp(g, '#3b74c4', g => { g.moveTo(x + 5, 280); g.lineTo(x + 73, 280); g.lineTo(x + 70, 372); g.lineTo(x + 8, 372); g.closePath(); }, 2); g.strokeStyle = '#27559a'; g.lineWidth = 3; for (let i = 1; i < 6; i++) { g.beginPath(); g.moveTo(x + 5 + i * 11, 282); g.lineTo(x + 6 + i * 11, 370); g.stroke(); } T(g, '圈票處', x + 39, 271, 15, '#1c3f7a'); }
  // 票匭
  g.save(); g.translate(1850, 0); shp(g, '#c12f33', g => { g.moveTo(778, 384); g.lineTo(785, 346); g.lineTo(867, 346); g.lineTo(874, 384); g.closePath(); }); shp(g, '#e8eef2', g => g.rect(792, 288, 68, 58)); shp(g, '#fff', g => g.rect(788, 280, 76, 12)); g.fillStyle = INK; g.fillRect(810, 284, 32, 4); T(g, '票', 826, 318, 28, '#c12f33'); g.restore();
  // 競選旗幟
  [[200, '衝啊', 0], [680, '凍蒜', 0], [1390, '拜託', 0], [1700, '一號', 0], [2270, '二號', 1], [2530, '懇託', 1], [3190, '凍蒜', 1], [3750, '翻轉', 1]].forEach(([x, s, t]) => { g.fillStyle = '#6b5a55'; g.fillRect(x - 2, 206, 4, 178); shp(g, TEAM[t].c, g => { g.moveTo(x + 2, 210); g.lineTo(x + 42, 214); g.lineTo(x + 40, 316); g.lineTo(x + 2, 312); g.closePath(); }); T(g, s[0], x + 21, 240, 26, '#fff', TEAM[t].d); T(g, s[1], x + 21, 278, 26, '#fff', TEAM[t].d); });
  // 宣傳車（兩邊的復活點）
  for (const [x, t, d] of [[100, 0, 1], [WORLD - 100, 1, -1]]) { g.save(); g.translate(x, 0); g.scale(d, 1); shp(g, '#f4f1ea', g => { g.moveTo(-90, 300); g.lineTo(38, 300); g.lineTo(38, 318); g.lineTo(66, 322); g.lineTo(80, 350); g.lineTo(80, 378); g.lineTo(-90, 378); g.closePath(); }, 3.4); shp(g, TEAM[t].c, g => g.rect(-90, 232, 122, 70), 3.4); shp(g, '#9fc8dc', g => { g.moveTo(44, 325); g.lineTo(62, 327); g.lineTo(72, 348); g.lineTo(44, 348); g.closePath(); }); for (const w of [-54, 50]) { shp(g, '#2b2830', g => g.arc(w, 378, 17, 0, 7)); shp(g, '#c9c6cc', g => g.arc(w, 378, 7, 0, 7), 2); } g.scale(d, 1); T(g, TEAM[t].name, -29 * d, 254, 27, '#fff', TEAM[t].d); T(g, '競選總部', -29 * d, 284, 18, '#ffe9a6'); g.restore(); }
  // 公園：涼亭、溜滑梯、告示牌
  g.save(); g.translate(1050, 0); for (const x of [-92, -40, 40, 92]) shp(g, '#b5402f', g => g.rect(x - 7, 250, 14, 130), 3); shp(g, '#d8c6ab', g => g.rect(-120, 372, 240, 18), 3.4); shp(g, '#3f7f63', g => { g.moveTo(-140, 256); g.quadraticCurveTo(-60, 236, 0, 168); g.quadraticCurveTo(60, 236, 140, 256); g.closePath(); }, 4); shp(g, '#ffcf6b', g => g.arc(0, 164, 10, 0, 7), 3); shp(g, '#26304f', g => g.rect(-62, 240, 124, 32), 3.4); T(g, '里民公園', 0, 257, 23, '#ffe08a'); g.restore();
  g.save(); g.translate(1235, 0); shp(g, '#f0c23a', g => g.rect(-34, 296, 46, 10), 3); for (const x of [-32, 8]) shp(g, '#4b84c4', g => g.rect(x, 300, 7, 82), 2.6); shp(g, '#e2483c', g => { g.moveTo(10, 298); g.quadraticCurveTo(44, 350, 84, 372); g.lineTo(84, 384); g.quadraticCurveTo(30, 372, 4, 306); g.closePath(); }, 3); g.restore();
  for (const x of [850, 1290]) { shp(g, '#9d6b48', g => g.rect(x - 34, 350, 68, 10), 3); for (const d of [-26, 20]) shp(g, '#6b5a55', g => g.rect(x + d, 360, 7, 22), 2.4); }
  // 背景壓暗一點，人物才跳得出來
  g.fillStyle = 'rgba(66,46,92,.24)'; g.fillRect(0, 60, WORLD, 332);
  // 河：把牆和地面挖開
  const rw = RX1 - RX0; g.clearRect(RX0, 280, rw, 440); q = g.createLinearGradient(0, 330, 0, 720); q.addColorStop(0, '#7fb6cf'); q.addColorStop(.25, '#4f93bd'); q.addColorStop(1, '#2d6590'); g.fillStyle = q; g.fillRect(RX0, 336, rw, 384); g.fillStyle = '#6f8f6a'; g.fillRect(RX0, 322, rw, 16);
  for (const [x, d] of [[RX0, -1], [RX1, 1]]) { shp(g, '#a39a94', g => { g.moveTo(x, 300); g.lineTo(x + d * 26, 300); g.lineTo(x + d * 26, 720); g.lineTo(x, 720); g.closePath(); }, 3.4); g.strokeStyle = 'rgba(60,45,60,.45)'; g.lineWidth = 3; for (let y = 330; y < 720; y += 34) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + d * 26, y); g.stroke(); } }
  // 燈籠串
  LAMPS.length = 0; g.strokeStyle = '#4a2c38'; g.lineWidth = 2.4;
  for (let x = 0; x < WORLD; x += 275) { g.beginPath(); g.moveTo(x, 158); g.quadraticCurveTo(x + 137, 222, x + 275, 158); g.stroke(); for (let i = 1; i < 5; i++) { const u = i / 5; LAMPS.push([x + u * 275, 158 + 128 * u * (1 - u) + 14]); } }
  for (const [x, y] of LAMPS) { shp(g, '#e93b30', g => g.ellipse(x, y, 13, 11, 0, 0, 7), 2.4); g.fillStyle = '#ffb04a'; g.beginPath(); g.ellipse(x - 2, y - 1, 5, 7, 0, 0, 7); g.fill(); g.fillStyle = '#ffd35c'; g.fillRect(x - 5, y - 13, 10, 3); g.fillRect(x - 5, y + 10, 10, 3); g.fillRect(x - 1, y + 13, 2, 7); }
}
function drawStage(g, cam, night) {
  g.drawImage(bgFar, -cam * (FAR - 1600) / (WORLD - 1280), 0, FAR, 720); if (night > 0) { g.fillStyle = `rgba(22,18,66,${night * .72})`; g.fillRect(0, 0, W, 400); }
  g.drawImage(bgMid, cam * 1.5, 0, W * 1.5, 1080, 0, 0, W, 720);
  if (night > 0) { g.fillStyle = `rgba(30,20,78,${night * .42})`; g.fillRect(0, 0, W, 720); g.save(); g.globalCompositeOperation = 'lighter'; for (const [x, y] of LAMPS) { const sx = x - cam; if (sx < -90 || sx > W + 90) continue; const q = g.createRadialGradient(sx, y, 3, sx, y, 74); q.addColorStop(0, `rgba(255,150,60,${night * .6})`); q.addColorStop(1, 'rgba(255,90,30,0)'); g.fillStyle = q; g.fillRect(sx - 74, y - 74, 148, 148); } g.restore(); }
}
