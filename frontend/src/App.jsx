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
  UserPlus,
  Award,
  Wrench,
  BarChart3,
  PlusCircle,
  BellRing,
  KeyRound
} from 'lucide-react';

const API =
  import.meta.env.VITE_API_URL ||
  (window.location.hostname === 'localhost'
    ? 'http://localhost:5050/api'
    : 'https://campus-gear-court-checkout.onrender.com/api');

function CountdownBadge({ targetTime, isOverdue }) {
  const [text, setText] = useState('--:--');

  useEffect(() => {
    if (!targetTime) return;
    const tick = () => {
      const diff = new Date(targetTime).getTime() - Date.now();
      const abs = Math.abs(diff);
      const mins = Math.floor(abs / 60000);
      const secs = Math.floor((abs % 60000) / 1000);
      const formatted = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
      setText(diff < 0 ? `-${formatted}` : formatted);
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [targetTime]);

  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-mono font-semibold ${
        isOverdue
          ? 'bg-red-100 text-red-700 border border-red-300 animate-pulse'
          : 'bg-amber-100 text-amber-800 border border-amber-300'
      }`}
    >
      <Clock className="w-3.5 h-3.5" />
      {text}
    </span>
  );
}

export default function App() {
  const [tab, setTab] = useState('home'); // home | student | attendant | analytics
  const [authSubMode, setAuthSubMode] = useState('login'); // login | register
  const [adminSubMode, setAdminSubMode] = useState('login'); // login | register

  const [students, setStudents] = useState([]);
  const [publicResources, setPublicResources] = useState([]);
  const [deskResources, setDeskResources] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [demoMode, setDemoMode] = useState(false);

  // Authenticated sessions
  const [studentUser, setStudentUser] = useState(null);
  const [myStatus, setMyStatus] = useState(null);
  const [adminUser, setAdminUser] = useState(null);

  // Student login & registration forms
  const [loginUsn, setLoginUsn] = useState('1AT24CS068');
  const [loginPassword, setLoginPassword] = useState('');
  const [regStudent, setRegStudent] = useState({
    usn: '',
    name: '',
    department: 'CSE',
    semester: '5th Sem',
    email: '',
    phone: '',
    password: ''
  });

  // Admin login & registration forms
  const [adminLoginForm, setAdminLoginForm] = useState({ staffId: 'DESK-01', pin: '1234' });
  const [regAdmin, setRegAdmin] = useState({
    staffId: '',
    name: '',
    role: 'Sports Coordinator',
    email: '',
    pin: '',
    inviteCode: ''
  });

  // Action inputs
  const [joinInputs, setJoinInputs] = useState({});
  const [otpInputs, setOtpInputs] = useState({});
  const [returnConditions, setReturnConditions] = useState({});
  const [returnNotes, setReturnNotes] = useState({});
  const [newAsset, setNewAsset] = useState({
    code: '',
    name: '',
    category: 'Sports Gear',
    requiredPlayers: 1
  });

  const [toast, setToast] = useState(null);
  const [backendOffline, setBackendOffline] = useState(false);

  const notify = (type, msg) => {
    setToast({ type, msg });
    setTimeout(() => setToast(null), 5000);
  };

  const loadAll = async () => {
    try {
      const [sRes, cRes, rRes, dRes, aRes] = await Promise.all([
        fetch(`${API}/students`),
        fetch(`${API}/config`),
        fetch(`${API}/student/resources`),
        fetch(`${API}/attendant/resources`),
        fetch(`${API}/analytics`)
      ]);
      if (!sRes.ok) throw new Error('Offline');
      setStudents(await sRes.json());
      const cfg = await cRes.json();
      setDemoMode(cfg.demoMode);
      setPublicResources(await rRes.json());
      setDeskResources(await dRes.json());
      if (aRes.ok) setAnalytics(await aRes.json());

      if (studentUser?.usn) {
        const myRes = await fetch(`${API}/student/my-status/${studentUser.usn}`);
        if (myRes.ok) {
          const statusData = await myRes.json();
          setMyStatus(statusData);
          if (statusData.student) setStudentUser(statusData.student);
        }
      }
      setBackendOffline(false);
    } catch {
      setBackendOffline(true);
    }
  };

  useEffect(() => {
    loadAll();
    const interval = setInterval(loadAll, 3000);
    return () => clearInterval(interval);
  }, [studentUser?.usn]);

  const handleSeed = async () => {
    const res = await fetch(`${API}/seed`, { method: 'POST' });
    const data = await res.json();
    notify('success', data.message);
    loadAll();
  };

  const toggleDemoMode = async () => {
    const res = await fetch(`${API}/config/demo-mode`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ demoMode: !demoMode })
    });
    const data = await res.json();
    setDemoMode(data.demoMode);
    notify('success', data.demoMode ? 'Demo Timers ON (15s pickup / 30s session)' : 'Normal Timers ON (10m pickup / 45m session)');
    loadAll();
  };

  /* ==================== AUTH HANDLERS ==================== */

  const handleStudentRegister = async e => {
    e.preventDefault();
    const res = await fetch(`${API}/auth/register-student`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(regStudent)
    });
    const data = await res.json();
    if (!res.ok) return notify('error', data.error);
    setStudentUser(data.student);
    setRegStudent({ usn: '', name: '', department: 'CSE', semester: '5th Sem', email: '', phone: '', password: '' });
    notify('success', data.message);
    loadAll();
  };

  const handleStudentLogin = async (e, demoUsn = null) => {
    if (e) e.preventDefault();
    const payload = demoUsn
      ? { usn: demoUsn, password: 'DEMO_BYPASS' }
      : { usn: loginUsn, password: loginPassword };
    const res = await fetch(`${API}/auth/login-student`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!res.ok) return notify('error', data.error);
    setStudentUser(data.student);
    notify('success', data.message);
    loadAll();
  };

  const handleAdminRegister = async e => {
    e.preventDefault();
    const res = await fetch(`${API}/auth/register-admin`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(regAdmin)
    });
    const data = await res.json();
    if (!res.ok) return notify('error', data.error);
    setAdminUser(data.admin);
    setRegAdmin({ staffId: '', name: '', role: 'Sports Coordinator', email: '', pin: '', inviteCode: '' });
    notify('success', data.message);
    loadAll();
  };

  const handleAdminLogin = async e => {
    e.preventDefault();
    const res = await fetch(`${API}/auth/login-admin`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(adminLoginForm)
    });
    const data = await res.json();
    if (!res.ok) return notify('error', data.error);
    setAdminUser(data.admin);
    notify('success', data.message);
    loadAll();
  };

  /* ==================== STUDENT & ADMIN ACTIONS ==================== */

  const handleReserve = async resourceCode => {
    const res = await fetch(`${API}/student/reserve`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ usn: studentUser.usn, resourceCode })
    });
    const data = await res.json();
    if (!res.ok) return notify('error', data.error);
    notify('success', data.message);
    loadAll();
  };

  const handleWaitlist = async resourceCode => {
    const res = await fetch(`${API}/student/waitlist`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ usn: studentUser.usn, resourceCode })
    });
    const data = await res.json();
    if (!res.ok) return notify('error', data.error);
    notify('success', data.message);
    loadAll();
  };

  const handleJoinCourt = async resourceCode => {
    const res = await fetch(`${API}/student/join-court`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        usn: studentUser.usn,
        resourceCode,
        joinCode: joinInputs[resourceCode] || ''
      })
    });
    const data = await res.json();
    if (!res.ok) return notify('error', data.error);
    notify('success', data.message);
    loadAll();
  };

  const handleHandover = async resourceCode => {
    const res = await fetch(`${API}/attendant/handover`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        resourceCode,
        pickupOtp: otpInputs[resourceCode] || '',
        adminActor: adminUser?.staffId || 'DESK-01'
      })
    });
    const data = await res.json();
    if (!res.ok) return notify('error', data.error);
    notify('success', data.message);
    loadAll();
  };

  const handleReturn = async resourceCode => {
    const res = await fetch(`${API}/attendant/return`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        resourceCode,
        condition: returnConditions[resourceCode] || 'Mint',
        maintenanceNote: returnNotes[resourceCode] || '',
        adminActor: adminUser?.staffId || 'DESK-01'
      })
    });
    const data = await res.json();
    if (!res.ok) return notify('error', data.error);
    notify('success', data.message);
    loadAll();
  };

  const handleAddResource = async e => {
    e.preventDefault();
    const res = await fetch(`${API}/attendant/add-resource`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...newAsset, adminActor: adminUser?.staffId || 'DESK-01' })
    });
    const data = await res.json();
    if (!res.ok) return notify('error', data.error);
    setNewAsset({ code: '', name: '', category: 'Sports Gear', requiredPlayers: 1 });
    notify('success', data.message);
    loadAll();
  };

  const handleClearMaintenance = async resourceCode => {
    const res = await fetch(`${API}/attendant/clear-maintenance`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ resourceCode, adminActor: adminUser?.staffId || 'DESK-01' })
    });
    const data = await res.json();
    if (!res.ok) return notify('error', data.error);
    notify('success', data.message);
    loadAll();
  };

  const gearList = publicResources.filter(r => r.category === 'Sports Gear');
  const gymList = publicResources.filter(r => r.category === 'Gym Station');
  const courtList = publicResources.filter(r => r.category === 'Playground Court');
  const overdueCount = deskResources.filter(r => r.computedStatus === 'OVERDUE').length;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans">
      {/* Top Navbar */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-900 text-white font-bold flex items-center justify-center shadow-sm">
              CG
            </div>
            <div>
              <h1 className="font-bold text-slate-900 leading-tight">
                Campus Gear & Court Checkout Board
              </h1>
              <p className="text-xs text-slate-500">
                Atria Institute of Technology • Smart Escrow, OTP Handover & Trust Engine
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={toggleDemoMode}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition ${
                demoMode
                  ? 'bg-amber-500 text-white border-amber-600'
                  : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
              }`}
            >
              <Zap className="w-3.5 h-3.5" />
              {demoMode ? 'Demo Timers (Fast)' : 'Normal Timers'}
            </button>

            <button
              onClick={handleSeed}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white text-slate-700 border border-slate-300 hover:bg-slate-100"
            >
              <Database className="w-3.5 h-3.5" />
              Load Day-One Data
            </button>

            <nav className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200">
              {[
                { id: 'home', label: 'Home' },
                { id: 'student', label: 'Student Portal', icon: GraduationCap },
                { id: 'attendant', label: 'Admin Desk', icon: ShieldCheck },
                { id: 'analytics', label: 'Analytics', icon: BarChart3 }
              ].map(item => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    onClick={() => setTab(item.id)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                      tab === item.id
                        ? 'bg-slate-900 text-white shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {Icon && <Icon className="w-3.5 h-3.5" />}
                    {item.label}
                  </button>
                );
              })}
            </nav>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-6 space-y-6">
        {backendOffline && (
          <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 shrink-0" />
            Backend waking up or offline. If on Render free tier, wait ~30 seconds and refresh.
          </div>
        )}

        {toast && (
          <div
            className={`p-3.5 rounded-xl border text-sm font-medium flex items-center gap-2 shadow-sm ${
              toast.type === 'error'
                ? 'bg-red-50 border-red-300 text-red-800'
                : 'bg-emerald-50 border-emerald-300 text-emerald-800'
            }`}
          >
            {toast.type === 'error' ? (
              <AlertTriangle className="w-4 h-4 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            )}
            <span>{toast.msg}</span>
          </div>
        )}

        {/* ==================== HOME TAB ==================== */}
        {tab === 'home' && (
          <div className="space-y-6">
            <section className="rounded-3xl bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 text-white p-8 md:p-10 shadow-lg">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-xs font-medium mb-4">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                Atria Institute of Technology • Smart Campus Sports Escrow
              </div>
              <h2 className="text-3xl md:text-4xl font-extrabold tracking-tight max-w-2xl">
                Fair, Time-Boxed Access with OTP Handover & Trust Scoring.
              </h2>
              <p className="text-slate-300 mt-3 max-w-2xl text-sm md:text-base leading-relaxed">
                Register with your institutional USN or Sports Admin ID. Claim 45-minute slots, unlock 4-player court quorums, join FIFO waitlists, and build your 100-point Fairness Trust Score.
              </p>

              <div className="flex flex-wrap gap-3 mt-6">
                <button
                  onClick={() => {
                    setAuthSubMode('login');
                    setTab('student');
                  }}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white text-slate-900 font-bold text-sm hover:bg-slate-100"
                >
                  Student Login / Register <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  onClick={() => {
                    setAdminSubMode('login');
                    setTab('attendant');
                  }}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white/10 border border-white/20 text-white font-semibold text-sm hover:bg-white/20"
                >
                  <ClipboardCheck className="w-4 h-4" />
                  Sports Admin Desk & Registration
                </button>
              </div>
            </section>

            {/* Live Counters */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Sports Gear Available</p>
                <p className="text-3xl font-extrabold mt-2">
                  {gearList.filter(i => i.status === 'FREE').length} / {gearList.length}
                </p>
                <p className="text-xs text-emerald-600 font-medium mt-1">Cricket kits, footballs & rackets</p>
              </div>

              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Gym Stations Free</p>
                <p className="text-3xl font-extrabold mt-2">
                  {gymList.filter(i => i.status === 'FREE').length} / {gymList.length}
                </p>
                <p className="text-xs text-emerald-600 font-medium mt-1">Benches, squat rack & cables</p>
              </div>

              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Playground Courts Open</p>
                <p className="text-3xl font-extrabold mt-2">
                  {courtList.filter(i => i.status === 'FREE').length} / {courtList.length}
                </p>
                <p className="text-xs text-blue-600 font-medium mt-1">Requires 4-player squad quorum</p>
              </div>

              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Active Overdue Flags</p>
                <p className={`text-3xl font-extrabold mt-2 ${overdueCount > 0 ? 'text-red-600' : 'text-emerald-600'}`}>
                  {overdueCount}
                </p>
                <p className="text-xs text-slate-500 font-medium mt-1">
                  {overdueCount > 0 ? '-15 Trust Points penalty active' : 'All sessions within 45m limit'}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* ==================== STUDENT PORTAL (LOGIN + REGISTER + DASHBOARD) ==================== */}
        {tab === 'student' && (
          <div className="space-y-6">
            {!studentUser ? (
              <div className="max-w-2xl mx-auto bg-white p-6 md:p-8 rounded-2xl border border-slate-200 shadow-sm space-y-6">
                <div className="flex items-center justify-between border-b border-slate-200 pb-4">
                  <div>
                    <h2 className="text-xl font-bold">Student Portal Access</h2>
                    <p className="text-xs text-slate-500">Sign in with your USN or register a new student profile</p>
                  </div>
                  <div className="flex bg-slate-100 p-1 rounded-xl">
                    <button
                      onClick={() => setAuthSubMode('login')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold ${
                        authSubMode === 'login' ? 'bg-slate-900 text-white' : 'text-slate-600'
                      }`}
                    >
                      Student Login
                    </button>
                    <button
                      onClick={() => setAuthSubMode('register')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1 ${
                        authSubMode === 'register' ? 'bg-blue-700 text-white' : 'text-slate-600'
                      }`}
                    >
                      <UserPlus className="w-3.5 h-3.5" /> Register New USN
                    </button>
                  </div>
                </div>

                {authSubMode === 'login' ? (
                  <div className="space-y-5">
                    <form onSubmit={handleStudentLogin} className="space-y-4">
                      <div>
                        <label className="block text-xs font-bold uppercase text-slate-600 mb-1">University Seat Number (USN)</label>
                        <input
                          type="text"
                          required
                          placeholder="e.g. 1AT24CS068"
                          value={loginUsn}
                          onChange={e => setLoginUsn(e.target.value)}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm uppercase font-mono"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
                          Password <span className="text-slate-400 font-normal">(Leave blank for pre-seeded demo USNs)</span>
                        </label>
                        <input
                          type="password"
                          placeholder="Enter password if self-registered"
                          value={loginPassword}
                          onChange={e => setLoginPassword(e.target.value)}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                        />
                      </div>
                      <button
                        type="submit"
                        className="w-full py-2.5 rounded-xl bg-slate-900 text-white font-bold text-sm hover:bg-slate-800 inline-flex items-center justify-center gap-2"
                      >
                        <LogIn className="w-4 h-4" /> Sign In to Student Dashboard
                      </button>
                    </form>

                    {students.length > 0 && (
                      <div className="pt-4 border-t border-slate-100">
                        <p className="text-xs font-bold uppercase text-slate-500 mb-2">Quick 1-Click Demo Logins:</p>
                        <div className="flex flex-wrap gap-2">
                          {students.slice(0, 6).map(s => (
                            <button
                              key={s.usn}
                              onClick={() => handleStudentLogin(null, s.usn)}
                              className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-blue-50 hover:text-blue-700 border border-slate-200 text-xs font-mono"
                            >
                              {s.usn} ({s.name.split(' ')[0]})
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <form onSubmit={handleStudentRegister} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold uppercase text-slate-600 mb-1">USN *</label>
                      <input
                        type="text"
                        required
                        placeholder="1AT24CS099"
                        value={regStudent.usn}
                        onChange={e => setRegStudent({ ...regStudent, usn: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm uppercase font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold uppercase text-slate-600 mb-1">Full Name *</label>
                      <input
                        type="text"
                        required
                        placeholder="Student Full Name"
                        value={regStudent.name}
                        onChange={e => setRegStudent({ ...regStudent, name: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold uppercase text-slate-600 mb-1">Department</label>
                      <select
                        value={regStudent.department}
                        onChange={e => setRegStudent({ ...regStudent, department: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                      >
                        <option>CSE</option>
                        <option>ISE</option>
                        <option>AI&ML</option>
                        <option>ECE</option>
                        <option>ME</option>
                        <option>CIVIL</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold uppercase text-slate-600 mb-1">Semester</label>
                      <select
                        value={regStudent.semester}
                        onChange={e => setRegStudent({ ...regStudent, semester: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                      >
                        <option>1st Sem</option>
                        <option>3rd Sem</option>
                        <option>5th Sem</option>
                        <option>7th Sem</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold uppercase text-slate-600 mb-1">College Email</label>
                      <input
                        type="email"
                        placeholder="usn@atria.edu"
                        value={regStudent.email}
                        onChange={e => setRegStudent({ ...regStudent, email: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold uppercase text-slate-600 mb-1">Phone Number</label>
                      <input
                        type="tel"
                        placeholder="+91 98765 43210"
                        value={regStudent.phone}
                        onChange={e => setRegStudent({ ...regStudent, phone: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-bold uppercase text-slate-600 mb-1">Create Password *</label>
                      <input
                        type="password"
                        required
                        placeholder="Minimum 4 characters"
                        value={regStudent.password}
                        onChange={e => setRegStudent({ ...regStudent, password: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                      />
                    </div>
                    <button
                      type="submit"
                      className="sm:col-span-2 py-2.5 rounded-xl bg-blue-700 text-white font-bold text-sm hover:bg-blue-800 inline-flex items-center justify-center gap-2"
                    >
                      <UserPlus className="w-4 h-4" /> Complete Student Registration (Starts with 100 Trust Points)
                    </button>
                  </form>
                )}
              </div>
            ) : (
              /* Logged-in Student Dashboard */
              <div className="space-y-6">
                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-2xl bg-blue-900 text-white font-bold flex items-center justify-center text-lg">
                      {studentUser.name?.[0] || 'S'}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h2 className="font-bold text-lg">{studentUser.name}</h2>
                        <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-mono text-xs font-bold">
                          {studentUser.usn}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500">
                        {studentUser.department || 'CSE'} • {studentUser.semester || '5th Sem'} • Checkouts: {studentUser.totalCheckouts || 0}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="px-3.5 py-2 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center gap-2">
                      <Award className="w-5 h-5 text-emerald-600" />
                      <div>
                        <p className="text-[10px] uppercase font-bold text-emerald-700">Fairness Trust Score</p>
                        <p className="text-sm font-extrabold text-emerald-900">{studentUser.trustScore ?? 100} / 100</p>
                      </div>
                    </div>

                    <button
                      onClick={() => {
                        setStudentUser(null);
                        setMyStatus(null);
                      }}
                      className="px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold hover:bg-slate-100 inline-flex items-center gap-1.5"
                    >
                      <LogOut className="w-3.5 h-3.5" /> Sign Out
                    </button>
                  </div>
                </div>

                {/* Active Hold & OTP Banner */}
                {myStatus?.activeResource && (
                  <div className="p-5 rounded-2xl bg-blue-950 text-white shadow-md flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <span className="text-xs uppercase font-bold tracking-wider text-blue-300">
                        Active Escrow Hold • {myStatus.activeResource.status}
                      </span>
                      <h3 className="text-xl font-bold mt-0.5">{myStatus.activeResource.name}</h3>
                      <p className="text-xs text-slate-300 mt-1">
                        Squad: {myStatus.activeResource.joinedCount}/{myStatus.activeResource.requiredPlayers} players
                        {myStatus.activeResource.joinCode && (
                          <> • Court Join Code: <strong className="text-amber-300 font-mono text-sm">{myStatus.activeResource.joinCode}</strong></>
                        )}
                      </p>
                    </div>

                    {myStatus.activeResource.pickupOtp && myStatus.activeResource.status === 'RESERVED' && (
                      <div className="px-4 py-3 rounded-xl bg-white/10 border border-white/20 text-center">
                        <p className="text-[10px] uppercase tracking-wider text-emerald-300 font-bold">Desk Pickup OTP</p>
                        <p className="text-2xl font-mono font-extrabold tracking-widest text-white">
                          {myStatus.activeResource.pickupOtp}
                        </p>
                      </div>
                    )}
                  </div>
                )}

                {/* Resource Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {publicResources.map(r => (
                    <div key={r.code} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between space-y-4">
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                            {r.code}
                          </span>
                          <span
                            className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${
                              r.status === 'FREE'
                                ? 'bg-emerald-100 text-emerald-800'
                                : r.status === 'MAINTENANCE'
                                ? 'bg-purple-100 text-purple-800'
                                : r.status === 'OVERDUE'
                                ? 'bg-red-100 text-red-700'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {r.status}
                          </span>
                        </div>
                        <h4 className="font-bold text-slate-900 mt-2">{r.name}</h4>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {r.category} • Condition: <span className="font-semibold text-slate-700">{r.condition || 'Mint'}</span>
                        </p>
                        {r.maintenanceNote && (
                          <p className="text-xs text-purple-700 mt-1">Note: {r.maintenanceNote}</p>
                        )}
                        {r.expiresOrAvailableAt && (
                          <div className="mt-2">
                            <CountdownBadge targetTime={r.expiresOrAvailableAt} isOverdue={r.status === 'OVERDUE'} />
                          </div>
                        )}
                      </div>

                      <div className="pt-2 border-t border-slate-100 space-y-2">
                        {r.status === 'FREE' && (
                          <button
                            onClick={() => handleReserve(r.code)}
                            className="w-full py-2 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800"
                          >
                            {r.requiredPlayers > 1 ? 'Start 4-Player Court Hold' : 'Reserve Slot Now'}
                          </button>
                        )}

                        {r.status === 'PENDING_QUORUM' && (
                          <div className="flex gap-2">
                            <input
                              type="text"
                              maxLength={4}
                              placeholder="4-digit Code"
                              value={joinInputs[r.code] || ''}
                              onChange={e => setJoinInputs({ ...joinInputs, [r.code]: e.target.value })}
                              className="w-28 px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-mono"
                            />
                            <button
                              onClick={() => handleJoinCourt(r.code)}
                              className="flex-1 py-1.5 rounded-lg bg-blue-700 text-white text-xs font-bold hover:bg-blue-800"
                            >
                              Join Squad ({r.joinedCount}/{r.requiredPlayers})
                            </button>
                          </div>
                        )}

                        {(r.status === 'RESERVED' || r.status === 'CHECKED_OUT' || r.status === 'OVERDUE') && (
                          <button
                            onClick={() => handleWaitlist(r.code)}
                            className="w-full py-2 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 text-xs font-bold hover:bg-amber-100 inline-flex items-center justify-center gap-1.5"
                          >
                            <BellRing className="w-3.5 h-3.5" />
                            Join FIFO Waitlist ({r.waitlistCount || 0} waiting)
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ==================== SPORTS ADMIN DESK (LOGIN + REGISTER + CONTROLS) ==================== */}
        {tab === 'attendant' && (
          <div className="space-y-6">
            {!adminUser ? (
              <div className="max-w-xl mx-auto bg-white p-6 md:p-8 rounded-2xl border border-slate-200 shadow-sm space-y-6">
                <div className="flex items-center justify-between border-b border-slate-200 pb-4">
                  <div>
                    <h2 className="text-xl font-bold">Sports Admin & Attendant Desk</h2>
                    <p className="text-xs text-slate-500">Sign in or register a new authorized coordinator</p>
                  </div>
                  <div className="flex bg-slate-100 p-1 rounded-xl">
                    <button
                      onClick={() => setAdminSubMode('login')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold ${
                        adminSubMode === 'login' ? 'bg-slate-900 text-white' : 'text-slate-600'
                      }`}
                    >
                      Admin Login
                    </button>
                    <button
                      onClick={() => setAdminSubMode('register')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1 ${
                        adminSubMode === 'register' ? 'bg-blue-700 text-white' : 'text-slate-600'
                      }`}
                    >
                      <UserPlus className="w-3.5 h-3.5" /> Register Admin
                    </button>
                  </div>
                </div>

                {adminSubMode === 'login' ? (
                  <form onSubmit={handleAdminLogin} className="space-y-4">
                    <div>
                      <label className="block text-xs font-bold uppercase text-slate-600 mb-1">Staff ID</label>
                      <input
                        type="text"
                        value={adminLoginForm.staffId}
                        onChange={e => setAdminLoginForm({ ...adminLoginForm, staffId: e.target.value })}
                        placeholder="DESK-01"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm uppercase font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold uppercase text-slate-600 mb-1">Admin PIN / Password</label>
                      <input
                        type="password"
                        required
                        value={adminLoginForm.pin}
                        onChange={e => setAdminLoginForm({ ...adminLoginForm, pin: e.target.value })}
                        placeholder="Default Desk PIN: 1234"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                      />
                    </div>
                    <button
                      type="submit"
                      className="w-full py-2.5 rounded-xl bg-slate-900 text-white font-bold text-sm hover:bg-slate-800 inline-flex items-center justify-center gap-2"
                    >
                      <KeyRound className="w-4 h-4" /> Unlock Sports Admin Desk
                    </button>
                  </form>
                ) : (
                  <form onSubmit={handleAdminRegister} className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold uppercase text-slate-600 mb-1">Staff / Faculty ID *</label>
                        <input
                          type="text"
                          required
                          placeholder="STF-104"
                          value={regAdmin.staffId}
                          onChange={e => setRegAdmin({ ...regAdmin, staffId: e.target.value })}
                          className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm uppercase font-mono"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold uppercase text-slate-600 mb-1">Coordinator Name *</label>
                        <input
                          type="text"
                          required
                          placeholder="Prof. / Coach Name"
                          value={regAdmin.name}
                          onChange={e => setRegAdmin({ ...regAdmin, name: e.target.value })}
                          className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold uppercase text-slate-600 mb-1">Role</label>
                        <select
                          value={regAdmin.role}
                          onChange={e => setRegAdmin({ ...regAdmin, role: e.target.value })}
                          className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                        >
                          <option>Sports Coordinator</option>
                          <option>Physical Education Director</option>
                          <option>Equipment Attendant</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-bold uppercase text-slate-600 mb-1">Create PIN / Password *</label>
                        <input
                          type="password"
                          required
                          placeholder="Custom PIN"
                          value={regAdmin.pin}
                          onChange={e => setRegAdmin({ ...regAdmin, pin: e.target.value })}
                          className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
                        Institutional Invite Code * <span className="text-slate-400 font-normal">(Use: ATRIA-SPORTS-2026)</span>
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="ATRIA-SPORTS-2026"
                        value={regAdmin.inviteCode}
                        onChange={e => setRegAdmin({ ...regAdmin, inviteCode: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-mono"
                      />
                    </div>
                    <button
                      type="submit"
                      className="w-full py-2.5 rounded-xl bg-blue-700 text-white font-bold text-sm hover:bg-blue-800"
                    >
                      Register & Open Admin Desk
                    </button>
                  </form>
                )}
              </div>
            ) : (
              /* Logged-in Admin Console */
              <div className="space-y-6">
                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <span className="text-xs font-bold uppercase text-blue-700">{adminUser.role}</span>
                    <h2 className="text-lg font-bold">
                      {adminUser.name} <span className="text-xs font-mono text-slate-500">({adminUser.staffId})</span>
                    </h2>
                  </div>
                  <button
                    onClick={() => setAdminUser(null)}
                    className="px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold hover:bg-slate-100 inline-flex items-center gap-1.5"
                  >
                    <LogOut className="w-3.5 h-3.5" /> Lock Admin Desk
                  </button>
                </div>

                {/* Add New Equipment / Court Form */}
                <form
                  onSubmit={handleAddResource}
                  className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
                >
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">New Asset Code</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. TT-01"
                      value={newAsset.code}
                      onChange={e => setNewAsset({ ...newAsset, code: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-mono uppercase"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">Equipment / Court Name</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Table Tennis Table #1"
                      value={newAsset.name}
                      onChange={e => setNewAsset({ ...newAsset, name: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">Category</label>
                    <select
                      value={newAsset.category}
                      onChange={e => setNewAsset({ ...newAsset, category: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white"
                    >
                      <option>Sports Gear</option>
                      <option>Gym Station</option>
                      <option>Playground Court</option>
                    </select>
                  </div>
                  <button
                    type="submit"
                    className="py-2 px-4 rounded-xl bg-blue-700 text-white text-xs font-bold hover:bg-blue-800 inline-flex items-center justify-center gap-1.5"
                  >
                    <PlusCircle className="w-4 h-4" /> Add Asset Live
                  </button>
                </form>

                {/* Desk Resource Management */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {deskResources.map(r => (
                    <div key={r.code} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-3">
                      <div className="flex items-center justify-between">
                        <div>
                          <span className="text-xs font-mono font-bold text-slate-500">{r.code} • {r.category}</span>
                          <h3 className="font-bold text-slate-900">{r.name}</h3>
                        </div>
                        <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-slate-100">
                          {r.computedStatus}
                        </span>
                      </div>

                      {r.memberUsns?.length > 0 && (
                        <p className="text-xs text-slate-600">
                          Holder(s): <strong className="font-mono">{r.memberUsns.join(', ')}</strong>
                          {r.pickupOtp && <> • Expected OTP: <strong className="font-mono text-blue-700">{r.pickupOtp}</strong></>}
                        </p>
                      )}

                      {r.waitlistUsns?.length > 0 && (
                        <p className="text-xs text-amber-700 font-medium">
                          FIFO Waitlist Queue: {r.waitlistUsns.join(' → ')}
                        </p>
                      )}

                      {r.computedStatus === 'RESERVED' && (
                        <div className="flex gap-2 pt-2">
                          <input
                            type="text"
                            maxLength={4}
                            placeholder="Student OTP"
                            value={otpInputs[r.code] || ''}
                            onChange={e => setOtpInputs({ ...otpInputs, [r.code]: e.target.value })}
                            className="w-28 px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-mono"
                          />
                          <button
                            onClick={() => handleHandover(r.code)}
                            className="flex-1 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700"
                          >
                            Verify OTP & Handover
                          </button>
                        </div>
                      )}

                      {(r.computedStatus === 'CHECKED_OUT' || r.computedStatus === 'OVERDUE') && (
                        <div className="space-y-2 pt-2 border-t border-slate-100">
                          <div className="flex gap-2">
                            <select
                              value={returnConditions[r.code] || 'Mint'}
                              onChange={e => setReturnConditions({ ...returnConditions, [r.code]: e.target.value })}
                              className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                            >
                              <option value="Mint">Condition: Mint</option>
                              <option value="Minor Wear">Condition: Minor Wear</option>
                              <option value="Damaged">Condition: Damaged (Quarantine)</option>
                            </select>
                            <input
                              type="text"
                              placeholder="Inspection note (optional)"
                              value={returnNotes[r.code] || ''}
                              onChange={e => setReturnNotes({ ...returnNotes, [r.code]: e.target.value })}
                              className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs"
                            />
                          </div>
                          <button
                            onClick={() => handleReturn(r.code)}
                            className="w-full py-2 rounded-lg bg-slate-900 text-white text-xs font-bold hover:bg-slate-800"
                          >
                            Complete Desk Return & Update Trust Score
                          </button>
                        </div>
                      )}

                      {r.computedStatus === 'MAINTENANCE' && (
                        <div className="pt-2">
                          <p className="text-xs text-purple-700 mb-2">Quarantine Reason: {r.maintenanceNote}</p>
                          <button
                            onClick={() => handleClearMaintenance(r.code)}
                            className="w-full py-2 rounded-lg bg-purple-700 text-white text-xs font-bold hover:bg-purple-800 inline-flex items-center justify-center gap-1.5"
                          >
                            <Wrench className="w-3.5 h-3.5" /> Mark Repaired & Return to Pool
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ==================== ANALYTICS & FAIRNESS LEADERBOARD TAB ==================== */}
        {tab === 'analytics' && analytics && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="bg-white p-5 rounded-2xl border border-slate-200">
                <p className="text-xs font-bold text-slate-500 uppercase">Registered Students</p>
                <p className="text-3xl font-extrabold mt-1">{analytics.summary.registeredStudents}</p>
              </div>
              <div className="bg-white p-5 rounded-2xl border border-slate-200">
                <p className="text-xs font-bold text-slate-500 uppercase">Total Checkouts</p>
                <p className="text-3xl font-extrabold mt-1">{analytics.summary.totalCheckouts}</p>
              </div>
              <div className="bg-white p-5 rounded-2xl border border-slate-200">
                <p className="text-xs font-bold text-slate-500 uppercase">Avg Campus Trust Score</p>
                <p className="text-3xl font-extrabold text-emerald-600 mt-1">{analytics.summary.avgTrust} / 100</p>
              </div>
              <div className="bg-white p-5 rounded-2xl border border-slate-200">
                <p className="text-xs font-bold text-slate-500 uppercase">Maintenance Quarantined</p>
                <p className="text-3xl font-extrabold text-purple-600 mt-1">{analytics.summary.maintenanceCount}</p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                <h3 className="font-bold text-base mb-4 flex items-center gap-2">
                  <Award className="w-5 h-5 text-emerald-600" /> Student Fairness & Trust Leaderboard
                </h3>
                <div className="space-y-2.5">
                  {analytics.leaderboard.map((s, idx) => (
                    <div key={s.usn} className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-100">
                      <div>
                        <span className="font-bold text-xs text-slate-400 mr-2">#{idx + 1}</span>
                        <span className="font-bold text-sm">{s.name}</span>
                        <span className="ml-2 text-xs font-mono text-slate-500">{s.usn}</span>
                      </div>
                      <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">
                        {s.trustScore ?? 100} pts
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                <h3 className="font-bold text-base mb-4 flex items-center gap-2">
                  <Lock className="w-5 h-5 text-blue-700" /> Immutable Escrow Audit Trail
                </h3>
                <div className="space-y-2.5 max-h-80 overflow-y-auto">
                  {analytics.recentLogs.map((log, idx) => (
                    <div key={idx} className="p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs">
                      <div className="flex items-center justify-between font-bold text-slate-800">
                        <span>{log.action} {log.resourceCode ? `(${log.resourceCode})` : ''}</span>
                        <span className="font-mono text-slate-500">{log.actor}</span>
                      </div>
                      <p className="text-slate-600 mt-1">{log.details}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
