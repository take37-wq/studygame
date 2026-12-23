import { load, update, KEY, parse } from './storage.js';
import * as G from './game.js';
export const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const win = (t, b) => `<section class="win"><h2>${t}</h2>${b}</section>`;
const btn = (a, id, label, off) => `<button data-a="${a}" data-id="${id}" ${off ? 'disabled' : ''}>${label}</button> `;
const SHAPE = { 武器:'M6 0h2v2L3 7 1 5zM0 6h2v2H0z', 盾:'M1 1h6v3L4 8 1 4z', 頭:'M2 2h4v2h2v2H0V4h2z', 胴:'M0 1h3l1 1 1-1h3v3H6v4H2V4H0z', 飾:'M2 1h4v1h1v5H6v1H2V7H1V2h1zM3 3v3h2V3z', ペット:'M1 1h2v2h2V1h2v2h1v4H0V3h1z', 素材:'M4 0l4 4-4 4-4-4z' };
const icon = (i, hide) => `<svg width="40" height="40" viewBox="0 0 8 8" shape-rendering="crispEdges" aria-hidden="true"><path fill="${hide ? '#000' : G.COL[i.r]}" d="${SHAPE[i.slot]}"/></svg>`;
const card = (i, extra = '') => `<div class="card" style="border-color:${G.COL[i.r]}">${icon(i)}<b>${i.name}</b><small>${G.RAR[i.r]} ${i.slot} 攻${i.atk} 防${i.def} HP${i.hp}</small>${extra}</div>`;
let type = '通常', result = null, filter = 'すべて';
const owned = d => G.ITEMS.filter(i => d.items[i.id] > 0).sort((a, b) => b.r - a.r);
export const views = {
  gacha: d => win('ガチャ', `<p>コイン ${d.player.coins}枚／天井まで ${100 - d.pity}回<br><small>天井は全ガチャ共通。SSR以上で戻ります</small></p>${Object.keys(G.POOLS).map(t => btn('type', t, t, t === type)).join('')}<p>${btn('pull', 1, '単発 100', d.player.coins < 100)}${btn('pull', 10, '10連 1000', d.player.coins < 1000)}</p><details><summary>排出確率</summary>${G.RAR.map((r, i) => `<div>${r} ${G.RATES[i]}%：${G.ITEMS.filter(x => x.r === i && G.POOLS[type](x)).map(x => x.name).join('、')}</div>`).join('')}<small>同じレアリティ内は等確率。天井時はSSR 80%・UR 20%</small></details>`)
    + (result ? win('結果', `<div class="grid">${result.map(i => card(i)).join('')}</div>`) : '') + win('履歴', d.gachaLog.slice(0, 20).map(l => { const i = G.item(l.id); return `<div>${new Date(l.at).toLocaleString('ja')} ${l.type} ${G.RAR[i.r]} ${i.name}</div>`; }).join('') || 'まだ引いていません。'),
  items: d => win(`アイテム（変換ポイント ${d.points}）`, `<label>表示<select data-filter>${['すべて','武器','盾','頭','胴','飾','ペット','素材', ...G.RAR].map(v => `<option ${v === filter ? 'selected' : ''}>${v}</option>`).join('')}</select></label><div class="grid">${owned(d).filter(i => filter === 'すべて' || i.slot === filter || G.RAR[i.r] === filter).map(i => { const cur = G.item(d.equip[i.slot]), on = cur?.id === i.id, gear = !['ペット','素材'].includes(i.slot); return card(i, `<small>所持${d.items[i.id]}・入手${new Date(d.got[i.id]).toLocaleDateString('ja')}</small>${gear ? `<small>装備時 攻${i.atk - (cur?.atk ?? 0)} 防${i.def - (cur?.def ?? 0)} HP${i.hp - (cur?.hp ?? 0)}の変化</small>` + btn('equip', i.id, on ? '外す' : '装備') : ''}${btn('convert', i.id, '1個変換', d.items[i.id] < 2)}`); }).join('') || 'ガチャや冒険で手に入れましょう。'}</div>`),
  book: d => { const n = Object.keys(d.got).length; return win(`アイテム・ペット図鑑 ${Math.floor(n / G.ITEMS.length * 100)}%`, `<div class="grid">${G.ITEMS.map(i => d.got[i.id] ? card(i) : `<div class="card">${icon(i, true)}<small>${G.RAR[i.r]} ？？？</small></div>`).join('')}</div><p>全部集めると1000コイン</p>${btn('bonus', '', '完成報酬を受け取る', n < G.ITEMS.length || d.bonus)}`) + win('モンスター図鑑', G.AREAS.map((a, i) => `<div>${d.kills[i] ? `${a[2]}（${d.kills[i]}体）` : '？？？'}</div>`).join('')); },
  map: d => win('冒険', `討伐ポイント ${d.energy}（勉強1分で1）`) + G.AREAS.map(([name, lv, mon, hp, atk, def, r, drop, bg], i) => `<section class="win" style="background:${bg}"><h2>${name}</h2>推奨Lv.${lv}<br>${mon}（${G.RAR[r]}）HP${hp} 攻${atk} 防${def}<br>ドロップ：${G.item(drop).name}<p>${d.player.level < lv ? `Lv.${lv}で解放` : btn('fight', i, `討伐（${Math.ceil(hp / Math.max(1, G.total(d).atk - def))}pt）`, d.energy < Math.ceil(hp / Math.max(1, G.total(d).atk - def)))}</p></section>`).join(''),
  pet: d => win('ペット', `<p>ポイント ${d.points}。お気に入りは勉強1分で経験値が1入り、能力が加算されます。進化はLv.5と10で、進化の石を1個使います。</p><div class="grid">${Object.entries(d.pets).map(([id, p]) => card(G.item(id), `<small>Lv.${G.petLevel(p)}・進化${p.stage}・経験値${p.xp}</small>${btn('fav', id, d.fav === id ? '同行中' : '連れて行く', d.fav === id)}${btn('feed', id, '育てる10pt', d.points < 10)}${btn('evolve', id, '進化', p.stage >= 2 || G.petLevel(p) < 5 * (p.stage + 1) || !d.items['素材2'])}`)).join('') || 'ペットガチャで仲間を迎えましょう。'}</div>`),
  record: d => {
    const sum = f => d.history.filter(h => f(new Date(h.at))).reduce((a, h) => a + h.min, 0), now = new Date();
    const ago = n => new Date(now.getFullYear(), now.getMonth(), now.getDate() - n);
    const bars = rows => { const max = Math.max(1, ...rows.map(r => r[1])); return rows.map(([k, v]) => `<div>${esc(k)} ${v}分<progress value="${v}" max="${max}"></progress></div>`).join(''); };
    const week = ago((now.getDay() + 6) % 7);
    return win('学習記録', `今日 ${sum(x => x >= ago(0))}分／今週 ${sum(x => x >= week)}分／今月 ${sum(x => x >= new Date(now.getFullYear(), now.getMonth()))}分／累計 ${sum(() => true)}分<br>勉強日数 ${new Set(d.history.map(h => new Date(h.at).toDateString())).size}日・最長連続 ${G.streak(d.history)}日・クエスト達成 ${d.quests.filter(q => q.status === 'done').length}件`)
      + win('日別', bars([...Array(7)].map((_, i) => [ago(6 - i).toLocaleDateString('ja'), sum(x => x >= ago(6 - i) && x < ago(5 - i))])))
      + win('週別', bars([3,2,1,0].map(w => { const a = new Date(week); a.setDate(a.getDate() - 7 * w); const b = new Date(a); b.setDate(b.getDate() + 7); return [`${a.getMonth() + 1}/${a.getDate()}週`, sum(x => x >= a && x < b)]; })))
      + win('月別', bars([5,4,3,2,1,0].map(m => { const a = new Date(now.getFullYear(), now.getMonth() - m); return [`${a.getMonth() + 1}月`, sum(x => x.getMonth() === a.getMonth() && x.getFullYear() === a.getFullYear())]; })))
      + win('ジャンル別', bars(d.genres.map(g => [g, d.history.filter(h => h.genre === g).reduce((a, h) => a + h.min, 0)]).filter(r => r[1])))
      + win('実績と称号', Object.keys(G.ACH).map(k => `<p>${d.ach.includes(k) ? `★ ${k} ${btn('title', k, d.title === k ? '設定中' : '称号にする', d.title === k)}` : `☆ ${k}`}</p>`).join(''));
  }
};
let installEvent;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvent = e; });
export function settings(d) {
  const app = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  return win('演出と音', ['sound:効果音','effect:ガチャ演出','anim:アニメーション'].map(s => { const [k, l] = s.split(':'); return `<p>${btn('flag', k, `${l} ${d[k] ? 'ON' : 'OFF'}`)}</p>`; }).join('') + `<label>音量<input type="range" data-volume value="${d.volume}"></label>`)
    + win('バックアップ', `${btn('export', '', '書き出す')}<label>読み込む<input type="file" accept=".json" data-import></label>${btn('wipe', '', 'データを初期化')}`)
    + (app ? '' : win('ホーム画面に追加', `${btn('install', '', 'インストール')}<p>ボタンで追加できない場合：iPhone/iPadはSafariの共有→「ホーム画面に追加」。AndroidはChromeのメニュー→「アプリをインストール」。PCはアドレスバーのインストールアイコン。</p>`));
}
export function beep(high) {
  const d = load(); if (!d.sound) return;
  const c = new AudioContext(), o = c.createOscillator(), g = c.createGain();
  o.type = 'square'; o.frequency.value = high ? 880 : 440; g.gain.value = d.volume / 1000;
  o.connect(g).connect(c.destination); o.start(); o.stop(c.currentTime + .15); o.onended = () => c.close();
}
export const actions = (toast, render) => ({
  type: t => { type = t; result = null; },
  pull: n => { const r = G.gacha(type, +n); if (!r) return; result = r; const best = Math.max(...r.map(i => i.r)); beep(best > 2);
    if (load().effect) { const o = document.createElement('button'); o.className = 'summon r' + best; o.style.color = G.COL[best]; o.textContent = `✦ ${G.RAR[best]} ✦ タップでスキップ`; o.onclick = () => o.remove(); document.body.append(o); setTimeout(() => o.remove(), 2200); } },
  equip: id => update(d => { const s = G.item(id).slot; if (d.equip[s] === id) delete d.equip[s]; else d.equip[s] = id; }),
  convert: id => confirm('重複を1個ポイントに変換しますか？') && G.convert(id),
  bonus: () => update(d => { if (!d.bonus && Object.keys(d.got).length >= G.ITEMS.length) { d.bonus = true; d.player.coins += 1000; } }),
  fight: i => { const m = G.fight(+i); if (m) { toast(m); beep(true); } },
  fav: id => update(d => { d.fav = id; }), feed: G.feed, evolve: id => G.evolve(id) && toast('進化した！'),
  title: k => update(d => { d.title = k; }),
  flag: k => update(d => { d[k] = !d[k]; }),
  export: () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(load())], { type: 'application/json' })); a.download = 'study-quest-save.json'; a.click(); },
  wipe: () => confirm('すべてのデータを消します。元に戻せません。') && localStorage.removeItem(KEY),
  install: () => installEvent ? installEvent.prompt() : toast('下の手順で追加してください')
});
document.addEventListener('change', async e => {
  const t = e.target;
  if ('filter' in t.dataset) filter = t.value;
  else if ('volume' in t.dataset) update(d => { d.volume = +t.value; });
  else if ('import' in t.dataset && t.files[0]) {
    try { const d = parse(await t.files[0].text()); if (!confirm('現在のデータを置き換えますか？')) return; localStorage.setItem(KEY, JSON.stringify(d)); }
    catch { alert('読み込めないファイルです'); return; }
  } else return;
  dispatchEvent(new Event('storage'));
});
