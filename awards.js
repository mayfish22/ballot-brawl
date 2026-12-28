// 成就與獎盃牆：只看一局的統計和累計戰績，不影響平衡；和戰績存在同一個地方
'use strict';
// [代號, 名稱, 條件說明, 獎盃上的字, 顏色, 判斷(這局統計 s, 是否獲勝 w, 存檔 d), 進度(可省略)]
const AWARDS = [
  ['first', '首次當選', '贏得第一場選舉', '一', '#ffd23d', (s, w, d) => d.win >= 1],
  ['ten', '連任專業戶', '累計贏得 10 場', '十', '#ffd23d', (s, w, d) => d.win >= 10, d => [d.win, 10]],
  ['thousand', '票房破千', '單場拿到 1000 票', '千', '#ffd23d', (s, w, d) => d.best >= 1000, d => [d.best, 1000]],
  ['bane', '主將剋星', '打倒對手主將累計 10 次', '剋', '#ffd23d', (s, w, d) => (d.ko || 0) >= 10, d => [d.ko || 0, 10]],
  ['grab', '人氣王', '單場搶到 10 人', '握', '#8fe0ff', s => s.conv >= 10],
  ['iron', '鐵票倉', '沒有人被搶走，並且獲勝', '鐵', '#8fe0ff', (s, w) => w && s.lost === 0],
  ['upset', '選前逆轉', '剩 30 秒時落後，最後獲勝', '逆', '#8fe0ff', (s, w) => w && S.trail],
  ['tri', '三腳督奪冠', '贏得三方混戰', '三', '#8fe0ff', (s, w) => w && S.teams.length > 2],
  ['plain', '樸實無華', '不放絕招也能獲勝', '樸', '#8fe0ff', (s, w) => w && !s.ult],
  ['run', '跑票也不怕', '跑票 3 次以上，仍然獲勝', '跑', '#ffa3c4', (s, w) => w && s.run >= 3],
  ['shake', '握到手軟', '單場握手 20 次', '軟', '#ffa3c4', s => s.shake >= 20],
  ['late', '計程車之神', '曾經沒趕上火車，仍然獲勝', '車', '#ffa3c4', (s, w) => w && s.miss > 0],
];
const gotAwards = () => AWARDS.filter(a => (PROFILE.d.ach || {})[a[0]]).length;
function giveAwards(w) { // 一局結束時檢查，回傳這次新拿到的
  const d = PROFILE.d, s = S.stats[0]; if (!d.ach || typeof d.ach !== 'object') d.ach = {}; d.ko = (d.ko || 0) + s.ko; const l = AWARDS.filter(a => !d.ach[a[0]] && a[5](s, w, d)); for (const a of l) d.ach[a[0]] = 1; PROFILE.save(); return l;
}
function trophy(x, y, k, c, ch, on) { // 獎盃；沒拿到的是灰色剪影
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k); const m = on ? c : '#4b4560', e = on ? '#b9791c' : '#37324a'; for (const d of [-1, 1]) { ctx.strokeStyle = INK; ctx.lineWidth = 12; ctx.beginPath(); ctx.arc(d * 27, -48, 13, 0, 7); ctx.stroke(); ctx.strokeStyle = m; ctx.lineWidth = 6; ctx.stroke(); }
  shp(ctx, e, g => g.rect(-24, -10, 48, 12), 3.4); shp(ctx, m, g => g.rect(-7, -26, 14, 17), 3.4); shp(ctx, m, g => { g.moveTo(-31, -72); g.lineTo(31, -72); g.quadraticCurveTo(30, -26, 0, -22); g.quadraticCurveTo(-30, -26, -31, -72); g.closePath(); }, 4); if (on) { ctx.fillStyle = 'rgba(255,255,255,.45)'; ctx.fillRect(-22, -66, 7, 26); }
  text(on ? ch : '？', 0, -49, 25, on ? '#5a2a10' : '#837b9c'); ctx.restore();
}
function drawAwards(cx) { // 獎盃牆
  const w = 1120, x0 = cx - w / 2; panel(x0, 58, w, 578); text('獎盃牆', cx, 98, 38, '#ffe6a0', 'center', INK); text(`已拿到 ${gotAwards()} / ${AWARDS.length}`, cx, 132, 20, '#d5def2');
  AWARDS.forEach((a, i) => { const x = x0 + 24 + (i % 4) * 270, y = 154 + (i / 4 | 0) * 156, on = !!(PROFILE.d.ach || {})[a[0]]; box(x, y, 260, 146, 12, on ? 'rgba(120,78,24,.55)' : 'rgba(10,16,38,.6)', on ? '#e9b44c' : '#46527a', 3); trophy(x + 52, y + 96, 1, a[4], a[3], on); text(a[1], x + 100, y + 42, 23, on ? '#ffe6a0' : '#aeb6d0', 'left'); ctx.font = `700 17px ${FONT}`; const l = []; let s = ''; for (const c of a[2]) { if (ctx.measureText(s + c).width > 148) { l.push(s); s = ''; } s += c; } l.push(s); l.forEach((q, j) => text(q, x + 100, y + 72 + j * 22, 17, on ? '#fff' : '#8e98b8', 'left', null, 700)); if (a[6] && !on) { const [n, m] = a[6](PROFILE.d); box(x + 100, y + 122, 144, 10, 5, INK); ctx.fillStyle = '#e9b44c'; ctx.fillRect(x + 102, y + 124, 140 * clamp(n / m, 0, 1), 6); text(`${Math.min(n, m)} / ${m}`, x + 52, y + 127, 16, '#aeb6d0'); } });
}
function drawUnlock(l, t) { // 結算畫面跳出來的解鎖橫幅
  if (!l || !l.length || t < .5) return; const k = 1 - (1 - clamp((t - .5) / .4, 0, 1)) ** 3, n = Math.min(3, l.length), w = 100 + n * 250, x = 640 - w / 2, y = 326 + (1 - k) * 60; ctx.save(); ctx.globalAlpha = k; box(x, y, w, 104, 14, 'rgba(36,26,54,.95)', '#ffce5c', 4); text('解鎖', x + 48, y + 38, 25, '#ffe27a'); text('成就', x + 48, y + 68, 25, '#ffe27a');
  l.slice(0, n).forEach((a, i) => { const q = x + 130 + i * 250; trophy(q, y + 88, .88 + Math.max(0, .5 - (t - .7 - i * .15)) * .4, a[4], a[3], true); text(a[1], q + 44, y + 54, 23, '#fff', 'left'); }); if (l.length > n) text(`還有 ${l.length - n} 個`, x + w - 60, y + 90, 14, '#d5def2'); ctx.restore();
}
