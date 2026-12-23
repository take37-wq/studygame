import { update } from './storage.js';
import { reward } from './player.js';
export const save = (id, data) => update(d => {
  const q = d.quests.find(q => q.id === id);
  if (q) { if (q.status !== 'done') Object.assign(q, data); }
  else d.quests.push({ ...data, id: crypto.randomUUID(), status: 'new', spent: 0 });
});
export const remove = id => update(d => {
  d.quests = d.quests.filter(q => q.id !== id);
  if (d.timer?.questId === id) d.timer.questId = null;
});
export const complete = id => update(d => {
  const q = d.quests.find(q => q.id === id);
  if (!q || q.status === 'done' || q.spent < q.target || d.timer?.questId === id) return null;
  q.status = 'done'; q.doneAt = Date.now();
  if (q.repeat) d.quests.push({ ...q, id: crypto.randomUUID(), status: 'new', spent: 0, doneAt: null });
  return reward(d.player, q.xp, q.coins);
});
