import { load, update } from './storage.js';
import { JOBS, xpNeed } from './player.js';
import * as T from './timer.js';
import * as Q from './quest.js';
import * as X from './extra.js';
import * as G from './game.js';
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const opts = (list, sel) => list.map(v => `<option ${v === sel ? 'selected' : ''}>${esc(v)}</option>`).join('');
const win = (title, body) => `<section class="win"><h2>${title}</h2>${body}</section>`;
const PAGES = { home:'ホーム', study:'勉強', quest:'クエスト', gacha:'ガチャ', items:'アイテム', book:'図鑑', map:'冒険', pet:'ペット', record:'ステータス', status:'設定' };
const hero = '<svg class="hero" viewBox="0 0 8 10" shape-rendering="crispEdges" role="img" aria-label="冒険者"><path fill="#f2c14e" d="M2 0h4v2H2z"/><path fill="#ffd9b0" d="M2 2h4v3H2z"/><path fill="#000" d="M3 3h1v1H3zM5 3h1v1H5z"/><path fill="#3b82f6" d="M1 5h6v3H1z"/><path fill="#ddd" d="M7 2h1v5H7z"/><path fill="#7a4a22" d="M2 8h1v2H2zM5 8h1v2H5z"/></svg>';
let page = 'home', editing = null;
const clock = ms => new Date(ms).toISOString().slice(11, 19);
const hm = m => `${Math.floor(m / 60)}時間${m % 60}分`;
const views = {
  ...X.views,
  home(d) {
    const p = d.player, s = G.total(d), today = new Date().toDateString();
    const sum = l => l.reduce((a, h) => a + h.min, 0);
    const open = d.quests.filter(q => q.status !== 'done');
    const done = d.quests.filter(q => q.doneAt && new Date(q.doneAt).toDateString() === today).length;
    return win(`${esc(p.name)} Lv.${p.level} ${p.job} ${d.title}`, `${d.equip['武器'] ? hero.replace('#ddd', G.COL[G.item(d.equip['武器']).r]) : hero}<p>装備：${Object.values(d.equip).map(i => G.item(i).name).join('、') || 'なし'}<br>ペット：${G.item(d.fav)?.name ?? 'なし'}<br>最近の獲得：${Object.entries(d.got).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([i]) => G.item(i).name).join('、') || 'なし'}</p><p>HP ${s.hp}　攻撃 ${s.atk}　防御 ${s.def}<br>コイン ${p.coins}枚</p><progress value="${p.xp}" max="${xpNeed(p.level)}" aria-label="経験値"></progress>${p.xp} / ${xpNeed(p.level)} XP`)
     + win('冒険の記録', `今日 ${hm(sum(d.history.filter(h => new Date(h.at).toDateString() === today)))}<br>累計 ${hm(sum(d.history))}<p><button data-go="study">勉強に出発する</button></p>`)
     + win('クエスト', `今日の達成 ${done}件／挑戦中 ${open.length}件<ul>${open.slice(0, 5).map(q => `<li>${esc(q.name)} ${q.spent}/${q.target}分</li>`).join('')}</ul><button data-go="quest">クエストを見る</button>`);
  },
  study(d) {
    const t = d.timer;
    return win('勉強タイマー', `<div class="time" id="time">${clock(T.elapsed(t))}</div>` + (t
      ? `<p>${esc(t.genre)}　${esc(d.quests.find(q => q.id === t.questId)?.name ?? '')}</p><button data-a="toggle">${t.since ? '一時停止' : '再開'}</button> <button data-a="finish">勉強を終える</button> <button data-a="reset">リセット</button>`
      : `<label>ジャンル<select id="genre">${opts(d.genres)}</select></label><label>クエスト<select id="qid"><option value="">なし</option>${d.quests.filter(q => q.status !== 'done').map(q => `<option value="${q.id}">${esc(q.name)}</option>`).join('')}</select></label><p><button data-a="start">勉強を始める</button></p>`))
     + win('最近の履歴', d.history.slice(-10).reverse().map(h => `<div>${new Date(h.at).toLocaleDateString('ja')} ${esc(h.genre)} ${h.min}分</div>`).join('') || 'タイマーを使うと、ここに記録されます。');
  },
  quest(d) {
    const e = d.quests.find(q => q.id === editing) ?? { name:'', desc:'', target:30, level:'普通', xp:50, coins:5 };
    const num = (k, label, min, max) => `<label>${label}<input name="${k}" type="number" min="${min}" max="${max}" value="${e[k]}" required></label>`;
    return win(editing ? 'クエストを編集' : '新しいクエスト', `<form><label>クエスト名<input name="name" maxlength="60" value="${esc(e.name)}" required></label><label>ジャンル<select name="genre">${opts(d.genres, e.genre)}</select></label><label>説明<textarea name="desc">${esc(e.desc)}</textarea></label><label>難易度<select name="level">${opts(['易しい','普通','難しい'], e.level)}</select></label>${num('target','目標時間(分)',1,1440)}${num('xp','報酬XP',0,1000)}${num('coins','報酬コイン',0,100)}<label><input type="checkbox" name="repeat" style="width:auto" ${e.repeat ? 'checked' : ''}> 繰り返す</label><p><button>保存する</button></p></form>`)
     + win('クエスト一覧', [...d.quests].reverse().map(q => `<article><b>${esc(q.name)}</b>（${{new:'未開始',active:d.timer?.questId === q.id && d.timer.since ? '進行中' : '中断中',done:'完了'}[q.status]}）<br>${esc(q.genre)}・${q.level}・${q.spent}/${q.target}分・${q.xp}XP ${q.coins}枚<br>${esc(q.desc)}<progress value="${q.spent}" max="${q.target}"></progress>${q.status === 'done' ? '' : `<button data-a="begin" data-id="${q.id}" ${d.timer ? 'disabled' : ''}>開始</button> <button data-a="complete" data-id="${q.id}" ${q.spent < q.target || d.timer?.questId === q.id ? 'disabled' : ''}>完了</button> <button data-a="edit" data-id="${q.id}">編集</button> `}<button data-a="remove" data-id="${q.id}">削除</button><hr></article>`).join('') || '最初のクエストを登録しましょう。');
  },
  status(d) {
    return win('冒険者の設定', `<label>名前<input id="name" maxlength="12" value="${esc(d.player.name)}"></label><label>職業<select id="job">${opts(Object.keys(JOBS), d.player.job)}</select></label><p><button data-a="profile">設定を保存する</button></p><label>新しいジャンル<input id="newg" maxlength="20"></label><button data-a="genre">ジャンルを追加する</button>`) + X.settings(d);
  }
};
function render() {
  try {
    const got = G.unlock(); if (got.length) toast(`実績解除：${got.join('、')}`);
    const d = load(); document.body.classList.toggle('still', !d.anim);
    $('#nav').innerHTML = Object.entries(PAGES).map(([k, v]) => `<button data-go="${k}" class="${k === page ? 'on' : ''}" ${d.player.job ? '' : 'disabled'}>${v}</button>`).join('') ;
    $('#view').innerHTML = d.player.job ? views[page](d) : win('職業を選んで冒険を始めよう', Object.entries(JOBS).map(([j, [h, a, f]]) => `<p><button data-a="job" data-id="${j}">${j}</button> HP${h} 攻${a} 防${f}</p>`).join(''));
  } catch {
    $('#view').innerHTML = win('セーブデータを読み込めません', 'データが壊れているか、ブラウザの保存機能が無効です。データは上書きしていません。<br><label>バックアップを読み込む<input type="file" data-import></label><button data-a="wipe">初期化する</button>');
  }
}
let timeout;
function toast(msg) { $('#toast').textContent = msg; clearTimeout(timeout); timeout = setTimeout(() => $('#toast').textContent = '', 4000); }
const prize = r => r && toast(`${r.levels ? 'レベルアップ！おめでとう！ ' : ''}+${r.xp}XP +${r.coins}コイン`);
const actions = {
  ...X.actions(toast),
  job: id => update(d => { d.player.job = id; }),
  start: () => T.start($('#genre').value, $('#qid').value),
  begin: id => { T.start(null, id); page = 'study'; },
  toggle: T.toggle,
  reset: () => confirm('計測中の時間を破棄しますか？') && T.reset(),
  finish: () => { const r = T.finish(); r ? prize(r) : toast('1分未満のため報酬はありません'); },
  complete: id => prize(Q.complete(id)),
  edit: id => { editing = id; scrollTo(0, 0); },
  remove: id => confirm('このクエストを削除しますか？') && Q.remove(id),
  profile: () => { update(d => { d.player.name = $('#name').value.trim() || '冒険者'; d.player.job = $('#job').value; }); toast('保存しました'); },
  genre: () => { const g = $('#newg').value.trim(); if (g) { update(d => { if (!d.genres.includes(g)) d.genres.push(g); }); toast('追加しました'); } }
};
const safely = fn => { try { fn(); } catch { toast('保存できませんでした。空き容量やブラウザ設定を確認してください'); } render(); };
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.go) { page = b.dataset.go; editing = null; render(); }
  else if (b.dataset.a) safely(() => actions[b.dataset.a](b.dataset.id));
});
document.addEventListener('submit', e => {
  e.preventDefault();
  const f = Object.fromEntries(new FormData(e.target));
  safely(() => { Q.save(editing, { ...f, name: f.name.trim() || '無題', target: +f.target, xp: +f.xp, coins: +f.coins, repeat: !!f.repeat }); editing = null; e.target.reset(); toast('クエストを保存しました'); });
});
addEventListener('storage', render);
if ('serviceWorker' in navigator) {
  let updating = false;
  navigator.serviceWorker.register('service-worker.js').then(reg => {
    const offer = w => { const b = document.createElement('button'); b.className = 'update'; b.textContent = '新しい版があります。更新する'; b.onclick = () => { updating = true; w.postMessage('skip'); }; document.body.append(b); };
    if (reg.waiting) offer(reg.waiting);
    reg.addEventListener('updatefound', () => { const w = reg.installing; w.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) offer(w); }); });
  });
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (updating) location.reload(); });
}
setInterval(() => { const el = $('#time'); if (el) try { el.textContent = clock(T.elapsed(load().timer)); } catch {} }, 500);
render();
