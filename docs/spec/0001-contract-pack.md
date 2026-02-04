# Eye of Cascade — Contract Pack (Spec) v1

> この1枚が **単一の真実 (Single Source of Truth)**。
> ここに書かれていないことは「勝手に作らない」。

---

## 0) 概要
- **Project / Feature 名**: Eye of Cascade
- **作成日**: 2026-02-04
- **担当**: Interviewer / Planner / Inspector / Orchestrator / QA / Scribe
- **[MUST] Timebox（目安）**: M
- **[MUST] Cut List（時間が足りない時に切る項目）**:
  - diff表示（今回はファイル一覧のみ）
  - 要約生成（トークン節約のためv1は無し）
  - セッション横断検索（将来）

## 1) Goal（目的）
- チャット上ではレオ1人に見える処理を分解し、**エージェント別の行動**と**引き継ぎ（spawn/complete）**を、時系列で視認できるダッシュボードを作る。

## 2) Non-Goal（やらないこと）
- ダッシュボード上でのコード編集（閲覧のみ）
- コード差分（hunk/full diff）の表示（v1は変更ファイル一覧まで）
- クラウド同期 / 複数人コラボ / 認証基盤

## 3) User Stories（ユーザー視点のシナリオ）
- US1: プロジェクト一覧→セッション一覧→タイムラインの順で開き、誰が何をしたか追える。
- US2: エラーイベントをタップして、詳細（全文/スタック）を別ペインで確認できる。
- US3: セッション結果として「変更ファイル一覧」と「起因エージェント」を確認できる。

## 4) Interfaces / Data Contract（入出力・データの約束）

### 4.1 外部I/O（CLI/API/UI）
- UI:
  - スマホ優先（一覧→詳細）。
  - PCではレスポンシブで2〜3ペインへ拡張可能。
- API（Next.js）: 
  - `GET /api/projects`
  - `GET /api/sessions?projectId=<id>`
  - `GET /api/sessions/<sessionId>`

### 4.2 データ構造（JSON/ファイル）
- 入力ソース:
  - OpenClaw logs: `~/.openclaw/agents/main/sessions/*.jsonl`（または同等のsessionログ）
  - Git: 対象repoで `git log -1 --name-only`（最新コミットの変更ファイル一覧）

- Project（検知結果）:
```json
{
  "projectId": "string", 
  "name": "string",
  "rootPath": "string",
  "hasGit": true
}
```

- TimelineEvent（表示単位）:
```json
{
  "eventId": "string",
  "ts": "2026-02-04T21:00:00.000+09:00",
  "agent": "main|inspector|orchestrator|qa-engineer|scribe|planner|interviewer|...",
  "type": "chat|spawn|complete|error",
  "errorPreview": "string|null",
  "detailRef": "string|null"
}
```

- ErrorDetail（別ペイン表示）:
```json
{
  "eventId": "string",
  "message": "string",
  "stack": "string|null",
  "raw": "string" 
}
```

- CodeChangeSummary（v1）:
```json
{
  "commitSha": "string",
  "files": ["path/to/file.ts"],
  "originAgent": "string"
}
```

### 4.3 エラー方針（ユーザーに見せる）
- エラーの種類:
  - ログ読取/パース失敗
  - Git実行失敗（repo未検知/権限/未インストール）
- 表示:
  - タイムライン行では「短いエラー内容（preview）」まで
  - クリックで詳細ペインに全文/スタックを表示（通常は隠す）

## 5) Acceptance Criteria（合格条件 / DoD）
- [ ] **AC1（プロジェクト検知）**: `C://projects/` 配下を再帰スキャンし、`work/` を含めて `.git` を持つディレクトリをプロジェクトとして一覧表示できる。
- [ ] **AC2（セッション閲覧）**: プロジェクト→セッション→タイムラインを開けて、各行で **時刻+エージェント名** が表示される。
- [ ] **AC3（イベント種別）**: v1対象のイベント（chat/spawn/complete/error）が type として区別して表示できる。
- [ ] **AC4（エラー詳細）**: error行をクリックすると詳細ペインにエラー全文/スタックが表示される。
- [ ] **AC5（変更ファイル一覧）**: 対象repoの最新コミットから変更ファイル一覧を表示できる。
- [ ] **AC6（起因エージェント）**: 変更ファイル一覧に「起因エージェント（最後に触った）」が表示される。

## [MUST] 6) Acceptance → Test Mapping（対応表）
- AC1 → TC1: `project-scan finds nested repos` / `tests/projectScan.test.ts` / `npm test` / unit / local+CI
- AC2 → TC2: `timeline renders required fields` / `tests/timelineRender.test.tsx` / `npm test` / unit / local+CI
- AC3 → TC3: `event mapping for types` / `tests/eventMapping.test.ts` / `npm test` / unit / local+CI
- AC4 → TC4: `error detail drawer opens` / `tests/errorDetail.test.tsx` / `npm test` / unit / local+CI
- AC5 → TC5: `git latest commit files` / `tests/gitLatestCommit.test.ts` / `npm test` / integration / local+CI
- AC6 → TC6: `origin agent = last touched` / `tests/originAgent.test.ts` / `npm test` / unit / local+CI

## 7) Edge Cases（境界条件）
- `C://projects/` が巨大（深い階層） → スキャンに上限（深さ/件数）を設ける（値は実装時に決める）
- ログが壊れている/一部行が読めない → その行をスキップして継続
- Gitが入っていない/対象がgit repoでない → 「変更ファイル」セクションは空状態で表示
- 同時更新（ポーリング中にログが追記） → 追記分だけ増分反映 or 再読込（v1は再読込でもOK）

## 8) Assumptions（前提）
- OS/環境: Windows（WSLあり）。OpenClawのログがローカルに存在する。
- 依存: Node.js / npm / git
- UI: スマホ優先だがPCでも閲覧する（レスポンシブ）

## 10) Risks & Mitigations（リスクと対策）
- Risk: プロジェクトスキャンが重い
  - Mitigation: キャッシュ + 変更検知（将来）。v1は上限設定で逃げる。
- Risk: ログ形式の揺れ
  - Mitigation: パーサを防御的に（未知フィールドは無視、最低限の抽出）

## [MUST] 13) Dev 分割（Orchestrator用：Pod設計）
- **[MUST] Integrator（統合担当）**: Pod B（API/Domain）

### 13.1 Pod定義（担当範囲）
- **Pod A（UI）**: Next.js UI（一覧→タイムライン、詳細ドロワー、レスポンシブ）
  - 触る: `app/`, `components/`, `tailwind.config.*`, UI系test
- **Pod B（API/Domain）**: プロジェクトスキャン、ログ抽出、イベント正規化、git取得
  - 触る: `app/api/`, `lib/domain/`, `lib/adapters/`, domain系test
- **Pod C（Styling/UX polish）**: Tailwind UIの仕上げ、空状態/ローディング/エラー表示
  - 触る: `components/`, `app/`（UI限る）

### [MUST] 13.2 Pod間I/F契約（exports）
- Pod B exports:
  - `Project`, `TimelineEvent`, `ErrorDetail`, `CodeChangeSummary` type
  - `scanProjects(rootPath)`, `listSessions(...)`, `loadSession(...)`, `getLatestCommitFiles(repoPath)`
- Pod A exports:
  - `TimelineView`, `ProjectListView`, `SessionListView`, `ErrorDetailDrawer`

### [MUST] 13.3 Pod I/F 互換性ルール（軽量）
- shared types は `lib/domain/types.ts`（Integrator-owned）に集約
- 破壊的変更は Integrator 承認

## [MUST] 14) Runbook（QA用：一発で再現できるコマンド）
- セットアップ:
```bash
cd /mnt/c/projects/eye-of-cascade
npm install
```
- テスト（QAのみ実行）:
```bash
npm test
```
- 実行:
```bash
npm run dev
```

### [MUST] 14.1 決定性チェック（flaky防止）
- pinned versions: Node（`.nvmrc` or `package.json engines` を導入予定）
- env vars一覧: なし（v1）
- seed data: なし（v1）
- CIと同じコマンドで再現: `npm test`

---

## [MUST] Spec Change Protocol（CURRENT更新ルール）
- **Spec Owner（承認者）**: Interviewer
- QA実行中は CURRENT を凍結
- 変更が必要なら `docs/spec/000X-change-*.md` を作成してから CURRENT を更新

## [MUST] QA / Fix Loop 規約
- テスト実行は QA Engineer のみ
- Fix loop 最大 N=3（超えたら stop-the-line）
