import React, { useEffect, useState } from 'react';
import {
  Clock,
  ShieldCheck,
  Users,
  CheckCircle2,
  AlertTriangle,
  Database,
  Zap,
  Lock,
  ArrowRight,
  ClipboardCheck,
  LogIn,
  LogOut,
  GraduationCap,
  KeyRound
} from 'lucide-react';

const API = import.meta.env.VITE_API_URL || (window.location.hostname === "localhost" ? "http://localhost:5050/api" : "https://campus-gear-court-checkout.onrender.com/api");

function formatCountdown(targetIso, nowMs) {
  if (!targetIso) return null;
  const diff = new Date(targetIso).getTime() - nowMs;
  if (diff <= 0) return '00:00 (Syncing...)';
  const totalSec = Math.floor(diff / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function getProgressPercent(targetIso, nowMs, demoMode, status) {
  if (!targetIso) return 0;
  const remaining = Math.max(0, new Date(targetIso).getTime() - nowMs);
  let totalWindowMs = 45 * 60 * 1000;
  if (status === 'PENDING_QUORUM' || status === 'RESERVED') {
    totalWindowMs = demoMode ? 15 * 1000 : 10 * 60 * 1000;
  } else if (status === 'CHECKED_OUT') {
    totalWindowMs = demoMode ? 30 * 1000 : 45 * 60 * 1000;
  }
  return Math.min(100, Math.max(4, Math.round((remaining / totalWindowMs) * 100)));
}

export default function App() {
  const [view, setView] = useState('home'); // 'home' | 'student' | 'attendant'
  const [students, setStudents] = useState([]);

  // Auth states
  const [loggedInStudent, setLoggedInStudent] = useState(null); // { usn, name }
  const [loginUsnInput, setLoginUsnInput] = useState('');
  const [attendantAuthed, setAttendantAuthed] = useState(false);
  const [attendantPin, setAttendantPin] = useState('');

  const [category, setCategory] = useState('ALL');
  const [studentResources, setStudentResources] = useState([]);
  const [myStatus, setMyStatus] = useState({ activeResource: null, cooldowns: [] });
  const [deskResources, setDeskResources] = useState([]);
  const [demoMode, setDemoMode] = useState(false);

  const [joinInputs, setJoinInputs] = useState({});
  const [feedback, setFeedback] = useState(null);
  const [nowMs, setNowMs] = useState(Date.now());

  useEffect(() => {
    const tick = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(tick);
  }, []);

  useEffect(() => {
    loadInitial();
    const poller = setInterval(() => refreshAll(), 2000);
    return () => clearInterval(poller);
  }, [loggedInStudent]);

  async function loadInitial() {
    try {
      const [stuRes, cfgRes] = await Promise.all([
        fetch(`${API}/students`),
        fetch(`${API}/config`)
      ]);
      const stuData = await stuRes.json();
      const cfgData = await cfgRes.json();
      setStudents(stuData);
      setDemoMode(cfgData.demoMode);
      if (stuData.length > 0 && !loginUsnInput) {
        setLoginUsnInput(stuData[0].usn);
      }
      refreshAll();
    } catch {
      setFeedback({ type: 'error', text: 'Backend offline. Make sure npm start is running.' });
    }
  }

  async function refreshAll(overrideUsn) {
    const activeUsn = overrideUsn || loggedInStudent?.usn;
    try {
      const [pubRes, deskRes] = await Promise.all([
        fetch(`${API}/student/resources`),
        fetch(`${API}/attendant/resources`)
      ]);
      setStudentResources(await pubRes.json());
      setDeskResources(await deskRes.json());

      if (activeUsn) {
        const myRes = await fetch(`${API}/student/my-status/${activeUsn}`);
        setMyStatus(await myRes.json());
      }
    } catch {
      // Handled by initial check
    }
  }

  function handleStudentLogin(e) {
    e.preventDefault();
    setFeedback(null);
    const cleaned = loginUsnInput.trim().toUpperCase();
    const matched = students.find(s => s.usn === cleaned);
    if (!matched) {
      setFeedback({
        type: 'error',
        text: 'USN not found in pre-loaded batch registry. Click "Load Day-One Data" or pick a listed USN.'
      });
      return;
    }
    setAttendantAuthed(false);
    setLoggedInStudent(matched);
    setFeedback({ type: 'info', text: `Welcome, ${matched.name} (${matched.usn}).` });
    refreshAll(matched.usn);
  }

  function handleStudentLogout() {
    setLoggedInStudent(null);
    setMyStatus({ activeResource: null, cooldowns: [] });
    setFeedback(null);
  }

  function handleAttendantLogin(e) {
    e.preventDefault();
    setFeedback(null);
    if (attendantPin.trim() !== '1234') {
      setFeedback({ type: 'error', text: 'Invalid Sports Desk PIN. Use demo PIN: 1234' });
      return;
    }
    setLoggedInStudent(null);
    setMyStatus({ activeResource: null, cooldowns: [] });
    setAttendantAuthed(true);
    setAttendantPin('');
    setFeedback({ type: 'info', text: 'Sports Attendant Desk unlocked.' });
  }

  async function handleSeed() {
    const res = await fetch(`${API}/seed`, { method: 'POST' });
    const data = await res.json();
    setFeedback({ type: 'info', text: data.message });
    loadInitial();
  }

  async function toggleDemoMode() {
    const next = !demoMode;
    const res = await fetch(`${API}/config/demo-mode`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ demoMode: next })
    });
    const data = await res.json();
    setDemoMode(data.demoMode);
    setFeedback({
      type: 'info',
      text: data.demoMode
        ? 'Viva Demo Mode ON: 15s pickup/quorum lock, 30s play limit, 45s cooldown!'
        : 'Normal Campus Timers ON: 10m pickup lock, 45m play limit, 2h cooldown.'
    });
  }

  async function handleReserve(resourceCode) {
    if (!loggedInStudent) return;
    setFeedback(null);
    const res = await fetch(`${API}/student/reserve`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ usn: loggedInStudent.usn, resourceCode })
    });
    const data = await res.json();
    if (!res.ok) setFeedback({ type: 'error', text: data.error });
    else {
      setFeedback({ type: 'info', text: data.message });
      refreshAll();
    }
  }

  async function handleJoinCourt(resourceCode) {
    if (!loggedInStudent) return;
    setFeedback(null);
    const code = joinInputs[resourceCode] || '';
    const res = await fetch(`${API}/student/join-court`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ usn: loggedInStudent.usn, resourceCode, joinCode: code })
    });
    const data = await res.json();
    if (!res.ok) setFeedback({ type: 'error', text: data.error });
    else {
      setFeedback({ type: 'info', text: data.message });
      setJoinInputs(prev => ({ ...prev, [resourceCode]: '' }));
      refreshAll();
    }
  }

  async function handleHandover(resourceCode) {
    setFeedback(null);
    const res = await fetch(`${API}/attendant/handover`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ resourceCode })
    });
    const data = await res.json();
    if (!res.ok) setFeedback({ type: 'error', text: data.error });
    else {
      setFeedback({ type: 'info', text: data.message });
      refreshAll();
    }
  }

  async function handleReturn(resourceCode) {
    setFeedback(null);
    const res = await fetch(`${API}/attendant/return`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ resourceCode })
    });
    const data = await res.json();
    if (!res.ok) setFeedback({ type: 'error', text: data.error });
    else {
      setFeedback({ type: 'info', text: data.message });
      refreshAll();
    }
  }

  // Live metrics for Home Page
  const freeGear = studentResources.filter(r => r.category === 'Sports Gear' && r.status === 'FREE').length;
  const totalGear = studentResources.filter(r => r.category === 'Sports Gear').length;
  const freeGym = studentResources.filter(r => r.category === 'Gym Station' && r.status === 'FREE').length;
  const totalGym = studentResources.filter(r => r.category === 'Gym Station').length;
  const freeCourts = studentResources.filter(r => r.category === 'Playground Court' && r.status === 'FREE').length;
  const totalCourts = studentResources.filter(r => r.category === 'Playground Court').length;
  const overdueCount = studentResources.filter(r => r.status === 'OVERDUE').length;

  const filteredResources =
    category === 'ALL'
      ? studentResources
      : studentResources.filter(r => r.category === category);

  const pendingPickups = deskResources.filter(
    r => r.computedStatus === 'RESERVED' || r.computedStatus === 'PENDING_QUORUM'
  );
  const activeCheckouts = deskResources.filter(
    r => r.computedStatus === 'CHECKED_OUT' || r.computedStatus === 'OVERDUE'
  );

  return (
    <div className="app-shell">
      {/* STICKY TOP NAVBAR */}
      <nav className="navbar">
        <div className="navbar-inner">
          <div className="brand" onClick={() => setView('home')}>
            <div className="brand-icon">CG</div>
            <div className="brand-text">
              <h1>Campus Gear & Court Checkout Board</h1>
              <span>Atria Institute of Technology • Time-Boxed Slot Escrow</span>
            </div>
          </div>

          <div className="nav-actions">
            <button
              className={`btn ${demoMode ? 'btn-demo-on' : ''}`}
              onClick={toggleDemoMode}
              title="Toggle between normal campus timers and fast viva demo timers"
            >
              <Zap size={15} />
              {demoMode ? 'Demo Timers: ON' : 'Normal Timers'}
            </button>

            <button className="btn" onClick={handleSeed}>
              <Database size={15} />
              {studentResources.length === 0 ? 'Load Day-One Data' : 'Reset Data'}
            </button>

            <div className="nav-pills">
              <button
                className={`nav-pill ${view === 'home' ? 'active' : ''}`}
                onClick={() => setView('home')}
              >
                Home
              </button>
              <button
                className={`nav-pill ${view === 'student' ? 'active' : ''}`}
                onClick={() => setView('student')}
              >
                <GraduationCap size={15} />
                {loggedInStudent ? loggedInStudent.usn : 'Student Login'}
              </button>
              <button
                className={`nav-pill ${view === 'attendant' ? 'active' : ''}`}
                onClick={() => setView('attendant')}
              >
                <KeyRound size={14} />
                {attendantAuthed ? 'Attendant Desk' : 'Attendant Login'}
              </button>
            </div>
          </div>
        </div>
      </nav>

      <main className="container">
        {feedback && (
          <div className={`toast ${feedback.type === 'error' ? 'toast-error' : 'toast-info'}`}>
            {feedback.type === 'error' ? <AlertTriangle size={17} /> : <CheckCircle2 size={17} />}
            {feedback.text}
          </div>
        )}

        {/* ==================== 1. HOME PAGE ==================== */}
        {view === 'home' && (
          <>
            <section className="hero">
              <div className="hero-badge">
                <ShieldCheck size={15} /> Atria Institute of Technology • Campus Sports & Gym Desk
              </div>
              <h2>Fair, Time-Boxed Access to Every Kit, Gym Rack & Court.</h2>
              <p>
                No more endless hoarding of cricket kits, gym benches, or turf nets. Sign in with your
                pre-loaded batch USN, claim a 45-minute slot or 4-player court code, and track live availability.
              </p>
              <div className="hero-cta">
                <button className="hero-btn-light" onClick={() => setView('student')}>
                  {loggedInStudent ? 'Go to My Student Board' : 'Student USN Login'} <ArrowRight size={17} />
                </button>
                <button className="hero-btn-outline" onClick={() => setView('attendant')}>
                  <ClipboardCheck size={17} /> Sports Attendant Desk
                </button>
              </div>
            </section>

            {/* LIVE FACILITY AVAILABILITY METERS */}
            <div className="stats-grid">
              <div className="stat-card">
                <div className="stat-label">Sports Gear Available</div>
                <div className="stat-value">{freeGear} / {totalGear}</div>
                <div className="stat-sub">Cricket kits, footballs & rackets</div>
              </div>
              <div className="stat-card">
                <div className="stat-label">Gym Stations Free</div>
                <div className="stat-value">{freeGym} / {totalGym}</div>
                <div className="stat-sub">Benches, squat rack & cables</div>
              </div>
              <div className="stat-card">
                <div className="stat-label">Playground Courts Open</div>
                <div className="stat-value">{freeCourts} / {totalCourts}</div>
                <div className="stat-sub">Requires 4-player squad quorum</div>
              </div>
              <div className="stat-card">
                <div className="stat-label">Active Overdue Flags</div>
                <div className="stat-value" style={{ color: overdueCount > 0 ? '#dc2626' : '#059669' }}>
                  {overdueCount}
                </div>
                <div className="stat-sub" style={{ color: overdueCount > 0 ? '#dc2626' : '#64748b' }}>
                  {overdueCount > 0 ? 'Accounts blocked until return' : 'All sessions within 45m limit'}
                </div>
              </div>
            </div>

            {/* 4-STEP STATE MACHINE WORKFLOW */}
            <h3 className="section-title">How the Escrow Loop Works</h3>
            <p className="section-sub">
              Every asset moves through strict server-enforced states so no single group can monopolize campus facilities.
            </p>

            <div className="steps-grid">
              <div className="step-card">
                <div className="step-num">1</div>
                <h3>Student USN Sign-In & Hold</h3>
                <p>
                  Sign in with your pre-loaded batch USN and reserve a free item—or generate a 4-digit Join Code
                  for a playground court. Unclaimed holds auto-release in 10 minutes.
                </p>
              </div>
              <div className="step-card">
                <div className="step-num">2</div>
                <h3>Desk Handover / Check-In</h3>
                <p>
                  Arrive at the sports room counter before the lock expires. The attendant verifies your USN
                  and starts your 45-minute play or workout timer.
                </p>
              </div>
              <div className="step-card">
                <div className="step-num">3</div>
                <h3>Server-Clock Overdue Lock</h3>
                <p>
                  If 45 minutes pass without return, the server automatically computes OVERDUE status and
                  blocks your USN from booking anything else on campus.
                </p>
              </div>
              <div className="step-card">
                <div className="step-num">4</div>
                <h3>2-Hour Anti-Hogging Cooldown</h3>
                <p>
                  Once returned to the desk, the item returns to FREE—while all participants enter a 2-hour
                  cooldown on that same asset so other batches get their turn.
                </p>
              </div>
            </div>
          </>
        )}

        {/* ==================== 2. STUDENT PORTAL (LOGIN + BOARD) ==================== */}
        {view === 'student' && !loggedInStudent && (
          <div className="auth-wrapper">
            <form className="auth-card" onSubmit={handleStudentLogin}>
              <div className="auth-icon">
                <GraduationCap size={26} />
              </div>
              <h2>Student Portal Sign In</h2>
              <p>
                Enter or select your pre-loaded Atria Batch USN to reserve sports gear, gym stations, or join a 4-player court squad.
              </p>

              <div className="form-group">
                <label className="form-label">Select Pre-Loaded Batch USN</label>
                <select
                  value={loginUsnInput}
                  onChange={e => setLoginUsnInput(e.target.value)}
                >
                  {students.length === 0 && (
                    <option value="">No USNs loaded — click "Load Day-One Data" above</option>
                  )}
                  {students.map(s => (
                    <option key={s.usn} value={s.usn}>
                      {s.usn} — {s.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Or Type USN Manually</label>
                <input
                  type="text"
                  placeholder="e.g. 1AT24CS068"
                  value={loginUsnInput}
                  onChange={e => setLoginUsnInput(e.target.value)}
                />
                {students.length > 0 && (
                  <div className="quick-usn-chips">
                    {students.slice(0, 4).map(s => (
                      <button
                        type="button"
                        key={s.usn}
                        className="usn-chip"
                        onClick={() => setLoginUsnInput(s.usn)}
                      >
                        {s.usn}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <button type="submit" className="btn btn-primary btn-full">
                <LogIn size={17} /> Sign In to Booking Board
              </button>

              <div style={{ marginTop: 16, fontSize: '0.8rem', color: '#64748b', display: 'flex', alignItems: 'center', gap: 6 }}>
                <ShieldCheck size={15} color="#059669" />
                Zero self-registration: verified directly against the campus USN roster.
              </div>
            </form>
          </div>
        )}

        {view === 'student' && loggedInStudent && (
          <>
            <div className="session-banner">
              <div className="student-identity">
                <div className="avatar-circle">
                  {loggedInStudent.name.slice(0, 2).toUpperCase()}
                </div>
                <div>
                  <div style={{ fontWeight: 800, fontSize: '1.02rem' }}>{loggedInStudent.name}</div>
                  <div style={{ fontSize: '0.82rem', color: '#475569', fontWeight: 600 }}>
                    USN: {loggedInStudent.usn} • Blind-Spot Privacy Active
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 12 }}>
                {myStatus.activeResource ? (
                  <div className="active-pill">
                    <strong>Active Hold:</strong> {myStatus.activeResource.name} ({myStatus.activeResource.status})
                    {myStatus.activeResource.joinCode && (
                      <span style={{ marginLeft: 10, background: '#1d4ed8', color: '#fff', padding: '3px 9px', borderRadius: 6, fontWeight: 700 }}>
                        Squad Code: {myStatus.activeResource.joinCode} ({myStatus.activeResource.joinedCount}/{myStatus.activeResource.requiredPlayers})
                      </span>
                    )}
                  </div>
                ) : (
                  <span style={{ fontSize: '0.84rem', color: '#059669', fontWeight: 600 }}>
                    ✓ Eligible to reserve 1 resource
                  </span>
                )}

                <button className="btn" onClick={handleStudentLogout}>
                  <LogOut size={15} /> Switch Student
                </button>
              </div>
            </div>

            <div className="tabs">
              {['ALL', 'Sports Gear', 'Gym Station', 'Playground Court'].map(cat => (
                <button
                  key={cat}
                  className={`tab ${category === cat ? 'active' : ''}`}
                  onClick={() => setCategory(cat)}
                >
                  {cat === 'ALL' ? 'All Campus Resources' : cat}
                </button>
              ))}
            </div>

            <div className="grid">
              {filteredResources.map(item => {
                const countdown = formatCountdown(item.expiresOrAvailableAt, nowMs);
                const progress = getProgressPercent(item.expiresOrAvailableAt, nowMs, demoMode, item.status);
                const isCourt = item.requiredPlayers > 1;
                const onCooldown = myStatus.cooldowns.find(c => c.resourceCode === item.code);

                return (
                  <div key={item.code} className={`card ${item.status === 'OVERDUE' ? 'overdue' : ''}`}>
                    <div>
                      <div className="card-header">
                        <div>
                          <span className="code-tag">{item.code} • {item.category}</span>
                          <h3 className="card-title">{item.name}</h3>
                        </div>
                        <span className={`badge badge-${item.status}`}>{item.status.replace('_', ' ')}</span>
                      </div>

                      {isCourt && (
                        <div style={{ marginTop: 10, fontSize: '0.83rem', color: '#475569', display: 'flex', alignItems: 'center', gap: 6 }}>
                          <Users size={15} />
                          Quorum: <strong>{item.joinedCount}/{item.requiredPlayers}</strong> Players Confirmed
                        </div>
                      )}
                    </div>

                    {item.status !== 'FREE' && (
                      <div className="timer-box">
                        <div className="timer-row">
                          <Clock size={15} />
                          {item.status === 'PENDING_QUORUM' && (
                            <span>Squad lock expires in: <strong>{countdown}</strong></span>
                          )}
                          {item.status === 'RESERVED' && (
                            <span>Desk pickup closes in: <strong>{countdown}</strong></span>
                          )}
                          {item.status === 'CHECKED_OUT' && (
                            <span>Session ends in: <strong>{countdown}</strong></span>
                          )}
                          {item.status === 'OVERDUE' && (
                            <span style={{ color: '#b91c1c', fontWeight: 700 }}>
                              OVERDUE — Return to desk immediately
                            </span>
                          )}
                        </div>
                        {item.status !== 'OVERDUE' && (
                          <div className="progress-track">
                            <div className="progress-fill" style={{ width: `${progress}%` }} />
                          </div>
                        )}
                      </div>
                    )}

                    {item.status === 'FREE' && (
                      onCooldown ? (
                        <div className="timer-box" style={{ color: '#92400e', background: '#fffbeb', borderColor: '#fde68a' }}>
                          <div className="timer-row">
                            <Lock size={14} />
                            Cooldown active until {new Date(onCooldown.expiresAt).toLocaleTimeString()}
                          </div>
                        </div>
                      ) : (
                        <button className="btn btn-primary" onClick={() => handleReserve(item.code)}>
                          {isCourt ? 'Start 4-Player Court Hold' : 'Reserve for 45-Min Session'}
                        </button>
                      )
                    )}

                    {item.status === 'PENDING_QUORUM' && (
                      <div style={{ display: 'flex', gap: 8 }}>
                        <input
                          type="text"
                          maxLength={4}
                          placeholder="4-digit Code"
                          style={{ width: '130px' }}
                          value={joinInputs[item.code] || ''}
                          onChange={e =>
                            setJoinInputs(prev => ({ ...prev, [item.code]: e.target.value }))
                          }
                        />
                        <button className="btn btn-success" onClick={() => handleJoinCourt(item.code)}>
                          Join Squad ({item.joinedCount}/4)
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </>
        )}

        {/* ==================== 3. ATTENDANT DESK (LOGIN + CONSOLE) ==================== */}
        {view === 'attendant' && !attendantAuthed && (
          <div className="auth-wrapper">
            <form className="auth-card" onSubmit={handleAttendantLogin}>
              <div className="auth-icon" style={{ background: '#f1f5f9', color: '#0f172a' }}>
                <KeyRound size={26} />
              </div>
              <h2>Sports Attendant Desk Login</h2>
              <p>
                Authorized sports room staff only. Unlock the counter console to verify student USNs, issue kits, and clear returns.
              </p>

              <div className="form-group">
                <label className="form-label">Attendant Desk PIN</label>
                <input
                  type="password"
                  maxLength={6}
                  placeholder="Enter 4-digit Desk PIN (Demo: 1234)"
                  value={attendantPin}
                  onChange={e => setAttendantPin(e.target.value)}
                />
                <div className="quick-usn-chips">
                  <button
                    type="button"
                    className="usn-chip"
                    onClick={() => setAttendantPin('1234')}
                  >
                    Auto-fill Demo PIN: 1234
                  </button>
                </div>
              </div>

              <button type="submit" className="btn btn-dark btn-full">
                <LogIn size={17} /> Unlock Attendant Console
              </button>
            </form>
          </div>
        )}

        {view === 'attendant' && attendantAuthed && (
          <>
            <div className="session-banner">
              <div>
                <div style={{ fontWeight: 800, fontSize: '1.05rem' }}>Sports Room & Turf Counter Console</div>
                <div style={{ fontSize: '0.82rem', color: '#475569' }}>
                  Full USN visibility enabled for physical ID verification and overdue enforcement.
                </div>
              </div>
              <button className="btn" onClick={() => setAttendantAuthed(false)}>
                <Lock size={15} /> Lock Desk Console
              </button>
            </div>

            <div className="desk-grid">
              <div className="desk-col">
                <h2>
                  <span>1. Pending Handovers & Court Check-Ins</span>
                  <span className="badge badge-RESERVED">{pendingPickups.length}</span>
                </h2>
                {pendingPickups.length === 0 && (
                  <p style={{ fontSize: '0.88rem', color: '#64748b' }}>No pending pickups at the counter.</p>
                )}
                {pendingPickups.map(r => (
                  <div key={r.code} className="desk-item">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <strong>{r.code} — {r.name}</strong>
                      <span className={`badge badge-${r.computedStatus}`}>{r.computedStatus}</span>
                    </div>
                    <div style={{ fontSize: '0.84rem', color: '#334155' }}>
                      Leader USN: <strong>{r.leaderUsn}</strong> • Squad: {r.memberUsns.join(', ')}
                    </div>
                    <div style={{ fontSize: '0.82rem', color: '#64748b' }}>
                      Auto-releases in: <strong>{formatCountdown(r.deadline, nowMs)}</strong>
                    </div>
                    {r.computedStatus === 'RESERVED' ? (
                      <button className="btn btn-primary" onClick={() => handleHandover(r.code)}>
                        <CheckCircle2 size={15} />
                        Confirm Physical Handover / Gate Check-In
                      </button>
                    ) : (
                      <span style={{ fontSize: '0.82rem', color: '#92400e', fontWeight: 500 }}>
                        Waiting for {r.requiredPlayers - r.memberUsns.length} more teammate(s) to enter Join Code {r.joinCode}
                      </span>
                    )}
                  </div>
                ))}
              </div>

              <div className="desk-col">
                <h2>
                  <span>2. Active Sessions & Overdue Alerts</span>
                  <span className="badge badge-CHECKED_OUT">{activeCheckouts.length}</span>
                </h2>
                {activeCheckouts.length === 0 && (
                  <p style={{ fontSize: '0.88rem', color: '#64748b' }}>All equipment and courts are currently free.</p>
                )}
                {activeCheckouts.map(r => {
                  const isOverdue = r.computedStatus === 'OVERDUE';
                  return (
                    <div key={r.code} className={`desk-item ${isOverdue ? 'overdue' : ''}`}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <strong>{r.code} — {r.name}</strong>
                        <span className={`badge badge-${r.computedStatus}`}>{r.computedStatus}</span>
                      </div>
                      <div style={{ fontSize: '0.84rem', color: '#334155' }}>
                        Holder USN(s): <strong>{r.memberUsns.join(', ')}</strong>
                      </div>
                      <div style={{ fontSize: '0.82rem', color: isOverdue ? '#b91c1c' : '#334155' }}>
                        {isOverdue ? (
                          <span style={{ display: 'flex', alignItems: 'center', gap: 5, fontWeight: 700 }}>
                            <AlertTriangle size={14} /> OVERDUE — Account blocked until returned
                          </span>
                        ) : (
                          <>Time Remaining: <strong>{formatCountdown(r.deadline, nowMs)}</strong></>
                        )}
                      </div>
                      <button
                        className={`btn ${isOverdue ? 'btn-danger' : 'btn-success'}`}
                        onClick={() => handleReturn(r.code)}
                      >
                        Mark Returned & Start Cooldown
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
