# STUDY QUEST (Phase 1-5)
VS Code の Live Server などで index.html を開く(file:// では動きません)。
セーブはブラウザの LocalStorage (キー: studyQuest)。係数は js/player.js の RATE。

## 設計
- 画面は10項目。ロジックは js/game.js、追加画面は js/extra.js。
- 天井は全ガチャ共通。公開版を更新するときは service-worker.js の CACHE 名を変える。
