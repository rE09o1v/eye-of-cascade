# CURRENT Spec (latest)

> このファイルは最新の仕様（現場が読む正解）です。
> 更新したら、必ず docs/spec/000X-change-*.md に差分履歴を残してください。

## Links
- Requirements: ../requirements/0001-requirements.md
- Design: ../design/0001-design.md
- Contract Pack: ./0001-contract-pack.md

## Current Decisions (v1)
- UI: モバイル優先。**一覧（プロジェクト→セッション）→タイムライン**。詳細はドロワー/モーダル。
- Events: chat / spawn / complete / error
- Required fields: ts + agent
- Error detail: click → detail pane
- Code edits: 最新コミットの変更ファイル一覧 + 起因エージェント（最後に触った）
- Data sources: OpenClaw logs + Git
- Sessions list: 直近100件を表示（"もっと見る"は将来拡張）
