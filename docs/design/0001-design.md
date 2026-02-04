# Eye of Cascade — 設計書 (v1)

> 目的：How（設計）を固定して、並列実装でもブレない骨格を作る。

---

## 0) 概要
- **Project / Feature 名**: Eye of Cascade
- **作成日**: 2026-02-04
- **関連ドキュメント**:
  - Requirements: `docs/requirements/0001-requirements.md`
  - Spec/Contract: `docs/spec/0001-contract-pack.md`

## 1) Architecture（全体構成）
- **構成**: Next.js (App Router) + Tailwind CSS
- **データ取得**: 
  - フロントエンド: SWR/React Query 等を使用したポーリング（Live反映）
  - バックエンド: Next.js API Routes / Server Actions
    - ローカルファイル（~/.openclaw/）の読み取り
    - `git` コマンド実行による変更履歴取得

## [MUST] 2) External Dependencies / Failure Modes（外部依存と劣化運転）
- **外部依存**:
  - `git` コマンド（実行環境にインストールされていること）
  - `~/.openclaw/agents/main/sessions/*.jsonl`（OpenClawのログファイル）
- **タイムアウト方針**: ログのスキャンが3秒以上かかる場合はキャッシュを検討
- **リトライ方針**: ファイルロック等で読み取り失敗時は指数バックオフで再試行
- **劣化運転**: Gitが使えない環境では「変更ファイル一覧」を表示せず、ログ閲覧機能のみを提供

## 3) Data Model（DB/ストレージ設計）
### 3.1 採用方式
- **ステートレス / ファイルベース**: 
  - DBは持たず、OS上のファイルを直接マスターデータとして扱う。
  - プロジェクト一覧のみ、メモリまたは `localStorage` にキャッシュ。

## 4) API / Interface（I/F）
- `GET /api/projects`: `C://projects/` 以下をディープスキャンして `.git` フォルダを持つディレクトリを返す。
- `GET /api/sessions`: `~/.openclaw/` からログファイル一覧を返す。
- `GET /api/sessions/[id]`: 特定セッションのイベント詳細と、該当ディレクトリの `git log` 結果をマッピングして返す。

## [IF] 5) UI Flow（画面遷移 / 操作フロー）
- **メイン画面（レスポンシブ）**:
  - **スマホ（優先）**: 2カラム/単一カラム寄り
    - 一覧（プロジェクト/セッション）→ 選択でタイムライン表示
    - 詳細（エラー全文/ログ/ファイル変更）は **ドロワー/モーダル** で表示
  - **PC（将来）**: 2カラム〜3ペインへ拡張
    - 左: 一覧（固定）
    - 中央: タイムライン
    - 右: 詳細ペイン（常時表示も可）

## [IF] 5.1 UX Acceptance（迷わせない最低限）
- **空状態**: ログやプロジェクトが1つも見つからない場合のヘルプメッセージを表示
- **文言トーン**: エンジニア向け。簡潔で正確。

## 6) Error Handling（エラー方針）
- ログファイルのパース失敗時、該当行をスキップして警告を表示（全体を落とさない）。

## [IF] 9) Rollout Plan（安全な出し方）
- まずは `npm run dev` によるローカル起動をゴールとする。

## [MUST] 11) ADR-lite（設計判断メモ）
- **ADR-001: DB不採用の判断**
  - **Decision**: 外部DB（SQLite含む）を導入せず、直接ログファイルを読み取る。
  - **Rationale**: データの整合性管理コストを下げ、Zero-Inputでの導入を最速にするため。将来的な検索高速化が必要になった段階でインデックス（SQLite）導入を検討する。

---

## [MUST] Definition of Ready（開始条件 / Entry Gate）
- [x] 外部依存と劣化運転（タイムアウト/リトライ）が書けている
- [x] データモデルが確定（または変更しないと宣言）
- [x] I/F が確定（型/戻り値/エラー方針まで）
- [ ] UIがある場合、主要な画面遷移が決まっている
- [x] 重要な設計判断（ADR-lite）が最低1つある

## [MUST] Stop-the-line（止める条件）
- データモデルが未確定
- I/Fが未確定
- 画面遷移が決まらない（UIがある場合）
- **QA / Fix Loop が N=3 を超えて失敗**（設計の見直しが必要）
