// PROTOTYPE - NOT FOR PRODUCTION
// Question: 「打暈對方選民、握手搶過來」的混戰，一局好不好玩？
// Date: 2026-12-28
// 四座車站的背景與月台：台南、嘉義、台中、新竹，各畫一張和整列火車一樣長的暫存畫布。
'use strict';
const WORLD = 4000, FLOOR = 392, DEPTH = 250, PLAT = 100; // WORLD 列車長度、PLAT 月台深度
const FONT = '"Noto Sans TC","Microsoft JhengHei","PingFang TC","WenQuanYi Zen Hei",sans-serif';
const STN = { M: 160, R: 1.25, y0: 40 }, STN_ART = {}; // 畫布比列車左右各多 M；y0 是畫布頂端的畫面高度
function buildStage() {
  let g, s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, SW = WORLD + STN.M * 2;
  const T = (g, str, x, y, z, c, o) => { g.font = `900 ${z}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; if (o) { g.strokeStyle = o; g.lineWidth = z * .2; g.lineJoin = 'round'; g.strokeText(str, x, y); } g.fillStyle = c; g.fillText(str, x, y); };
  const put = (x, k, f, y = 294) => { g.save(); g.translate(x, y); g.scale(k, k); g.translate(0, -384); f(); g.restore(); }; // 零件以地面 384 為準
  const rect = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  const poly = (c, p, lw = 3) => shp(g, c, g => { p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); }, lw);
  // ---- 共用零件
  const tree = (c, dots) => { rect('#5a3c33', -8, 270, 16, 116); [[-34, 250, 40], [30, 254, 42], [0, 216, 46]].forEach(([x, y, r]) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }); if (dots) for (let i = 0; i < 34; i++) { g.fillStyle = dots; g.beginPath(); g.arc(-58 + rnd() * 116, 190 + rnd() * 80, 5 + rnd() * 5, 0, 7); g.fill(); } };
  const wall = (c, c2, cap) => { rect(c, 0, 232, SW, 62); g.fillStyle = c2; for (let y = 236, i = 0; y < 292; y += 12, i++) for (let x = (i % 2) * 14; x < SW; x += 30) g.fillRect(x, y, 27, 9); rect(INK, 0, 224, SW, 10); rect(cap, 0, 226, SW, 6); };
  const sheds = l => l.forEach(([x, w, c]) => { for (const d of [24, w / 2, w - 24]) shp(g, c, g => g.rect(x + d - 4, 190, 8, 112), 2.4); poly(c, [[x - 14, 192], [x + 10, 172], [x + w - 10, 172], [x + w + 14, 192]]); rect('rgba(255,255,255,.35)', x + 8, 176, w - 16, 4); });
  const bench = x => { shp(g, '#3f7fb5', g => g.rect(x - 40, 276, 80, 9), 2.6); shp(g, '#3f7fb5', g => g.rect(x - 40, 256, 80, 12), 2.6); for (const d of [-32, 26]) rect(INK, x + d, 284, 6, 18); };
  const vend = (x, c) => { shp(g, c, g => g.rect(x - 24, 222, 48, 80), 3); rect('#dff2fb', x - 18, 229, 28, 40); for (let i = 0; i < 9; i++) rect(['#e2483c', '#35ad4e', '#f2a91c', '#3b74c4'][i % 4], x - 16 + i % 3 * 9, 232 + Math.floor(i / 3) * 12, 6, 9); rect(INK, x - 16, 280, 26, 9); };
  const sign = (x, a, b) => { for (const e of [-72, 66]) rect('#5b5560', x + e, 262, 7, 40); shp(g, '#fff', g => g.roundRect(x - 100, 200, 200, 64, 6), 4); rect('#1d5fa8', x - 98, 246, 196, 16); T(g, a, x, 225, 36, '#1b2a4a'); T(g, b, x, 254, 12, '#fff'); };
  const plat = (n, sub, c1, c2, edge) => { // 月台：每節車廂都有站牌、長椅和等車的位置
    rect(c1, 0, 290, SW, 102); g.fillStyle = c2; for (let x = 0; x < SW; x += 74) g.fillRect(x, 290, 3, 102); rect(c2, 0, 322, SW, 2); rect(c2, 0, 352, SW, 2); rect(INK, 0, 288, SW, 4); rect(edge, 0, 374, SW, 10); rect('rgba(0,0,0,.25)', 0, 384, SW, 8);
    for (let i = 0; i < 5; i++) { const x = STN.M + 400 + i * 800; g.save(); g.translate(x + 180, 302); g.scale(.78, .78); g.translate(-x - 180, -302); sign(x + 180, n, sub); g.restore(); bench(x - 40); bench(x + 60); if (i % 2) vend(x + 330, '#d23c33'); else vend(x - 330, '#2f7f9e'); T(g, `${i + 1} 車`, x - 200, 338, 26, 'rgba(40,30,50,.42)'); T(g, `${i + 1} 車`, x + 200, 338, 26, 'rgba(40,30,50,.42)'); }
  };
  const roof = (w, y, h, c = '#d9692f', c2 = '#a8431f') => { shp(g, c, g => { g.moveTo(-w, y + h); g.quadraticCurveTo(-w - 26, y + h - 6, -w - 46, y + h - 34); g.quadraticCurveTo(-w * .7, y + h - 18, -w * .62, y); g.quadraticCurveTo(0, y + 14, w * .62, y); g.quadraticCurveTo(w * .7, y + h - 18, w + 46, y + h - 34); g.quadraticCurveTo(w + 26, y + h - 6, w, y + h); g.quadraticCurveTo(0, y + h + 10, -w, y + h); }, 4); g.strokeStyle = c2; g.lineWidth = 3; for (let x = -w * .9; x < w * .92; x += 17) { g.beginPath(); g.moveTo(x * .64, y + 9); g.lineTo(x, y + h + 2); g.stroke(); } g.strokeStyle = '#ffcf6b'; g.lineWidth = 6; g.beginPath(); g.moveTo(-w, y + h + 1); g.quadraticCurveTo(0, y + h + 11, w, y + h + 1); g.stroke(); };
  const shop = (x, w, wall, sign, col, awn) => { let q; shp(g, wall, g => g.rect(x, 150, w, 232), 3); for (let i = 0; i < 2; i++) { shp(g, '#5b4a63', g => g.rect(x + 22 + i * (w / 2 - 6), 166, w / 2 - 38, 42), 2.4); g.fillStyle = '#ffdf9a'; g.fillRect(x + 27 + i * (w / 2 - 6), 171, w / 2 - 66, 32); } q = g.createLinearGradient(0, 270, 0, 380); q.addColorStop(0, '#ffdc92'); q.addColorStop(1, '#c9763f'); g.fillStyle = q; g.fillRect(x + 12, 272, w - 24, 108); shp(g, col, g => g.rect(x + 4, 216, w - 8, 38), 3.4); T(g, sign, x + w / 2, 236, 25, '#fff', 'rgba(0,0,0,.35)'); for (let i = 0; i < w / 22; i++) shp(g, i % 2 ? '#fff4e2' : awn, g => { g.moveTo(x + i * 22, 256); g.lineTo(x + i * 22 + 22, 256); g.lineTo(x + i * 22 + 22, 280); g.arc(x + i * 22 + 11, 280, 11, 0, Math.PI); g.closePath(); }, 1.8); };
  const flag = (x, a, b, t) => { put(x, .84, () => { g.fillStyle = '#6b5a55'; g.fillRect(-2, 206, 4, 178); shp(g, TEAM[t].c, g => { g.moveTo(2, 210); g.lineTo(42, 214); g.lineTo(40, 316); g.lineTo(2, 312); g.closePath(); }); const s = a + b; for (let i = 0; i < s.length; i++) T(g, s[i], 21, s.length > 2 ? 226 + i * 24 : 240 + i * 38, s.length > 2 ? 21 : 26, '#fff', TEAM[t].d); }); };
  const temple = () => { let q;
    shp(g, '#b9a392', g => { g.moveTo(-250, 392); g.lineTo(-228, 372); g.lineTo(228, 372); g.lineTo(250, 392); g.closePath(); }); shp(g, '#cdb8a5', g => g.rect(-222, 358, 444, 15));
    shp(g, '#93362e', g => g.rect(-205, 214, 410, 145)); g.fillStyle = '#5d1f24'; g.fillRect(-60, 236, 120, 122); q = g.createLinearGradient(0, 240, 0, 358); q.addColorStop(0, '#ffca63'); q.addColorStop(1, '#b5552c'); g.fillStyle = q; g.fillRect(-48, 246, 96, 112);
    g.fillStyle = '#7b2a28'; g.fillRect(-26, 290, 52, 68); g.fillStyle = '#ffd97a'; g.fillRect(-18, 298, 36, 6); g.beginPath(); g.arc(0, 325, 11, 0, 7); g.fill();
    for (const x of [-140, 140]) { shp(g, '#d8a35a', g => g.arc(x, 290, 34, 0, 7)); g.strokeStyle = '#7b2a28'; g.lineWidth = 5; for (let i = -2; i < 3; i++) { g.beginPath(); g.moveTo(x + i * 12, 262); g.lineTo(x + i * 12, 318); g.stroke(); } }
    for (const x of [-198, -84, 84, 198]) { shp(g, '#c23a31', g => g.rect(x - 12, 210, 24, 150)); g.strokeStyle = '#ffce5c'; g.lineWidth = 3.4; g.beginPath(); for (let y = 218; y < 352; y += 3) g.lineTo(x + Math.sin(y / 11) * 8, y); g.stroke(); }
    roof(238, 148, 66); shp(g, '#93362e', g => g.rect(-120, 118, 240, 38)); roof(150, 74, 48);
    // 屋脊雙龍
    for (const d of [-1, 1]) { g.save(); g.scale(d, 1); for (const [c, w] of [[INK, 15], ['#3aa38a', 9]]) { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(88, 76); g.bezierCurveTo(74, 36, 58, 84, 42, 52); g.lineTo(26, 48); g.stroke(); } g.fillStyle = '#ffd35c'; for (const [x, y] of [[74, 58], [58, 62], [40, 44]]) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + 4, y - 11); g.lineTo(x + 9, y); g.fill(); } g.restore(); } shp(g, '#ff9a3c', g => g.arc(0, 52, 9, 0, 7));
    shp(g, '#26304f', g => g.rect(-78, 206, 156, 36), 4); g.strokeStyle = '#ffd35c'; g.lineWidth = 2.5; g.strokeRect(-73, 211, 146, 26); T(g, '投開票所', 0, 225, 23, '#ffe08a');
  };
  const booth = () => { for (const x of [-84, 4]) { shp(g, '#dfe6ee', g => g.rect(x, 262, 78, 120)); shp(g, '#3b74c4', g => { g.moveTo(x + 5, 280); g.lineTo(x + 73, 280); g.lineTo(x + 70, 372); g.lineTo(x + 8, 372); g.closePath(); }, 2); g.strokeStyle = '#27559a'; g.lineWidth = 3; for (let i = 1; i < 6; i++) { g.beginPath(); g.moveTo(x + 5 + i * 11, 282); g.lineTo(x + 6 + i * 11, 370); g.stroke(); } T(g, '圈票處', x + 39, 271, 15, '#1c3f7a'); } };
  const pavilion = () => { for (const x of [-92, -40, 40, 92]) shp(g, '#b5402f', g => g.rect(x - 7, 250, 14, 130), 3); shp(g, '#d8c6ab', g => g.rect(-120, 372, 240, 18), 3.4); shp(g, '#3f7f63', g => { g.moveTo(-140, 256); g.quadraticCurveTo(-60, 236, 0, 168); g.quadraticCurveTo(60, 236, 140, 256); g.closePath(); }, 4); shp(g, '#ffcf6b', g => g.arc(0, 164, 10, 0, 7), 3); shp(g, '#26304f', g => g.rect(-62, 240, 124, 32), 3.4); T(g, '里民公園', 0, 257, 23, '#ffe08a'); };
  const slide = () => { shp(g, '#f0c23a', g => g.rect(-34, 296, 46, 10), 3); for (const x of [-32, 8]) shp(g, '#4b84c4', g => g.rect(x, 300, 7, 82), 2.6); shp(g, '#e2483c', g => { g.moveTo(10, 298); g.quadraticCurveTo(44, 350, 84, 372); g.lineTo(84, 384); g.quadraticCurveTo(30, 372, 4, 306); g.closePath(); }, 3); };
  const station = (id, f) => { const c = document.createElement('canvas'); c.width = SW * STN.R; c.height = (396 - STN.y0) * STN.R; g = c.getContext('2d'); g.scale(STN.R, STN.R); g.translate(0, -STN.y0); f(); STN_ART[id] = c; };
  const row = (x0, l, k = .74) => l.forEach(([w, a, n, b, d], i) => { let x = x0; for (let j = 0; j < i; j++) x += (l[j][0] + 12) * k; put(x, k, () => shop(0, w, a, n, b, d)); });

  // ---- 台南：廟口、赤崁樓、鳳凰木、小吃街
  station('temple', () => {
    for (const x of [90, 980, 1420, 2560, 3420, 4180]) put(x, .95, () => tree('#4c7d4a', '#e8412c'));
    wall('#8d4a3c', '#a95f49', '#d0713f');
    row(150, [[180, '#c9b09a', '擔仔麵', '#1d8a96', '#2aa7b2'], [190, '#b99a92', '虱目魚粥', '#d23c33', '#e2483c'], [176, '#cbb79c', '牛肉湯', '#8a5a34', '#c98a4b'], [184, '#c9b09a', '阿吉冰果室', '#7a4fa0', '#a678c8']]);
    row(2900, [[184, '#cbb79c', '碗粿', '#c9862a', '#f0b040'], [180, '#b9a3a0', '棺材板', '#2f7a55', '#4fae7a'], [184, '#c9b09a', '杏仁豆腐', '#d23c33', '#e2483c']]);
    put(2160, .72, temple); put(2560, .8, booth);
    const fort = x => put(x, .86, () => { // 赤崁樓：紅磚基座加兩層飛簷
      shp(g, '#a8503c', g => g.rect(-210, 300, 420, 86)); g.fillStyle = '#c0654c'; for (let y = 304, i = 0; y < 384; y += 13, i++) for (let q = -206 + i % 2 * 16; q < 190; q += 34) g.fillRect(q, y, 30, 10); poly('#d9cbb5', [[-46, 386], [-30, 302], [30, 302], [46, 386]]); for (let y = 312; y < 384; y += 11) rect('rgba(90,60,50,.4)', -40, y, 80, 3); for (const q of [-140, 140]) shp(g, '#5a2520', g => { g.moveTo(q - 20, 384); g.lineTo(q - 20, 344); g.arc(q, 344, 20, Math.PI, 0); g.lineTo(q + 20, 384); });
      shp(g, '#b23a2e', g => g.rect(-140, 236, 280, 66)); for (let q = -126; q < 130; q += 36) shp(g, '#f0dfc0', g => g.rect(q, 250, 20, 50), 2); roof(166, 196, 44, '#c9602f'); shp(g, '#b23a2e', g => g.rect(-86, 158, 172, 40)); roof(108, 112, 48, '#c9602f'); });
    fort(1200); fort(3760);
    flag(860, '府城', '加油', 0); flag(1720, '衝啊', '', 0); flag(2700, '凍蒜', '', 1);
    sheds([[300, 420, '#b5402f'], [1500, 380, '#b5402f'], [2780, 420, '#b5402f']]); plat('台 南', '廟口站　TAINAN', '#d3c1a8', 'rgba(110,60,40,.2)', '#ffd23d');
  });
  // ---- 嘉義：阿里山林鐵、檜木屋、神木、公園
  station('park', () => {
    for (let x = 30; x < SW; x += 118) put(x + rnd() * 40, .9 + rnd() * .35, () => { rect('#5a3c33', -7, 300, 14, 86); for (let i = 0; i < 4; i++) poly(['#2f6048', '#397353', '#458561', '#52976f'][i], [[-58 + i * 10, 330 - i * 42], [0, 236 - i * 42], [58 - i * 10, 330 - i * 42]], 0); });
    rect('#7a5a3f', 0, 262, SW, 30); for (let x = 0; x < SW; x += 24) { shp(g, '#a87c52', g => g.rect(x, 250, 18, 44), 2); }
    const cabin = (x, s) => put(x, .86, () => { shp(g, '#9a6b42', g => g.rect(-150, 262, 300, 124)); for (let y = 274; y < 384; y += 13) rect('rgba(60,30,20,.28)', -148, y, 296, 3); for (const q of [-110, 60]) { shp(g, '#ffe3a0', g => g.rect(q, 290, 54, 52), 3); rect('#6b4a30', q + 25, 290, 4, 52); rect('#6b4a30', q, 314, 54, 4); } shp(g, '#5b3a26', g => g.rect(-30, 296, 62, 90)); poly('#3f4650', [[-186, 266], [-104, 186], [104, 186], [186, 266]], 4); for (let q = -90; q < 100; q += 22) { g.strokeStyle = 'rgba(255,255,255,.18)'; g.lineWidth = 3; g.beginPath(); g.moveTo(q, 190); g.lineTo(q * 1.8, 262); g.stroke(); } shp(g, '#f3e6c8', g => g.rect(-62, 240, 124, 30), 3); T(g, s, 0, 256, 21, '#5b3a26'); });
    cabin(380, '檜意屋'); cabin(3060, '林鐵車庫'); cabin(4060, '木都茶屋');
    const loco = (x, d) => { g.save(); g.translate(x, 0); g.scale(d, 1); // 紅色林鐵小火車
      for (const [q, w] of [[-330, 150], [-172, 150]]) { shp(g, '#c5362c', g => g.rect(q, 216, w, 62), 3.4); rect('#f3e6c8', q + 4, 250, w - 8, 6); for (let i = 0; i < 4; i++) shp(g, '#ffe3a0', g => g.rect(q + 12 + i * 34, 226, 24, 20), 2.4); poly('#7c2720', [[q - 4, 216], [q + 6, 204], [q + w - 6, 204], [q + w + 4, 216]]); }
      shp(g, '#2b2830', g => g.rect(40, 222, 96, 42), 3.4); shp(g, '#2b2830', g => g.rect(-14, 196, 58, 80), 3.4); shp(g, '#ffe3a0', g => g.rect(-2, 208, 30, 26), 2.6); shp(g, '#c5362c', g => g.rect(-22, 188, 74, 11), 3); shp(g, '#2b2830', g => g.rect(104, 190, 16, 34), 3); shp(g, '#2b2830', g => g.rect(99, 184, 26, 9), 3); shp(g, '#e8b23c', g => g.arc(76, 218, 9, 0, 7), 2.6); shp(g, '#fff3a8', g => g.arc(140, 236, 9, 0, 7), 2.6); poly('#c5362c', [[136, 264], [158, 284], [136, 284]]); for (let q = -310; q < 140; q += 50) shp(g, '#6d6873', g => g.arc(q, 282, 11, 0, 7), 3); g.fillStyle = 'rgba(255,255,255,.75)'; for (const [a, b, r] of [[108, 166, 14], [92, 146, 19], [66, 126, 23]]) { g.beginPath(); g.arc(a, b, r, 0, 7); g.fill(); } g.restore(); };
    loco(1080, 1); loco(3600, -1);
    put(1720, .92, () => { // 射日塔
      poly('#8a5a3c', [[-46, 386], [-36, 120], [36, 120], [46, 386]], 4); for (let y = 136; y < 380; y += 16) rect('rgba(50,25,20,.3)', -38, y, 76, 4); poly('#2c2029', [[-9, 350], [-6, 140], [6, 140], [9, 350]], 0); shp(g, '#f0c25a', g => g.rect(-44, 108, 88, 14)); T(g, '射日塔', 0, 368, 21, '#ffe9b0', INK); });
    put(2160, .84, pavilion); put(2420, .84, slide); row(560, [[184, '#cbb79c', '火雞肉飯', '#c9862a', '#f0b040']]); row(2640, [[176, '#c9b09a', '方塊酥', '#8a5a34', '#c98a4b']]); row(1880, [[150, '#b9a3a0', '豆漿豆花', '#2f7a55', '#4fae7a']], .7);
    sheds([[1290, 300, '#7a5a3f'], [2260, 330, '#7a5a3f']]); plat('嘉 義', '公園站　CHIAYI', '#c9ae88', 'rgba(90,55,30,.28)', '#ffe27a');
  });
  // ---- 台中：紅磚老車站、摩天輪、夜市攤
  station('market', () => {
    for (let x = 0; x < SW;) { const w = 80 + rnd() * 90, h = 110 + rnd() * 70; rect(x % 2 > 1 ? '#6d6284' : '#7d7194', x, 292 - h, w - 4, h); for (let y = 302 - h; y < 270; y += 18) for (let q = x + 8; q < x + w - 18; q += 18) rect(rnd() < .5 ? '#ffd98a' : '#544a6c', q, y, 10, 10); x += w; }
    const wheel = x => { g.save(); g.translate(x, 176); g.strokeStyle = '#e8e2f2'; g.lineWidth = 4; for (const r of [96, 84]) { g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke(); } for (let i = 0; i < 12; i++) { const a = i * .5236; g.lineWidth = 2.4; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * 96, Math.sin(a) * 96); g.stroke(); shp(g, ['#ff6f7d', '#ffd35c', '#6fc7f5', '#8be08a'][i % 4], g => g.arc(Math.cos(a) * 96, Math.sin(a) * 96, 11, 0, 7), 2.6); } poly('#cfc8dc', [[-7, 0], [7, 0], [48, 118], [34, 118]], 2.6); poly('#cfc8dc', [[-7, 0], [7, 0], [-34, 118], [-48, 118]], 2.6); g.restore(); };
    wheel(980); wheel(3480);
    const old = x => { g.save(); g.translate(x, 0); // 紅磚白飾帶、中央鐘塔
      shp(g, '#b5493a', g => g.rect(-330, 206, 660, 88)); shp(g, '#b5493a', g => g.rect(-110, 150, 220, 144)); for (const y of [214, 238, 262]) rect('#f3e6d3', -328, y, 656, 6); poly('#4d5a5f', [[-342, 208], [-316, 172], [-112, 172], [-112, 208]]); poly('#4d5a5f', [[342, 208], [316, 172], [112, 172], [112, 208]]); poly('#b5493a', [[-116, 152], [-70, 112], [70, 112], [116, 152]]); rect('#f3e6d3', -74, 128, 148, 6); shp(g, '#b5493a', g => g.rect(-26, 78, 52, 40)); poly('#4d5a5f', [[-34, 80], [0, 44], [34, 80]]); shp(g, '#fff7e2', g => g.arc(0, 98, 14, 0, 7)); g.strokeStyle = INK; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 88); g.lineTo(0, 98); g.lineTo(8, 102); g.stroke();
      for (const q of [-290, -230, -170, 170, 230, 290]) shp(g, '#ffe3a0', g => { g.moveTo(q - 15, 286); g.lineTo(q - 15, 240); g.arc(q, 240, 15, Math.PI, 0); g.lineTo(q + 15, 286); g.closePath(); }); for (const q of [-66, 0, 66]) shp(g, '#5a2a2a', g => { g.moveTo(q - 24, 294); g.lineTo(q - 24, 226); g.arc(q, 226, 24, Math.PI, 0); g.lineTo(q + 24, 294); g.closePath(); }); shp(g, '#26304f', g => g.rect(-86, 160, 172, 30), 3); T(g, '臺中驛', 0, 176, 23, '#ffe08a'); g.restore(); };
    old(2160);
    const stall = (x, s, c) => { rect('#6b5a55', x + 6, 214, 6, 82); rect('#6b5a55', x + 128, 214, 6, 82); rect('#ffd98a', x + 12, 222, 116, 38); shp(g, '#e8e4dc', g => g.rect(x + 4, 258, 132, 38), 3); T(g, s, x + 70, 278, 22, '#a3231f'); for (let i = 0; i < 7; i++) shp(g, i % 2 ? '#fff4e2' : c, g => { g.moveTo(x + i * 20, 192); g.lineTo(x + i * 20 + 20, 192); g.lineTo(x + i * 20 + 20, 220); g.arc(x + i * 20 + 10, 220, 10, 0, Math.PI); g.closePath(); }, 2); shp(g, '#ffe9a0', g => g.arc(x + 70, 236, 8, 0, 7), 2); };
    [['大腸包小腸', '#e2483c'], ['珍奶大王', '#c98a4b'], ['烤魷魚', '#2aa7b2'], ['雞排', '#f0b040'], ['車輪餅', '#a678c8']].forEach(([s, c], i) => { stall(170 + i * 150, s, c); stall(2640 + i * 150, s, c); }); [['地瓜球', '#f0b040'], ['蚵仔煎', '#2aa7b2'], ['射氣球', '#e2483c']].forEach(([s, c], i) => { stall(1200 + i * 150, s, c); stall(3640 + i * 150, s, c); });
    g.strokeStyle = '#4a2c38'; g.lineWidth = 2.4; for (let x = 0; x < SW; x += 240) { if (Math.abs(x + 120 - 2160) < 360) continue; g.beginPath(); g.moveTo(x, 150); g.quadraticCurveTo(x + 120, 200, x + 240, 150); g.stroke(); for (let i = 1; i < 6; i++) { const u = i / 6; g.fillStyle = ['#ffe27a', '#ff8f6b', '#8fe0ff'][i % 3]; g.beginPath(); g.arc(x + u * 240, 150 + 100 * u * (1 - u) + 5, 7, 0, 7); g.fill(); } }
    plat('台 中', '夜市站　TAICHUNG', '#bdb6c0', 'rgba(60,45,80,.2)', '#ffd23d');
  });
  // ---- 新竹：石造車站、東門城、米粉架、風
  station('street', () => {
    for (let i = 0; i < 6; i++) { const x = 120 + i * 760; shp(g, '#d5dee6', g => g.rect(x, 176, 260, 118), 3); for (let y = 190; y < 280; y += 24) rect('#6fa8c8', x + 8, y, 244, 12); T(g, ['晶圓廠', '科學園區'][i % 2], x + 130, 186, 13, '#4b6478'); }
    for (const x of [60, 760, 1500, 2700, 3380, 4240]) put(x, .9, () => tree('#5a8a58'));
    wall('#7d7a80', '#96939a', '#a9a4a8');
    const hsin = x => { g.save(); g.translate(x, 0); // 灰石牆、陡屋頂、鐘塔
      shp(g, '#cfc6b4', g => g.rect(-300, 214, 600, 80)); poly('#5d6a62', [[-318, 216], [-262, 140], [-60, 140], [-60, 216]], 4); poly('#5d6a62', [[318, 216], [262, 140], [60, 140], [60, 216]], 4); for (const q of [-230, -140, 140, 230]) { poly('#cfc6b4', [[q - 20, 196], [q - 20, 176], [q, 158], [q + 20, 176], [q + 20, 196]]); shp(g, '#4a5a68', g => g.arc(q, 182, 8, 0, 7), 2.4); }
      shp(g, '#d9d0be', g => g.rect(-62, 112, 124, 182), 4); shp(g, '#d9d0be', g => g.rect(-40, 74, 80, 42), 3.4); poly('#5d6a62', [[-50, 76], [-30, 48], [30, 48], [50, 76]]); shp(g, '#fff7e2', g => g.arc(0, 97, 16, 0, 7)); g.strokeStyle = INK; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 86); g.lineTo(0, 97); g.lineTo(9, 97); g.stroke(); shp(g, '#4d3a35', g => { g.moveTo(-32, 294); g.lineTo(-32, 220); g.arc(0, 220, 32, Math.PI, 0); g.lineTo(32, 294); g.closePath(); }); shp(g, '#26304f', g => g.rect(-54, 128, 108, 28), 3); T(g, '新竹驛', 0, 143, 22, '#ffe08a'); for (const q of [-260, -200, -140, -90, 90, 140, 200, 260]) shp(g, '#ffe3a0', g => { g.moveTo(q - 13, 284); g.lineTo(q - 13, 244); g.arc(q, 244, 13, Math.PI, 0); g.lineTo(q + 13, 284); g.closePath(); }, 2.6); g.restore(); };
    hsin(2160);
    const gate = x => put(x, .9, () => { // 東門城
      poly('#b9ad9a', [[-180, 386], [-166, 266], [166, 266], [180, 386]], 4); for (let y = 280; y < 384; y += 16) rect('rgba(80,65,60,.25)', -172, y, 344, 3); shp(g, '#3a3038', g => { g.moveTo(-38, 386); g.lineTo(-38, 330); g.arc(0, 330, 38, Math.PI, 0); g.lineTo(38, 386); g.closePath(); }); T(g, '迎曦門', 0, 280, 18, '#5b3a26'); shp(g, '#b5402f', g => g.rect(-118, 218, 236, 48)); for (let q = -104; q < 110; q += 40) shp(g, '#f0dfc0', g => g.rect(q, 226, 24, 40), 2); roof(140, 176, 46, '#3f8a72', '#2a6352'); shp(g, '#b5402f', g => g.rect(-70, 146, 140, 32)); roof(88, 104, 44, '#3f8a72', '#2a6352'); });
    gate(1180); gate(3560);
    row(170, [[184, '#cbb79c', '貢丸湯', '#d23c33', '#e2483c'], [184, '#c9b09a', '新竹米粉', '#1d8a96', '#2aa7b2'], [176, '#b9a3a0', '竹塹餅', '#8a5a34', '#c98a4b']]); row(2820, [[184, '#c9b09a', '城隍廟口', '#c9862a', '#f0b040'], [180, '#cbb79c', '潤餅', '#2f7a55', '#4fae7a'], [184, '#b9a3a0', '珍奶大王', '#7a4fa0', '#a678c8']]);
    for (const x of [1480, 1590, 2560, 2670, 3900, 4010]) { for (const d of [-40, 36]) rect('#8a6a4a', x + d, 226, 5, 68); for (const y of [230, 250, 270]) { shp(g, '#fbf6e6', g => g.ellipse(x, y, 46, 7, 0, 0, 7), 2.2); } }
    flag(900, '風城', '', 0); flag(1720, '拜託', '', 1); flag(2490, '一號', '', 0);
    sheds([[760, 260, '#4d6a78'], [3180, 260, '#4d6a78']]); plat('新 竹', '老街站　HSINCHU', '#c4c3c4', 'rgba(60,60,70,.2)', '#ffd23d');
  });
}
