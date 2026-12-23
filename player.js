export const JOBS = { 戦士:[120,14,10], 魔法使い:[80,18,6], 僧侶:[100,10,12], 盗賊:[90,15,8], 騎士:[130,11,14] };
export const RATE = { xpPerMin: 10, coinsPerMin: 1 };
export const xpNeed = lv => 100 + (lv - 1) * 50;
export function stats(p) {
  const [hp, atk, def] = JOBS[p.job] ?? JOBS.戦士, n = p.level - 1;
  return { hp: hp + n * 10, atk: atk + n * 2, def: def + n * 2 };
}
export function reward(p, xp, coins) {
  const before = p.level;
  p.xp += xp; p.coins += coins;
  while (p.xp >= xpNeed(p.level)) p.xp -= xpNeed(p.level++);
  return { xp, coins, levels: p.level - before };
}
