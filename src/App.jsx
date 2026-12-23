import { useState, useMemo } from "react";
import {
  ScatterChart, Scatter, XAxis, YAxis, ZAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, BarChart, Bar, Cell, RadarChart, PolarGrid,
  PolarAngleAxis, PolarRadiusAxis, Radar, Legend
} from "recharts";

import RAW_DATA from './real_data.json';


// ── STYLE CONFIG ──────────────────────────────────────────────────────────────
const STYLE_COLORS = {
  "Goal Threat":       "#f97316",
  "Creative Playmaker":"#8b5cf6",
  "Defensive Anchor":  "#3b82f6",
  "Wide Carrier":      "#10b981",
};

const POS_COLORS = {
  GK:"#f43f5e", DEF:"#3b82f6", MID:"#8b5cf6", FWD:"#f97316"
};

const RATING_COLOR = (r) => {
  if (r >= 9) return "#22d3ee";
  if (r >= 8) return "#a3e635";
  if (r >= 7) return "#facc15";
  if (r >= 6) return "#fb923c";
  return "#94a3b8";
};

const styles = {
  app: {
    background: "#0a0a0f",
    minHeight: "100vh",
    color: "#e2e8f0",
    fontFamily: "'Inter', 'SF Pro Display', system-ui, sans-serif",
    padding: "0",
  },
  header: {
    background: "linear-gradient(135deg, #1a1a2e 0%, #0d0d1a 100%)",
    borderBottom: "1px solid #1e293b",
    padding: "20px 28px",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: "12px",
  },
  headerTitle: { margin: 0, fontSize: "22px", fontWeight: 700, letterSpacing: "-0.3px" },
  badge: (color) => ({
    background: color + "22",
    color: color,
    border: `1px solid ${color}44`,
    borderRadius: "6px",
    padding: "3px 10px",
    fontSize: "11px",
    fontWeight: 600,
    letterSpacing: "0.5px",
  }),
  nav: {
    display: "flex",
    gap: "4px",
    padding: "16px 28px 0",
    borderBottom: "1px solid #1e293b",
    background: "#0d0d1a",
  },
  navTab: (active) => ({
    padding: "10px 18px",
    borderRadius: "8px 8px 0 0",
    border: "1px solid " + (active ? "#334155" : "transparent"),
    borderBottom: active ? "1px solid #0d0d1a" : "1px solid transparent",
    background: active ? "#0d0d1a" : "transparent",
    color: active ? "#f1f5f9" : "#64748b",
    cursor: "pointer",
    fontSize: "13px",
    fontWeight: active ? 600 : 400,
    marginBottom: "-1px",
    transition: "all 0.15s",
  }),
  body: { padding: "24px 28px" },
  grid2: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: "20px", marginBottom: "20px" },
  grid3: { display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "20px", marginBottom: "20px" },
  card: {
    background: "#111827",
    border: "1px solid #1e293b",
    borderRadius: "12px",
    padding: "20px",
  },
  cardTitle: { fontSize: "13px", fontWeight: 600, color: "#94a3b8", marginBottom: "16px", textTransform: "uppercase", letterSpacing: "0.8px" },
  filterRow: { display: "flex", gap: "10px", marginBottom: "20px", flexWrap: "wrap" },
  select: {
    background: "#1e293b",
    border: "1px solid #334155",
    borderRadius: "8px",
    color: "#e2e8f0",
    padding: "8px 12px",
    fontSize: "13px",
    cursor: "pointer",
    outline: "none",
  },
  input: {
    background: "#1e293b",
    border: "1px solid #334155",
    borderRadius: "8px",
    color: "#e2e8f0",
    padding: "8px 12px",
    fontSize: "13px",
    outline: "none",
    width: "200px",
  },
  table: { width: "100%", borderCollapse: "collapse", fontSize: "13px" },
  th: { textAlign: "left", padding: "10px 12px", color: "#64748b", fontWeight: 600, fontSize: "11px", textTransform: "uppercase", letterSpacing: "0.5px", borderBottom: "1px solid #1e293b" },
  td: { padding: "10px 12px", borderBottom: "1px solid #0f172a" },
  ratingPill: (r) => ({
    display: "inline-block",
    padding: "2px 10px",
    borderRadius: "20px",
    fontWeight: 700,
    fontSize: "13px",
    background: RATING_COLOR(r) + "22",
    color: RATING_COLOR(r),
    border: `1px solid ${RATING_COLOR(r)}44`,
  }),
  statCard: {
    background: "#0d1117",
    border: "1px solid #1e293b",
    borderRadius: "10px",
    padding: "16px",
    textAlign: "center",
  },
  statVal: { fontSize: "28px", fontWeight: 800, color: "#f1f5f9" },
  statLabel: { fontSize: "11px", color: "#64748b", marginTop: "4px", letterSpacing: "0.5px" },
};

// ── TOOLTIP ──────────────────────────────────────────────────────────────────
const DarkTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background:"#1e293b", border:"1px solid #334155", borderRadius:"8px", padding:"10px 14px", fontSize:"12px" }}>
      {label && <div style={{ color:"#94a3b8", marginBottom:"4px" }}>{label}</div>}
      {payload.map((p, i) => (
        <div key={i} style={{ color: p.color || "#e2e8f0" }}>
          {p.name}: <strong>{typeof p.value === "number" ? p.value.toFixed(2) : p.value}</strong>
        </div>
      ))}
    </div>
  );
};

const ScatterTooltip = ({ active, payload }) => {
  if (!active || !payload?.length) return null;
  const d = payload[0]?.payload;
  if (!d) return null;
  return (
    <div style={{ background:"#1e293b", border:"1px solid #334155", borderRadius:"8px", padding:"10px 14px", fontSize:"12px", minWidth:"160px" }}>
      <div style={{ fontWeight:700, color:"#f1f5f9", marginBottom:"4px" }}>{d.player_name}</div>
      <div style={{ color:"#94a3b8" }}>{d.team} · {d.position}</div>
      <div style={{ marginTop:"6px" }}>
        <span style={styles.badge(STYLE_COLORS[d.style])}>{d.style}</span>
      </div>
      <div style={{ marginTop:"6px", color:"#cbd5e1" }}>Rating: <strong style={{ color: RATING_COLOR(d.rating) }}>{d.rating}</strong></div>
      <div style={{ color:"#94a3b8" }}>G: {d.goals}  A: {d.assists}</div>
    </div>
  );
};

// ── MAIN APP ─────────────────────────────────────────────────────────────────
export default function App() {
  const [tab, setTab] = useState("rankings");
  const [posFilter, setPosFilter] = useState("ALL");
  const [styleFilter, setStyleFilter] = useState("ALL");
  const [teamFilter, setTeamFilter] = useState("ALL");
  const [search, setSearch] = useState("");
  const [compareA, setCompareA] = useState("J. Bellingham");
  const [compareB, setCompareB] = useState("L. Messi");
  const [xAxis, setXAxis] = useState("xg_per90");
  const [yAxis, setYAxis] = useState("xa_per90");

  const teams = useMemo(() => ["ALL", ...Array.from(new Set(RAW_DATA.map(d => d.team))).sort()], []);
  const positions = ["ALL","GK","DEF","MID","FWD"];
  const styles2 = ["ALL","Goal Threat","Creative Playmaker","Defensive Anchor","Wide Carrier"];

  const filtered = useMemo(() => RAW_DATA.filter(d => {
    if (posFilter !== "ALL" && d.pos_group !== posFilter) return false;
    if (styleFilter !== "ALL" && d.style !== styleFilter) return false;
    if (teamFilter !== "ALL" && d.team !== teamFilter) return false;
    if (search && !d.player_name.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  }), [posFilter, styleFilter, teamFilter, search]);

  const sorted = useMemo(() => [...filtered].sort((a,b) => b.rating - a.rating), [filtered]);

  const allNames = useMemo(() => Array.from(new Set(RAW_DATA.map(d => d.player_name))).sort(), []);

  const playerA = RAW_DATA.find(d => d.player_name === compareA) || RAW_DATA[0];
  const playerB = RAW_DATA.find(d => d.player_name === compareB) || RAW_DATA[1];

  const radarKeys = ["xg_per90","xa_per90","pass_accuracy","tackles_per90","dribbles_won_per90","pressures_per90"];
  const radarLabels = { xg_per90:"xG/90", xa_per90:"xA/90", pass_accuracy:"Pass%", tackles_per90:"Tackles", dribbles_won_per90:"Dribbles", pressures_per90:"Pressures" };

  const radarMax = { xg_per90:1.2, xa_per90:1.6, pass_accuracy:100, tackles_per90:7, dribbles_won_per90:6, pressures_per90:20 };

  const radarData = radarKeys.map(k => ({
    stat: radarLabels[k],
    A: Math.round((playerA[k] / radarMax[k]) * 100),
    B: Math.round((playerB[k] / radarMax[k]) * 100),
  }));

  // Style distribution for bar
  const styleCounts = useMemo(() => {
    const c = {};
    RAW_DATA.forEach(d => { c[d.style] = (c[d.style] || 0) + 1; });
    return Object.entries(c).map(([name, value]) => ({ name, value }));
  }, []);

  // Top scorers
  const topScorers = useMemo(() =>
    [...RAW_DATA].sort((a,b) => (b.goals+b.assists) - (a.goals+a.assists)).slice(0,8)
  , []);

  // Scatter axis options
  const axisOptions = [
    { value:"xg_per90", label:"xG/90" },
    { value:"xa_per90", label:"xA/90" },
    { value:"shots_per90", label:"Shots/90" },
    { value:"pass_accuracy", label:"Pass%" },
    { value:"tackles_per90", label:"Tackles/90" },
    { value:"dribbles_won_per90", label:"Dribbles/90" },
    { value:"pressures_per90", label:"Pressures/90" },
    { value:"progressive_carries_per90", label:"Prog. Carries/90" },
    { value:"key_passes_per90", label:"Key Passes/90" },
    { value:"rating", label:"Rating" },
  ];

  const statSummary = [
    { label:"Players", val: RAW_DATA.length },
    { label:"Teams", val: new Set(RAW_DATA.map(d=>d.team)).size },
    { label:"Avg Rating", val: (RAW_DATA.reduce((a,d)=>a+d.rating,0)/RAW_DATA.length).toFixed(2) },
    { label:"Total Goals", val: RAW_DATA.reduce((a,d)=>a+d.goals,0) },
  ];

  return (
    <div style={styles.app}>
      {/* HEADER */}
      <div style={styles.header}>
        <div style={{ display:"flex", alignItems:"center", gap:"12px" }}>
          <div style={{ fontSize:"28px" }}>⚽</div>
          <div>
            <h1 style={styles.headerTitle}>World Cup Player Performance Engine</h1>
            <div style={{ fontSize:"12px", color:"#64748b", marginTop:"2px" }}>Composite Rating · KMeans Style Clustering · Scatter Analysis</div>
          </div>
        </div>
        <div style={{ display:"flex", gap:"8px", flexWrap:"wrap" }}>
          {statSummary.map(s => (
            <div key={s.label} style={styles.statCard}>
              <div style={styles.statVal}>{s.val}</div>
              <div style={styles.statLabel}>{s.label}</div>
            </div>
          ))}
        </div>
      </div>

      {/* NAV */}
      <div style={styles.nav}>
        {[["rankings","🏆 Rankings"],["scatter","🔬 Scatter Analysis"],["clusters","🎨 Style Clusters"],["compare","⚖️ Compare Players"]].map(([id,label]) => (
          <button key={id} style={styles.navTab(tab===id)} onClick={() => setTab(id)}>{label}</button>
        ))}
      </div>

      <div style={styles.body}>
        {/* ── RANKINGS TAB ── */}
        {tab === "rankings" && (
          <>
            <div style={styles.filterRow}>
              <input style={styles.input} placeholder="Search player…" value={search} onChange={e => setSearch(e.target.value)} />
              <select style={styles.select} value={posFilter} onChange={e => setPosFilter(e.target.value)}>
                {positions.map(p => <option key={p}>{p}</option>)}
              </select>
              <select style={styles.select} value={styleFilter} onChange={e => setStyleFilter(e.target.value)}>
                {styles2.map(s => <option key={s}>{s}</option>)}
              </select>
              <select style={styles.select} value={teamFilter} onChange={e => setTeamFilter(e.target.value)}>
                {teams.map(t => <option key={t}>{t}</option>)}
              </select>
              <span style={{ alignSelf:"center", color:"#64748b", fontSize:"12px" }}>{sorted.length} players</span>
            </div>

            <div style={styles.grid2}>
              <div style={styles.card}>
                <div style={styles.cardTitle}>Top 8 by G+A</div>
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={topScorers} layout="vertical" margin={{ left:10, right:20 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis type="number" tick={{ fill:"#64748b", fontSize:11 }} />
                    <YAxis dataKey="player_name" type="category" tick={{ fill:"#94a3b8", fontSize:11 }} width={110} />
                    <Tooltip content={<DarkTooltip />} />
                    <Bar dataKey="goals" stackId="a" fill="#f97316" name="Goals" radius={[0,0,0,0]} />
                    <Bar dataKey="assists" stackId="a" fill="#8b5cf6" name="Assists" radius={[0,4,4,0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div style={styles.card}>
                <div style={styles.cardTitle}>Style Distribution</div>
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={styleCounts}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis dataKey="name" tick={{ fill:"#64748b", fontSize:10 }} />
                    <YAxis tick={{ fill:"#64748b", fontSize:11 }} />
                    <Tooltip content={<DarkTooltip />} />
                    <Bar dataKey="value" name="Players" radius={[4,4,0,0]}>
                      {styleCounts.map((entry) => (
                        <Cell key={entry.name} fill={STYLE_COLORS[entry.name] || "#64748b"} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div style={styles.card}>
              <div style={styles.cardTitle}>Player Rankings — Composite Rating</div>
              <div style={{ overflowX:"auto" }}>
                <table style={styles.table}>
                  <thead>
                    <tr>
                      {["#","Player","Team","Pos","Style","Rating","Goals","Assists","xG/90","xA/90","Pass%","Tkl/90"].map(h => (
                        <th key={h} style={styles.th}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {sorted.slice(0,50).map((d, i) => (
                      <tr key={i} style={{ background: i % 2 === 0 ? "transparent" : "#0d1117" }}>
                        <td style={{ ...styles.td, color:"#475569", fontWeight:600 }}>{i+1}</td>
                        <td style={{ ...styles.td, fontWeight:600, color:"#f1f5f9" }}>{d.player_name}</td>
                        <td style={{ ...styles.td, color:"#94a3b8" }}>{d.team}</td>
                        <td style={styles.td}><span style={styles.badge(POS_COLORS[d.pos_group])}>{d.pos_group}</span></td>
                        <td style={styles.td}><span style={styles.badge(STYLE_COLORS[d.style])}>{d.style}</span></td>
                        <td style={styles.td}><span style={styles.ratingPill(d.rating)}>{d.rating}</span></td>
                        <td style={{ ...styles.td, color:"#f97316", fontWeight:600 }}>{d.goals}</td>
                        <td style={{ ...styles.td, color:"#8b5cf6", fontWeight:600 }}>{d.assists}</td>
                        <td style={{ ...styles.td, color:"#94a3b8" }}>{d.xg_per90.toFixed(3)}</td>
                        <td style={{ ...styles.td, color:"#94a3b8" }}>{d.xa_per90.toFixed(3)}</td>
                        <td style={{ ...styles.td, color:"#94a3b8" }}>{d.pass_accuracy}%</td>
                        <td style={{ ...styles.td, color:"#94a3b8" }}>{d.tackles_per90}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}

        {/* ── SCATTER TAB ── */}
        {tab === "scatter" && (
          <>
            <div style={styles.filterRow}>
              <div style={{ alignSelf:"center", color:"#94a3b8", fontSize:"13px", fontWeight:500 }}>X Axis:</div>
              <select style={styles.select} value={xAxis} onChange={e => setXAxis(e.target.value)}>
                {axisOptions.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
              <div style={{ alignSelf:"center", color:"#94a3b8", fontSize:"13px", fontWeight:500 }}>Y Axis:</div>
              <select style={styles.select} value={yAxis} onChange={e => setYAxis(e.target.value)}>
                {axisOptions.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
              <select style={styles.select} value={posFilter} onChange={e => setPosFilter(e.target.value)}>
                {positions.map(p => <option key={p}>{p}</option>)}
              </select>
            </div>

            <div style={{ ...styles.card, marginBottom:"20px" }}>
              <div style={styles.cardTitle}>
                {axisOptions.find(o=>o.value===xAxis)?.label} vs {axisOptions.find(o=>o.value===yAxis)?.label} — Colored by Style
              </div>
              <div style={{ display:"flex", gap:"12px", marginBottom:"12px", flexWrap:"wrap" }}>
                {Object.entries(STYLE_COLORS).map(([s,c]) => (
                  <span key={s} style={styles.badge(c)}>● {s}</span>
                ))}
              </div>
              <ResponsiveContainer width="100%" height={400}>
                <ScatterChart margin={{ top:10, right:20, bottom:20, left:10 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis dataKey={xAxis} type="number" name={xAxis} tick={{ fill:"#64748b", fontSize:11 }}
                    label={{ value: axisOptions.find(o=>o.value===xAxis)?.label, position:"insideBottom", offset:-10, fill:"#64748b", fontSize:12 }} />
                  <YAxis dataKey={yAxis} type="number" name={yAxis} tick={{ fill:"#64748b", fontSize:11 }}
                    label={{ value: axisOptions.find(o=>o.value===yAxis)?.label, angle:-90, position:"insideLeft", offset:10, fill:"#64748b", fontSize:12 }} />
                  <ZAxis range={[40, 200]} />
                  <Tooltip content={<ScatterTooltip />} />
                  {Object.entries(STYLE_COLORS).map(([s, c]) => (
                    <Scatter key={s} name={s}
                      data={filtered.filter(d => d.style === s).map(d => ({ ...d, [xAxis]: d[xAxis], [yAxis]: d[yAxis] }))}
                      fill={c} fillOpacity={0.85}
                    />
                  ))}
                </ScatterChart>
              </ResponsiveContainer>
            </div>
          </>
        )}

        {/* ── CLUSTERS TAB ── */}
        {tab === "clusters" && (
          <>
            <div style={{ ...styles.grid2, marginBottom:"20px" }}>
              {Object.entries(STYLE_COLORS).map(([style, color]) => {
                const players = RAW_DATA.filter(d => d.style === style);
                const avgRating = (players.reduce((a,d)=>a+d.rating,0)/players.length).toFixed(1);
                const topPlayer = [...players].sort((a,b)=>b.rating-a.rating)[0];
                const posBreak = {};
                players.forEach(d => { posBreak[d.pos_group] = (posBreak[d.pos_group]||0)+1; });
                return (
                  <div key={style} style={{ ...styles.card, borderColor: color + "44" }}>
                    <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:"12px" }}>
                      <div>
                        <div style={{ fontWeight:700, color, fontSize:"16px" }}>{style}</div>
                        <div style={{ color:"#64748b", fontSize:"12px", marginTop:"2px" }}>{players.length} players · avg {avgRating}</div>
                      </div>
                      <span style={styles.ratingPill(parseFloat(avgRating))}>{avgRating}</span>
                    </div>
                    <div style={{ fontSize:"12px", color:"#94a3b8", marginBottom:"8px" }}>
                      Top: <strong style={{ color:"#f1f5f9" }}>{topPlayer?.player_name}</strong> ({topPlayer?.team}) — <span style={{ color: RATING_COLOR(topPlayer?.rating) }}>{topPlayer?.rating}</span>
                    </div>
                    <div style={{ display:"flex", gap:"6px", flexWrap:"wrap" }}>
                      {Object.entries(posBreak).map(([pos, cnt]) => (
                        <span key={pos} style={styles.badge(POS_COLORS[pos])}>{pos}: {cnt}</span>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>

            <div style={styles.card}>
              <div style={styles.cardTitle}>Cluster Members — All Players by Style</div>
              <div style={{ overflowX:"auto" }}>
                <table style={styles.table}>
                  <thead>
                    <tr>
                      {["Player","Team","Pos","Style","Rating","xG/90","xA/90","Tkl/90","Pass%"].map(h => (
                        <th key={h} style={styles.th}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {[...RAW_DATA].sort((a,b)=>a.style.localeCompare(b.style)||b.rating-a.rating).map((d,i) => (
                      <tr key={i} style={{ background: i%2===0?"transparent":"#0d1117" }}>
                        <td style={{ ...styles.td, fontWeight:600 }}>{d.player_name}</td>
                        <td style={{ ...styles.td, color:"#94a3b8" }}>{d.team}</td>
                        <td style={styles.td}><span style={styles.badge(POS_COLORS[d.pos_group])}>{d.pos_group}</span></td>
                        <td style={styles.td}><span style={styles.badge(STYLE_COLORS[d.style])}>{d.style}</span></td>
                        <td style={styles.td}><span style={styles.ratingPill(d.rating)}>{d.rating}</span></td>
                        <td style={{ ...styles.td, color:"#94a3b8" }}>{d.xg_per90.toFixed(3)}</td>
                        <td style={{ ...styles.td, color:"#94a3b8" }}>{d.xa_per90.toFixed(3)}</td>
                        <td style={{ ...styles.td, color:"#94a3b8" }}>{d.tackles_per90}</td>
                        <td style={{ ...styles.td, color:"#94a3b8" }}>{d.pass_accuracy}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}

        {/* ── COMPARE TAB ── */}
        {tab === "compare" && (
          <>
            <div style={styles.filterRow}>
              <div style={{ alignSelf:"center", color:"#94a3b8", fontSize:"13px" }}>Player A:</div>
              <select style={styles.select} value={compareA} onChange={e => setCompareA(e.target.value)}>
                {allNames.map(n => <option key={n}>{n}</option>)}
              </select>
              <div style={{ alignSelf:"center", color:"#94a3b8", fontSize:"13px" }}>Player B:</div>
              <select style={styles.select} value={compareB} onChange={e => setCompareB(e.target.value)}>
                {allNames.map(n => <option key={n}>{n}</option>)}
              </select>
            </div>

            <div style={styles.grid2}>
              {[playerA, playerB].map((p, idx) => (
                <div key={idx} style={{ ...styles.card, borderColor: (idx===0?"#22d3ee":"#f97316")+"55" }}>
                  <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start" }}>
                    <div>
                      <div style={{ fontWeight:800, fontSize:"20px", color: idx===0?"#22d3ee":"#f97316" }}>{p.player_name}</div>
                      <div style={{ color:"#64748b", fontSize:"13px", marginTop:"2px" }}>{p.team} · {p.position}</div>
                    </div>
                    <div style={{ textAlign:"right" }}>
                      <span style={styles.ratingPill(p.rating)}>{p.rating}</span>
                      <div style={{ marginTop:"6px" }}><span style={styles.badge(STYLE_COLORS[p.style])}>{p.style}</span></div>
                    </div>
                  </div>
                  <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:"8px", marginTop:"16px" }}>
                    {[["Goals",p.goals],["Assists",p.assists],["xG/90",p.xg_per90.toFixed(3)],["xA/90",p.xa_per90.toFixed(3)],
                      ["Pass%",p.pass_accuracy+"%"],["Tackles/90",p.tackles_per90],["Dribbles/90",p.dribbles_won_per90],
                      ["Key Passes/90",p.key_passes_per90],["Pressures/90",p.pressures_per90],["Minutes",p.minutes]
                    ].map(([k,v]) => (
                      <div key={k} style={{ background:"#0d1117", borderRadius:"8px", padding:"10px", border:"1px solid #1e293b" }}>
                        <div style={{ color:"#64748b", fontSize:"11px", letterSpacing:"0.5px" }}>{k}</div>
                        <div style={{ fontWeight:700, fontSize:"16px", marginTop:"2px" }}>{v}</div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            <div style={styles.card}>
              <div style={styles.cardTitle}>Radar Comparison (Normalized to position pool)</div>
              <ResponsiveContainer width="100%" height={340}>
                <RadarChart data={radarData}>
                  <PolarGrid stroke="#1e293b" />
                  <PolarAngleAxis dataKey="stat" tick={{ fill:"#94a3b8", fontSize:12 }} />
                  <PolarRadiusAxis angle={30} domain={[0,100]} tick={{ fill:"#475569", fontSize:10 }} />
                  <Radar name={playerA.player_name} dataKey="A" stroke="#22d3ee" fill="#22d3ee" fillOpacity={0.18} />
                  <Radar name={playerB.player_name} dataKey="B" stroke="#f97316" fill="#f97316" fillOpacity={0.18} />
                  <Legend wrapperStyle={{ color:"#94a3b8", fontSize:"13px" }} />
                  <Tooltip content={<DarkTooltip />} />
                </RadarChart>
              </ResponsiveContainer>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
