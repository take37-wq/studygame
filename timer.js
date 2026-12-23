import { update } from './storage.js';
import { RATE, reward } from './player.js';
export const elapsed = (t, now = Date.now()) => !t ? 0 : t.acc + (t.since ? Math.max(0, now - t.since) : 0);
export const start = (genre, questId) => update(d => {
  if (d.timer) return;
  const q = d.quests.find(q => q.id === questId && q.status !== 'done');
  if (q) q.status = 'active';
  d.timer = { acc: 0, since: Date.now(), genre: q?.genre ?? genre, questId: q?.id ?? null };
});
export const toggle = () => update(d => {
  const t = d.timer; if (!t) return;
  t.acc = elapsed(t); t.since = t.since ? null : Date.now();
});
export const reset = () => update(d => { d.timer = null; });
export const finish = () => update(d => {
  const t = d.timer; if (!t) return null;
  const ms = elapsed(t), min = Math.floor(ms / 60000);
  d.timer = null; // 報酬と同じ保存で消すので二重付与しない
  if (!min) return null;
  const q = d.quests.find(q => q.id === t.questId);
  if (q && q.status !== 'done') q.spent += min;
  d.energy += min; if (d.pets[d.fav]) d.pets[d.fav].xp += min;
  d.history.push({ at: Date.now(), min, genre: t.genre, questId: t.questId });
  return reward(d.player, min * RATE.xpPerMin, min * RATE.coinsPerMin);
});
