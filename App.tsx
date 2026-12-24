import { useEffect, useMemo, useState } from "react";
import { Activity, BarChart3, CalendarDays, ChevronRight, Clock3, Database, RefreshCw, ShieldCheck, TrendingUp, Zap } from "lucide-react";

type Result = { id: number; session_date: string; session_name: string; result: string; source: string; created_at: string };
type Stats = { sampleSize: number; digitFrequency: { digit: string; count: number }[]; mostFrequent: { number: string; count: number }[]; leastFrequent: { number: string; count: number }[] };

const fallback: Result[] = [
  { id: 1, session_date: new Date().toISOString().slice(0,10), session_name: "Morning", result: "42", source: "DEMO", created_at: new Date().toISOString() },
  { id: 2, session_date: new Date().toISOString().slice(0,10), session_name: "Afternoon", result: "—", source: "Pending", created_at: new Date().toISOString() }
];

function App() {
  const [results, setResults] = useState<Result[]>(fallback);
  const [stats, setStats] = useState<Stats | null>(null);
  const [demo, setDemo] = useState(true);
  const [loading, setLoading] = useState(false);
  const [updated, setUpdated] = useState(new Date());

  async function load() {
    setLoading(true);
    try {
      const [r, s] = await Promise.all([fetch("/api/results"), fetch("/api/statistics")]);
      if (r.ok) { const data = await r.json(); setResults(data.results?.length ? data.results : []); setDemo(data.demoMode); }
      if (s.ok) setStats(await s.json());
      setUpdated(new Date());
    } catch { /* Local preview remains usable when API is not deployed. */ }
    finally { setLoading(false); }
  }
  useEffect(() => { void load(); const t = setInterval(() => void load(), 60000); return () => clearInterval(t); }, []);

  const valid = useMemo(() => results.filter(r => /^\\d{2}$/.test(r.result)), [results]);
  const prediction = useMemo(() => {
    if (!valid.length) return [];
    const freq = Array(10).fill(0);
    valid.forEach(r => [...r.result].forEach(d => freq[Number(d)]++));
    return Array.from({ length: 100 }, (_, n) => String(n).padStart(2, "0"))
      .map(number => ({ number, score: freq[Number(number[0])] + freq[Number(number[1])] }))
      .sort((a,b) => b.score - a.score).slice(0, 5);
  }, [valid]);

  return <div className="app-shell">
    <aside className="sidebar">
      <div className="brand"><div className="brand-mark"><Activity size={21}/></div><div><b>THAI2D</b><span>INTELLIGENCE</span></div></div>
      <div className="nav-label">WORKSPACE</div>
      <a className="nav active"><BarChart3 size={18}/> Overview</a>
      <a className="nav" href="#results"><Clock3 size={18}/> Results</a>
      <a className="nav" href="#statistics"><TrendingUp size={18}/> Statistics</a>
      <a className="nav" href="#analysis"><Zap size={18}/> Number analysis</a>
      <div className="sidebar-bottom"><div className="secure"><ShieldCheck size={17}/><span>Transparent analytics<br/><small>Not a guaranteed forecast</small></span></div><span className="version">VERSION 1.0.0</span></div>
    </aside>
    <main className="main">
      <header className="topbar"><div><div className="eyebrow">MARKET ANALYTICS / OVERVIEW</div><h1>Thailand 2D Dashboard</h1></div><button className="refresh" onClick={() => void load()}><RefreshCw size={16} className={loading ? "spin" : ""}/> Refresh</button></header>
      {demo && <div className="notice"><span className="notice-dot"/> DEMO MODE <span>— Sample display only. Live SET data is not connected.</span></div>}
      <section className="hero-grid" id="results">
        <div className="hero-card"><div className="card-top"><span className="muted">LATEST DISPLAYED RESULT</span><span className="live-pill"><i/> {demo ? "DEMO" : "DATABASE"}</span></div><div className="result-number">{valid[0]?.result ?? "--"}</div><div className="result-meta"><CalendarDays size={15}/> {valid[0]?.session_date ?? "Waiting for data"} <span>·</span>{valid[0]?.session_name ?? "No result yet"}</div><div className="hero-foot">Result display will follow the confirmed session convention.</div></div>
        <div className="metric-card"><div className="metric-icon"><Database/></div><span className="muted">HISTORICAL RECORDS</span><strong>{stats?.sampleSize ?? valid.length}</strong><small>Verified two-digit records</small></div>
        <div className="metric-card"><div className="metric-icon green"><Activity/></div><span className="muted">DATA CONNECTION</span><strong className="status-text">{demo ? "Demo" : "Database"}</strong><small>{demo ? "Approved source not configured" : "Database response available"}</small></div>
      </section>
      <section className="section" id="statistics"><div className="section-heading"><div><div className="eyebrow">FREQUENCY BREAKDOWN</div><h2>Digit statistics</h2></div><span className="section-note">Based on available saved results</span></div>
        <div className="panel"><div className="digit-grid">{(stats?.digitFrequency ?? Array.from({length:10},(_,i)=>({digit:String(i),count:0}))).map(d=><div className="digit-item" key={d.digit}><b>{d.digit}</b><div className="bar-track"><i style={{height:`${Math.max(4,Math.min(100,d.count*10))}%`}}/></div><span>{d.count}</span></div>)}</div></div>
      </section>
      <section className="two-col" id="analysis">
        <div className="panel"><div className="panel-heading"><div><div className="eyebrow">PAIR FREQUENCY</div><h2>Most frequent pairs</h2></div><ChevronRight size={18}/></div>
          <div className="pair-list">{(stats?.mostFrequent ?? []).slice(0,5).map((p,i)=><div className="pair-row" key={p.number}><span className="rank">{String(i+1).padStart(2,"0")}</span><b>{p.number}</b><span className="pair-count">{p.count} times</span></div>)}{!stats?.mostFrequent?.length && <p className="empty">Historical data will appear here after records are added.</p>}</div>
        </div>
        <div className="panel"><div className="panel-heading"><div><div className="eyebrow">EXPERIMENTAL MODEL</div><h2>Candidate numbers</h2></div><Zap size={18}/></div>
          <div className="candidate-list">{prediction.length ? prediction.map((p,i)=><div className="candidate" key={p.number}><span>{i+1}</span><b>{p.number}</b><small>Digit-frequency score: {p.score}</small></div>) : <p className="empty">Candidates require historical records.</p>}</div>
          <p className="disclaimer">These are frequency-based candidates, not reliable predictions. Past results do not establish future outcomes.</p>
        </div>
      </section>
      <section className="section"><div className="section-heading"><div><div className="eyebrow">RECENT ACTIVITY</div><h2>Latest records</h2></div><span className="section-note">Auto-refresh every 60 seconds</span></div>
        <div className="panel table-panel"><table><thead><tr><th>DATE</th><th>SESSION</th><th>RESULT</th><th>SOURCE</th></tr></thead><tbody>{results.slice(0,8).map(r=><tr key={r.id}><td>{r.session_date}</td><td>{r.session_name}</td><td><b className="table-result">{r.result}</b></td><td><span className="source-tag">{r.source}</span></td></tr>)}{!results.length && <tr><td colSpan={4} className="empty">No results have been imported yet.</td></tr>}</tbody></table></div>
      </section>
      <footer><span>THAI2D INTELLIGENCE © 2026</span><span>Last checked: {updated.toLocaleTimeString()}</span></footer>
    </main>
  </div>;
}
export default App;