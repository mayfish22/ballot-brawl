// PROTOTYPE - NOT FOR PRODUCTION
// Question: 「打暈對方選民、握手搶過來」的混戰，一局好不好玩？
// Date: 2026-12-28
// 所有手感與平衡數值都在這裡，改完存檔、重新整理網頁就會生效。
window.CONFIG = {
  seed: 1,
  volume: { value: 0.5, min: 0, max: 1, step: 0.05 },
  // 一局
  match_time: { value: 180, min: 30, max: 300, step: 10 },        // 一局秒數
  night_time: { value: 30, min: 10, max: 60, step: 5 },           // 選前之夜：最後幾秒
  count_every: { value: 30, min: 10, max: 90, step: 5 },          // 每幾秒開票一次
  count_first: { value: 160, min: 0, max: 600, step: 10 },        // 第一箱有幾張票；每箱票數固定，按場上支持度分給各營
  count_grow: { value: 60, min: 0, max: 200, step: 10 },          // 之後每箱多幾張：越晚開的箱越大，越後面越關鍵
  count_even: { value: 0.75, min: 0.3, max: 1, step: 0.05 },      // 分票的懸殊程度：1 是完全照比例，越小差距越不會滾大
  count_site: { value: 0.15, min: 0, max: 0.5, step: 0.01 },      // 每佔一個據點，分票時多算多少支持度
  final_first: { value: 50, min: 0, max: 200, step: 5 },          // 最後 30 秒，落後的人每握到一人（中立也算）加碼存幾票
  final_gap: { value: 0.4, min: 0, max: 1, step: 0.05 },         // 落後越多加碼越多：差距乘上這個比例
  final_max: { value: 160, min: 0, max: 400, step: 10 },          // 每人最多加碼幾票
  defect_over: { value: 7, min: 3, max: 20, step: 1 },            // 選民比這個多又領先時，會有人跑票
  defect_every: { value: 7, min: 2, max: 60, step: 1 },           // 幾秒跑一個
  card_time: { value: 9, min: 3, max: 30, step: 1 },              // 選政見的秒數
  // 暫時結盟（三方）
  ally_gap: { value: 70, min: 0, max: 500, step: 10 },            // 第一名領先第二名多少票才能結盟
  ally_time: { value: 25, min: 5, max: 90, step: 1 },
  ally_wait: { value: 14, min: 0, max: 60, step: 1 },             // 散夥後多久才能再談
  ally_end: { value: 15, min: 0, max: 60, step: 1 },              // 最後幾秒強制解散
  ally_hold: { value: 0.7, min: 0.1, max: 2, step: 0.1 },         // 翻臉要按住多久，避免誤觸
  ally_bonus: { value: 1.15, min: 1, max: 2, step: 0.05 },        // 結盟時打領先者的傷害
  comeback_gap: { value: 200, min: 50, max: 500, step: 25 },      // 落後幾票觸發悲情牌
  // 主將
  walk_speed: { value: 215, min: 100, max: 400, step: 5 },
  run_speed: { value: 390, min: 200, max: 700, step: 10 },
  jump_power: { value: 610, min: 300, max: 1000, step: 10 },
  gravity: { value: 1900, min: 800, max: 4000, step: 50 },
  hero_hp: { value: 240, min: 100, max: 1000, step: 10 },
  hero_respawn: { value: 5, min: 1, max: 12, step: 0.5 },
  jab_damage: { value: 9, min: 1, max: 60, step: 1 },              // 空中追打每下；地面三連打在 art.js 的 ROLES
  upper_damage: { value: 12, min: 1, max: 60, step: 1 },           // 挑飛
  dash_damage: { value: 17, min: 1, max: 100, step: 1 },
  air_damage: { value: 15, min: 1, max: 100, step: 1 },
  stool_damage: { value: 25, min: 1, max: 100, step: 1 },
  wave_damage: { value: 16, min: 1, max: 100, step: 1 },
  ult_damage: { value: 55, min: 1, max: 200, step: 1 },
  wave_cost: { value: 20, min: 0, max: 100, step: 5 },
  energy_regen: { value: 0.9, min: 0, max: 20, step: 0.2 },       // 每秒
  energy_per_hit: { value: 0.7, min: 0, max: 20, step: 0.1 },
  hitstop: { value: 0.06, min: 0, max: 0.2, step: 0.005 },       // 打中時的停頓
  knockback: { value: 1, min: 0, max: 3, step: 0.1 },
  lane_assist: { value: 1, min: 0, max: 1, step: 1 },             // 出拳時自動對齊前後位置
  // 浮空、抓丟、鏡頭
  wall_damage: { value: 12, min: 0, max: 60, step: 1 },            // 撞到畫面邊緣
  bowl_damage: { value: 14, min: 0, max: 60, step: 1 },            // 被飛過來的人撞倒
  toss_damage: { value: 30, min: 0, max: 80, step: 1 },            // 被丟出去的人砸中
  catch_range: { value: 115, min: 40, max: 300, step: 5 },         // 自己人在多近算接住
  parry_time: { value: 0.2, min: 0.05, max: 0.5, step: 0.01 },     // 精準防禦的時間窗
  cam_zoom: { value: 1.16, min: 1, max: 1.8, step: 0.02 },         // 平常的鏡頭倍率
  // 體型
  hero_size: { value: 1.32, min: 0.8, max: 2, step: 0.02 },
  voter_size: { value: 0.9, min: 0.5, max: 1.5, step: 0.02 },
  minion_size: { value: 0.68, min: 0.4, max: 1.2, step: 0.02 },
  // 硬直（秒）
  carry_max: { value: 1.8, min: 0.5, max: 6, step: 0.1 },          // 抓著超過這麼久會被掙脫
  hitstun: { value: 0.38, min: 0.1, max: 1, step: 0.02 },          // 被主將打中
  flinch: { value: 0.14, min: 0, max: 0.5, step: 0.02 },           // 主將被選民打中（每 1.2 秒最多一次）
  block_stun: { value: 0.18, min: 0, max: 0.6, step: 0.02 },       // 擋下攻擊後
  whiff_lag: { value: 0.28, min: 0, max: 1, step: 0.02 },          // 重招揮空
  blocked_lag: { value: 0.32, min: 0, max: 1, step: 0.02 },        // 出招被擋
  skill_lag: { value: 0.24, min: 0, max: 1, step: 0.02 },          // 專屬招收招
  land_lag: { value: 0.16, min: 0, max: 1, step: 0.02 },           // 空中出招後落地
  escape_lag: { value: 0.5, min: 0, max: 1.5, step: 0.05 },        // 抓太久被掙脫
  lag_bonus: { value: 1.25, min: 1, max: 3, step: 0.05 },          // 打中硬直中的人傷害倍率
  // 據點、小兵
  capture_rate: { value: 0.12, min: 0.02, max: 1, step: 0.01 },    // 每多一人每秒佔多少（主將算 2.2 人）
  site_votes: { value: 40, min: 0, max: 300, step: 10 },           // 每個據點加幾票
  site_heal: { value: 6, min: 0, max: 40, step: 1 },               // 主將在自己據點每秒回血
  minion_every: { value: 10, min: 2, max: 60, step: 1 },
  minion_cap: { value: 1, min: 0, max: 8, step: 1 },               // 每一方同時最多幾個小兵（要先有據點）
  minion_hp: { value: 40, min: 5, max: 200, step: 5 },
  // 列車與命數
  lives: { value: 3, min: 1, max: 9, step: 1 },                    // 被打倒或沒趕上車各扣一條，扣完不淘汰
  life_fine: { value: 50, min: 0, max: 300, step: 10 },            // 命用完後，每次倒下賠掉的存票
  stop_small: { value: 10, min: 4, max: 30, step: 1 },             // 小站停幾秒
  stop_big: { value: 15, min: 4, max: 40, step: 1 },               // 大站停幾秒
  taxi_time: { value: 7, min: 1, max: 20, step: 0.5 },             // 沒上車的人幾秒後追上來
  tunnel_time: { value: 9, min: 0, max: 20, step: 1 },
  opp_time: { value: 10, min: 4, max: 25, step: 1 },               // 對向車並行幾秒
  opp_first: { value: 5, min: 0, max: 50, step: 1 },               // 在對向車上每秒拉幾票，待越久越快
  opp_max: { value: 100, min: 0, max: 500, step: 10 },             // 一趟最多帶回幾票
  bento_heal: { value: 0.35, min: 0, max: 1, step: 0.05 },
  bird_damage: { value: 12, min: 0, max: 60, step: 1 },
  // 對手的重招與場上事件
  tell_time: { value: 0.65, min: 0.2, max: 1.5, step: 0.05 },      // 出重招前的預備時間
  heavy_damage: { value: 20, min: 1, max: 80, step: 1 },
  boss_poise: { value: 45, min: 0, max: 200, step: 5 },            // 地方樁腳的架勢，打掉才打得飛
  event_first: { value: 35, min: 5, max: 60, step: 1 },
  event_every: { value: 38, min: 8, max: 90, step: 1 },
  // 感化與選民
  shake_hp: { value: 0.6, min: 0.1, max: 1, step: 0.05 },          // 握手搶來的血量比例；丟過來被接住是全滿
  convert_time: { value: 0.6, min: 0.1, max: 4, step: 0.1 },
  convert_time_boss: { value: 1.1, min: 0.1, max: 5, step: 0.1 }, // 地方樁腳
  convert_time_elder: { value: 0.25, min: 0.1, max: 4, step: 0.1 },// 銀髮長輩
  stun_time: { value: 5, min: 1, max: 12, step: 0.5 },
  wake_hp: { value: 0.4, min: 0.1, max: 1, step: 0.05 },          // 沒人感化時醒來的血量比例
  voter_damage: { value: 2.5, min: 0, max: 20, step: 0.5 },
  voter_cooldown: { value: 2.3, min: 0.3, max: 4, step: 0.1 },
  voter_tough: { value: 0.8, min: 0.2, max: 2, step: 0.05 },        // 主將打選民的傷害倍率
  voter_heal: { value: 2, min: 0, max: 20, step: 0.5 },           // 選民 4 秒沒被打，每秒回幾票
  shake_tire: { value: 0.7, min: 0, max: 2, step: 0.05 },         // 連續握手會手痠：每多一次慢多少，4 秒消一次
  loyal_time: { value: 8, min: 0, max: 10, step: 0.5 },           // 剛感化的人幾秒內打不動
  underdog: { value: 0.3, min: 0, max: 0.4, step: 0.02 },         // 每多對方一人，感化與選民出手慢多少（防一面倒）
  reinforce_below: { value: 5, min: 0, max: 8, step: 1 },          // 選民少於幾人時，宣傳車會送鐵票來
  reinforce_every: { value: 7, min: 3, max: 40, step: 1 },
  neutral_every: { value: 45, min: 5, max: 60, step: 1 },
  airdrop_every: { value: 25, min: 5, max: 60, step: 1 },
};
