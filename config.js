// PROTOTYPE - NOT FOR PRODUCTION
// Question: 「打暈對方選民、握手搶過來」的混戰，2 分鐘一局好不好玩？
// Date: 2026-12-28
// 所有手感與平衡數值都在這裡，改完存檔、重新整理網頁就會生效。
window.CONFIG = {
  seed: 1,
  volume: { value: 0.5, min: 0, max: 1, step: 0.05 },
  // 一局
  match_time: { value: 120, min: 30, max: 300, step: 10 },        // 一局秒數
  night_time: { value: 30, min: 10, max: 60, step: 5 },           // 選前之夜：最後幾秒
  comeback_gap: { value: 200, min: 50, max: 500, step: 25 },      // 落後幾票觸發悲情牌
  // 主將
  walk_speed: { value: 215, min: 100, max: 400, step: 5 },
  run_speed: { value: 390, min: 200, max: 700, step: 10 },
  jump_power: { value: 610, min: 300, max: 1000, step: 10 },
  gravity: { value: 1900, min: 800, max: 4000, step: 50 },
  hero_hp: { value: 240, min: 100, max: 1000, step: 10 },
  hero_respawn: { value: 5, min: 1, max: 12, step: 0.5 },
  jab_damage: { value: 8, min: 1, max: 60, step: 1 },
  finisher_damage: { value: 15, min: 1, max: 100, step: 1 },
  dash_damage: { value: 17, min: 1, max: 100, step: 1 },
  air_damage: { value: 15, min: 1, max: 100, step: 1 },
  stool_damage: { value: 25, min: 1, max: 100, step: 1 },
  wave_damage: { value: 16, min: 1, max: 100, step: 1 },
  ult_damage: { value: 36, min: 1, max: 200, step: 1 },
  wave_cost: { value: 25, min: 0, max: 100, step: 5 },
  energy_regen: { value: 3.2, min: 0, max: 20, step: 0.2 },       // 每秒
  energy_per_hit: { value: 3, min: 0, max: 20, step: 0.5 },
  hitstop: { value: 0.055, min: 0, max: 0.2, step: 0.005 },       // 打中時的停頓
  knockback: { value: 1, min: 0, max: 3, step: 0.1 },
  lane_assist: { value: 1, min: 0, max: 1, step: 1 },             // 出拳時自動對齊前後位置
  // 感化與選民
  convert_time: { value: 1, min: 0.1, max: 4, step: 0.1 },
  convert_time_boss: { value: 2.5, min: 0.1, max: 5, step: 0.1 }, // 地方樁腳
  convert_time_elder: { value: 0.5, min: 0.1, max: 4, step: 0.1 },// 銀髮長輩
  stun_time: { value: 5, min: 1, max: 12, step: 0.5 },
  wake_hp: { value: 0.4, min: 0.1, max: 1, step: 0.05 },          // 沒人感化時醒來的血量比例
  voter_damage: { value: 2.5, min: 0, max: 20, step: 0.5 },
  voter_cooldown: { value: 2.3, min: 0.3, max: 4, step: 0.1 },
  loyal_time: { value: 3, min: 0, max: 10, step: 0.5 },           // 剛感化的人幾秒內打不動
  underdog: { value: 0.12, min: 0, max: 0.4, step: 0.02 },         // 每多對方一人，感化與選民出手慢多少（防一面倒）
  reinforce_below: { value: 4, min: 0, max: 8, step: 1 },          // 選民少於幾人時，宣傳車會送鐵票來
  reinforce_every: { value: 9, min: 3, max: 40, step: 1 },
  neutral_every: { value: 20, min: 5, max: 60, step: 1 },
  airdrop_every: { value: 25, min: 5, max: 60, step: 1 },
};
