import { useState, useMemo, useEffect } from "react";

const STATUS_CONFIG = {
  active:   { label: "有効", color: "#00e5a0", bg: "rgba(0,229,160,0.12)" },
  warning:  { label: "要確認", color: "#f5c842", bg: "rgba(245,200,66,0.12)" },
  urgent:   { label: "緊急", color: "#ff6b35", bg: "rgba(255,107,53,0.12)" },
  expired:  { label: "期限切れ", color: "#ff3a5c", bg: "rgba(255,58,92,0.12)" },
};

const SKILL_COLORS = {
  "フロントエンド": "#61dafb", "バックエンド": "#a78bfa", "デザイナー": "#f472b6",
  "PM": "#34d399", "データ分析": "#fbbf24", "インフラ": "#60a5fa", "QA": "#f87171", "マーケ": "#fb923c",
};

function StatusBadge({ status }) {
  const cfg = STATUS_CONFIG[status];
  return (
    <span style={{
      display: "inline-flex", alignItems: "center", gap: 5,
      padding: "3px 10px", borderRadius: 20,
      background: cfg.bg, color: cfg.color,
      fontSize: 11, fontWeight: 700, letterSpacing: "0.04em",
      border: `1px solid ${cfg.color}33`,
    }}>
      <span style={{ width: 6, height: 6, borderRadius: "50%", background: cfg.color, display: "inline-block",
        boxShadow: status === "urgent" || status === "expired" ? `0 0 6px ${cfg.color}` : "none",
        animation: status === "urgent" ? "pulse 1.5s infinite" : "none",
      }}/>
      {cfg.label}
    </span>
  );
}

function StatCard({ label, value, sub, accent }) {
  return (
    <div style={{
      background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)",
      borderRadius: 16, padding: "20px 24px",
      borderLeft: `3px solid ${accent}`,
      flex: 1,
    }}>
      <div style={{ fontSize: 28, fontWeight: 800, color: accent, fontFamily: "'Space Mono', monospace" }}>{value}</div>
      <div style={{ fontSize: 12, color: "#aaa", marginTop: 4, fontWeight: 500 }}>{label}</div>
      {sub && <div style={{ fontSize: 11, color: "#666", marginTop: 2 }}>{sub}</div>}
    </div>
  );
}

function ExpiryBar({ daysLeft }) {
  const max = 180;
  const pct = Math.max(0, Math.min(100, (daysLeft / max) * 100));
  const color = daysLeft < 0 ? "#ff3a5c" : daysLeft <= 30 ? "#ff6b35" : daysLeft <= 60 ? "#f5c842" : "#00e5a0";
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
      <div style={{ flex: 1, height: 4, background: "rgba(255,255,255,0.08)", borderRadius: 2, overflow: "hidden" }}>
        <div style={{ width: `${pct}%`, height: "100%", background: color, borderRadius: 2, transition: "width 0.6s ease" }} />
      </div>
      <span style={{ fontSize: 11, color, fontFamily: "monospace", minWidth: 32, textAlign: "right" }}>
        {daysLeft < 0 ? `${Math.abs(daysLeft)}d超過` : `${daysLeft}d`}
      </span>
    </div>
  );
}

export default function ContractDashboard() {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");
  const [filterSkill, setFilterSkill] = useState("all");
  const [sort, setSort] = useState("daysLeft");
  const [selectedRows, setSelectedRows] = useState(new Set());

  // データ取得
  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/contractors');
      if (!res.ok) throw new Error('Failed to fetch');
      const json = await res.json();
      setData(json);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const stats = useMemo(() => ({
    total: data.length,
    active: data.filter(d => d.status === "active").length,
    urgent: data.filter(d => d.status === "urgent").length,
    expired: data.filter(d => d.status === "expired").length,
    totalMonthlyCost: data.reduce((s, d) => s + d.rate, 0),
  }), [data]);

  const filtered = useMemo(() => {
    return data
      .filter(d => {
        if (filterStatus !== "all" && d.status !== filterStatus) return false;
        if (filterSkill !== "all" && d.skill !== filterSkill) return false;
        if (search && !d.name.includes(search) && !d.skill.includes(search)) return false;
        return true;
      })
      .sort((a, b) => {
        if (sort === "daysLeft") return a.days_left - b.days_left;
        if (sort === "rate") return b.rate - a.rate;
        return a.name.localeCompare(b.name);
      });
  }, [data, search, filterStatus, filterSkill, sort]);

  const toggleRow = (id) => {
    setSelectedRows(prev => {
      const n = new Set(prev);
      n.has(id) ? n.delete(id) : n.add(id);
      return n;
    });
  };

  const toggleAutoRenew = async (id, currentValue) => {
    try {
      const res = await fetch('/api/contractors', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, auto_renew: !currentValue }),
      });
      if (!res.ok) throw new Error('Update failed');
      await fetchData(); // 再取得
    } catch (err) {
      alert('更新に失敗しました: ' + err.message);
    }
  };

  const skills = [...new Set(data.map(d => d.skill))];

  if (loading) return (
    <div style={{ minHeight: "100vh", background: "#0a0e1a", display: "flex", alignItems: "center", justifyContent: "center", color: "#00e5a0", fontSize: 18 }}>
      読み込み中...
    </div>
  );

  if (error) return (
    <div style={{ minHeight: "100vh", background: "#0a0e1a", display: "flex", alignItems: "center", justifyContent: "center", color: "#ff3a5c", fontSize: 18 }}>
      エラー: {error}
    </div>
  );

  return (
    <div style={{
      minHeight: "100vh", background: "#0a0e1a",
      fontFamily: "'DM Sans', 'Noto Sans JP', sans-serif",
      color: "#e8eaf0", padding: 0,
    }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;700&family=Space+Mono:wght@400;700&family=Noto+Sans+JP:wght@400;500;700&display=swap');
        @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.4} }
        @keyframes fadeIn { from{opacity:0;transform:translateY(8px)} to{opacity:1;transform:translateY(0)} }
        * { box-sizing: border-box; }
        ::-webkit-scrollbar { width: 6px; }
        ::-webkit-scrollbar-track { background: rgba(255,255,255,0.03); }
        ::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.12); border-radius: 3px; }
        .row-hover:hover { background: rgba(255,255,255,0.04) !important; cursor: pointer; }
        .btn-filter { background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.1); color: #aaa; padding: 6px 14px; border-radius: 8px; cursor: pointer; font-size: 12px; font-weight: 600; transition: all 0.2s; }
        .btn-filter:hover, .btn-filter.active { background: rgba(0,229,160,0.12); border-color: #00e5a0; color: #00e5a0; }
        .btn-filter.urgent-active { background: rgba(255,107,53,0.12); border-color: #ff6b35; color: #ff6b35; }
        .btn-filter.warning-active { background: rgba(245,200,66,0.12); border-color: #f5c842; color: #f5c842; }
        .btn-filter.expired-active { background: rgba(255,58,92,0.12); border-color: #ff3a5c; color: #ff3a5c; }
        input { outline: none; }
        select { outline: none; }
        th { user-select: none; }
      `}</style>

      {/* Header */}
      <div style={{
        padding: "32px 40px 0",
        background: "linear-gradient(180deg, rgba(0,229,160,0.06) 0%, transparent 100%)",
        borderBottom: "1px solid rgba(255,255,255,0.06)",
        animation: "fadeIn 0.5s ease",
      }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 24 }}>
          <div>
            <div style={{ fontSize: 11, color: "#00e5a0", letterSpacing: "0.15em", fontWeight: 700, marginBottom: 6, textTransform: "uppercase" }}>
              Contract Management System
            </div>
            <h1 style={{ margin: 0, fontSize: 28, fontWeight: 800, color: "#fff", lineHeight: 1.2 }}>
              業務委託 契約ダッシュボード
            </h1>
            <div style={{ fontSize: 13, color: "#666", marginTop: 6 }}>
              {new Date().toLocaleDateString("ja-JP", { year:"numeric", month:"long", day:"numeric", weekday:"long" })} 時点
            </div>
          </div>
          <div style={{
            background: "rgba(0,229,160,0.1)", border: "1px solid rgba(0,229,160,0.3)",
            borderRadius: 12, padding: "10px 18px", textAlign: "right",
          }}>
            <div style={{ fontSize: 11, color: "#00e5a0", fontWeight: 700 }}>月間総コスト</div>
            <div style={{ fontSize: 22, fontWeight: 800, color: "#fff", fontFamily: "'Space Mono', monospace" }}>
              ¥{stats.totalMonthlyCost.toLocaleString()}
            </div>
          </div>
        </div>

        {/* Stats */}
        <div style={{ display: "flex", gap: 12, paddingBottom: 24 }}>
          <StatCard label="全契約者" value={stats.total} sub="人" accent="#61dafb" />
          <StatCard label="有効" value={stats.active} sub="順調" accent="#00e5a0" />
          <StatCard label="緊急（30日以内）" value={stats.urgent} sub="要対応" accent="#ff6b35" />
          <StatCard label="期限切れ" value={stats.expired} sub="即対応" accent="#ff3a5c" />
        </div>
      </div>

      <div style={{ padding: "24px 40px", animation: "fadeIn 0.7s ease" }}>
        {/* Filters */}
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 20, alignItems: "center" }}>
          <div style={{ position: "relative", flex: "0 0 220px" }}>
            <span style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", fontSize: 14, color: "#555" }}>🔍</span>
            <input
              value={search} onChange={e => setSearch(e.target.value)}
              placeholder="名前・スキルで検索..."
              style={{
                width: "100%", padding: "8px 12px 8px 34px",
                background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)",
                borderRadius: 10, color: "#e8eaf0", fontSize: 13,
              }}
            />
          </div>

          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            {["all","active","warning","urgent","expired"].map(s => (
              <button key={s} onClick={() => setFilterStatus(s)}
                className={`btn-filter ${filterStatus === s ? (s === "all" ? "active" : `${s}-active`) : ""}`}>
                {s === "all" ? "すべて" : STATUS_CONFIG[s]?.label} {s !== "all" && `(${data.filter(d=>d.status===s).length})`}
              </button>
            ))}
          </div>

          <select value={filterSkill} onChange={e => setFilterSkill(e.target.value)}
            style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)", color: "#aaa", padding: "7px 12px", borderRadius: 8, fontSize: 12, cursor: "pointer" }}>
            <option value="all">全スキル</option>
            {skills.map(s => <option key={s} value={s}>{s}</option>)}
          </select>

          <select value={sort} onChange={e => setSort(e.target.value)}
            style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)", color: "#aaa", padding: "7px 12px", borderRadius: 8, fontSize: 12, cursor: "pointer" }}>
            <option value="daysLeft">期限順</option>
            <option value="rate">単価順</option>
            <option value="name">名前順</option>
          </select>

          <div style={{ marginLeft: "auto", fontSize: 12, color: "#555" }}>
            {filtered.length}件 表示中
            {selectedRows.size > 0 && <span style={{ color: "#00e5a0", marginLeft: 8 }}>({selectedRows.size}件選択中)</span>}
          </div>
        </div>

        {/* Table */}
        <div style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.07)", borderRadius: 16, overflow: "hidden" }}>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr style={{ background: "rgba(255,255,255,0.05)", borderBottom: "1px solid rgba(255,255,255,0.08)" }}>
                {["", "名前", "スキル", "ステータス", "残日数", "契約期限", "月額単価", "自動更新"].map((h, i) => (
                  <th key={i} style={{ padding: "12px 16px", textAlign: "left", fontSize: 11, fontWeight: 700, color: "#555", letterSpacing: "0.08em", textTransform: "uppercase" }}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map((d, idx) => (
                <tr key={d.id} onClick={() => toggleRow(d.id)}
                  className="row-hover"
                  style={{
                    borderBottom: "1px solid rgba(255,255,255,0.04)",
                    background: selectedRows.has(d.id) ? "rgba(0,229,160,0.06)" : "transparent",
                    transition: "background 0.15s",
                    animation: `fadeIn ${0.3 + idx * 0.02}s ease`,
                  }}>
                  <td style={{ padding: "12px 16px", width: 30 }}>
                    <div style={{
                      width: 16, height: 16, borderRadius: 4, border: `2px solid ${selectedRows.has(d.id) ? "#00e5a0" : "rgba(255,255,255,0.2)"}`,
                      background: selectedRows.has(d.id) ? "#00e5a0" : "transparent",
                      display: "flex", alignItems: "center", justifyContent: "center",
                      fontSize: 10, color: "#000",
                    }}>
                      {selectedRows.has(d.id) && "✓"}
                    </div>
                  </td>
                  <td style={{ padding: "12px 16px" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <div style={{
                        width: 32, height: 32, borderRadius: 8,
                        background: `linear-gradient(135deg, ${SKILL_COLORS[d.skill]}33, ${SKILL_COLORS[d.skill]}66)`,
                        border: `1px solid ${SKILL_COLORS[d.skill]}44`,
                        display: "flex", alignItems: "center", justifyContent: "center",
                        fontSize: 12, fontWeight: 700, color: SKILL_COLORS[d.skill],
                      }}>
                        {d.name.charAt(0)}
                      </div>
                      <div>
                        <div style={{ fontSize: 13, fontWeight: 600, color: "#e8eaf0" }}>{d.name}</div>
                        <div style={{ fontSize: 11, color: "#555" }}>ID:{d.id.substring(0,8)}</div>
                      </div>
                    </div>
                  </td>
                  <td style={{ padding: "12px 16px" }}>
                    <span style={{
                      fontSize: 11, fontWeight: 600, color: SKILL_COLORS[d.skill],
                      background: `${SKILL_COLORS[d.skill]}15`, padding: "3px 10px", borderRadius: 20,
                    }}>{d.skill}</span>
                  </td>
                  <td style={{ padding: "12px 16px" }}>
                    <StatusBadge status={d.status} />
                  </td>
                  <td style={{ padding: "12px 16px", minWidth: 140 }}>
                    <ExpiryBar daysLeft={d.days_left} />
                  </td>
                  <td style={{ padding: "12px 16px", fontSize: 12, color: "#aaa", fontFamily: "monospace" }}>
                    {d.expiry_date}
                  </td>
                  <td style={{ padding: "12px 16px" }}>
                    <span style={{ fontSize: 13, fontWeight: 700, color: "#e8eaf0", fontFamily: "'Space Mono', monospace" }}>
                      ¥{d.rate.toLocaleString()}
                    </span>
                  </td>
                  <td style={{ padding: "12px 16px" }}>
                    <div 
                      onClick={(e) => { e.stopPropagation(); toggleAutoRenew(d.id, d.auto_renew); }}
                      style={{
                        width: 32, height: 18, borderRadius: 9,
                        background: d.auto_renew ? "rgba(0,229,160,0.3)" : "rgba(255,255,255,0.08)",
                        border: `1px solid ${d.auto_renew ? "#00e5a0" : "rgba(255,255,255,0.1)"}`,
                        position: "relative", transition: "all 0.3s", cursor: "pointer",
                      }}>
                      <div style={{
                        position: "absolute", top: 2, left: d.auto_renew ? 16 : 2,
                        width: 12, height: 12, borderRadius: "50%",
                        background: d.auto_renew ? "#00e5a0" : "rgba(255,255,255,0.3)",
                        transition: "all 0.3s",
                      }} />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {filtered.length === 0 && (
            <div style={{ textAlign: "center", padding: "48px", color: "#444" }}>
              <div style={{ fontSize: 32, marginBottom: 8 }}>🔍</div>
              <div>該当する契約者が見つかりません</div>
            </div>
          )}
        </div>

        {/* Footer note */}
        <div style={{ marginTop: 16, fontSize: 11, color: "#444", textAlign: "right" }}>
          * Supabaseと連携中（リアルタイムデータ）
        </div>
      </div>
    </div>
  );
}
