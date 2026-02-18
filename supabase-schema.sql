-- 契約者テーブル
CREATE TABLE contractors (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  skill TEXT NOT NULL,
  rate INTEGER NOT NULL,
  start_date DATE NOT NULL,
  expiry_date DATE NOT NULL,
  auto_renew BOOLEAN DEFAULT false,
  status TEXT GENERATED ALWAYS AS (
    CASE
      WHEN expiry_date < CURRENT_DATE THEN 'expired'
      WHEN expiry_date - CURRENT_DATE <= 30 THEN 'urgent'
      WHEN expiry_date - CURRENT_DATE <= 60 THEN 'warning'
      ELSE 'active'
    END
  ) STORED,
  days_left INTEGER GENERATED ALWAYS AS (
    expiry_date - CURRENT_DATE
  ) STORED,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- インデックス作成（検索高速化）
CREATE INDEX idx_contractors_status ON contractors(status);
CREATE INDEX idx_contractors_expiry ON contractors(expiry_date);
CREATE INDEX idx_contractors_skill ON contractors(skill);

-- Row Level Security有効化
ALTER TABLE contractors ENABLE ROW LEVEL SECURITY;

-- 全ユーザーに読み取り権限（認証なしでもOK / 本番では要調整）
CREATE POLICY "Enable read access for all users" ON contractors
  FOR SELECT USING (true);

-- 全ユーザーに書き込み権限（本番では認証必須に変更推奨）
CREATE POLICY "Enable insert for all users" ON contractors
  FOR INSERT WITH CHECK (true);

CREATE POLICY "Enable update for all users" ON contractors
  FOR UPDATE USING (true);

CREATE POLICY "Enable delete for all users" ON contractors
  FOR DELETE USING (true);

-- サンプルデータ投入
INSERT INTO contractors (name, skill, rate, start_date, expiry_date, auto_renew)
VALUES
  ('田中 太郎', 'フロントエンド', 50000, '2023-04-01', '2025-03-31', true),
  ('鈴木 花子', 'バックエンド', 48000, '2023-06-01', '2025-02-28', false),
  ('佐藤 健', 'デザイナー', 45000, '2023-08-01', '2025-04-15', true),
  ('高橋 美咲', 'PM', 60000, '2024-01-01', '2025-12-31', true),
  ('伊藤 誠', 'データ分析', 52000, '2023-05-01', '2025-02-20', false),
  ('渡辺 彩', 'インフラ', 55000, '2023-07-01', '2025-03-10', true),
  ('山本 拓也', 'QA', 42000, '2023-09-01', '2025-02-05', false),
  ('中村 裕子', 'マーケ', 47000, '2024-02-01', '2026-01-31', true),
  ('小林 翔', 'フロントエンド', 49000, '2023-11-01', '2025-02-15', true),
  ('加藤 麻衣', 'バックエンド', 51000, '2023-10-01', '2025-03-25', false);
