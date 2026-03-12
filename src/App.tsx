import { useState, useRef } from "react";

const SUPA_URL = "https://wdtbiboyhietcgnprnqv.supabase.co";
const SUPA_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6IndkdGJpYm95aGlldGNnbnBybnF2Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzMzMjc0NjUsImV4cCI6MjA4ODkwMzQ2NX0.5HrDQlLVUAVdT4w2QimryW2OjoOyIj7JY8bWuGhk4ls";

const supa = {
  auth: {
    signUp: (email: string, password: string) => fetch(`${SUPA_URL}/auth/v1/signup`, { method: "POST", headers: { "Content-Type": "application/json", apikey: SUPA_KEY }, body: JSON.stringify({ email, password }) }).then(r => r.json()),
    signIn: (email: string, password: string) => fetch(`${SUPA_URL}/auth/v1/token?grant_type=password`, { method: "POST", headers: { "Content-Type": "application/json", apikey: SUPA_KEY }, body: JSON.stringify({ email, password }) }).then(r => r.json()),
    signOut: (token: string) => fetch(`${SUPA_URL}/auth/v1/logout`, { method: "POST", headers: { apikey: SUPA_KEY, Authorization: `Bearer ${token}` } }),
  },
  from: (table: string) => ({
    select: (token: string, query = "*") => fetch(`${SUPA_URL}/rest/v1/${table}?select=${query}&order=created_at.asc`, { headers: { apikey: SUPA_KEY, Authorization: `Bearer ${token}`, "Content-Type": "application/json" } }).then(r => r.json()),
    insert: (token: string, data: any) => fetch(`${SUPA_URL}/rest/v1/${table}`, { method: "POST", headers: { apikey: SUPA_KEY, Authorization: `Bearer ${token}`, "Content-Type": "application/json", Prefer: "return=representation" }, body: JSON.stringify(data) }).then(r => r.json()),
    update: (token: string, id: string, data: any) => fetch(`${SUPA_URL}/rest/v1/${table}?id=eq.${id}`, { method: "PATCH", headers: { apikey: SUPA_KEY, Authorization: `Bearer ${token}`, "Content-Type": "application/json", Prefer: "return=representation" }, body: JSON.stringify(data) }).then(r => r.json()),
    delete: (token: string, id: string) => fetch(`${SUPA_URL}/rest/v1/${table}?id=eq.${id}`, { method: "DELETE", headers: { apikey: SUPA_KEY, Authorization: `Bearer ${token}` } }),
    upsert: (token: string, data: any) => fetch(`${SUPA_URL}/rest/v1/${table}`, { method: "POST", headers: { apikey: SUPA_KEY, Authorization: `Bearer ${token}`, "Content-Type": "application/json", Prefer: "return=representation,resolution=merge-duplicates" }, body: JSON.stringify(data) }).then(r => r.json()),
  }),
};

const COLORS: Record<string, string> = { "Founder Experience": "#a855f7", "Traction Experience": "#f59e0b", "Market Experience": "#6366f1", "Investor Fit": "#10b981", "Deck & Narrative": "#3b82f6" };
const DOMAIN_LABELS: Record<string, string> = { "Founder Experience": "Founder", "Traction Experience": "Traction", "Market Experience": "Market", "Investor Fit": "Inv. Fit", "Deck & Narrative": "Narrative" };
const DOMAIN_MAX: Record<string, number> = { "Founder Experience": 220, "Traction Experience": 140, "Market Experience": 70, "Investor Fit": 120, "Deck & Narrative": 60 };
const DOMAIN_WEIGHT: Record<string, number> = { "Founder Experience": 0.35, "Traction Experience": 0.25, "Market Experience": 0.20, "Investor Fit": 0.12, "Deck & Narrative": 0.08 };
const QUESTIONS = [
  { id: "q1", domain: "Founder Experience", q: "How much relevant domain experience do you have?", options: ["No relevant experience", "1-3 years", "3-7 years", "7+ years"], weights: [10, 35, 60, 80] },
  { id: "q2", domain: "Founder Experience", q: "Previous startup or fundraising experience?", options: ["None", "Previously raised a round", "Repeat founder with exit"], weights: [10, 55, 70] },
  { id: "q3", domain: "Founder Experience", q: "What is your unfair advantage?", options: ["No clear advantage", "Market knowledge or personal experience", "Network or proprietary data access", "Deep technical moat or IP"], weights: [5, 25, 45, 70] },
  { id: "q4", domain: "Founder Experience", q: "Are you working on this full-time?", options: ["Part-time, still employed", "Transitioning in the next few weeks", "Full-time less than 6 months", "Full-time 6+ months"], weights: [5, 30, 55, 70] },
  { id: "q5", domain: "Traction Experience", q: "What is your current monthly recurring revenue?", options: ["$0 pre-revenue", "Less than $1K MRR", "$1K to $10K MRR", "$10K to $50K MRR", "$50K+ MRR"], weights: [8, 20, 45, 65, 80] },
  { id: "q6", domain: "Traction Experience", q: "What is your current customer or user evidence?", options: ["No customers yet", "Waitlist or LOIs only", "1-10 paying customers", "10-50 customers with data", "50+ or enterprise pipeline"], weights: [5, 20, 40, 55, 60] },
  { id: "q7", domain: "Market Experience", q: "What is your total addressable market?", options: ["Less than $50M", "$50M to $500M", "$500M to $5B", "$5B to $50B", "$50B+"], weights: [5, 20, 45, 60, 70] },
  { id: "q8", domain: "Investor Fit", q: "How targeted is your investor outreach list?", options: ["No list built", "Generic list with no thesis matching", "Thesis-matched list of 20-50 investors", "Targeted list with warm intro paths mapped"], weights: [5, 15, 35, 50] },
  { id: "q9", domain: "Investor Fit", q: "What is your warm intro access like?", options: ["Cold outreach only", "1-2 warm intros", "5-10 warm intros", "10+ warm intro paths"], weights: [5, 15, 30, 40] },
  { id: "q10", domain: "Investor Fit", q: "How defined is your round structure?", options: ["Nothing defined", "Rough idea of amount needed", "Defined amount and use of funds", "Full structure with valuation and runway plan"], weights: [5, 12, 22, 30] },
  { id: "q11", domain: "Deck & Narrative", q: "What is the status of your pitch deck?", options: ["No deck", "Partial deck missing key slides", "Complete but unreviewed", "Complete and reviewed by advisors"], weights: [2, 10, 20, 30] },
  { id: "q12", domain: "Deck & Narrative", q: "How clearly can you explain what you do?", options: ["Cannot explain simply", "Requires 5+ minutes to explain", "Clear 60-second pitch", "One sentence that makes investors lean in"], weights: [2, 10, 20, 30] },
];
const SECTORS = ["AgTech","AI / ML","Auto Tech","Biotech","CleanTech","Consumer","Deep Tech","E-commerce","EdTech","Enterprise","FinTech","Gaming","Hardware","Healthcare","HealthTech","HRTech","Logistics","MarTech","Media / Content","MedTech","PropTech","Real Estate","Retail","Robotics","SaaS","Software","Space","Supply Chain Tech","Web3 / Crypto","Other"];
const BANDS = [{ min: 900, label: "Exceptional", color: "#10b981" }, { min: 800, label: "Strong", color: "#6366f1" }, { min: 650, label: "Investor Ready", color: "#a855f7" }, { min: 500, label: "Getting There", color: "#f59e0b" }, { min: 300, label: "Early Stage", color: "#f97316" }, { min: 0, label: "Not Ready", color: "#ef4444" }];
const STAGES = ["Outreach", "First Meeting", "Due Diligence", "Term Sheet", "Invested"];
const STAGE_COLORS: Record<string, string> = { "Outreach": "#64748b", "First Meeting": "#6366f1", "Due Diligence": "#f59e0b", "Term Sheet": "#a855f7", "Invested": "#10b981" };
const PROB_LEVELS = [{ label: "Low", color: "#ef4444" }, { label: "Medium", color: "#f59e0b" }, { label: "High", color: "#10b981" }];

const getBand = (s: number) => BANDS.find(b => s >= b.min) || BANDS[BANDS.length - 1];
const calcOverall = (domains: Record<string, number>) => Math.round(Object.entries(domains).reduce((s, [d, v]) => s + v * (DOMAIN_WEIGHT[d] || 0), 0) * 10);
const calcScores = (answers: Record<string, any>) => {
  const raw: Record<string, number> = {};
  Object.values(answers).forEach((a: any) => { raw[a.domain] = (raw[a.domain] || 0) + a.weight; });
  const scores: Record<string, number> = {};
  Object.entries(raw).forEach(([d, pts]) => { scores[d] = Math.min(100, Math.round((pts / (DOMAIN_MAX[d] || 100)) * 100)); });
  return scores;
};
const fmtDate = () => new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
const fmtMoney = (val: string) => { if (!val) return val; const num = parseFloat(val.replace(/[^0-9.]/g, "")); return isNaN(num) ? val : "$" + num.toLocaleString(); };
const daysSince = (dateStr: string) => Math.floor((Date.now() - new Date(dateStr).getTime()) / 86400000);
const fmtSize = (bytes: number) => bytes < 1024 * 1024 ? `${(bytes / 1024).toFixed(1)} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;

const C: Record<string, React.CSSProperties> = {
  card: { background: "#111827", border: "1px solid #1e2535", borderRadius: 12, padding: 20 },
  grad: { background: "linear-gradient(135deg,#6366f1,#a855f7)", border: "none", color: "white", padding: "10px 20px", borderRadius: 8, fontSize: 14, cursor: "pointer", fontWeight: 600 },
  ghost: { background: "rgba(99,102,241,0.1)", border: "1px solid rgba(99,102,241,0.2)", color: "#a5b4fc", padding: "8px 14px", borderRadius: 8, fontSize: 13, cursor: "pointer" },
  inp: { width: "100%", background: "#1a2236", border: "1px solid #2d3748", borderRadius: 8, padding: "11px 14px", color: "white", fontSize: 14, outline: "none", boxSizing: "border-box" },
  danger: { background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.2)", color: "#f87171", padding: "8px 14px", borderRadius: 8, fontSize: 13, cursor: "pointer" },
};

function Modal({ title, onClose, children, width = 500 }: any) {
  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000, padding: 20 }}>
      <div style={{ background: "#111827", border: "1px solid #1e2535", borderRadius: 16, width: "100%", maxWidth: width, maxHeight: "90vh", overflow: "auto" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "18px 22px", borderBottom: "1px solid #1e2535" }}>
          <div style={{ fontWeight: 700, color: "white", fontSize: 16 }}>{title}</div>
          <button onClick={onClose} style={{ background: "none", border: "none", color: "#64748b", cursor: "pointer", fontSize: 20 }}>×</button>
        </div>
        <div style={{ padding: 22 }}>{children}</div>
      </div>
    </div>
  );
}

function Spinner() {
  return <div style={{ width: 20, height: 20, border: "2px solid #1e2535", borderTop: "2px solid #6366f1", borderRadius: "50%", animation: "spin 0.8s linear infinite", margin: "0 auto" }} />;
}

function Radial({ domains, size = 160 }: any) {
  const keys = Object.keys(COLORS);
  const cx = size / 2;
  const radii = [cx - 10, cx - 23, cx - 36, cx - 49, cx - 62];
  const overall = calcOverall(domains);
  return (
    <div style={{ display: "inline-flex", flexDirection: "column", alignItems: "center" }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        {keys.map((k, i) => { const r = radii[i], circ = 2 * Math.PI * r, pct = Math.min(Math.max((domains[k] || 0) / 100, 0), 1), filled = pct * circ; return <g key={k}><circle cx={cx} cy={cx} r={r} fill="none" stroke="#1e2535" strokeWidth={9} />{filled > 0 && <circle cx={cx} cy={cx} r={r} fill="none" stroke={COLORS[k]} strokeWidth={9} strokeDasharray={`${filled} ${circ - filled}`} strokeLinecap="round" transform={`rotate(-90 ${cx} ${cx})`} />}</g>; })}
      </svg>
      <div style={{ textAlign: "center", marginTop: 6 }}>
        <div style={{ fontSize: 28, fontWeight: 800, color: "white", lineHeight: 1 }}>{overall}</div>
        <div style={{ fontSize: 11, color: "#64748b", marginTop: 2 }}>out of 1000</div>
      </div>
    </div>
  );
}

function History({ history }: any) {
  if (!history || history.length === 0) return <div style={{ textAlign: "center", padding: "24px 0", color: "#64748b", fontSize: 13 }}>Complete the assessment to start tracking progress.</div>;
  const W = 380, H = 110, pad = 28;
  const display = history.length === 1 ? [...history, ...history] : history;
  const pts = display.map((h: any, i: number) => ({ x: pad + (i / (display.length - 1)) * (W - pad * 2), y: H - pad - (h.score / 1000) * (H - pad * 2), ...h }));
  const d = pts.map((p: any, i: number) => `${i === 0 ? "M" : "L"}${p.x},${p.y}`).join(" ");
  const last = pts[pts.length - 1];
  const bandColor = getBand(history[history.length - 1].score).color;
  return (
    <svg width="100%" viewBox={`0 0 ${W} ${H}`}>
      <defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#6366f1" stopOpacity="0.25" /><stop offset="100%" stopColor="#6366f1" stopOpacity="0" /></linearGradient></defs>
      {[250, 500, 750].map(v => { const y = H - pad - (v / 1000) * (H - pad * 2); return <line key={v} x1={pad} y1={y} x2={W - pad} y2={y} stroke="#1e2535" strokeWidth="1" />; })}
      <path d={`${d} L${last.x},${H} L${pts[0].x},${H} Z`} fill="url(#g)" />
      <path d={d} fill="none" stroke="#6366f1" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      {history.length > 1 && pts.map((p: any, i: number) => <g key={i}><circle cx={p.x} cy={p.y} r={4} fill="#6366f1" stroke="#0d1117" strokeWidth="2" /><text x={p.x} y={H - 4} textAnchor="middle" fill="#64748b" fontSize="9">{p.date}</text></g>)}
      <circle cx={last.x} cy={last.y} r={6} fill={bandColor} stroke="#0d1117" strokeWidth="2" />
      <rect x={last.x - 28} y={last.y - 26} width={56} height={20} rx={4} fill={bandColor} opacity="0.15" />
      <rect x={last.x - 28} y={last.y - 26} width={56} height={20} rx={4} fill="none" stroke={bandColor} strokeWidth="1" opacity="0.4" />
      <text x={last.x} y={last.y - 12} textAnchor="middle" fill={bandColor} fontSize="10" fontWeight="700">{history[history.length - 1].score}</text>
    </svg>
  );
}

function Assessment({ onDone }: any) {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Record<string, any>>({});
  const q = QUESTIONS[step];
  const pick = (opt: string, weight: number) => { const next = { ...answers, [q.id]: { val: opt, weight, domain: q.domain } }; if (step < QUESTIONS.length - 1) { setAnswers(next); setStep(step + 1); } else { onDone(calcScores(next)); } };
  const pct = Math.round((step / QUESTIONS.length) * 100);
  return (
    <div>
      <div style={{ marginBottom: 20 }}>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: "#64748b", marginBottom: 8 }}><span>Question {step + 1} of {QUESTIONS.length}</span><span>{pct}%</span></div>
        <div style={{ height: 4, background: "#1e2535", borderRadius: 2 }}><div style={{ height: "100%", width: `${pct}%`, background: "linear-gradient(90deg,#6366f1,#a855f7)", borderRadius: 2 }} /></div>
      </div>
      <div style={{ fontSize: 11, color: COLORS[q.domain], fontWeight: 700, textTransform: "uppercase", letterSpacing: 1, marginBottom: 8 }}>{q.domain}</div>
      <div style={{ fontSize: 17, fontWeight: 600, color: "white", marginBottom: 20, lineHeight: 1.5 }}>{q.q}</div>
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {q.options.map((opt: string, i: number) => (
          <button key={i} onClick={() => pick(opt, q.weights[i])} style={{ background: "#0d1117", border: "1px solid #1e2535", borderRadius: 10, padding: "14px 16px", color: "#e2e8f0", fontSize: 14, textAlign: "left", cursor: "pointer" }}
            onMouseEnter={(e: any) => { e.currentTarget.style.borderColor = "#6366f1"; e.currentTarget.style.background = "rgba(99,102,241,0.08)"; }}
            onMouseLeave={(e: any) => { e.currentTarget.style.borderColor = "#1e2535"; e.currentTarget.style.background = "#0d1117"; }}>{opt}</button>
        ))}
      </div>
      {step > 0 && <button onClick={() => setStep(step - 1)} style={{ ...C.ghost, marginTop: 14, fontSize: 12 }}>Back</button>}
    </div>
  );
}

function AuthScreen({ onAuth }: any) {
  const [mode, setMode] = useState("signin");
  const [f, setF] = useState({ name: "", email: "", password: "", company: "", sector: "", raiseAmount: "", valuation: "", bio: "" });
  const [step, setStep] = useState(0);
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);
  const set = (k: string, v: string) => setF(p => ({ ...p, [k]: v }));

  const handleSignIn = async () => {
    if (!f.email || !f.password) { setErr("Email and password required."); return; }
    setLoading(true); setErr("");
    const res = await supa.auth.signIn(f.email, f.password);
    if (res.access_token) {
      const profile = await supa.from("profiles").select(res.access_token, "*").then((d: any) => Array.isArray(d) ? d[0] : null);
      onAuth(res.access_token, res.user, profile);
    } else { setErr(res.error_description || res.msg || "Sign in failed."); }
    setLoading(false);
  };

  const handleSignUp = async () => {
    setLoading(true); setErr("");
    const res = await supa.auth.signUp(f.email, f.password);
    if (res.id || res.user?.id) {
      const userId = res.id || res.user.id;
      const token = res.access_token || (await supa.auth.signIn(f.email, f.password)).access_token;
      if (!token) { setErr("Account created. Please sign in."); setMode("signin"); setLoading(false); return; }
      const profile = { id: userId, name: f.name, company: f.company, sector: f.sector, raise_amount: f.raiseAmount, valuation: f.valuation, bio: f.bio };
      await supa.from("profiles").upsert(token, profile);
      const defaultCap = [{ user_id: userId, name: f.name || "Founder", role: "Founder/CEO", shares: 5000000, pct: 100 }];
      await supa.from("cap_table").insert(token, defaultCap);
      onAuth(token, res.user || res, profile);
    } else { setErr(res.error_description || res.msg || "Sign up failed."); }
    setLoading(false);
  };

  if (mode === "signin") return (
    <div style={{ minHeight: "100vh", background: "#0d1117", display: "flex", alignItems: "center", justifyContent: "center", padding: 24 }}>
      <div style={{ maxWidth: 400, width: "100%" }}>
        <div style={{ textAlign: "center", marginBottom: 28 }}>
          <div style={{ width: 48, height: 48, background: "linear-gradient(135deg,#6366f1,#a855f7)", borderRadius: 12, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20, fontWeight: "bold", margin: "0 auto 14px" }}>E</div>
          <div style={{ fontSize: 24, fontWeight: 700, color: "white" }}>Welcome back</div>
          <div style={{ fontSize: 13, color: "#64748b", marginTop: 4 }}>Sign in to your Elevatum account</div>
        </div>
        <div style={{ background: "#111827", border: "1px solid #1e2535", borderRadius: 14, padding: 26 }}>
          {err && <div style={{ background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.2)", color: "#f87171", borderRadius: 8, padding: "10px 14px", fontSize: 13, marginBottom: 16 }}>{err}</div>}
          <div style={{ marginBottom: 14 }}><div style={{ fontSize: 13, color: "#94a3b8", marginBottom: 6 }}>Email</div><input style={C.inp} value={f.email} onChange={e => set("email", e.target.value)} placeholder="you@company.com" type="email" /></div>
          <div style={{ marginBottom: 20 }}><div style={{ fontSize: 13, color: "#94a3b8", marginBottom: 6 }}>Password</div><input style={C.inp} value={f.password} onChange={e => set("password", e.target.value)} placeholder="Password" type="password" onKeyDown={e => e.key === "Enter" && handleSignIn()} /></div>
          <button onClick={handleSignIn} disabled={loading} style={{ ...C.grad, width: "100%", padding: 12, opacity: loading ? 0.7 : 1 }}>{loading ? "Signing in..." : "Sign In"}</button>
          <div style={{ textAlign: "center", marginTop: 16, fontSize: 13, color: "#64748b" }}>No account? <button onClick={() => { setMode("signup"); setErr(""); }} style={{ background: "none", border: "none", color: "#a5b4fc", cursor: "pointer", fontSize: 13 }}>Create one free</button></div>
        </div>
      </div>
    </div>
  );

  if (step === 0) return (
    <div style={{ minHeight: "100vh", background: "#0d1117", display: "flex", alignItems: "center", justifyContent: "center", padding: 24 }}>
      <div style={{ maxWidth: 420, width: "100%" }}>
        <div style={{ textAlign: "center", marginBottom: 24 }}>
          <div style={{ width: 48, height: 48, background: "linear-gradient(135deg,#6366f1,#a855f7)", borderRadius: 12, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20, fontWeight: "bold", margin: "0 auto 14px" }}>E</div>
          <div style={{ fontSize: 22, fontWeight: 700, color: "white" }}>Create your account</div>
          <div style={{ fontSize: 13, color: "#64748b", marginTop: 4 }}>Free to start. No credit card.</div>
        </div>
        <div style={{ background: "#111827", border: "1px solid #1e2535", borderRadius: 14, padding: 26 }}>
          {err && <div style={{ background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.2)", color: "#f87171", borderRadius: 8, padding: "10px 14px", fontSize: 13, marginBottom: 16 }}>{err}</div>}
          {[["name", "Full name", "text", "Jane Smith"], ["email", "Email", "email", "you@company.com"], ["password", "Password", "password", "Min 6 characters"]].map(([k, label, type, ph]) => (
            <div key={k} style={{ marginBottom: 14 }}><div style={{ fontSize: 13, color: "#94a3b8", marginBottom: 6 }}>{label}</div><input style={C.inp} value={(f as any)[k]} onChange={e => set(k, e.target.value)} placeholder={ph} type={type} /></div>
          ))}
          <button onClick={() => { if (!f.name || !f.email || f.password.length < 6) { setErr("All fields required. Password min 6 chars."); return; } setErr(""); setStep(1); }} style={{ ...C.grad, width: "100%", padding: 12, marginTop: 8 }}>Continue</button>
          <div style={{ textAlign: "center", marginTop: 14, fontSize: 13, color: "#64748b" }}>Have an account? <button onClick={() => { setMode("signin"); setErr(""); }} style={{ background: "none", border: "none", color: "#a5b4fc", cursor: "pointer", fontSize: 13 }}>Sign in</button></div>
        </div>
      </div>
    </div>
  );

  if (step === 1) return (
    <div style={{ minHeight: "100vh", background: "#0d1117", display: "flex", alignItems: "center", justifyContent: "center", padding: 24 }}>
      <div style={{ maxWidth: 460, width: "100%" }}>
        <div style={{ textAlign: "center", marginBottom: 22 }}><div style={{ fontSize: 22, fontWeight: 700, color: "white" }}>Tell us about your company</div><div style={{ fontSize: 13, color: "#64748b", marginTop: 4 }}>Personalizes your score and investor profile</div></div>
        <div style={{ background: "#111827", border: "1px solid #1e2535", borderRadius: 14, padding: 26 }}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 12 }}>
            <div><div style={{ fontSize: 13, color: "#94a3b8", marginBottom: 6 }}>Company name</div><input style={C.inp} value={f.company} onChange={e => set("company", e.target.value)} placeholder="Acme Inc." /></div>
            <div><div style={{ fontSize: 13, color: "#94a3b8", marginBottom: 6 }}>Sector</div><select style={C.inp} value={f.sector} onChange={e => set("sector", e.target.value)}><option value="">Select sector</option>{SECTORS.map(s => <option key={s}>{s}</option>)}</select></div>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 12 }}>
            <div><div style={{ fontSize: 13, color: "#94a3b8", marginBottom: 6 }}>Target raise</div><input style={C.inp} value={f.raiseAmount} onChange={e => set("raiseAmount", e.target.value)} placeholder="$500K" /></div>
            <div><div style={{ fontSize: 13, color: "#94a3b8", marginBottom: 6 }}>Valuation</div><input style={C.inp} value={f.valuation} onChange={e => set("valuation", e.target.value)} placeholder="$2M" /></div>
          </div>
          <div style={{ marginBottom: 20 }}><div style={{ fontSize: 13, color: "#94a3b8", marginBottom: 6 }}>One-line description</div><input style={C.inp} value={f.bio} onChange={e => set("bio", e.target.value)} placeholder="We help founders raise capital faster" /></div>
          <button onClick={() => setStep(2)} style={{ ...C.grad, width: "100%", padding: 12 }}>Continue to Assessment</button>
          <button onClick={() => setStep(0)} style={{ ...C.ghost, width: "100%", textAlign: "center", marginTop: 10, padding: 10 }}>Back</button>
        </div>
      </div>
    </div>
  );

  return (
    <div style={{ minHeight: "100vh", background: "#0d1117", display: "flex", alignItems: "center", justifyContent: "center", padding: 24 }}>
      <div style={{ maxWidth: 520, width: "100%" }}>
        <div style={{ textAlign: "center", marginBottom: 22 }}><div style={{ fontSize: 20, fontWeight: 700, color: "white" }}>Your Readiness Assessment</div><div style={{ fontSize: 13, color: "#64748b", marginTop: 4 }}>12 questions. AI-scored.</div></div>
        <div style={{ background: "#111827", border: "1px solid #1e2535", borderRadius: 14, padding: 26 }}>
          <Assessment onDone={async (scores: any) => {
            setLoading(true); setErr("");
            try {
              const res = await supa.auth.signUp(f.email, f.password);
              if (res.id || res.user?.id) {
                const userId = res.id || res.user.id;
                const tok = res.access_token || (await supa.auth.signIn(f.email, f.password)).access_token;
                if (!tok) { setErr("Account created. Please sign in."); setMode("signin"); setLoading(false); return; }
                const profile = { id: userId, name: f.name, company: f.company, sector: f.sector, raise_amount: f.raiseAmount, valuation: f.valuation, bio: f.bio };
                await supa.from("profiles").upsert(tok, profile);
                await supa.from("cap_table").insert(tok, [{ user_id: userId, name: f.name || "Founder", role: "Founder/CEO", shares: 5000000, pct: 100 }]);
                const overall = calcOverall(scores);
                await supa.from("scores").insert(tok, { user_id: userId, overall, domains: scores });
                onAuth(tok, res.user || res, profile);
              } else { setErr(res.error_description || res.msg || "Sign up failed."); }
            } catch(e: any) { setErr("Error: " + e.message); }
            setLoading(false);
          }} />
        </div>
        {loading && <div style={{ textAlign: "center", marginTop: 20 }}><Spinner /><div style={{ color: "#64748b", fontSize: 12, marginTop: 8 }}>Creating account...</div></div>}
        {err && <div style={{ background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.2)", color: "#f87171", borderRadius: 8, padding: "10px 14px", fontSize: 13, marginTop: 12 }}>{err}</div>}
      </div>
    </div>
  );
}

const NAV = [{ label: "Dashboard", id: "dashboard" }, { label: "Readiness Score", id: "score" }, { label: "Investor Engagement", id: "engagement" }, { label: "Deal Pipeline", id: "pipeline" }, { label: "Data Room", id: "dataroom" }, { label: "Cap Table", id: "captable" }, { label: "Aura AI", id: "aura" }, { label: "Investor Profile", id: "preview" }];

export default function App() {
  const [token, setToken] = useState<string | null>(null);
  const [authUser, setAuthUser] = useState<any>(null);
  const [profile, setProfile] = useState<any>(null);
  const [active, setActive] = useState("dashboard");
  const [sidebar, setSidebar] = useState(true);
  const [domains, setDomains] = useState<Record<string, number>>({});
  const [scoreHistory, setScoreHistory] = useState<any[]>([]);
  const [investors, setInvestors] = useState<any[]>([]);
  const [pipeline, setPipeline] = useState<any[]>([]);
  const [capTable, setCapTable] = useState<any[]>([]);
  const [docs, setDocs] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [showAdd, setShowAdd] = useState(false);
  const [followUpTarget, setFollowUpTarget] = useState<any>(null);
  const [detailTarget, setDetailTarget] = useState<any>(null);
  const [filterStatus, setFilterStatus] = useState("All");
  const [pipelineModal, setPipelineModal] = useState<any>(null);
  const [capModal, setCapModal] = useState<any>(null);
  const [viewDoc, setViewDoc] = useState<any>(null);
  const [shareDoc, setShareDoc] = useState<any>(null);
  const [addDocModal, setAddDocModal] = useState(false);
  const [newDocName, setNewDocName] = useState("");
  const [dragOver, setDragOver] = useState<string | null>(null);
  const fileRefs = useRef<Record<string, HTMLInputElement | null>>({});

  const overall = calcOverall(domains);
  const band = getBand(overall);
  const statusColor: Record<string, string> = { Hot: "#10b981", Warm: "#f59e0b", Cold: "#ef4444" };

  const onAuth = async (tok: string, user: any, prof: any) => {
    setToken(tok); setAuthUser(user); setProfile(prof);
    await loadAll(tok, user.id || user.sub);
  };

  const loadAll = async (tok: string, uid: string) => {
    setLoading(true);
    const [sc, inv, pip, cap, docsData] = await Promise.all([
      supa.from("scores").select(tok, "*"),
      supa.from("investors").select(tok, "*"),
      supa.from("pipeline").select(tok, "*"),
      supa.from("cap_table").select(tok, "*"),
      supa.from("documents").select(tok, "*"),
    ]);
    if (Array.isArray(sc) && sc.length > 0) {
      const latest = sc[sc.length - 1];
      setDomains(latest.domains || {});
      setScoreHistory(sc.map((s: any) => ({ date: new Date(s.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric" }), score: s.overall })));
    }
    if (Array.isArray(inv)) setInvestors(inv.map((i: any) => ({ ...i, notes: i.notes || [] })));
    if (Array.isArray(pip)) setPipeline(pip);
    if (Array.isArray(cap)) setCapTable(cap);
    if (Array.isArray(docsData)) setDocs(docsData);
    setLoading(false);
  };

  const saveScore = async (scores: Record<string, number>) => {
    const o = calcOverall(scores);
    setDomains(scores);
    await supa.from("scores").insert(token!, { user_id: authUser.id || authUser.sub, overall: o, domains: scores });
    setScoreHistory((h: any[]) => [...h, { date: new Date().toLocaleDateString("en-US", { month: "short", day: "numeric" }), score: o }]);
    setActive("dashboard");
  };

  const addInvestor = async (f: any) => {
    const res = await supa.from("investors").insert(token!, { ...f, user_id: authUser.id || authUser.sub, last_contact: new Date().toISOString(), notes: f.notes ? [{ text: f.notes, date: fmtDate() }] : [], follow_ups: 0 });
    if (Array.isArray(res)) setInvestors((p: any[]) => [...res, ...p]);
    setShowAdd(false);
  };
  const updateInvestor = async (id: string, changes: any) => {
    await supa.from("investors").update(token!, id, changes);
    setInvestors((p: any[]) => p.map(i => i.id === id ? { ...i, ...changes } : i));
  };
  const deleteInvestor = async (id: string) => {
    await supa.from("investors").delete(token!, id);
    setInvestors((p: any[]) => p.filter(i => i.id !== id));
  };

  const addDeal = async (f: any) => {
    const res = await supa.from("pipeline").insert(token!, { ...f, user_id: authUser.id || authUser.sub });
    if (Array.isArray(res)) setPipeline((p: any[]) => [...p, ...res]);
    setPipelineModal(null);
  };
  const updateDeal = async (id: string, changes: any) => {
    await supa.from("pipeline").update(token!, id, changes);
    setPipeline((p: any[]) => p.map(d => d.id === id ? { ...d, ...changes } : d));
  };
  const deleteDeal = async (id: string) => {
    await supa.from("pipeline").delete(token!, id);
    setPipeline((p: any[]) => p.filter(d => d.id !== id));
    setPipelineModal(null);
  };

  const recalcPct = (list: any[]) => { const t = list.reduce((s, r) => s + Number(r.shares), 0); return t > 0 ? list.map(r => ({ ...r, pct: parseFloat(((r.shares / t) * 100).toFixed(1)) })) : list; };
  const addCapRow = async (f: any) => {
    const newList = recalcPct([...capTable, { shares: Number(f.shares), name: f.name, role: f.role, pct: 0 }]);
    await Promise.all(newList.map((r: any) => r.id ? supa.from("cap_table").update(token!, r.id, { pct: r.pct }) : supa.from("cap_table").insert(token!, { ...r, user_id: authUser.id || authUser.sub })));
    await loadAll(token!, authUser.id || authUser.sub);
    setCapModal(null);
  };
  const updateCapRow = async (id: string, f: any) => {
    const updated = recalcPct(capTable.map(r => r.id === id ? { ...r, ...f, shares: Number(f.shares) } : r));
    await Promise.all(updated.map((r: any) => supa.from("cap_table").update(token!, r.id, { name: r.name, role: r.role, shares: r.shares, pct: r.pct })));
    setCapTable(updated); setCapModal(null);
  };
  const deleteCapRow = async (id: string) => {
    await supa.from("cap_table").delete(token!, id);
    const remaining = recalcPct(capTable.filter(r => r.id !== id));
    await Promise.all(remaining.map((r: any) => supa.from("cap_table").update(token!, r.id, { pct: r.pct })));
    setCapTable(remaining); setCapModal(null);
  };

  const addDocSlot = async () => {
    if (!newDocName.trim()) return;
    const res = await supa.from("documents").insert(token!, { user_id: authUser.id || authUser.sub, name: newDocName.trim(), shared: false });
    if (Array.isArray(res)) setDocs((p: any[]) => [...p, ...res]);
    setNewDocName(""); setAddDocModal(false);
  };
  const removeDoc = async (id: string) => {
    await supa.from("documents").delete(token!, id);
    setDocs((p: any[]) => p.filter(d => d.id !== id));
  };
  const toggleShare = async (id: string) => {
    const doc = docs.find(d => d.id === id);
    await supa.from("documents").update(token!, id, { shared: !doc.shared });
    setDocs((p: any[]) => p.map(d => d.id === id ? { ...d, shared: !d.shared } : d));
  };
  const handleUpload = (id: string, file: File) => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    const updated = { file_name: file.name, file_url: url, size: fmtSize(file.size), uploaded_at: fmtDate() };
    supa.from("documents").update(token!, id, { file_name: file.name, size: fmtSize(file.size), uploaded_at: fmtDate() });
    setDocs((p: any[]) => p.map(d => d.id === id ? { ...d, ...updated, _file: file } : d));
  };

  const signOut = async () => { await supa.auth.signOut(token!); setToken(null); setAuthUser(null); setProfile(null); };

  if (!token) return <AuthScreen onAuth={onAuth} />;
  if (loading) return <div style={{ minHeight: "100vh", background: "#0d1117", display: "flex", alignItems: "center", justifyContent: "center" }}><div style={{ textAlign: "center" }}><Spinner /><div style={{ color: "#64748b", fontSize: 13, marginTop: 12 }}>Loading your data...</div></div></div>;

  const filteredInvestors = filterStatus === "All" ? investors : investors.filter(i => i.status === filterStatus);
  const user = { name: profile?.name, company: profile?.company, sector: profile?.sector, raiseAmount: profile?.raise_amount, valuation: profile?.valuation, bio: profile?.bio };

  return (
    <div style={{ fontFamily: "Inter,sans-serif", background: "#0d1117", minHeight: "100vh", color: "#e2e8f0", display: "flex" }}>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>

      {showAdd && <Modal title="Add Investor" onClose={() => setShowAdd(false)}><AddInvestorForm onSave={addInvestor} onCancel={() => setShowAdd(false)} /></Modal>}
      {followUpTarget && <FollowUpModal investor={followUpTarget} user={user} onClose={() => setFollowUpTarget(null)} onSave={async (id: string, changes: any) => { await updateInvestor(id, changes); setFollowUpTarget(null); }} />}
      {detailTarget && <InvestorDetailModal investor={detailTarget} onClose={() => setDetailTarget(null)} onUpdate={async (id: string, changes: any) => { await updateInvestor(id, changes); setDetailTarget((p: any) => ({ ...p, ...changes })); }} onDelete={deleteInvestor} />}
      {pipelineModal && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000, padding: 20 }}>
          <div style={{ background: "#111827", border: "1px solid #1e2535", borderRadius: 16, width: "100%", maxWidth: 480 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "18px 22px", borderBottom: "1px solid #1e2535" }}>
              <div style={{ fontWeight: 700, color: "white", fontSize: 16 }}>{pipelineModal.mode === "add" ? "Add Deal" : "Edit Deal"}</div>
              <button onClick={() => setPipelineModal(null)} style={{ background: "none", border: "none", color: "#64748b", cursor: "pointer", fontSize: 20 }}>×</button>
            </div>
            <PipelineForm initial={pipelineModal.deal} onSave={(d: any) => pipelineModal.mode === "add" ? addDeal(d) : updateDeal(d.id, d)} onDelete={pipelineModal.mode === "edit" ? deleteDeal : null} onCancel={() => setPipelineModal(null)} />
          </div>
        </div>
      )}
      {capModal && <Modal title={capModal.mode === "add" ? "Add Stakeholder" : "Edit Stakeholder"} onClose={() => setCapModal(null)}><CapForm initial={capModal.row} onSave={(f: any) => capModal.mode === "add" ? addCapRow(f) : updateCapRow(capModal.row.id, f)} onDelete={capModal.mode === "edit" ? () => deleteCapRow(capModal.row.id) : null} onCancel={() => setCapModal(null)} /></Modal>}
      {viewDoc && (
        <Modal title={viewDoc.name} onClose={() => setViewDoc(null)} width={860}>
          <div style={{ textAlign: "center", minHeight: 200 }}>
            {viewDoc._file ? (() => {
              const ext = viewDoc.file_name?.split(".").pop().toLowerCase();
              if (["png","jpg","jpeg","gif","webp"].includes(ext)) return <img src={viewDoc.file_url} alt={viewDoc.name} style={{ maxWidth: "100%", maxHeight: 560, borderRadius: 8 }} />;
              if (["mp4","mov","webm"].includes(ext)) return <video src={viewDoc.file_url} controls style={{ maxWidth: "100%", maxHeight: 560, borderRadius: 8 }} />;
              if (ext === "pdf") return <iframe src={viewDoc.file_url} style={{ width: "100%", height: 560, border: "none", borderRadius: 8 }} title={viewDoc.name} />;
              return <div style={{ padding: 40, color: "#64748b" }}><div style={{ fontSize: 48, marginBottom: 12 }}>📄</div><div style={{ fontSize: 14, color: "white", marginBottom: 20 }}>{viewDoc.file_name}</div><a href={viewDoc.file_url} download={viewDoc.file_name} style={{ ...C.grad, textDecoration: "none", display: "inline-block" }}>Download</a></div>;
            })() : <div style={{ padding: 40, color: "#64748b" }}>No file uploaded yet.</div>}
          </div>
        </Modal>
      )}
      {shareDoc && (
        <Modal title={`Share — ${shareDoc.name}`} onClose={() => setShareDoc(null)}>
          <div style={{ marginBottom: 16 }}><div style={{ fontSize: 13, color: "#94a3b8", marginBottom: 8 }}>Shareable link</div><div style={{ display: "flex", gap: 8 }}><input readOnly value={`https://elevatum.io/dataroom/${shareDoc.id}`} style={{ ...C.inp, color: "#64748b", fontSize: 12 }} /><button onClick={() => navigator.clipboard?.writeText(`https://elevatum.io/dataroom/${shareDoc.id}`)} style={C.grad}>Copy</button></div></div>
          <button onClick={() => { toggleShare(shareDoc.id); setShareDoc((d: any) => ({ ...d, shared: !d.shared })); }} style={{ ...C.ghost, background: shareDoc.shared ? "rgba(16,185,129,0.1)" : undefined, borderColor: shareDoc.shared ? "#10b981" : undefined, color: shareDoc.shared ? "#10b981" : undefined }}>{shareDoc.shared ? "✓ Link Active — Click to Deactivate" : "Activate Link"}</button>
        </Modal>
      )}
      {addDocModal && (
        <Modal title="Add Document Slot" onClose={() => setAddDocModal(false)}>
          <div style={{ marginBottom: 14 }}><div style={{ fontSize: 13, color: "#94a3b8", marginBottom: 6 }}>Document name</div><input style={C.inp} value={newDocName} onChange={e => setNewDocName(e.target.value)} placeholder="e.g. Executive Summary" onKeyDown={e => e.key === "Enter" && addDocSlot()} /></div>
          <div style={{ display: "flex", gap: 10 }}><button onClick={addDocSlot} style={{ ...C.grad, flex: 1, padding: 12 }}>Add Slot</button><button onClick={() => setAddDocModal(false)} style={{ ...C.ghost, flex: 1, textAlign: "center" }}>Cancel</button></div>
        </Modal>
      )}

      <div style={{ width: sidebar ? 220 : 60, background: "#0d1320", borderRight: "1px solid #1e2535", transition: "width 0.2s", flexShrink: 0, display: "flex", flexDirection: "column" }}>
        <div style={{ padding: "18px 14px", borderBottom: "1px solid #1e2535", display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{ width: 28, height: 28, background: "linear-gradient(135deg,#6366f1,#a855f7)", borderRadius: 6, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: "bold", fontSize: 14, flexShrink: 0 }}>E</div>
          {sidebar && <span style={{ fontWeight: 700, fontSize: 15, color: "white" }}>Elevatum</span>}
          <button onClick={() => setSidebar(!sidebar)} style={{ marginLeft: "auto", background: "none", border: "none", color: "#64748b", cursor: "pointer", fontSize: 16 }}>☰</button>
        </div>
        <nav style={{ padding: "10px 0", flex: 1 }}>
          {NAV.map(n => (
            <button key={n.id} onClick={() => setActive(n.id)} style={{ width: "100%", display: "flex", alignItems: "center", padding: "10px 18px", background: active === n.id ? "rgba(99,102,241,0.15)" : "none", border: "none", borderLeft: active === n.id ? "2px solid #6366f1" : "2px solid transparent", color: active === n.id ? "#a5b4fc" : n.id === "aura" ? "#a855f7" : "#64748b", cursor: "pointer", fontSize: 13, textAlign: "left" }}>
              {sidebar && n.label}
            </button>
          ))}
        </nav>
        {sidebar && (
          <div style={{ padding: 12 }}>
            <div style={{ background: "#1a2236", borderRadius: 10, padding: 12, border: "1px solid #1e2535" }}>
              <div style={{ fontSize: 11, color: "#64748b" }}>{user.name}</div>
              <div style={{ fontSize: 12, fontWeight: 600, color: "white", marginTop: 1 }}>{user.company}</div>
              <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 6 }}>
                <div style={{ width: 8, height: 8, borderRadius: "50%", background: band.color }} />
                <span style={{ fontSize: 11, color: band.color }}>{band.label}</span>
                <span style={{ fontSize: 11, color: "#64748b", marginLeft: "auto" }}>{overall}</span>
              </div>
              <button onClick={signOut} style={{ ...C.danger, width: "100%", textAlign: "center", marginTop: 10, padding: "6px 0", fontSize: 11 }}>Sign Out</button>
            </div>
          </div>
        )}
      </div>

      <div style={{ flex: 1, overflow: "auto" }}>
        <div style={{ padding: "14px 24px", borderBottom: "1px solid #1e2535", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div>
            <div style={{ fontSize: 18, fontWeight: 700, color: "white" }}>{NAV.find(n => n.id === active)?.label}</div>
            <div style={{ fontSize: 11, color: "#64748b" }}>{user.company} · Elevatum Capital</div>
          </div>
          <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
            <button onClick={() => setActive("preview")} style={C.ghost}>Share Profile 🔗</button>
            <div style={{ width: 32, height: 32, background: "linear-gradient(135deg,#6366f1,#a855f7)", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: "bold" }}>{user.name?.split(" ").map((n: string) => n[0]).join("") || "SP"}</div>
          </div>
        </div>

        <div style={{ padding: 24 }}>
          {active === "dashboard" && (
            <div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 14, marginBottom: 20 }}>
                {[{ label: "Readiness Score", val: overall, sub: band.label, color: band.color }, { label: "Target Raise", val: fmtMoney(user.raiseAmount) || "--", sub: "Pre-seed" }, { label: "Active Investors", val: investors.length, sub: `${investors.filter(i => i.status === "Hot").length} hot 🔥` }, { label: "Assessments Taken", val: scoreHistory.length, sub: "total" }].map((k, i) => (
                  <div key={i} style={{ ...C.card, padding: "16px 18px" }}>
                    <div style={{ fontSize: 11, color: "#64748b", marginBottom: 4 }}>{k.label}</div>
                    <div style={{ fontSize: 22, fontWeight: 700, color: (k as any).color || "white" }}>{k.val}</div>
                    <div style={{ fontSize: 11, color: (k as any).color || "#64748b" }}>{k.sub}</div>
                  </div>
                ))}
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "auto 1fr", gap: 18, marginBottom: 18 }}>
                <div style={C.card}>
                  <div style={{ fontWeight: 600, color: "white", marginBottom: 14 }}>Score</div>
                  <Radial domains={domains} />
                  <div style={{ marginTop: 14 }}>
                    {Object.entries(domains).map(([d, s]) => (
                      <div key={d} style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
                        <div style={{ width: 8, height: 8, borderRadius: "50%", background: COLORS[d], flexShrink: 0 }} />
                        <span style={{ fontSize: 11, color: "#94a3b8", flex: 1 }}>{DOMAIN_LABELS[d]}</span>
                        <span style={{ fontSize: 11, fontWeight: 700, color: COLORS[d] }}>{s}</span>
                      </div>
                    ))}
                  </div>
                  <button onClick={() => setActive("score")} style={{ ...C.ghost, marginTop: 14, width: "100%", textAlign: "center", fontSize: 12 }}>Improve Score</button>
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                  <div style={C.card}>
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 12 }}><span style={{ fontWeight: 600, color: "white" }}>Score History</span><span style={{ fontSize: 11, color: "#64748b" }}>{scoreHistory.length} assessment{scoreHistory.length !== 1 ? "s" : ""}</span></div>
                    <History history={scoreHistory} />
                  </div>
                  <div style={C.card}>
                    <div style={{ fontWeight: 600, color: "white", marginBottom: 12 }}>Domain Breakdown</div>
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(5,1fr)", gap: 10 }}>
                      {Object.entries(domains).map(([d, s]) => (
                        <div key={d} style={{ background: "#0d1117", borderRadius: 10, padding: 12, textAlign: "center" }}>
                          <div style={{ fontSize: 20, fontWeight: 800, color: COLORS[d] }}>{s}</div>
                          <div style={{ fontSize: 10, color: "#64748b", marginTop: 4, lineHeight: 1.3 }}>{DOMAIN_LABELS[d]}</div>
                          <div style={{ height: 3, background: "#1e2535", borderRadius: 2, marginTop: 8 }}><div style={{ height: "100%", width: `${s}%`, background: COLORS[d], borderRadius: 2 }} /></div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {active === "score" && (
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 18 }}>
              <div style={C.card}><div style={{ fontWeight: 600, color: "white", marginBottom: 18 }}>Take Assessment</div><Assessment onDone={saveScore} /></div>
              <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                <div style={C.card}><div style={{ fontWeight: 600, color: "white", marginBottom: 12 }}>Score History</div><History history={scoreHistory} /></div>
                <div style={C.card}>
                  <div style={{ fontWeight: 600, color: "white", marginBottom: 14 }}>Current Breakdown</div>
                  <div style={{ display: "flex", justifyContent: "center", marginBottom: 14 }}><Radial domains={domains} /></div>
                  {Object.entries(domains).map(([d, s]) => (
                    <div key={d} style={{ marginBottom: 10 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, marginBottom: 4 }}><span style={{ color: "#94a3b8" }}>{d}</span><span style={{ color: COLORS[d], fontWeight: 700 }}>{s}</span></div>
                      <div style={{ height: 5, background: "#1e2535", borderRadius: 3 }}><div style={{ height: "100%", width: `${s}%`, background: COLORS[d], borderRadius: 3 }} /></div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {active === "aura" && (
            <div style={{ display: "grid", gridTemplateColumns: "1fr 270px", gap: 18 }}>
              <div style={C.card}>
                <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 16, paddingBottom: 14, borderBottom: "1px solid #1e2535" }}>
                  <div style={{ width: 34, height: 34, background: "linear-gradient(135deg,#6366f1,#a855f7)", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center" }}>✦</div>
                  <div><div style={{ fontWeight: 700, color: "white" }}>Aura</div><div style={{ fontSize: 11, color: "#10b981" }}>AI Capital Advisor · Online</div></div>
                </div>
                <AuraChat founderData={{ domains, overall, user }} />
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                <div style={{ ...C.card, textAlign: "center" }}><Radial domains={domains} size={140} /><div style={{ fontSize: 12, color: band.color, fontWeight: 600, marginTop: 6 }}>{band.label}</div><div style={{ fontSize: 11, color: "#64748b", marginTop: 2 }}>{overall} / 1000</div></div>
              </div>
            </div>
          )}

          {active === "preview" && <InvestorProfile user={user} domains={domains} />}

          {active === "engagement" && (
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
                <div style={{ display: "flex", gap: 8 }}>
                  {["All", "Hot", "Warm", "Cold"].map(s => { const sc: Record<string,string> = { Hot: "#10b981", Warm: "#f59e0b", Cold: "#ef4444", All: "#6366f1" }; return <button key={s} onClick={() => setFilterStatus(s)} style={{ padding: "6px 14px", borderRadius: 20, fontSize: 12, cursor: "pointer", fontWeight: filterStatus === s ? 700 : 400, background: filterStatus === s ? `${sc[s]}22` : "#111827", border: `1px solid ${filterStatus === s ? sc[s] : "#1e2535"}`, color: filterStatus === s ? sc[s] : "#64748b" }}>{s}{s !== "All" && ` (${investors.filter(i => i.status === s).length})`}</button>; })}
                </div>
                <button onClick={() => setShowAdd(true)} style={C.grad}>+ Add Investor</button>
              </div>
              {filteredInvestors.length === 0 && <div style={{ ...C.card, textAlign: "center", padding: 40, color: "#64748b" }}>No investors yet.<button onClick={() => setShowAdd(true)} style={{ ...C.ghost, display: "block", margin: "14px auto 0" }}>Add one now</button></div>}
              {filteredInvestors.map((inv: any) => {
                const days = daysSince(inv.last_contact || inv.lastContact); const overdue = days >= 7 && inv.status !== "Cold";
                return (
                  <div key={inv.id} style={{ ...C.card, display: "flex", alignItems: "center", gap: 14, padding: "14px 18px", marginBottom: 10, borderColor: overdue ? "rgba(239,68,68,0.3)" : "#1e2535" }}>
                    <div onClick={() => setDetailTarget(inv)} style={{ width: 38, height: 38, background: "linear-gradient(135deg,#6366f1,#a855f7)", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: "bold", fontSize: 12, flexShrink: 0, cursor: "pointer" }}>{inv.name?.split(" ").map((n: string) => n[0]).join("")}</div>
                    <div style={{ flex: 1, cursor: "pointer" }} onClick={() => setDetailTarget(inv)}>
                      <div style={{ fontWeight: 600, color: "white", fontSize: 13 }}>{inv.name}</div>
                      <div style={{ fontSize: 11, color: "#64748b" }}>{inv.email} · {inv.firm}{inv.amount ? ` · ${inv.amount}` : ""}</div>
                      {inv.notes?.length > 0 && <div style={{ fontSize: 11, color: "#475569", marginTop: 3, fontStyle: "italic" }}>{inv.notes[inv.notes.length - 1].text?.slice(0, 60)}</div>}
                    </div>
                    <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 4 }}>
                      <span style={{ background: `${statusColor[inv.status]}22`, border: `1px solid ${statusColor[inv.status]}`, color: statusColor[inv.status], fontSize: 11, padding: "2px 10px", borderRadius: 20 }}>{inv.status}</span>
                      <div style={{ fontSize: 11, color: overdue ? "#f87171" : "#64748b" }}>{days === 0 ? "Today" : `${days}d ago`}{overdue ? " ⚠" : ""}</div>
                    </div>
                    <button onClick={() => setFollowUpTarget(inv)} style={C.grad}>Follow Up</button>
                  </div>
                );
              })}
            </div>
          )}

          {active === "pipeline" && (
            <div>
              <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 16 }}><button onClick={() => setPipelineModal({ mode: "add" })} style={C.grad}>+ Add Deal</button></div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(5,1fr)", gap: 12 }}>
                {STAGES.map(stage => {
                  const stageDeals = pipeline.filter(p => p.stage === stage);
                  const total = stageDeals.reduce((s, d) => s + parseFloat(d.amount?.replace(/[^0-9.]/g, "") || 0), 0);
                  return (
                    <div key={stage} style={{ ...C.card, borderTop: `3px solid ${STAGE_COLORS[stage]}` }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                        <div style={{ fontWeight: 600, color: "white", fontSize: 12 }}>{stage}</div>
                        <div style={{ fontSize: 10, color: "#64748b" }}>{stageDeals.length}</div>
                      </div>
                      {stageDeals.length === 0 && <div style={{ fontSize: 11, color: "#475569", textAlign: "center", padding: "14px 0" }}>No deals</div>}
                      {stageDeals.map((p: any) => {
                        const probInfo = PROB_LEVELS.find(pl => pl.label === p.prob) || PROB_LEVELS[1];
                        const stageIdx = STAGES.indexOf(p.stage);
                        return (
                          <div key={p.id} style={{ background: "#0d1117", borderRadius: 8, padding: 10, marginBottom: 8, border: "1px solid #1e2535" }}>
                            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                              <div style={{ fontWeight: 600, fontSize: 12, color: "white" }}>{p.name}</div>
                              <button onClick={() => setPipelineModal({ mode: "edit", deal: p })} style={{ background: "none", border: "none", color: "#475569", cursor: "pointer", fontSize: 12, padding: 0 }}>✎</button>
                            </div>
                            <div style={{ fontSize: 12, color: "#10b981", marginBottom: 6 }}>{p.amount}</div>
                            <div style={{ display: "inline-flex", alignItems: "center", gap: 5, background: `${probInfo.color}18`, border: `1px solid ${probInfo.color}44`, borderRadius: 12, padding: "2px 8px", marginBottom: 8 }}>
                              <div style={{ width: 5, height: 5, borderRadius: "50%", background: probInfo.color }} />
                              <span style={{ fontSize: 10, color: probInfo.color, fontWeight: 600 }}>{probInfo.label}</span>
                            </div>
                            <div style={{ display: "flex", gap: 5 }}>
                              {stageIdx > 0 && <button onClick={() => updateDeal(p.id, { stage: STAGES[stageIdx - 1] })} style={{ flex: 1, background: "#1a2236", border: "1px solid #2d3748", color: "#64748b", fontSize: 10, padding: "4px 0", borderRadius: 5, cursor: "pointer" }}>← Back</button>}
                              {stageIdx < STAGES.length - 1 && <button onClick={() => updateDeal(p.id, { stage: STAGES[stageIdx + 1] })} style={{ flex: 1, background: `${STAGE_COLORS[STAGES[stageIdx + 1]]}18`, border: `1px solid ${STAGE_COLORS[STAGES[stageIdx + 1]]}44`, color: STAGE_COLORS[STAGES[stageIdx + 1]], fontSize: 10, padding: "4px 0", borderRadius: 5, cursor: "pointer" }}>Advance →</button>}
                            </div>
                          </div>
                        );
                      })}
                      {total > 0 && <div style={{ fontSize: 10, color: "#64748b", textAlign: "right", marginTop: 6, paddingTop: 6, borderTop: "1px solid #1e2535" }}>${total.toLocaleString()}K</div>}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {active === "dataroom" && (
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18 }}>
                <div style={{ fontSize: 13, color: "#64748b" }}>{docs.filter(d => d.file_name).length} of {docs.length} uploaded</div>
                <button onClick={() => setAddDocModal(true)} style={C.grad}>+ Add Document</button>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 14 }}>
                {docs.map((doc: any) => (
                  <div key={doc.id} style={{ ...C.card, borderColor: dragOver === doc.id ? "#6366f1" : doc.shared ? "rgba(16,185,129,0.3)" : "#1e2535" }}
                    onDragOver={e => { e.preventDefault(); setDragOver(doc.id); }}
                    onDragLeave={() => setDragOver(null)}
                    onDrop={e => { e.preventDefault(); setDragOver(null); const file = e.dataTransfer.files[0]; if (file) handleUpload(doc.id, file); }}>
                    <input ref={el => fileRefs.current[doc.id] = el} type="file" style={{ display: "none" }} onChange={e => e.target.files && handleUpload(doc.id, e.target.files[0])} />
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 10 }}>
                      <div style={{ fontWeight: 600, color: "white", fontSize: 14 }}>{doc.name}</div>
                      <button onClick={() => removeDoc(doc.id)} style={{ background: "none", border: "none", color: "#475569", cursor: "pointer", fontSize: 16, padding: 0 }}>×</button>
                    </div>
                    {doc.file_name ? (
                      <div style={{ marginBottom: 12 }}>
                        <div style={{ fontSize: 11, color: "#10b981", marginBottom: 3 }}>✓ Uploaded {doc.uploaded_at}</div>
                        <div style={{ fontSize: 11, color: "#64748b", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{doc.file_name} · {doc.size}</div>
                        {doc.shared && <div style={{ fontSize: 11, color: "#10b981", marginTop: 4 }}>🔗 Link active</div>}
                      </div>
                    ) : (
                      <div onClick={() => fileRefs.current[doc.id]?.click()} style={{ border: "2px dashed #1e2535", borderRadius: 8, padding: "18px 0", textAlign: "center", cursor: "pointer", marginBottom: 12 }}>
                        <div style={{ fontSize: 11, color: "#475569" }}>Drop file here or</div>
                        <div style={{ fontSize: 12, color: "#6366f1", marginTop: 2, fontWeight: 600 }}>click to upload</div>
                      </div>
                    )}
                    <div style={{ display: "flex", gap: 8 }}>
                      {doc.file_name ? (
                        <><button onClick={() => setViewDoc(doc)} style={{ ...C.ghost, flex: 1, textAlign: "center", fontSize: 12, padding: "7px 0" }}>View</button><button onClick={() => setShareDoc(doc)} style={{ flex: 1, background: "#0d1117", border: "1px solid #1e2535", color: "#64748b", padding: "7px 0", borderRadius: 6, fontSize: 12, cursor: "pointer" }}>Share</button></>
                      ) : (
                        <button onClick={() => fileRefs.current[doc.id]?.click()} style={{ ...C.grad, flex: 1, textAlign: "center", fontSize: 12, padding: "8px 0" }}>Upload</button>
                      )}
                    </div>
                  </div>
                ))}
                {docs.length === 0 && <div style={{ ...C.card, textAlign: "center", padding: 40, color: "#64748b", gridColumn: "1/-1" }}>No documents yet. Add your first slot above.</div>}
              </div>
            </div>
          )}

          {active === "captable" && (
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
                <div style={{ fontSize: 13, color: "#64748b" }}>{capTable.length} stakeholders · {capTable.reduce((s, r) => s + Number(r.shares), 0).toLocaleString()} total shares</div>
                <button onClick={() => setCapModal({ mode: "add" })} style={C.grad}>+ Add Stakeholder</button>
              </div>
              <div style={{ ...C.card, padding: 0, overflow: "hidden" }}>
                <table style={{ width: "100%", borderCollapse: "collapse" }}>
                  <thead><tr style={{ borderBottom: "1px solid #1e2535" }}>{["Stakeholder", "Role", "Shares", "Ownership", "Value (est.)", ""].map(h => <th key={h} style={{ padding: "13px 18px", textAlign: "left", fontSize: 11, color: "#64748b", fontWeight: 600 }}>{h}</th>)}</tr></thead>
                  <tbody>
                    {capTable.map((row: any) => (
                      <tr key={row.id} style={{ borderBottom: "1px solid #1e2535" }}>
                        <td style={{ padding: "14px 18px" }}><div style={{ display: "flex", alignItems: "center", gap: 10 }}><div style={{ width: 30, height: 30, background: "linear-gradient(135deg,#6366f1,#a855f7)", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, fontWeight: "bold" }}>{row.name?.split(" ").map((n: string) => n[0]).join("").slice(0, 2)}</div><span style={{ fontWeight: 600, color: "white", fontSize: 13 }}>{row.name}</span></div></td>
                        <td style={{ padding: "14px 18px", fontSize: 12, color: "#94a3b8" }}>{row.role}</td>
                        <td style={{ padding: "14px 18px", fontSize: 13, color: "white" }}>{Number(row.shares).toLocaleString()}</td>
                        <td style={{ padding: "14px 18px" }}><div style={{ display: "flex", alignItems: "center", gap: 8 }}><div style={{ width: 80, height: 4, background: "#1e2535", borderRadius: 2 }}><div style={{ height: "100%", width: `${Math.min(100, row.pct)}%`, background: "linear-gradient(90deg,#6366f1,#a855f7)", borderRadius: 2 }} /></div><span style={{ fontSize: 12, color: "white" }}>{row.pct}%</span></div></td>
                        <td style={{ padding: "14px 18px", fontSize: 13, color: "#10b981" }}>${(row.shares * 0.30).toLocaleString()}</td>
                        <td style={{ padding: "14px 18px" }}><button onClick={() => setCapModal({ mode: "edit", row })} style={{ background: "none", border: "none", color: "#475569", cursor: "pointer", fontSize: 13 }}>✎ Edit</button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

const INVESTOR_TYPES = ["Angel", "VC", "Family Office", "Syndicate", "Corporate", "Accelerator", "Friend & Family", "Other"];

function AddInvestorForm({ onSave, onCancel }: any) {
  const [f, setF] = useState({ name: "", email: "", firm: "", type: "", status: "Cold", notes: "", amount: "" });
  const [err, setErr] = useState<Record<string,string>>({});
  const set = (k: string, v: string) => setF(p => ({ ...p, [k]: v }));
  const submit = () => { const e: Record<string,string> = {}; if (!f.name.trim()) e.name = "Required"; if (f.email && !f.email.includes("@")) e.email = "Valid email required"; if (Object.keys(e).length) { setErr(e); return; } onSave(f); };
  return (
    <div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
        {[["name", "Full name", "text", "e.g. Sarah Johnson"], ["email", "Email (optional)", "email", "e.g. sarah@sequoia.com"], ["firm", "Firm (optional)", "text", "e.g. Sequoia Capital"], ["amount", "Check size", "text", "e.g. $250,000"]].map(([k, label, type, ph]) => (
          <div key={k}><div style={{ fontSize: 13, color: "#94a3b8", marginBottom: 6 }}>{label}</div><input style={{ ...C.inp, borderColor: err[k] ? "#ef4444" : "#2d3748" }} value={(f as any)[k]} onChange={e => set(k, e.target.value)} placeholder={ph} type={type} />{err[k] && <div style={{ fontSize: 11, color: "#ef4444", marginTop: 3 }}>{err[k]}</div>}</div>
        ))}
      </div>
      <div style={{ marginTop: 14 }}>
        <div style={{ fontSize: 13, color: "#94a3b8", marginBottom: 8 }}>Investor type</div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
          {INVESTOR_TYPES.map(t => (
            <button key={t} onClick={() => set("type", t)} style={{ padding: "7px 14px", borderRadius: 20, fontSize: 12, cursor: "pointer", fontWeight: f.type === t ? 700 : 400, background: f.type === t ? "rgba(99,102,241,0.2)" : "#1a2236", border: `1px solid ${f.type === t ? "#6366f1" : "#2d3748"}`, color: f.type === t ? "#a5b4fc" : "#64748b" }}>{t}</button>
          ))}
        </div>
      </div>
      <div style={{ marginTop: 14 }}><div style={{ fontSize: 13, color: "#94a3b8", marginBottom: 6 }}>Status</div><div style={{ display: "flex", gap: 8 }}>{["Cold", "Warm", "Hot"].map(s => { const sc: Record<string,string> = { Hot: "#ef4444", Warm: "#f59e0b", Cold: "#475569" };   return <button key={s} onClick={() => set("status", s)} style={{ flex: 1, padding: "9px 0", borderRadius: 8, fontSize: 13, cursor: "pointer", fontWeight: f.status === s ? 700 : 400, background: f.status === s ? `${sc[s]}22` : "#1a2236", border: `1px solid ${f.status === s ? sc[s] : "#2d3748"}`, color: f.status === s ? sc[s] : "#64748b" }}>{s}</button>; })}</div></div>
      <div style={{ marginTop: 14 }}><div style={{ fontSize: 13, color: "#94a3b8", marginBottom: 6 }}>Initial notes (optional)</div><textarea value={f.notes} onChange={e => set("notes", e.target.value)} placeholder="How you met, their thesis..." style={{ ...C.inp, height: 80, resize: "vertical", fontFamily: "inherit" }} /></div>
      <div style={{ display: "flex", gap: 10, marginTop: 18 }}><button onClick={submit} style={{ ...C.grad, flex: 1, padding: 12 }}>Add Investor</button><button onClick={onCancel} style={{ ...C.ghost, flex: 1, textAlign: "center" }}>Cancel</button></div>
    </div>
  );
}

function FollowUpModal({ investor, user, onClose, onSave }: any) {
  const [msg, setMsg] = useState(`Hi ${investor.name?.split(" ")[0]},\n\nFollowing up on our recent conversation. We're moving quickly on this round and I'd love to reconnect.\n\nAre you available for a quick call this week?`);
  const [note, setNote] = useState("");
  const [newStatus, setNewStatus] = useState(investor.status);
  const [generating, setGenerating] = useState(false);
  const statusColor: Record<string,string> = { Hot: "#10b981", Warm: "#f59e0b", Cold: "#ef4444" };
  const generate = async () => {
    setGenerating(true);
    try {
      const res = await fetch("https://api.anthropic.com/v1/messages", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ model: "claude-sonnet-4-20250514", max_tokens: 400, system: "Write concise investor follow-up emails. No fluff. Sound human.", messages: [{ role: "user", content: `Follow-up to ${investor.name} at ${investor.firm}. Status: ${investor.status}. Company: ${user?.company} raising ${user?.raiseAmount}. Under 80 words.` }] }) });
      const data = await res.json();
      setMsg(data.content?.find((b: any) => b.type === "text")?.text || msg);
    } catch {}
    setGenerating(false);
  };
  return (
    <Modal title={`Follow Up — ${investor.name}`} onClose={onClose} width={560}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}><div style={{ fontSize: 13, color: "#94a3b8" }}>Message</div><div style={{ display: "flex", gap: 8 }}><button onClick={generate} disabled={generating} style={{ ...C.ghost, fontSize: 12, padding: "5px 10px" }}>{generating ? "Writing..." : "✦ AI Write"}</button><button onClick={() => navigator.clipboard?.writeText(msg)} style={{ ...C.ghost, fontSize: 12, padding: "5px 10px" }}>Copy</button></div></div>
      <textarea value={msg} onChange={e => setMsg(e.target.value)} style={{ ...C.inp, height: 160, resize: "vertical", fontFamily: "inherit", lineHeight: 1.6, marginBottom: 14 }} />
      <div style={{ marginBottom: 14 }}><div style={{ fontSize: 13, color: "#94a3b8", marginBottom: 6 }}>Log a note</div><input value={note} onChange={e => setNote(e.target.value)} placeholder="Had a call, they want deck, etc." style={C.inp} /></div>
      <div style={{ marginBottom: 18 }}><div style={{ fontSize: 13, color: "#94a3b8", marginBottom: 8 }}>Update status</div><div style={{ display: "flex", gap: 8 }}>{["Cold", "Warm", "Hot"].map(s => <button key={s} onClick={() => setNewStatus(s)} style={{ flex: 1, padding: "9px 0", borderRadius: 8, fontSize: 13, cursor: "pointer", fontWeight: newStatus === s ? 700 : 400, background: newStatus === s ? `${statusColor[s]}22` : "#1a2236", border: `1px solid ${newStatus === s ? statusColor[s] : "#2d3748"}`, color: newStatus === s ? statusColor[s] : "#64748b" }}>{s}</button>)}</div></div>
      <div style={{ display: "flex", gap: 10 }}><button onClick={() => onSave(investor.id, { status: newStatus, last_contact: new Date().toISOString(), follow_ups: (investor.follow_ups || 0) + 1, notes: note.trim() ? [...(investor.notes || []), { text: note.trim(), date: fmtDate() }] : investor.notes })} style={{ ...C.grad, flex: 1, padding: 12 }}>Save & Mark Sent</button><button onClick={onClose} style={{ ...C.ghost, flex: 1, textAlign: "center" }}>Cancel</button></div>
    </Modal>
  );
}

function InvestorDetailModal({ investor, onClose, onUpdate, onDelete }: any) {
  const [editing, setEditing] = useState(false);
  const [f, setF] = useState({ name: investor.name, email: investor.email, firm: investor.firm, status: investor.status, amount: investor.amount || "" });
  const statusColor: Record<string,string> = { Hot: "#10b981", Warm: "#f59e0b", Cold: "#ef4444" };
  const days = daysSince(investor.last_contact || investor.lastContact);
  return (
    <Modal title="Investor Details" onClose={onClose}>
      <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 20 }}>
        <div style={{ width: 48, height: 48, background: "linear-gradient(135deg,#6366f1,#a855f7)", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: "bold", fontSize: 16 }}>{investor.name?.split(" ").map((n: string) => n[0]).join("")}</div>
        <div style={{ flex: 1 }}><div style={{ fontWeight: 700, color: "white", fontSize: 16 }}>{investor.name}</div><div style={{ fontSize: 12, color: "#64748b" }}>{investor.firm} · {investor.email}</div></div>
        <span style={{ background: `${statusColor[investor.status]}22`, border: `1px solid ${statusColor[investor.status]}`, color: statusColor[investor.status], fontSize: 12, padding: "3px 12px", borderRadius: 20 }}>{investor.status}</span>
      </div>
      {editing ? (
        <div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 12 }}>{[["name", "Name"], ["email", "Email"], ["firm", "Firm"], ["amount", "Check size"]].map(([k, label]) => <div key={k}><div style={{ fontSize: 12, color: "#94a3b8", marginBottom: 5 }}>{label}</div><input style={C.inp} value={(f as any)[k]} onChange={e => setF(p => ({ ...p, [k]: e.target.value }))} /></div>)}</div>
          <div style={{ marginBottom: 14 }}><div style={{ fontSize: 12, color: "#94a3b8", marginBottom: 6 }}>Status</div><div style={{ display: "flex", gap: 8 }}>{["Cold", "Warm", "Hot"].map(s => <button key={s} onClick={() => setF(p => ({ ...p, status: s }))} style={{ flex: 1, padding: "8px 0", borderRadius: 8, fontSize: 12, cursor: "pointer", background: f.status === s ? `${statusColor[s]}22` : "#1a2236", border: `1px solid ${f.status === s ? statusColor[s] : "#2d3748"}`, color: f.status === s ? statusColor[s] : "#64748b" }}>{s}</button>)}</div></div>
          <div style={{ display: "flex", gap: 8 }}><button onClick={() => { onUpdate(investor.id, f); setEditing(false); }} style={{ ...C.grad, flex: 1, padding: 10 }}>Save</button><button onClick={() => setEditing(false)} style={{ ...C.ghost, flex: 1, textAlign: "center" }}>Cancel</button></div>
        </div>
      ) : (
        <div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 10, marginBottom: 18 }}>{[["Follow-ups", investor.follow_ups || 0], ["Est. Check", investor.amount || "TBD"], ["Last Contact", days === 0 ? "Today" : `${days}d ago`]].map(([l, v]) => <div key={l as string} style={{ background: "#0d1117", borderRadius: 10, padding: 12, textAlign: "center" }}><div style={{ fontSize: 11, color: "#64748b" }}>{l}</div><div style={{ fontSize: 16, fontWeight: 700, color: "white", marginTop: 3 }}>{v}</div></div>)}</div>
          {investor.notes?.length > 0 && <div style={{ background: "#0d1117", borderRadius: 10, padding: 12, marginBottom: 16 }}><div style={{ fontSize: 12, color: "#64748b", marginBottom: 8 }}>Activity log</div>{investor.notes.map((n: any, i: number) => <div key={i} style={{ display: "flex", gap: 10, marginBottom: 6 }}><div style={{ fontSize: 11, color: "#475569", minWidth: 70 }}>{n.date}</div><div style={{ fontSize: 12, color: "#94a3b8" }}>{n.text}</div></div>)}</div>}
          <div style={{ display: "flex", gap: 8 }}><button onClick={() => setEditing(true)} style={{ ...C.ghost, flex: 1, textAlign: "center" }}>Edit</button><button onClick={() => { onDelete(investor.id); onClose(); }} style={{ ...C.danger, flex: 1, textAlign: "center" }}>Remove</button></div>
        </div>
      )}
    </Modal>
  );
}

function PipelineForm({ initial, onSave, onDelete, onCancel }: any) {
  const [f, setF] = useState({ name: "", amount: "", stage: "Outreach", prob: "Medium", ...initial });
  const [err, setErr] = useState<Record<string,string>>({});
  const submit = () => { const e: Record<string,string> = {}; if (!f.name?.trim()) e.name = "Required"; if (!f.amount?.trim()) e.amount = "Required"; if (Object.keys(e).length) { setErr(e); return; } onSave(f); };
  return (
    <div style={{ padding: 22 }}>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 12 }}>
        <div><div style={{ fontSize: 13, color: "#94a3b8", marginBottom: 6 }}>Investor / Firm</div><input style={{ ...C.inp, borderColor: err.name ? "#ef4444" : "#2d3748" }} value={f.name} onChange={e => setF((p: any) => ({ ...p, name: e.target.value }))} placeholder="Sequoia Capital" />{err.name && <div style={{ fontSize: 11, color: "#ef4444", marginTop: 3 }}>{err.name}</div>}</div>
        <div><div style={{ fontSize: 13, color: "#94a3b8", marginBottom: 6 }}>Check size</div><input style={{ ...C.inp, borderColor: err.amount ? "#ef4444" : "#2d3748" }} value={f.amount} onChange={e => setF((p: any) => ({ ...p, amount: e.target.value }))} placeholder="$250K" />{err.amount && <div style={{ fontSize: 11, color: "#ef4444", marginTop: 3 }}>{err.amount}</div>}</div>
      </div>
      <div style={{ marginBottom: 12 }}><div style={{ fontSize: 13, color: "#94a3b8", marginBottom: 6 }}>Stage</div><div style={{ display: "grid", gridTemplateColumns: "repeat(5,1fr)", gap: 5 }}>{STAGES.map(s => <button key={s} onClick={() => setF((p: any) => ({ ...p, stage: s }))} style={{ padding: "7px 0", borderRadius: 8, fontSize: 10, cursor: "pointer", fontWeight: f.stage === s ? 700 : 400, background: f.stage === s ? `${STAGE_COLORS[s]}22` : "#1a2236", border: `1px solid ${f.stage === s ? STAGE_COLORS[s] : "#2d3748"}`, color: f.stage === s ? STAGE_COLORS[s] : "#64748b" }}>{s}</button>)}</div></div>
      <div style={{ marginBottom: 18 }}><div style={{ fontSize: 13, color: "#94a3b8", marginBottom: 8 }}>Close probability</div><div style={{ display: "flex", gap: 8 }}>{PROB_LEVELS.map(p => <button key={p.label} onClick={() => setF((prev: any) => ({ ...prev, prob: p.label }))} style={{ flex: 1, padding: "10px 0", borderRadius: 8, fontSize: 13, cursor: "pointer", fontWeight: f.prob === p.label ? 700 : 400, background: f.prob === p.label ? `${p.color}22` : "#1a2236", border: `1px solid ${f.prob === p.label ? p.color : "#2d3748"}`, color: f.prob === p.label ? p.color : "#64748b" }}>{p.label}</button>)}</div></div>
      <div style={{ display: "flex", gap: 10 }}><button onClick={submit} style={{ ...C.grad, flex: 1, padding: 12 }}>{initial?.id ? "Save Changes" : "Add Deal"}</button><button onClick={onCancel} style={{ ...C.ghost, flex: 1, textAlign: "center" }}>Cancel</button></div>
      {onDelete && <button onClick={() => onDelete(f.id)} style={{ ...C.danger, width: "100%", textAlign: "center", marginTop: 10, padding: 10 }}>Delete Deal</button>}
    </div>
  );
}

function CapForm({ initial, onSave, onDelete, onCancel }: any) {
  const [f, setF] = useState({ name: "", role: "", shares: "", ...initial });
  return (
    <div>
      {[["name", "Name", "text", "Jane Investor"], ["role", "Role", "text", "Lead Investor"], ["shares", "Number of shares", "number", "100000"]].map(([k, label, type, ph]) => (
        <div key={k} style={{ marginBottom: 14 }}><div style={{ fontSize: 13, color: "#94a3b8", marginBottom: 6 }}>{label}</div><input type={type} style={C.inp} value={(f as any)[k]} onChange={e => setF((p: any) => ({ ...p, [k]: e.target.value }))} placeholder={ph} /></div>
      ))}
      <div style={{ display: "flex", gap: 10, marginTop: 18 }}><button onClick={() => onSave(f)} style={{ ...C.grad, flex: 1, padding: 12 }}>{initial?.id ? "Save" : "Add Stakeholder"}</button><button onClick={onCancel} style={{ ...C.ghost, flex: 1, textAlign: "center" }}>Cancel</button></div>
      {onDelete && <button onClick={onDelete} style={{ ...C.danger, width: "100%", textAlign: "center", marginTop: 10, padding: 10 }}>Delete Stakeholder</button>}
    </div>
  );
}

function AuraChat({ founderData }: any) {
  const [msgs, setMsgs] = useState([{ role: "assistant", content: "Hey, I'm Aura. Ask me anything about your raise, investor strategy, or how to improve your score." }]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const send = async (text?: string) => {
    const msg = text || input; if (!msg.trim() || loading) return;
    const next = [...msgs, { role: "user", content: msg }]; setMsgs(next); setInput(""); setLoading(true);
    try {
      const res = await fetch("https://api.anthropic.com/v1/messages", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ model: "claude-sonnet-4-20250514", max_tokens: 1000, system: `You are Aura, an AI capital advisor inside Elevatum. Founder data: ${JSON.stringify(founderData)}. Be direct, strategic, concise.`, messages: next.map(m => ({ role: m.role, content: m.content })) }) });
      const data = await res.json();
      setMsgs([...next, { role: "assistant", content: data.content?.find((b: any) => b.type === "text")?.text || "Something went wrong." }]);
    } catch { setMsgs([...next, { role: "assistant", content: "Network error." }]); }
    setLoading(false);
  };
  return (
    <div style={{ display: "flex", flexDirection: "column", height: 460 }}>
      <div style={{ flex: 1, overflowY: "auto", display: "flex", flexDirection: "column", gap: 10, paddingBottom: 8 }}>
        {msgs.map((m, i) => <div key={i} style={{ display: "flex", justifyContent: m.role === "user" ? "flex-end" : "flex-start", gap: 8 }}>{m.role === "assistant" && <div style={{ width: 26, height: 26, background: "linear-gradient(135deg,#6366f1,#a855f7)", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, flexShrink: 0, marginTop: 2 }}>✦</div>}<div style={{ maxWidth: "76%", padding: "10px 13px", borderRadius: m.role === "user" ? "12px 12px 4px 12px" : "12px 12px 12px 4px", background: m.role === "user" ? "linear-gradient(135deg,#6366f1,#a855f7)" : "#1e2535", color: "white", fontSize: 13, lineHeight: 1.65, whiteSpace: "pre-wrap" }}>{m.content}</div></div>)}
        {loading && <div style={{ display: "flex", gap: 8 }}><div style={{ width: 26, height: 26, background: "linear-gradient(135deg,#6366f1,#a855f7)", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11 }}>✦</div><div style={{ background: "#1e2535", padding: "10px 13px", borderRadius: "12px 12px 12px 4px", color: "#64748b", fontSize: 13 }}>Thinking...</div></div>}
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 10 }}>
        {["What is my biggest gap?", "How do I get warm intros?", "How do I get to 800+?", "What investors should I target?"].map((p, i) => <button key={i} onClick={() => send(p)} style={{ fontSize: 11, color: "#a5b4fc", padding: "5px 9px", background: "rgba(99,102,241,0.06)", borderRadius: 6, cursor: "pointer", border: "1px solid rgba(99,102,241,0.1)" }}>{p}</button>)}
      </div>
      <div style={{ display: "flex", gap: 10, borderTop: "1px solid #1e2535", paddingTop: 12 }}>
        <input value={input} onChange={e => setInput(e.target.value)} onKeyDown={e => e.key === "Enter" && send()} placeholder="Ask Aura anything..." style={C.inp} />
        <button onClick={() => send()} style={C.grad}>Send</button>
      </div>
    </div>
  );
}

function InvestorProfile({ user, domains }: any) {
  const overall = calcOverall(domains); const band = getBand(overall); const [copied, setCopied] = useState(false);
  return (
    <div style={{ maxWidth: 660 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18 }}>
        <div><div style={{ fontWeight: 700, color: "white" }}>Your Investor Profile</div><div style={{ fontSize: 12, color: "#64748b" }}>What investors see when you share your link</div></div>
        <button onClick={() => { navigator.clipboard?.writeText(`https://elevatum.io/p/${user.company?.toLowerCase().replace(/\s+/g, "-")}`); setCopied(true); setTimeout(() => setCopied(false), 2000); }} style={C.grad}>{copied ? "Copied!" : "Copy Link"}</button>
      </div>
      <div style={{ background: "#111827", border: "1px solid #1e2535", borderRadius: 16, overflow: "hidden" }}>
        <div style={{ background: "linear-gradient(135deg,#1e1b4b,#312e81)", padding: 26 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <div style={{ width: 52, height: 52, background: "linear-gradient(135deg,#6366f1,#a855f7)", borderRadius: 10, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20, fontWeight: "bold" }}>{user.company?.[0] || "E"}</div>
            <div><div style={{ fontSize: 20, fontWeight: 700, color: "white" }}>{user.company}</div><div style={{ fontSize: 12, color: "#a5b4fc" }}>{user.sector} · Pre-seed</div></div>
            <div style={{ marginLeft: "auto", background: "rgba(16,185,129,0.15)", border: "1px solid rgba(16,185,129,0.3)", color: "#10b981", padding: "5px 12px", borderRadius: 20, fontSize: 12 }}>Raising {fmtMoney(user.raiseAmount)}</div>
          </div>
        </div>
        <div style={{ padding: 22 }}>
          <div style={{ fontSize: 13, color: "#94a3b8", lineHeight: 1.7, marginBottom: 18 }}>{user.bio || "Building something great."}</div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 10, marginBottom: 18 }}>          {[["Readiness Score", `${overall} / 1000`], ["Valuation", fmtMoney(user.valuation) || "TBD"], ["Target Raise", fmtMoney(user.raiseAmount)]].map(([l, v]) => <div key={l} style={{ background: "#0d1117", borderRadius: 10, padding: 12, textAlign: "center" }}><div style={{ fontSize: 11, color: "#64748b" }}>{l}</div><div style={{ fontSize: 15, fontWeight: 700, color: "white", marginTop: 3 }}>{v}</div></div>)}</div>
          <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 14px", background: "rgba(99,102,241,0.06)", borderRadius: 10, border: "1px solid rgba(99,102,241,0.15)", marginBottom: 18 }}><div style={{ width: 9, height: 9, borderRadius: "50%", background: band.color }} /><span style={{ fontSize: 13, fontWeight: 600, color: band.color }}>{band.label}</span></div>
          {Object.entries(domains).map(([d, s]) => <div key={d} style={{ marginBottom: 8 }}><div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, marginBottom: 3 }}><span style={{ color: "#94a3b8" }}>{d}</span><span style={{ color: COLORS[d], fontWeight: 600 }}>{s as number}</span></div><div style={{ height: 4, background: "#1e2535", borderRadius: 2 }}><div style={{ height: "100%", width: `${s}%`, background: COLORS[d], borderRadius: 2 }} /></div></div>)}
          <button style={{ ...C.grad, width: "100%", padding: 13, fontSize: 14, marginTop: 16 }}>Request a Meeting with {user.name}</button>
        </div>
      </div>
    </div>
  );
}