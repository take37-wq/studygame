import { load, update } from './storage.js';
import { stats } from './player.js';
export const RAR = ['N','R','SR','SSR','UR'], RATES = [45,30,15,8,2], COL = ['#ccc','#4aa3ff','#b46bff','#f2c14e','#ff6ad5'];
const NAMES = { 武器:'木の剣,鉄の剣,魔導の杖,聖剣,虹星の剣', 盾:'板の盾,鉄の盾,守護の盾,竜鱗の盾,天空の盾', 頭:'布の帽子,鉄兜,賢者の帽子,王の冠,星の冠', 胴:'旅人の服,鎖かたびら,魔法の法衣,黄金の鎧,虹の鎧', 飾:'紐の腕輪,銀の指輪,知恵の首飾り,勇者の紋章,時の宝珠', ペット:'スライム,こねこ,フクロウ,子ドラゴン,不死鳥', 素材:'小石,薬草,進化の石,竜の牙,星のかけら' };
export const ITEMS = Object.entries(NAMES).flatMap(([slot, s]) => s.split(',').map((name, r) => {
  const v = (r + 1) * (r + 1);
  return { id: slot + r, name, slot, r, atk: ['武器','飾','ペット'].includes(slot) ? v + 1 : 0, def: ['盾','頭','胴','ペット'].includes(slot) ? v : 0, hp: ['頭','胴','飾','ペット'].includes(slot) ? v * 3 : 0 };
}));
export const item = id => ITEMS.find(i => i.id === id);
export const POOLS = { 通常: () => true, 装備: i => !['ペット','素材'].includes(i.slot), ペット: i => ['ペット','素材'].includes(i.slot) };
export const AREAS = [['はじまりの草原',1,'草スライム',20,3,1,0,'素材1','#2f7d32'],['深い森',3,'森オオカミ',60,8,3,1,'盾1','#14452f'],['灼熱の砂漠',6,'砂サソリ',150,15,6,1,'素材2','#a8742a'],['氷の山脈',10,'氷ゴーレム',320,24,12,2,'胴2','#3a6f9f'],['古代遺跡',15,'遺跡の番人',600,36,18,3,'素材3','#6b5b45'],['魔王城',22,'魔王',1500,60,30,4,'素材4','#3b1650']];
const rand = n => { const a = new Uint32Array(1), max = 4294967296 - 4294967296 % n; do crypto.getRandomValues(a); while (a[0] >= max); return a[0] % n; };
export function give(d, id) { d.items[id] = (d.items[id] ?? 0) + 1; d.got[id] ??= Date.now(); if (item(id).slot === 'ペット') d.pets[id] ??= { xp: 0, stage: 0 }; }
export const gacha = (type, n) => update(d => {
  const cost = n * 100; if (d.player.coins < cost) return null;
  d.player.coins -= cost;
  return Array.from({ length: n }, () => {
    let x = rand(100), r = 0; while (x >= RATES[r]) x -= RATES[r++];
    if (d.pity >= 99 && r < 3) r = rand(10) < 8 ? 3 : 4; // 天井は全ガチャ共通
    d.pity = r >= 3 ? 0 : d.pity + 1; d.pulls++;
    const pool = ITEMS.filter(i => i.r === r && POOLS[type](i)), got = pool[rand(pool.length)];
    give(d, got.id); d.gachaLog.unshift({ at: Date.now(), type, id: got.id }); d.gachaLog.length = Math.min(d.gachaLog.length, 200);
    return got;
  });
});
export const petLevel = p => 1 + Math.floor(p.xp / 60);
export function total(d) {
  const s = stats(d.player), add = (i, m = 1) => { s.hp += i.hp * m; s.atk += i.atk * m; s.def += i.def * m; };
  Object.values(d.equip).forEach(id => add(item(id)));
  const p = d.pets[d.fav]; if (p) add(item(d.fav), 1 + p.stage + Math.floor(petLevel(p) / 10));
  return s;
}
export const fight = i => update(d => {
  const [, lv, , hp, , def, r, drop] = AREAS[i];
  const cost = Math.ceil(hp / Math.max(1, total(d).atk - def));
  if (d.player.level < lv || d.energy < cost) return null;
  d.energy -= cost; d.kills[i] = (d.kills[i] ?? 0) + 1; give(d, drop); d.player.coins += (r + 1) * 10;
  return `討伐！ ${item(drop).name}と${(r + 1) * 10}コインを獲得`;
});
export const convert = id => update(d => { if (d.items[id] > 1) { d.items[id]--; d.points += (item(id).r + 1) ** 2 * 5; } });
export const feed = id => update(d => { if (d.points >= 10 && d.pets[id]) { d.points -= 10; d.pets[id].xp += 30; } });
export const evolve = id => update(d => { const p = d.pets[id]; if (!p || p.stage >= 2 || petLevel(p) < 5 * (p.stage + 1) || !d.items['素材2']) return false; d.items['素材2']--; p.stage++; return true; });
export function streak(h) { const days = new Set(h.map(x => new Date(x.at).toDateString())), t = new Date(); let best = 0, run = 0, prev; [...days].map(s => new Date(s)).sort((a, b) => a - b).forEach(x => { run = prev && Math.round((x - prev) / 864e5) === 1 ? run + 1 : 1; prev = x; best = Math.max(best, run); }); return best; }
const mins = d => d.history.reduce((a, h) => a + h.min, 0);
export const ACH = { 初めての勉強: d => d.history.length, '10時間の旅人': d => mins(d) >= 600, '50時間の求道者': d => mins(d) >= 3000, '100時間の賢者': d => mins(d) >= 6000, '7日の継続者': d => streak(d.history) >= 7, ガチャ百連: d => d.pulls >= 100, 虹の発見者: d => Object.keys(d.got).some(id => item(id).r === 4), 図鑑の学者: d => Object.keys(d.got).length >= ITEMS.length / 2, 世界の踏破者: d => d.player.level >= 22 };
export function unlock() {
  const d = load(), got = Object.keys(ACH).filter(k => !d.ach.includes(k) && ACH[k](d));
  if (got.length) update(d => d.ach.push(...got));
  return got;
}
