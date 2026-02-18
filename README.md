# 契約ダッシュボード - セットアップ手順

## 🚀 本番デプロイ（所要時間：15分）

### 1. Supabaseセットアップ（5分）

1. [Supabase](https://supabase.com)でアカウント作成 & 新プロジェクト作成
2. プロジェクト画面 → 左メニュー「SQL Editor」
3. `supabase-schema.sql`の内容を全コピペして「Run」
4. 左メニュー「Project Settings」→「API」から以下をコピー
   - `Project URL`https://icinksihdhjhlawgvbqd.supabase.co
   - `anon public key`eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImljaW5rc2loY2xqaGxhd2d2YmdkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzA1NTU2ODUsImV4cCI6MjA4NjEzMTY4NX0.V7PQaPxxb-04fRpL6j8K6oiBIT7zHXjlTZuMFqmCoqo

---

### 2. ローカル開発（5分）

```bash
# 依存関係インストール
npm install

# .env.localファイル作成して編集
cp .env.local.example .env.local

# .env.localに以下を記載
NEXT_PUBLIC_SUPABASE_URL=<あなたのURL>
NEXT_PUBLIC_SUPABASE_ANON_KEY=<あなたのkey>

# 開発サーバー起動
npm run dev
```

→ http://localhost:3000 でアクセス

---

### 3. Vercelデプロイ（5分）

1. [Vercel](https://vercel.com)でアカウント作成
2. 「Import Project」→ GitHubリポジトリと連携
3. Environment Variablesに以下を設定
   ```
   NEXT_PUBLIC_SUPABASE_URL=<https://icinksihdhjhlawgvbqd.supabase.co>
   NEXT_PUBLIC_SUPABASE_ANON_KEY=<eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImljaW5rc2loY2xqaGxhd2d2YmdkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzA1NTU2ODUsImV4cCI6MjA4NjEzMTY4NX0.V7PQaPxxb-04fRpL6j8K6oiBIT7zHXjlTZuMFqmCoqo>
   ```
4. 「Deploy」クリック

→ 完了！デプロイURLが発行される

---

## 📁 ファイル構成

```
contract-dashboard/
├── pages/
│   ├── index.js          # メインページ
│   └── api/
│       └── contractors.js # API（CRUD操作）
├── lib/
│   └── supabase.js       # Supabase接続設定
├── supabase-schema.sql   # DBテーブル定義
├── .env.local            # 環境変数（ローカル専用）
├── package.json
└── next.config.js
```

---

## 🔧 追加機能実装（オプション）

### アラートメール自動送信（30日前通知）

```bash
# SendGrid APIキーを取得
npm install @sendgrid/mail

# pages/api/send-alerts.js 作成
# Vercel Cron Jobsで毎日実行
```

### CSVエクスポート機能

```javascript
// pages/index.jsに追加
const exportCSV = () => {
  const csv = [
    ["名前", "スキル", "契約期限", "月額単価"],
    ...filtered.map(d => [d.name, d.skill, d.expiry_date, d.rate])
  ].map(r => r.join(",")).join("\n");
  
  const blob = new Blob([csv], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "contracts.csv";
  a.click();
};
```

---

## 🛡️ セキュリティ強化（本番運用前に必須）

### Supabase RLSポリシー修正

```sql
-- 認証済みユーザーのみアクセス可能に変更
DROP POLICY IF EXISTS "Enable read access for all users" ON contractors;

CREATE POLICY "Enable read for authenticated users only" ON contractors
  FOR SELECT USING (auth.uid() IS NOT NULL);
```

### 認証実装（Supabase Auth）

```bash
npm install @supabase/auth-helpers-nextjs

# pages/_app.jsでSessionProvider設定
# ログイン画面作成
```

---

## 📊 本番データ移行

### 既存Excelから一括インポート

```javascript
// scripts/import-from-excel.js
const xlsx = require('xlsx');
const { supabase } = require('../lib/supabase');

const workbook = xlsx.readFile('existing-contracts.xlsx');
const sheet = workbook.Sheets[workbook.SheetNames[0]];
const data = xlsx.utils.sheet_to_json(sheet);

data.forEach(async row => {
  await supabase.from('contractors').insert({
    name: row['名前'],
    skill: row['スキル'],
    rate: row['単価'],
    start_date: row['開始日'],
    expiry_date: row['契約期限'],
    auto_renew: row['自動更新'] === 'はい',
  });
});
```

---

## 🎯 パフォーマンス最適化

- Supabaseの`.select()`でフィルタ済みデータのみ取得
- Next.js ISR（Incremental Static Regeneration）で静的生成
- 画像最適化（Next/Image使用）

---

## トラブルシューティング

| エラー | 対処法 |
|--------|--------|
| `Missing Supabase env vars` | `.env.local`が正しく設定されているか確認 |
| `Row Level Security Error` | SupabaseでRLSポリシーを確認 |
| `CORS Error` | Supabase設定でドメインをホワイトリスト追加 |

---

**質問があればSlackで連絡してください！**
