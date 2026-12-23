---
name: sync-personal
description: 本家（upstream）の main 更新を feat/* ブランチへ取り込み、personal を再構築・検証して GitHub Pages に反映する。
disable-model-invocation: true
---

# 本家の更新を取り込む

本家 `eyemono-moe/streets` の `main` が進んだときに、fork の `feat/*` を本家 `main` 起点に rebase し、`personal` を新しい `main` から組み直して GitHub Pages に出す。`personal` は公開元（`.github/workflows/personal.yaml`）。

## 前提

- `origin` が自分の fork、`upstream` が本家（`git remote -v`）。
- 作業ツリーに変更が無い。`git status --porcelain` が空でなければ、他の作業を巻き込まないよう止めて人に伝える。
- 開発ツールは flake の devshell。`vp` は必ず `direnv exec . vp ...` で呼び、グローバルの `vp`・`pnpm` を使わない。

## 手順

1. **状態を控える**。

   ```sh
   git fetch upstream --prune
   git fetch origin --prune
   git rev-parse upstream/main origin/main origin/personal main personal
   git show origin/personal:.github/personal-features.txt
   git worktree list
   ```

   - 取り込む機能の一覧と順番は、**`origin/personal` の `.github/personal-features.txt`** が正。`feat/fork-description` の一覧は古いことがある。
   - `origin/main`・`origin/personal`・一覧の全 `feat/*` の元の OID を控える。後の push の `--force-with-lease` に使う。
   - 一覧の `feat/*` が `upstream/main` に既に取り込まれていたら（`git merge-base --is-ancestor <feat> upstream/main`）、その機能は一覧から外す。そのブランチは rebase もマージもしない。一覧を直す変更は管理元のブランチ（通常 `feat/fork-description`、既存の個人用コミット）へ入れる。
   - `main` に fork 固有のコミットが無く、`main` が `upstream/main` の祖先であることを確かめる（`git merge-base --is-ancestor main upstream/main`）。違えば止めて人に聞く。
   - `git worktree list` で一覧の `feat/*` が別の worktree でチェックアウトされていないか見る。別の worktree にあるブランチを rebase するときは、その worktree が clean であることを確かめ、その中で行う（ルートの worktree から `git rebase` すると「already used by worktree」で止まる）。dirty な worktree があれば止める。

   完了：新しい `upstream/main`、機能一覧、各 ref の元の OID、別 worktree の状態が分かっている。

2. **一覧の `feat/*` を `upstream/main` 起点に rebase する**。

   一覧の全ブランチについて、`upstream/main` をまだ祖先に持たなければ rebase する。

   ```sh
   f=feat/...
   if ! git merge-base --is-ancestor upstream/main "$f"; then
     base=$(git merge-base "$f" upstream/main)
     git rebase --onto upstream/main "$base" "$f"
   fi
   ```

   - 別の worktree にあるブランチは、その worktree で `git rebase --onto upstream/main "$base" "$f"` を実行する。
   - 競合したら、`git diff <file>` と `git show <commit> -- <file>`、`git diff "$base" upstream/main -- <file>` で上流の変更と機能の変更をそれぞれ確かめ、両方を残す。片方のコミットを `--skip` したり、機能の振る舞いを消したりしない。
   - 直したら `git add <file>`、`GIT_EDITOR=true git rebase --continue`。意味が分からない競合は `--abort` せず、状態を人に伝える。
   - 一覧の全ブランチについて `git merge-base --is-ancestor upstream/main <feat>` が真になるまで続ける。

   完了：全 `feat/*` の先端が `upstream/main` の後ろに並び、それぞれのコミットが `upstream/main` に載っている。

3. **`personal` を `upstream/main` から組み直す**。

   `scripts/rebuild-personal.sh` はこの作業には使えない。rebase で機能の履歴を書き換えた直後は、旧 `personal` のマージに残る旧 tip が新しい tip の祖先でなくなり、「機能ブランチの履歴が書き換わっています」で止まる。workflow と将来の自動同期のため、script と同じ形（`Streets-Personal-Feature` トレーラー付きの `--no-ff` マージ）で手で組み直す。

   ```sh
   git switch --detach upstream/main
   features=($(git show origin/personal:.github/personal-features.txt))
   for f in "${features[@]}"; do
     git -c rerere.enabled=false merge --no-ff --no-edit \
       -m "$f を取り込む" -m "Streets-Personal-Feature: $f" "$f"
   done
   ```

   - feature 同士のマージで競合したら、そのままマージコミットに手修正を入れない。手修正入りのマージは、後の `rebuild-personal.sh` が `git merge-tree` の結果と一致せず「マージに手修正が含まれています」で止まる。必要なら該当する `feat/*` 側を直して手順 2 からやり直す。
   - 旧 `personal` の個人用コミット（機能のマージではない先頭親のコミット）を、古い順に載せる。

     ```sh
     prev=$(git rev-parse origin/personal)
     prev_base=$(git merge-base "$prev" upstream/main)
     git rev-list --first-parent --reverse --no-merges "$prev_base".."$prev"
     ```

     出たコミットを `git cherry-pick --empty=keep <commit>` で適用する。`personal-features.txt` や `rebuild-personal.sh` を直すコミットはここに入る。競合は手順 2 と同じ方針で直す。
   - 新しい変更を `personal` に直接コミットしない。機能は新しい `feat/*`、個人版の説明・Pages の設定は `feat/fork-description` に置く。
   - 出来上がった先端を `personal` にする（旧 `personal` の OID は手順 1 で控えてある）。

     ```sh
     git switch -C personal HEAD
     ```

   完了：`personal` の先頭親が `upstream/main` → 各機能のマージ（`Streets-Personal-Feature` 付き）→ 個人用コミットの順に並び、作業ツリーが clean。

4. **検証する**。

   ```sh
   direnv exec . vp run verify
   ```

   - 競合解消で上流の変更や機能の振る舞いを落としていないか、失敗したらログのテスト名から直す。
   - 競合解消でストーリーを触ったなら `direnv exec . vp run @streets/web#storybook:build` も通す。NIP の対応表（`nip-support.json` など）を触ったなら `AGENTS.md` の NIP の決まりに従い、必要なら `direnv exec . vp run nips:generate` も実行する。

   完了：`vp run verify` が成功している。

5. **`origin` へ push する**。

   - push の直前に `git fetch origin --prune` し、控えた元の OID と `origin/*` が変わっていないことを確かめる。変わっていたら自動同期か別の作業が進んでいるので、上書きせず状態を読み直す。
   - `main`・`personal`・一覧の全 `feat/*` を `--atomic` と ref ごとの `--force-with-lease=<ref>:<手順 1 の元の OID>` で一度に push する。`main` は fast-forward、`feat/*` と `personal` は履歴の書き換えを含む。一覧に無い `chore/*` などは触らない。
   - push が拒否されたら上書きしない。`git fetch origin` して変更元を確認し、人に伝える。

   完了：`git rev-parse origin/<ref>` がローカルの `main`・`personal`・全 `feat/*` と一致している。

6. **GitHub Pages の結果を確かめる**。

   `personal` への push で `personal.yaml` の Personal Pages が走る。push した `personal` の OID の run を探し、終わるまで見る。

   ```sh
   gh run list --repo amano-takahisa/streets --workflow personal.yaml \
     --limit 5 --json databaseId,headSha,status,conclusion,url
   gh run watch <run の databaseId> --repo amano-takahisa/streets --exit-status
   ```

   失敗したら Actions のログを確認し、原因を伝える。

   完了：push した `personal` の Personal Pages が success で、build と deploy まで済んでいる。

7. **報告する**。

   取り込んだ `upstream/main` のコミット、各 `feat/*` と `personal` の新しい先端、競合を直した場所と採用した振る舞い、`vp run verify` の結果、Personal Pages の run の URL と結果を日本語で簡潔に伝える。確かめていないことはそう書く。
