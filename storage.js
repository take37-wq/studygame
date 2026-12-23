export const KEY = 'studyQuest';
export const fresh = () => ({ version: 1,
  player: { name: '冒険者', job: null, level: 1, xp: 0, coins: 0 },
  quests: [], history: [], timer: null, items: {}, got: {}, equip: {}, pity: 0, pulls: 0, gachaLog: [], points: 0, pets: {}, fav: null, energy: 0, kills: {}, ach: [], title: '', bonus: false, sound: true, effect: true, anim: true, volume: 50, genres: ['英語','数学','国語','資格','読書','プログラミング','仕事','その他'] });
export function load() {
  const raw = localStorage.getItem(KEY);
  if (raw === null) return fresh();
  return parse(raw); // 壊れていれば例外。上書きしない
}
export function parse(raw) {
  const d = JSON.parse(raw);
  if (d?.version !== 1 || !d.player || !Array.isArray(d.quests) || !Array.isArray(d.history)) throw new Error('invalid save');
  return { ...fresh(), ...d };
}
// 読込→変更→保存を一度に行う(別タブとの二重付与・上書きを防ぐ)
export function update(fn) {
  const d = load();
  const result = fn(d);
  localStorage.setItem(KEY, JSON.stringify(d));
  return result;
}
