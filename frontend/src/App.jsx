import React, { useEffect, useState } from 'react';
import {
  Clock,
  ShieldCheck,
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
  KeyRound,
  LayoutDashboard,
  Dumbbell,
  Trophy,
  MapPin,
  Search,
  Menu,
  X,
  Sun,
  Moon,
  Sparkles,
  Layers,
  Flame,
  Utensils,
  Scale,
  Calendar,
  Trash2,
  Sparkles as SparkleIcon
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
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-mono font-bold ${
        isOverdue
          ? 'bg-rose-500/15 text-rose-500 border border-rose-500/30 animate-pulse'
          : 'bg-amber-500/15 text-amber-500 border border-amber-500/30'
      }`}
    >
      <Clock className="w-3.5 h-3.5" />
      {text}
    </span>
  );
}

export default function App() {
  const [tab, setTab] = useState('home');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(false);

  const [authSubMode, setAuthSubMode] = useState('login');
  const [adminSubMode, setAdminSubMode] = useState('login');
  const [studentViewMode, setStudentViewMode] = useState('facilities');
  const [caloriesCalculated, setCaloriesCalculated] = useState(false);
  const [dietSuggested, setDietSuggested] = useState(false);
  const [workoutConfig, setWorkoutConfig] = useState({
    goal: "hypertrophy",
    splitDays: "6day",
    level: "intermediate"
  });
  const [workoutSchedule, setWorkoutSchedule] = useState([]);
  const [customExercise, setCustomExercise] = useState({
    day: "Monday",
    exercise: "",
    sets: "4",
    reps: "10–12",
    stationCode: "GYM-01"
  });

  const [students, setStudents] = useState([]);
  const [publicResources, setPublicResources] = useState([]);
  const [deskResources, setDeskResources] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [demoMode, setDemoMode] = useState(false);

  const [studentUser, setStudentUser] = useState(null);
  const [myStatus, setMyStatus] = useState(null);
  const [adminUser, setAdminUser] = useState(null);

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

  const [calcForm, setCalcForm] = useState({
    gender: 'male',
    age: 21,
    heightCm: 175,
    weightKg: 64,
    activity: '1.55',
    dietType: 'nonveg',
    mealStyle: 'gym',
    selectedGoal: 'gain'
  });

  const [adminLoginForm, setAdminLoginForm] = useState({ staffId: 'DESK-01', pin: '1234' });
  const [regAdmin, setRegAdmin] = useState({
    staffId: '',
    name: '',
    role: 'Sports Coordinator',
    email: '',
    pin: '',
    inviteCode: ''
  });

  const [joinInputs, setJoinInputs] = useState({});
  const [otpInputs, setOtpInputs] = useState({});
  const [returnConditions, setReturnConditions] = useState({});
  const [returnNotes, setReturnNotes] = useState({});
  const [newAsset, setNewAsset] = useState({
    code: '',
    name: '',
    category: 'Sports Gear',
    requiredPlayers: 1,
    condition: 'Mint',
    notes: ''
  });
  const [adminCategoryFilter, setAdminCategoryFilter] = useState('ALL');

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
    if (data.student?.fitnessPlan) {
      setCalcForm(prev => ({
        ...prev,
        ...data.student.fitnessPlan,
        mealStyle: data.student.fitnessPlan.mealStyle || "gym"
      }));
    }
    if (data.student?.workoutPlan?.schedule) {
      setWorkoutSchedule(data.student.workoutPlan.schedule);
      if (data.student.workoutPlan.config) {
        setWorkoutConfig(data.student.workoutPlan.config);
      }
    }));
    }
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

  const handleReserve = async resourceCode => {
    if (!studentUser) {
      setTab('student');
      return notify('error', 'Please sign in or register with your USN first.');
    }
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
    if (!studentUser) {
      setTab('student');
      return notify('error', 'Sign in with your USN to join the waitlist.');
    }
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
    if (!studentUser) {
      setTab('student');
      return notify('error', 'Sign in with your USN to join a squad.');
    }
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
    setNewAsset({ code: '', name: '', category: 'Sports Gear', requiredPlayers: 1, condition: 'Mint', notes: '' });
    notify('success', data.message);
    loadAll();
  };

  const handleDeleteResource = async (resourceCode, resourceName) => {
    if (!window.confirm(`Remove ${resourceName} (${resourceCode}) from live campus inventory?`)) return;
    const res = await fetch(`${API}/attendant/resource/${resourceCode}`, {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ adminActor: adminUser?.staffId || 'DESK-01' })
    });
    const data = await res.json();
    if (!res.ok) return notify('error', data.error);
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

  const computeNutritionPlan = () => {
    const w = Number(calcForm.weightKg) || 64;
    const h = Number(calcForm.heightCm) || 175;
    const a = Number(calcForm.age) || 21;
    const mult = Number(calcForm.activity) || 1.55;

    const bmr =
      calcForm.gender === 'male'
        ? 10 * w + 6.25 * h - 5 * a + 5
        : 10 * w + 6.25 * h - 5 * a - 161;

    const maintenance = Math.round(bmr * mult);
    const gainCal = maintenance + 350;
    const loseCal = Math.max(1300, maintenance - 450);

    const activeCalories =
      calcForm.selectedGoal === 'gain'
        ? gainCal
        : calcForm.selectedGoal === 'lose'
        ? loseCal
        : maintenance;

    const proteinGrams =
      calcForm.selectedGoal === 'lose'
        ? Math.round(w * 2.1)
        : Math.round(w * 1.9);
    const fatGrams = Math.round((activeCalories * 0.25) / 9);
    const carbGrams = Math.max(
      50,
      Math.round((activeCalories - proteinGrams * 4 - fatGrams * 9) / 4)
    );

    const calFactor = activeCalories / 2200;
    const protFactor = proteinGrams / 125;

    const oatsG = Math.max(35, Math.min(110, Math.round((55 * calFactor) / 5) * 5));
    const milkMl = Math.max(150, Math.min(450, Math.round((250 * calFactor) / 25) * 25));
    const riceG = Math.max(100, Math.min(350, Math.round((180 * calFactor) / 10) * 10));
    const chapatiCount = activeCalories < 1800 ? 1 : activeCalories < 2350 ? 2 : activeCalories < 2850 ? 3 : 4;
    const chickenTotalG = Math.max(140, Math.min(400, Math.round((240 * protFactor) / 10) * 10));
    const lunchChickenG = Math.round(chickenTotalG * 0.6);
    const dinnerChickenG = chickenTotalG - lunchChickenG;
    const eggWhites = Math.max(2, Math.min(6, Math.round(3 * protFactor)));
    const wholeEggs = calcForm.selectedGoal === 'lose' ? 1 : 2;
    const paneerG = Math.max(80, Math.min(220, Math.round((120 * protFactor) / 10) * 10));
    const soyaG = Math.max(35, Math.min(90, Math.round((50 * protFactor) / 5) * 5));

    const m1Prot = Math.round(proteinGrams * 0.24);
    const m2Prot = Math.round(proteinGrams * 0.32);
    const m3Prot = Math.round(proteinGrams * 0.22);
    const m4Prot = Math.max(18, proteinGrams - (m1Prot + m2Prot + m3Prot));

    const style = calcForm.mealStyle || 'gym';
    const isNonVeg = calcForm.dietType === 'nonveg';

    let meals = [];

    if (isNonVeg && style === 'gym') {
      meals = [
        {
          slot: 'Meal 1 • Morning Fuel (7:30 AM)',
          items: `${oatsG}g Rolled Oats + ${milkMl}ml Toned Milk + ${eggWhites} Boiled Egg Whites & ${wholeEggs} Whole Egg(s) + ${calcForm.selectedGoal === 'lose' ? 'Green Tea' : '1 Banana'} (Zero Sugar)`,
          protein: `${m1Prot}g Protein`
        },
        {
          slot: 'Meal 2 • Campus Lunch (1:00 PM)',
          items: `${riceG}g Boiled White/Brown Rice + 1 Bowl Thick Dal + ${lunchChickenG}g Grilled Chicken Breast + Mixed Sabzi & Cucumber Salad`,
          protein: `${m2Prot}g Protein`
        },
        {
          slot: 'Meal 3 • Pre/Post-Gym Shake & Snack (6:00 PM)',
          items: `1 Scoop Whey Protein in ${calcForm.selectedGoal === 'gain' ? '250ml Milk + 15g Peanut Butter' : 'Cold Water'} + ${calcForm.selectedGoal === 'lose' ? '30g Roasted Chana' : '1 Banana & 8 Almonds'}`,
          protein: `${m3Prot}g Protein`
        },
        {
          slot: 'Meal 4 • Recovery Dinner (9:15 PM)',
          items: `${chapatiCount} Whole Wheat Chapati(s) + ${dinnerChickenG}g Chicken Breast / Egg Bhurji + Sautéed Veggies & 100ml Curd`,
          protein: `${m4Prot}g Protein`
        }
      ];
    } else if (isNonVeg && style === 'south') {
      meals = [
        {
          slot: 'Meal 1 • South Indian Breakfast (7:30 AM)',
          items: `${calcForm.selectedGoal === 'lose' ? '2 Idlis or 1 Plain Dosa' : '3 Idlis or 2 Masala/Plain Dosas'} + Sambar + ${eggWhites} Egg Whites & ${wholeEggs} Whole Egg(s) (Zero Sugar Coffee/Tea)`,
          protein: `${m1Prot}g Protein`
        },
        {
          slot: 'Meal 2 • Afternoon Meals (1:00 PM)',
          items: `${riceG}g Steamed Rice + Sambar/Rasam + ${lunchChickenG}g Pepper Chicken / Fish Fry (Low Oil) + Poriyal & Buttermilk`,
          protein: `${m2Prot}g Protein`
        },
        {
          slot: 'Meal 3 • Evening Gym Fuel (6:00 PM)',
          items: `1 Scoop Whey Protein + ${calcForm.selectedGoal === 'lose' ? '40g Boiled Sundal (Chickpeas)' : '1 Ragi Malt (Unsweetened) + 1 Banana'}`,
          protein: `${m3Prot}g Protein`
        },
        {
          slot: 'Meal 4 • Light Dinner (9:15 PM)',
          items: `${chapatiCount} Chapati(s) or Ragi Mudde + ${dinnerChickenG}g Chicken Curry + Cucumber Kosambari`,
          protein: `${m4Prot}g Protein`
        }
      ];
    } else if (isNonVeg) {
      meals = [
        {
          slot: 'Meal 1 • Quick PG/Hostel Breakfast (7:45 AM)',
          items: `${oatsG}g Instant Oats + ${milkMl}ml Packet Milk + ${eggWhites + wholeEggs} Boiled Eggs (Kettle Prep, Zero Added Sugar)`,
          protein: `${m1Prot}g Protein`
        },
        {
          slot: 'Meal 2 • Mess / Canteen Lunch (1:00 PM)',
          items: `${riceG}g Mess Rice + 2 Bowls Dal + ${lunchChickenG}g Boiled/Tawa Chicken + Curd & Onion Salad`,
          protein: `${m2Prot}g Protein`
        },
        {
          slot: 'Meal 3 • Evening Dorm Snack (6:00 PM)',
          items: `1 Scoop Whey Protein + ${calcForm.selectedGoal === 'lose' ? '35g Roasted Peanuts/Chana' : '2 Brown Bread Slices + 15g Peanut Butter'}`,
          protein: `${m3Prot}g Protein`
        },
        {
          slot: 'Meal 4 • Mess Dinner (9:00 PM)',
          items: `${chapatiCount} Mess Chapati(s) + ${dinnerChickenG}g Egg/Chicken Bhurji + Dal & Salad`,
          protein: `${m4Prot}g Protein`
        }
      ];
    } else if (style === 'gym') {
      meals = [
        {
          slot: 'Meal 1 • Morning Fuel (7:30 AM)',
          items: `${oatsG}g Rolled Oats + ${milkMl}ml Milk + 1 Scoop Whey/Plant Protein + ${calcForm.selectedGoal === 'lose' ? '10g Chia Seeds' : '1 Banana & 10 Almonds'} (Zero Sugar)`,
          protein: `${m1Prot}g Protein`
        },
        {
          slot: 'Meal 2 • Campus Lunch (1:00 PM)',
          items: `${riceG}g Cooked Rice + 1 Bowl Rajma/Chole + ${paneerG}g Low-Fat Paneer Bhurji + Sabzi & 150ml Curd`,
          protein: `${m2Prot}g Protein`
        },
        {
          slot: 'Meal 3 • Pre/Post-Gym Recovery (6:00 PM)',
          items: `${soyaG}g Boiled & Spiced Soya Chunks + ${calcForm.selectedGoal === 'lose' ? '30g Roasted Makhana + Green Tea' : '1 Whole Wheat Roti + 15g Peanut Butter'}`,
          protein: `${m3Prot}g Protein`
        },
        {
          slot: 'Meal 4 • Recovery Dinner (9:15 PM)',
          items: `${chapatiCount} Whole Wheat Chapati(s) + ${Math.round(paneerG * 0.8)}g Grilled Tofu/Paneer + Thick Moong Dal & Sautéed Veggies`,
          protein: `${m4Prot}g Protein`
        }
      ];
    } else if (style === 'south') {
      meals = [
        {
          slot: 'Meal 1 • South Indian Veg Breakfast (7:30 AM)',
          items: `${calcForm.selectedGoal === 'lose' ? '2 Idlis + Sambar' : '3 Idlis or 2 Dosas + Sambar'} + 1 Scoop Whey in ${milkMl}ml Milk (Zero Sugar)`,
          protein: `${m1Prot}g Protein`
        },
        {
          slot: 'Meal 2 • Afternoon Veg Meals (1:00 PM)',
          items: `${riceG}g Steamed Rice + Sambar + ${paneerG}g Paneer/Soya Kurma + Poriyal & 150ml Curd`,
          protein: `${m2Prot}g Protein`
        },
        {
          slot: 'Meal 3 • Evening Sundal & Fuel (6:00 PM)',
          items: `${soyaG}g Masala Soya Chunks + ${calcForm.selectedGoal === 'lose' ? '40g Boiled Chana Sundal' : '1 Banana + 10 Almonds'}`,
          protein: `${m3Prot}g Protein`
        },
        {
          slot: 'Meal 4 • Light Veg Dinner (9:15 PM)',
          items: `${chapatiCount} Chapati(s) or Ragi Mudde + 1 Bowl Thick Dal + ${Math.round(paneerG * 0.7)}g Tofu/Paneer Bhurji`,
          protein: `${m4Prot}g Protein`
        }
      ];
    } else {
      meals = [
        {
          slot: 'Meal 1 • Quick PG/Hostel Veg Breakfast (7:45 AM)',
          items: `${oatsG}g Instant Oats + ${milkMl}ml Milk + 1 Scoop Whey + 10 Almonds (Zero Added Sugar)`,
          protein: `${m1Prot}g Protein`
        },
        {
          slot: 'Meal 2 • Mess Veg Lunch (1:00 PM)',
          items: `${riceG}g Mess Rice + 2 Bowls Dal/Rajma + ${paneerG}g Raw/Tawa Paneer + Curd & Salad`,
          protein: `${m2Prot}g Protein`
        },
        {
          slot: 'Meal 3 • Dorm Kettle Snack (6:00 PM)',
          items: `${soyaG}g Kettle-Boiled Soya Chunks + ${calcForm.selectedGoal === 'lose' ? '35g Roasted Chana' : '2 Brown Bread Slices + 15g Peanut Butter'}`,
          protein: `${m3Prot}g Protein`
        },
        {
          slot: 'Meal 4 • Mess Veg Dinner (9:00 PM)',
          items: `${chapatiCount} Mess Chapati(s) + 1 Bowl Moong Dal + ${Math.round(paneerG * 0.75)}g Paneer/Tofu & Salad`,
          protein: `${m4Prot}g Protein`
        }
      ];
    }

    return {
      maintenance,
      gainCal,
      loseCal,
      activeCalories,
      proteinGrams,
      carbGrams,
      fatGrams,
      meals
    };
  };

  const handleSaveFitnessPlan = async () => {
    const plan = computeNutritionPlan();
    const res = await fetch(`${API}/student/fitness-plan`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        usn: studentUser.usn,
        fitnessPlan: {
          ...calcForm,
          maintenance: plan.maintenance,
          gainCal: plan.gainCal,
          loseCal: plan.loseCal,
          activeCalories: plan.activeCalories,
          proteinGrams: plan.proteinGrams,
          updatedAt: new Date().toISOString()
        }
      })
    });
    const data = await res.json();
    if (!res.ok) return notify('error', data.error);
    setStudentUser(data.student);
    notify('success', data.message);
  };

    const generateSuggestedWorkout = () => {
    const { goal, splitDays, level } = workoutConfig;
    const repRange =
      goal === "strength"
        ? "4 sets × 5–6 reps"
        : goal === "fatloss"
        ? "3 sets × 15–18 reps (45s rest)"
        : level === "beginner"
        ? "3 sets × 10–12 reps"
        : "4 sets × 8–12 reps";

    let generated = [];

    if (splitDays === "6day") {
      generated = [
        {
          id: "w-1",
          day: "Monday • Chest, Triceps & Abs",
          station: "GYM-01 / GYM-08 / GYM-10",
          exercises: [
            `Incline Dumbbell Press (${repRange})`,
            `Flat Barbell Bench Press (${repRange})`,
            `Pec Deck Machine Fly (3 sets × 12–15 reps)`,
            `Cable Triceps Rope Pushdown & Overhead Extension (3 sets × 12–15 reps)`,
            `Decline Ab Crunches & Hanging Leg Raises (3 sets × 15 reps)`
          ]
        },
        {
          id: "w-2",
          day: "Tuesday • Back, Biceps & Forearms",
          station: "GYM-05 / GYM-10 / GYM-13",
          exercises: [
            `Conventional Deadlift / Barbell Row (${repRange})`,
            `Wide-Grip Lat Pulldown (${repRange})`,
            `Seated Cable Row (3 sets × 10–12 reps)`,
            `EZ-Bar Preacher Curl & Dumbbell Hammer Curl (3 sets × 12 reps)`,
            `Wrist Curls & Farmer Carries (3 sets × 40s)`
          ]
        },
        {
          id: "w-3",
          day: "Wednesday • Legs & Shoulders",
          station: "GYM-02 / GYM-04 / GYM-09",
          exercises: [
            `Barbell Back Squat (${repRange})`,
            `45-Degree Leg Press & Leg Extensions (3 sets × 12–15 reps)`,
            `Dumbbell Overhead Shoulder Press (${repRange})`,
            `Dumbbell Lateral Raises & Front Raises (4 sets × 15 reps)`,
            `Rear Delt Cable Face Pulls (3 sets × 15 reps)`
          ]
        },
        {
          id: "w-4",
          day: "Thursday • Chest, Triceps & Core (Volume)",
          station: "GYM-01 / GYM-03 / GYM-14",
          exercises: [
            `Incline Barbell / Smith Press (${repRange})`,
            `High-to-Low Cable Crossover Fly (3 sets × 15 reps)`,
            `Weighted Dips & Dumbbell Triceps Kickbacks (3 sets × 12 reps)`,
            `Plank Holds & Russian Twists (3 sets × 45s)`
          ]
        },
        {
          id: "w-5",
          day: "Friday • Back, Biceps & Forearms (Volume)",
          station: "GYM-05 / GYM-07 / GYM-10",
          exercises: [
            `Pull-Ups / Assisted Pull-Ups (4 sets × max reps)`,
            `Single-Arm Dumbbell Row (${repRange})`,
            `Incline Dumbbell Curl & Cable Curl (3 sets × 12–15 reps)`,
            `Reverse EZ-Bar Forearm Curls (3 sets × 15 reps)`
          ]
        },
        {
          id: "w-6",
          day: "Saturday • Legs, Shoulders & Conditioning",
          station: "GYM-02 / GYM-09 / GYM-12",
          exercises: [
            `Bulgarian Split Squats & Lying Hamstring Curls (3 sets × 12 reps)`,
            `Seated Dumbbell Arnold Press (${repRange})`,
            `Cable Lateral Raises & Shrugs (4 sets × 15 reps)`,
            `15-Min Concept2 Rowing / Assault Bike Finisher`
          ]
        }
      ];
    } else if (splitDays === "4day") {
      generated = [
        {
          id: "w-u1",
          day: "Monday • Upper Body Power",
          station: "GYM-01 / GYM-05",
          exercises: [
            `Flat Bench Press (${repRange})`,
            `Lat Pulldown & Seated Cable Row (${repRange})`,
            `Overhead Dumbbell Press (3 sets × 10 reps)`,
            `Barbell Bicep Curl + Triceps Rope Pushdown (3 sets × 12 reps)`
          ]
        },
        {
          id: "w-l1",
          day: "Tuesday • Lower Body Strength",
          station: "GYM-02 / GYM-04 / GYM-09",
          exercises: [
            `Olympic Barbell Squat (${repRange})`,
            `45-Degree Leg Press (3 sets × 12 reps)`,
            `Leg Extension & Hamstring Curl Superset (3 sets × 15 reps)`,
            `Decline Ab Crunches (3 sets × 20 reps)`
          ]
        },
        {
          id: "w-u2",
          day: "Thursday • Upper Body Hypertrophy",
          station: "GYM-03 / GYM-08 / GYM-10",
          exercises: [
            `Incline Dumbbell Press (${repRange})`,
            `Cable Crossover Fly & Pec Deck (3 sets × 15 reps)`,
            `Lateral Raises & Face Pulls (4 sets × 15 reps)`,
            `Preacher Curl + Overhead Triceps Extension (3 sets × 12 reps)`
          ]
        },
        {
          id: "w-l2",
          day: "Friday • Lower Body & Athletic Conditioning",
          station: "GYM-13 / GYM-06 / GYM-12",
          exercises: [
            `Deadlift Platform Pulls (${repRange})`,
            `Bulgarian Split Squats (3 sets × 10 reps/leg)`,
            `Kettlebell Swings & Battle Ropes (4 rounds × 30s)`,
            `Treadmill Incline Walk / Rowing Ergometer (15 mins)`
          ]
        }
      ];
    } else {
      generated = [
        {
          id: "w-fb1",
          day: "Monday • Full Body Foundation A",
          station: "GYM-01 / GYM-02 / GYM-05",
          exercises: [
            `Barbell Squat (${repRange})`,
            `Flat Dumbbell Bench Press (${repRange})`,
            `Lat Pulldown (${repRange})`,
            `Dumbbell Lateral Raises & Plank (3 sets × 15 reps / 45s)`
          ]
        },
        {
          id: "w-fb2",
          day: "Wednesday • Full Body Athletic B",
          station: "GYM-13 / GYM-11 / GYM-10",
          exercises: [
            `Deadlift / Romanian Deadlift (${repRange})`,
            `Incline Chest & Shoulder Press (${repRange})`,
            `Seated Cable Row (3 sets × 12 reps)`,
            `EZ-Bar Curl & Triceps Rope Pushdown (3 sets × 12 reps)`
          ]
        },
        {
          id: "w-fb3",
          day: "Friday • Full Body Conditioning C",
          station: "GYM-04 / GYM-03 / GYM-06",
          exercises: [
            `Leg Press & Leg Curl (${repRange})`,
            `Cable Crossover Fly (3 sets × 15 reps)`,
            `Assisted Pull-Ups / Dips (3 sets × 10 reps)`,
            `20-Min Assault Bike / Treadmill HIIT Intervals`
          ]
        }
      ];
    }

    setWorkoutSchedule(generated);
    notify("success", "Generated personalized workout routine! You can also add or edit custom exercises below.");
  };

  const handleAddCustomExercise = e => {
    e.preventDefault();
    if (!customExercise.exercise.trim()) return;
    const entryText = `${customExercise.exercise.trim()} (${customExercise.sets} sets × ${customExercise.reps} reps)`;
    const existingIdx = workoutSchedule.findIndex(d => d.day.startsWith(customExercise.day));

    if (existingIdx >= 0) {
      const updated = [...workoutSchedule];
      updated[existingIdx] = {
        ...updated[existingIdx],
        exercises: [...updated[existingIdx].exercises, entryText]
      };
      setWorkoutSchedule(updated);
    } else {
      setWorkoutSchedule([
        ...workoutSchedule,
        {
          id: "custom-" + Date.now(),
          day: `${customExercise.day} • Custom Workout Session`,
          station: customExercise.stationCode || "GYM-01",
          exercises: [entryText]
        }
      ]);
    }
    setCustomExercise({ ...customExercise, exercise: "" });
    notify("success", `Added "${entryText}" to ${customExercise.day}!`);
  };

  const handleRemoveExercise = (dayId, exIdx) => {
    const updated = workoutSchedule
      .map(d => {
        if (d.id !== dayId) return d;
        return { ...d, exercises: d.exercises.filter((_, i) => i !== exIdx) };
      })
      .filter(d => d.exercises.length > 0);
    setWorkoutSchedule(updated);
  };

  const handleSaveWorkoutPlan = async () => {
    const res = await fetch(`${API}/student/workout-plan`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        usn: studentUser.usn,
        workoutPlan: {
          config: workoutConfig,
          schedule: workoutSchedule,
          updatedAt: new Date().toISOString()
        }
      })
    });
    const data = await res.json();
    if (!res.ok) return notify("error", data.error);
    setStudentUser(data.student);
    notify("success", data.message);
  };

  const gearList = publicResources.filter(r => r.category === 'Sports Gear');
  const gymList = publicResources.filter(r => r.category === 'Gym Station');
  const courtList = publicResources.filter(r => r.category === 'Playground Court');
  const overdueCount = deskResources.filter(r => r.computedStatus === 'OVERDUE').length;

  const filteredResources = publicResources.filter(r => {
    const matchesCat = categoryFilter === 'ALL' || r.category === categoryFilter;
    const matchesSearch =
      r.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.code.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCat && matchesSearch;
  });

  const surface = darkMode
    ? 'bg-slate-900 border-slate-800 text-slate-100'
    : 'bg-white border-slate-200/80 text-slate-900';

  const inputStyle = darkMode
    ? 'bg-slate-800 border-slate-700 text-white placeholder-slate-400 focus:border-blue-500'
    : 'bg-slate-50 border-slate-300 text-slate-900 placeholder-slate-400 focus:border-blue-600 focus:bg-white';

  const getCategoryIcon = cat => {
    if (cat === 'Sports Gear') return <Trophy className="w-4 h-4 text-amber-500" />;
    if (cat === 'Gym Station') return <Dumbbell className="w-4 h-4 text-indigo-500" />;
    return <MapPin className="w-4 h-4 text-emerald-500" />;
  };

  return (
    <div className={`min-h-screen flex ${darkMode ? 'bg-slate-950 text-slate-100' : 'bg-slate-100/70 text-slate-900'}`}>
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-40 lg:hidden"
        />
      )}

      {/* SIDEBAR */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-50 h-screen w-72 shrink-0 bg-slate-950 text-slate-200 border-r border-slate-800/80 flex flex-col justify-between transition-transform duration-200 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="p-5 space-y-6 overflow-y-auto">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-blue-500 via-indigo-600 to-cyan-500 text-white font-black text-lg flex items-center justify-center shadow-lg shadow-blue-600/30">
                CG
              </div>
              <div>
                <span className="font-extrabold text-white tracking-tight block leading-none">
                  CampusEscrow
                </span>
                <span className="text-[11px] text-slate-400 font-medium mt-1 block">
                  Atria Sports & Gym OS
                </span>
              </div>
            </div>
            <button onClick={() => setSidebarOpen(false)} className="lg:hidden text-slate-400 hover:text-white">
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="space-y-1">
            <p className="px-3 text-[10px] font-bold uppercase tracking-widest text-slate-500 mb-2">
              Workspace Navigation
            </p>
            {[
              { id: 'home', label: 'Command Dashboard', icon: LayoutDashboard },
              { id: 'student', label: 'Student Portal & Diet', icon: GraduationCap, badge: studentUser ? studentUser.usn : null },
              { id: 'attendant', label: 'Sports Admin Desk', icon: ShieldCheck, badge: adminUser ? 'ACTIVE' : null },
              { id: 'analytics', label: 'Analytics & Trust Board', icon: BarChart3 }
            ].map(item => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setTab(item.id);
                    setSidebarOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold transition ${
                    active
                      ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-md shadow-blue-600/25'
                      : 'text-slate-400 hover:text-white hover:bg-slate-900'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="w-4 h-4" />
                    {item.label}
                  </span>
                  {item.badge && (
                    <span className="px-2 py-0.5 rounded-md bg-white/15 text-[10px] font-mono">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="space-y-1 pt-2 border-t border-slate-800/80">
            <p className="px-3 text-[10px] font-bold uppercase tracking-widest text-slate-500 mb-2">
              Campus Facilities ({publicResources.length})
            </p>
            {[
              { id: 'ALL', label: 'All Campus Assets', count: publicResources.length, icon: Layers },
              { id: 'Sports Gear', label: 'Sports Gear Kits', count: gearList.length, icon: Trophy },
              { id: 'Gym Station', label: 'Gym Workout Stations', count: gymList.length, icon: Dumbbell },
              { id: 'Playground Court', label: 'Playground Courts', count: courtList.length, icon: MapPin }
            ].map(cat => {
              const Icon = cat.icon;
              const selected = categoryFilter === cat.id && (tab === 'home' || tab === 'student');
              return (
                <button
                  key={cat.id}
                  onClick={() => {
                    setCategoryFilter(cat.id);
                    if (tab !== 'home' && tab !== 'student') setTab('home');
                    setSidebarOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-3.5 py-2 rounded-xl text-xs font-semibold transition ${
                    selected
                      ? 'bg-slate-800/90 text-white border border-slate-700'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/60'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="w-3.5 h-3.5 text-blue-400" />
                    {cat.label}
                  </span>
                  <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-slate-900 text-slate-300">
                    {cat.count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="p-4 border-t border-slate-800/80 space-y-3 bg-slate-950">
          <div className="p-3 rounded-xl bg-slate-900/90 border border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className={`w-2.5 h-2.5 rounded-full ${backendOffline ? 'bg-rose-500 animate-ping' : 'bg-emerald-400'}`} />
              <div>
                <p className="text-[11px] font-bold text-slate-200">
                  {backendOffline ? 'Render Waking...' : 'Atlas Cloud Live'}
                </p>
                <p className="text-[10px] text-slate-500">
                  {demoMode ? 'Demo Speed (15s/30s)' : 'Standard (10m/45m)'}
                </p>
              </div>
            </div>
            <button
              onClick={() => setDarkMode(!darkMode)}
              title="Toggle Dark / Light Theme"
              className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300"
            >
              {darkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <div className="flex-1 flex flex-col min-w-0">
        <header
          className={`sticky top-0 z-30 border-b backdrop-blur-md px-4 lg:px-8 py-3.5 flex flex-wrap items-center justify-between gap-3 ${
            darkMode ? 'bg-slate-950/85 border-slate-800' : 'bg-white/85 border-slate-200'
          }`}
        >
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-xl border border-slate-300 dark:border-slate-700"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div>
              <h1 className="font-extrabold text-base sm:text-lg tracking-tight">
                Campus Gear & Court Checkout Board
              </h1>
              <p className="text-xs text-slate-500 hidden sm:block">
                Atria Institute of Technology • Time-Boxed Slot Escrow, OTP Verification & Fairness Engine
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={toggleDemoMode}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border transition shadow-xs ${
                demoMode
                  ? 'bg-amber-500 text-white border-amber-600'
                  : darkMode
                  ? 'bg-slate-900 text-slate-200 border-slate-700 hover:bg-slate-800'
                  : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
              }`}
            >
              <Zap className="w-3.5 h-3.5" />
              {demoMode ? 'Demo Timers ON' : 'Normal Timers'}
            </button>

            <button
              onClick={handleSeed}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-blue-600 text-white hover:bg-blue-700 shadow-xs transition"
            >
              <Database className="w-3.5 h-3.5" />
              Load 34 Campus Assets
            </button>
          </div>
        </header>

        <main className="p-4 lg:p-8 max-w-7xl w-full mx-auto space-y-6">
          {backendOffline && (
            <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-500 text-sm font-medium flex items-center gap-2.5">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              Render backend is waking up from sleep (~30 seconds). Please wait a moment and click Load 34 Campus Assets.
            </div>
          )}

          {toast && (
            <div
              className={`p-4 rounded-2xl border text-sm font-semibold flex items-center gap-2.5 shadow-sm ${
                toast.type === 'error'
                  ? 'bg-rose-500/10 border-rose-500/30 text-rose-600'
                  : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-600'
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

          {/* HOME TAB */}
          {tab === 'home' && (
            <div className="space-y-6">
              <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-blue-950 to-indigo-950 text-white p-7 md:p-10 shadow-xl">
                <div className="relative z-10 max-w-3xl space-y-4">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-xs font-semibold text-cyan-300">
                    <Sparkles className="w-3.5 h-3.5" />
                    Atria Institute of Technology • Smart Athletics & Gym Escrow
                  </div>
                  <h2 className="text-3xl md:text-4xl font-black tracking-tight leading-tight">
                    Zero Hoarding. Instant OTP Handover. 100-Point Fairness Trust.
                  </h2>
                  <p className="text-slate-300 text-sm md:text-base leading-relaxed">
                    Browse 34 live sports kits, gym workout stations, and floodlit courts. Register your USN, claim a 45-minute slot, unlock 4-player court quorums, or use the Student Calorie & Indian Diet Planner.
                  </p>

                  <div className="flex flex-wrap gap-3 pt-2">
                    <button
                      onClick={() => {
                        setAuthSubMode('login');
                        setTab('student');
                      }}
                      className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white text-slate-950 font-extrabold text-xs sm:text-sm hover:bg-blue-50 shadow-lg transition"
                    >
                      Student Login / Register <ArrowRight className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => {
                        setAdminSubMode('login');
                        setTab('attendant');
                      }}
                      className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white/10 border border-white/20 text-white font-bold text-xs sm:text-sm hover:bg-white/20 transition"
                    >
                      <ClipboardCheck className="w-4 h-4" />
                      Sports Admin Desk & Signup
                    </button>
                  </div>
                </div>
              </section>

              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                <div className={`p-5 rounded-2xl border shadow-xs ${surface}`}>
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Sports Gear Free</p>
                    <div className="p-2 rounded-xl bg-amber-500/10 text-amber-500"><Trophy className="w-4 h-4" /></div>
                  </div>
                  <p className="text-3xl font-black mt-2">
                    {gearList.filter(i => i.status === 'FREE').length} <span className="text-base font-semibold text-slate-400">/ {gearList.length}</span>
                  </p>
                  <p className="text-xs text-emerald-500 font-semibold mt-1">Cricket, Football, Badminton, TT</p>
                </div>

                <div className={`p-5 rounded-2xl border shadow-xs ${surface}`}>
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Gym Stations Free</p>
                    <div className="p-2 rounded-xl bg-indigo-500/10 text-indigo-500"><Dumbbell className="w-4 h-4" /></div>
                  </div>
                  <p className="text-3xl font-black mt-2">
                    {gymList.filter(i => i.status === 'FREE').length} <span className="text-base font-semibold text-slate-400">/ {gymList.length}</span>
                  </p>
                  <p className="text-xs text-emerald-500 font-semibold mt-1">Squat Racks, Benches, Cables, Cardio</p>
                </div>

                <div className={`p-5 rounded-2xl border shadow-xs ${surface}`}>
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Courts & Nets Open</p>
                    <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-500"><MapPin className="w-4 h-4" /></div>
                  </div>
                  <p className="text-3xl font-black mt-2">
                    {courtList.filter(i => i.status === 'FREE').length} <span className="text-base font-semibold text-slate-400">/ {courtList.length}</span>
                  </p>
                  <p className="text-xs text-blue-500 font-semibold mt-1">4-player squad quorum enforced</p>
                </div>

                <div className={`p-5 rounded-2xl border shadow-xs ${surface}`}>
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Overdue Flags</p>
                    <div className="p-2 rounded-xl bg-rose-500/10 text-rose-500"><AlertTriangle className="w-4 h-4" /></div>
                  </div>
                  <p className={`text-3xl font-black mt-2 ${overdueCount > 0 ? 'text-rose-500' : 'text-emerald-500'}`}>
                    {overdueCount}
                  </p>
                  <p className="text-xs text-slate-500 font-semibold mt-1">
                    {overdueCount > 0 ? '-15 Trust Points penalty active' : 'All active slots within 45m limit'}
                  </p>
                </div>
              </div>

              <div className="space-y-4">
                <div className={`p-4 rounded-2xl border flex flex-wrap items-center justify-between gap-3 ${surface}`}>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {['ALL', 'Sports Gear', 'Gym Station', 'Playground Court'].map(cat => (
                      <button
                        key={cat}
                        onClick={() => setCategoryFilter(cat)}
                        className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition ${
                          categoryFilter === cat
                            ? 'bg-blue-600 text-white shadow-xs'
                            : darkMode
                            ? 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        }`}
                      >
                        {cat === 'ALL' ? `All Facilities (${publicResources.length})` : cat}
                      </button>
                    ))}
                  </div>

                  <div className="relative w-full sm:w-64">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder="Search kit, rack, court..."
                      value={searchQuery}
                      onChange={e => setSearchQuery(e.target.value)}
                      className={`w-full pl-9 pr-3 py-2 rounded-xl border text-xs outline-none ${inputStyle}`}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                  {filteredResources.map(r => (
                    <div key={r.code} className={`p-5 rounded-2xl border shadow-xs flex flex-col justify-between space-y-4 transition hover:shadow-md ${surface}`}>
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 text-xs font-mono font-bold px-2.5 py-1 rounded-lg bg-slate-500/10">
                            {getCategoryIcon(r.category)}
                            {r.code}
                          </span>
                          <span
                            className={`text-[11px] font-extrabold px-2.5 py-1 rounded-full ${
                              r.status === 'FREE'
                                ? 'bg-emerald-500/15 text-emerald-600'
                                : r.status === 'MAINTENANCE'
                                ? 'bg-purple-500/15 text-purple-600'
                                : r.status === 'OVERDUE'
                                ? 'bg-rose-500/15 text-rose-600'
                                : 'bg-amber-500/15 text-amber-600'
                            }`}
                          >
                            {r.status}
                          </span>
                        </div>
                        <h3 className="font-bold text-sm sm:text-base mt-3 leading-snug">{r.name}</h3>
                        <p className="text-xs text-slate-500 mt-1">
                          {r.category} • Condition: <span className="font-semibold">{r.condition || 'Mint'}</span>
                        </p>
                        {r.expiresOrAvailableAt && (
                          <div className="mt-2.5">
                            <CountdownBadge targetTime={r.expiresOrAvailableAt} isOverdue={r.status === 'OVERDUE'} />
                          </div>
                        )}
                      </div>

                      <div className="pt-3 border-t border-slate-200/60 dark:border-slate-800">
                        {r.status === 'FREE' ? (
                          <button
                            onClick={() => handleReserve(r.code)}
                            className="w-full py-2.5 rounded-xl bg-slate-900 dark:bg-blue-600 text-white text-xs font-bold hover:opacity-90 transition"
                          >
                            {studentUser
                              ? r.requiredPlayers > 1
                                ? 'Initiate 4-Player Court Lock'
                                : 'Reserve Slot Now'
                              : 'Sign In to Reserve'}
                          </button>
                        ) : r.status === 'MAINTENANCE' ? (
                          <p className="text-xs text-purple-500 font-semibold text-center py-1">
                            Under Maintenance Quarantine
                          </p>
                        ) : (
                          <button
                            onClick={() => handleWaitlist(r.code)}
                            className="w-full py-2 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-600 text-xs font-bold hover:bg-amber-500/25 inline-flex items-center justify-center gap-1.5"
                          >
                            <BellRing className="w-3.5 h-3.5" />
                            Join Waitlist ({r.waitlistCount || 0} in queue)
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* STUDENT PORTAL */}
          {tab === 'student' && (
            <div className="space-y-6">
              {!studentUser ? (
                <div className={`max-w-2xl mx-auto p-6 md:p-8 rounded-3xl border shadow-sm space-y-6 ${surface}`}>
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/70 dark:border-slate-800 pb-4">
                    <div>
                      <h2 className="text-xl font-extrabold">Student Portal Access</h2>
                      <p className="text-xs text-slate-500">Sign in with your USN or register a new student account</p>
                    </div>
                    <div className="flex bg-slate-500/10 p-1 rounded-xl">
                      <button
                        onClick={() => setAuthSubMode('login')}
                        className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition ${
                          authSubMode === 'login' ? 'bg-blue-600 text-white' : 'text-slate-500'
                        }`}
                      >
                        Student Login
                      </button>
                      <button
                        onClick={() => setAuthSubMode('register')}
                        className={`px-3.5 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1 transition ${
                          authSubMode === 'register' ? 'bg-blue-600 text-white' : 'text-slate-500'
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
                          <label className="block text-xs font-bold uppercase text-slate-500 mb-1">University Seat Number (USN)</label>
                          <input
                            type="text"
                            required
                            placeholder="e.g. 1AT24CS068"
                            value={loginUsn}
                            onChange={e => setLoginUsn(e.target.value)}
                            className={`w-full px-3.5 py-2.5 rounded-xl border text-sm uppercase font-mono outline-none ${inputStyle}`}
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
                            Password <span className="font-normal text-slate-400">(Blank for pre-seeded demo USNs)</span>
                          </label>
                          <input
                            type="password"
                            placeholder="Enter password if self-registered"
                            value={loginPassword}
                            onChange={e => setLoginPassword(e.target.value)}
                            className={`w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none ${inputStyle}`}
                          />
                        </div>
                        <button
                          type="submit"
                          className="w-full py-3 rounded-xl bg-blue-600 text-white font-bold text-sm hover:bg-blue-700 inline-flex items-center justify-center gap-2 shadow-sm"
                        >
                          <LogIn className="w-4 h-4" /> Sign In to Student Dashboard
                        </button>
                      </form>

                      {students.length > 0 && (
                        <div className="pt-4 border-t border-slate-200/60 dark:border-slate-800">
                          <p className="text-xs font-bold uppercase text-slate-500 mb-2">Quick 1-Click Demo USNs:</p>
                          <div className="flex flex-wrap gap-2">
                            {students.slice(0, 8).map(s => (
                              <button
                                key={s.usn}
                                onClick={() => handleStudentLogin(null, s.usn)}
                                className="px-2.5 py-1.5 rounded-lg bg-slate-500/10 hover:bg-blue-600 hover:text-white text-xs font-mono transition"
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
                        <label className="block text-xs font-bold uppercase text-slate-500 mb-1">USN *</label>
                        <input
                          type="text"
                          required
                          placeholder="1AT24CS099"
                          value={regStudent.usn}
                          onChange={e => setRegStudent({ ...regStudent, usn: e.target.value })}
                          className={`w-full px-3 py-2.5 rounded-xl border text-sm uppercase font-mono outline-none ${inputStyle}`}
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Full Name *</label>
                        <input
                          type="text"
                          required
                          placeholder="Full Name"
                          value={regStudent.name}
                          onChange={e => setRegStudent({ ...regStudent, name: e.target.value })}
                          className={`w-full px-3 py-2.5 rounded-xl border text-sm outline-none ${inputStyle}`}
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Department</label>
                        <select
                          value={regStudent.department}
                          onChange={e => setRegStudent({ ...regStudent, department: e.target.value })}
                          className={`w-full px-3 py-2.5 rounded-xl border text-sm outline-none ${inputStyle}`}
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
                        <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Semester</label>
                        <select
                          value={regStudent.semester}
                          onChange={e => setRegStudent({ ...regStudent, semester: e.target.value })}
                          className={`w-full px-3 py-2.5 rounded-xl border text-sm outline-none ${inputStyle}`}
                        >
                          <option>1st Sem</option>
                          <option>2nd Sem</option>
                          <option>3rd Sem</option>
                          <option>4th Sem</option>
                          <option>5th Sem</option>
                          <option>6th Sem</option>
                          <option>7th Sem</option>
                          <option>8th Sem</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-bold uppercase text-slate-500 mb-1">College Email</label>
                        <input
                          type="email"
                          placeholder="usn@atria.edu"
                          value={regStudent.email}
                          onChange={e => setRegStudent({ ...regStudent, email: e.target.value })}
                          className={`w-full px-3 py-2.5 rounded-xl border text-sm outline-none ${inputStyle}`}
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Phone Number</label>
                        <input
                          type="tel"
                          placeholder="+91 98765 43210"
                          value={regStudent.phone}
                          onChange={e => setRegStudent({ ...regStudent, phone: e.target.value })}
                          className={`w-full px-3 py-2.5 rounded-xl border text-sm outline-none ${inputStyle}`}
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Create Password *</label>
                        <input
                          type="password"
                          required
                          placeholder="Minimum 4 characters"
                          value={regStudent.password}
                          onChange={e => setRegStudent({ ...regStudent, password: e.target.value })}
                          className={`w-full px-3 py-2.5 rounded-xl border text-sm outline-none ${inputStyle}`}
                        />
                      </div>
                      <button
                        type="submit"
                        className="sm:col-span-2 py-3 rounded-xl bg-blue-600 text-white font-bold text-sm hover:bg-blue-700 inline-flex items-center justify-center gap-2 shadow-sm"
                      >
                        <UserPlus className="w-4 h-4" /> Complete Student Registration (Starts with 100 Trust Points)
                      </button>
                    </form>
                  )}
                </div>
              ) : (
                <div className="space-y-6">
                  {/* Profile Header */}
                  <div className={`p-5 rounded-2xl border shadow-xs flex flex-wrap items-center justify-between gap-4 ${surface}`}>
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white font-black flex items-center justify-center text-lg">
                        {studentUser.name?.[0] || 'S'}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h2 className="font-extrabold text-lg">{studentUser.name}</h2>
                          <span className="px-2.5 py-0.5 rounded-md bg-blue-500/10 text-blue-600 font-mono text-xs font-bold">
                            {studentUser.usn}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500">
                          {studentUser.department || 'CSE'} • {studentUser.semester || '5th Sem'} • Total Checkouts: {studentUser.totalCheckouts || 0}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="px-4 py-2 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center gap-2.5">
                        <Award className="w-5 h-5 text-emerald-500" />
                        <div>
                          <p className="text-[10px] uppercase font-bold text-emerald-600">Fairness Trust Score</p>
                          <p className="text-sm font-black text-emerald-600">{studentUser.trustScore ?? 100} / 100</p>
                        </div>
                      </div>

                      <button
                        onClick={() => {
                          setStudentUser(null);
                          setMyStatus(null);
                        }}
                        className="px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold hover:bg-slate-500/10 inline-flex items-center gap-1.5"
                      >
                        <LogOut className="w-3.5 h-3.5" /> Sign Out
                      </button>
                    </div>
                  </div>

                  {/* STUDENT-ONLY MODE SWITCHER */}
                  <div className={`p-2 rounded-2xl border flex flex-wrap items-center gap-2 ${surface}`}>
                    <button
                      type="button"
                      onClick={() => setStudentViewMode('facilities')}
                      className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-extrabold transition ${
                        studentViewMode === 'facilities'
                          ? 'bg-blue-600 text-white shadow-xs'
                          : 'text-slate-500 hover:bg-slate-500/10'
                      }`}
                    >
                      <Dumbbell className="w-4 h-4" /> Campus Gear, Gym & Courts
                    </button>
                    <button
                      type="button"
                      onClick={() => setStudentViewMode('nutrition')}
                      className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-extrabold transition ${
                        studentViewMode === 'nutrition'
                          ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-xs'
                          : 'text-slate-500 hover:bg-slate-500/10'
                      }`}
                    >
                      <Flame className="w-4 h-4" /> Calorie & Indian Diet Planner
                    </button>
                    <button
                      type="button"
                      onClick={() => setStudentViewMode("workout")}
                      className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-extrabold transition ${
                        studentViewMode === "workout"
                          ? "bg-gradient-to-r from-indigo-600 to-purple-600 text-white shadow-xs"
                          : "text-slate-500 hover:bg-slate-500/10"
                      }`}
                    >
                      <Calendar className="w-4 h-4" /> Workout Plan Builder & Routine Generator
                    </button>
                  </div>

                  {studentViewMode === 'nutrition' ? (() => {
                    const plan = computeNutritionPlan();
                    const mealsList = Array.isArray(plan?.meals) ? plan.meals : [];
                    return (
                      <div className="space-y-6">
                        <div className={`p-6 rounded-3xl border shadow-xs space-y-5 ${surface}`}>
                          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/70 dark:border-slate-800 pb-4">
                            <div>
                              <span className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-500">
                                Student-Exclusive Fitness & Nutrition Engine
                              </span>
                              <h3 className="text-lg font-black">
                                Step 1: Enter Body Details & Calculate Calories
                              </h3>
                            </div>
                            {caloriesCalculated && (
                              <button
                                type="button"
                                onClick={handleSaveFitnessPlan}
                                className="px-4 py-2.5 rounded-xl bg-blue-600 text-white text-xs font-bold hover:bg-blue-700 shadow-xs"
                              >
                                Save Plan to My USN Profile
                              </button>
                            )}
                          </div>

                          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                            <div>
                              <label className="block text-xs font-bold text-slate-500 mb-1">Gender</label>
                              <select
                                value={calcForm.gender}
                                onChange={e => setCalcForm({ ...calcForm, gender: e.target.value })}
                                className={`w-full px-3 py-2.5 rounded-xl border text-xs outline-none ${inputStyle}`}
                              >
                                <option value="male">Male</option>
                                <option value="female">Female</option>
                              </select>
                            </div>
                            <div>
                              <label className="block text-xs font-bold text-slate-500 mb-1">Age (yrs)</label>
                              <input
                                type="number"
                                min={16}
                                max={50}
                                value={calcForm.age}
                                onChange={e => setCalcForm({ ...calcForm, age: e.target.value })}
                                className={`w-full px-3 py-2.5 rounded-xl border text-xs font-mono outline-none ${inputStyle}`}
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-bold text-slate-500 mb-1">Height (cm)</label>
                              <input
                                type="number"
                                min={130}
                                max={220}
                                value={calcForm.heightCm}
                                onChange={e => setCalcForm({ ...calcForm, heightCm: e.target.value })}
                                className={`w-full px-3 py-2.5 rounded-xl border text-xs font-mono outline-none ${inputStyle}`}
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-bold text-slate-500 mb-1">Weight (kg)</label>
                              <input
                                type="number"
                                min={35}
                                max={160}
                                value={calcForm.weightKg}
                                onChange={e => setCalcForm({ ...calcForm, weightKg: e.target.value })}
                                className={`w-full px-3 py-2.5 rounded-xl border text-xs font-mono outline-none ${inputStyle}`}
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-bold text-slate-500 mb-1">Activity Level</label>
                              <select
                                value={calcForm.activity}
                                onChange={e => setCalcForm({ ...calcForm, activity: e.target.value })}
                                className={`w-full px-3 py-2.5 rounded-xl border text-xs outline-none ${inputStyle}`}
                              >
                                <option value="1.2">Sedentary (Desk/Classes)</option>
                                <option value="1.375">Light (1–3x Gym/Sports)</option>
                                <option value="1.55">Moderate (4–6x Gym/Sports)</option>
                                <option value="1.725">Athlete (Daily Training)</option>
                              </select>
                            </div>
                            <div>
                              <label className="block text-xs font-bold text-slate-500 mb-1">Indian Diet Type</label>
                              <select
                                value={calcForm.dietType}
                                onChange={e => setCalcForm({ ...calcForm, dietType: e.target.value })}
                                className={`w-full px-3 py-2.5 rounded-xl border text-xs outline-none ${inputStyle}`}
                              >
                                <option value="nonveg">Non-Veg (Eggs & Chicken)</option>
                                <option value="veg">Pure Veg (Paneer, Soya & Whey)</option>
                              </select>
                            </div>
                          </div>

                          <div className="pt-1 flex flex-wrap items-center gap-3">
                            <button
                              type="button"
                              onClick={() => setCaloriesCalculated(true)}
                              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-emerald-600 text-white text-xs sm:text-sm font-extrabold hover:bg-emerald-700 shadow-md transition"
                            >
                              <Flame className="w-4 h-4" />
                              {caloriesCalculated ? 'Recalculate Calories' : 'Calculate Calories'}
                            </button>
                            {!caloriesCalculated && (
                              <span className="text-xs text-slate-500">
                                Enter your height, weight, age & activity above, then click <strong>Calculate Calories</strong>.
                              </span>
                            )}
                          </div>

                          {caloriesCalculated && (
                            <div className="space-y-5 pt-4 border-t border-slate-200/70 dark:border-slate-800">
                              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                {[
                                  {
                                    id: 'lose',
                                    title: 'Body Fat Loss (Cutting)',
                                    cal: plan.loseCal,
                                    desc: '-450 kcal deficit • High protein to protect lean muscle'
                                  },
                                  {
                                    id: 'maintain',
                                    title: 'Maintenance Calories (TDEE)',
                                    cal: plan.maintenance,
                                    desc: 'Steady weight & peak campus sports performance'
                                  },
                                  {
                                    id: 'gain',
                                    title: 'Body & Muscle Gain (Lean Bulk)',
                                    cal: plan.gainCal,
                                    desc: '+350 kcal surplus • Clean hypertrophy without excess fat'
                                  }
                                ].map(card => {
                                  const selected = calcForm.selectedGoal === card.id;
                                  return (
                                    <button
                                      key={card.id}
                                      type="button"
                                      onClick={() => setCalcForm({ ...calcForm, selectedGoal: card.id })}
                                      className={`text-left p-5 rounded-2xl border-2 transition ${
                                        selected
                                          ? 'border-emerald-500 bg-emerald-500/10 shadow-sm'
                                          : 'border-slate-200/70 dark:border-slate-800 hover:border-emerald-500/50'
                                      }`}
                                    >
                                      <div className="flex items-center justify-between">
                                        <span className="text-xs font-extrabold uppercase text-emerald-600">{card.title}</span>
                                        <Scale className="w-4 h-4 text-emerald-500" />
                                      </div>
                                      <p className="text-3xl font-black mt-2">
                                        {card.cal} <span className="text-sm font-semibold text-slate-400">kcal/day</span>
                                      </p>
                                      <p className="text-xs text-slate-500 mt-1">{card.desc}</p>
                                    </button>
                                  );
                                })}
                              </div>

                              <div className="p-4 rounded-2xl bg-slate-500/5 border border-slate-500/10 flex flex-wrap items-center justify-between gap-4">
                                <div>
                                  <p className="text-xs font-bold uppercase text-slate-500">Selected Goal Target</p>
                                  <p className="text-base font-black">
                                    {plan.activeCalories} kcal/day • {calcForm.dietType === 'nonveg' ? 'Non-Veg' : 'Pure Veg'} Target
                                  </p>
                                </div>
                                <div className="flex flex-wrap gap-2">
                                  <span className="px-3 py-1.5 rounded-xl bg-emerald-500/15 text-emerald-600 text-xs font-extrabold">
                                    Protein: {plan.proteinGrams}g
                                  </span>
                                  <span className="px-3 py-1.5 rounded-xl bg-blue-500/15 text-blue-600 text-xs font-extrabold">
                                    Carbs: {plan.carbGrams}g
                                  </span>
                                  <span className="px-3 py-1.5 rounded-xl bg-amber-500/15 text-amber-600 text-xs font-extrabold">
                                    Healthy Fats: {plan.fatGrams}g
                                  </span>
                                </div>
                              </div>

                              <div className="space-y-3 pt-2">
                                <label className="block text-xs font-bold text-slate-500">
                                  Step 2: Choose Indian Meal Style & Generate Diet Plan
                                </label>
                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                                  {[
                                    { id: 'gym', label: 'High-Protein Gym Prep (Oats, Rice, Chicken/Paneer)' },
                                    { id: 'south', label: 'South Indian Tiffin & Meals (Idli/Dosa, Sambar, Sundal)' },
                                    { id: 'hostel', label: 'Hostel / PG Quick Budget (Kettle Oats, Mess Dal, Soya/Eggs)' }
                                  ].map(opt => (
                                    <button
                                      key={opt.id}
                                      type="button"
                                      onClick={() => setCalcForm({ ...calcForm, mealStyle: opt.id })}
                                      className={`px-3 py-2.5 rounded-xl border text-xs font-bold text-left transition ${
                                        (calcForm.mealStyle || 'gym') === opt.id
                                          ? 'border-blue-500 bg-blue-500/15 text-blue-600'
                                          : 'border-slate-200/70 dark:border-slate-800 text-slate-500 hover:border-blue-500/40'
                                      }`}
                                    >
                                      {opt.label}
                                    </button>
                                  ))}
                                </div>

                                <div className="pt-2">
                                  <button
                                    type="button"
                                    onClick={() => setDietSuggested(true)}
                                    className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white text-xs sm:text-sm font-extrabold hover:opacity-95 shadow-md transition"
                                  >
                                    <Utensils className="w-4 h-4" />
                                    {dietSuggested ? 'Refresh Suggested Indian Diet' : 'Suggest Indian Diet Plan'}
                                  </button>
                                </div>
                              </div>
                            </div>
                          )}
                        </div>

                        {caloriesCalculated && dietSuggested && (
                          <div className="space-y-3">
                            <div className="flex items-center justify-between px-1">
                              <h4 className="text-sm font-extrabold uppercase tracking-wider text-emerald-600">
                                Recommended 4-Meal Indian Diet ({plan.activeCalories} kcal • {plan.proteinGrams}g Protein • Zero Added Sugar)
                              </h4>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                              {mealsList.map((m, idx) => (
                                <div key={idx} className={`p-5 rounded-2xl border shadow-xs space-y-2 ${surface}`}>
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-emerald-600">
                                      <Utensils className="w-3.5 h-3.5" /> {m.slot}
                                    </span>
                                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/15 text-emerald-600">
                                      {m.protein}
                                    </span>
                                  </div>
                                  <p className="text-sm font-medium leading-relaxed">{m.items}</p>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })() ) : studentViewMode === "workout" ? (
                    <div className="space-y-6">
                      {/* Suggested Routine Generator Card */}
                      <div className={`p-6 rounded-3xl border shadow-xs space-y-5 ${surface}`}>
                        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/70 dark:border-slate-800 pb-4">
                          <div>
                            <span className="text-[11px] font-extrabold uppercase tracking-wider text-indigo-500">
                              Student-Exclusive Training Studio
                            </span>
                            <h3 className="text-lg font-black">
                              Smart Workout Split Generator & Custom Routine Builder
                            </h3>
                          </div>
                          {workoutSchedule.length > 0 && (
                            <button
                              type="button"
                              onClick={handleSaveWorkoutPlan}
                              className="px-4 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 shadow-xs"
                            >
                              Save Workout Plan to My USN
                            </button>
                          )}
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                          <div>
                            <label className="block text-xs font-bold text-slate-500 mb-1">Training Goal</label>
                            <select
                              value={workoutConfig.goal}
                              onChange={e => setWorkoutConfig({ ...workoutConfig, goal: e.target.value })}
                              className={`w-full px-3 py-2.5 rounded-xl border text-xs outline-none ${inputStyle}`}
                            >
                              <option value="hypertrophy">Lean Muscle Gain (Hypertrophy)</option>
                              <option value="strength">Strength & Compound Power</option>
                              <option value="fatloss">Fat Loss & Conditioning</option>
                            </select>
                          </div>

                          <div>
                            <label className="block text-xs font-bold text-slate-500 mb-1">Weekly Training Split</label>
                            <select
                              value={workoutConfig.splitDays}
                              onChange={e => setWorkoutConfig({ ...workoutConfig, splitDays: e.target.value })}
                              className={`w-full px-3 py-2.5 rounded-xl border text-xs outline-none ${inputStyle}`}
                            >
                              <option value="6day">6-Day Dual-Muscle Split (Chest/Tri, Back/Bi, Legs/Shoulders)</option>
                              <option value="4day">4-Day Upper / Lower Athletic Split</option>
                              <option value="3day">3-Day Full Body Campus Schedule</option>
                            </select>
                          </div>

                          <div>
                            <label className="block text-xs font-bold text-slate-500 mb-1">Experience Level</label>
                            <select
                              value={workoutConfig.level}
                              onChange={e => setWorkoutConfig({ ...workoutConfig, level: e.target.value })}
                              className={`w-full px-3 py-2.5 rounded-xl border text-xs outline-none ${inputStyle}`}
                            >
                              <option value="beginner">Beginner (0–6 Months)</option>
                              <option value="intermediate">Intermediate (6–24 Months)</option>
                              <option value="advanced">Advanced Lifter</option>
                            </select>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-3">
                          <button
                            type="button"
                            onClick={generateSuggestedWorkout}
                            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 text-white text-xs sm:text-sm font-extrabold hover:opacity-95 shadow-md transition"
                          >
                            <Sparkles className="w-4 h-4" />
                            Suggest Workout Plan
                          </button>
                          {workoutSchedule.length > 0 && (
                            <button
                              type="button"
                              onClick={() => setWorkoutSchedule([])}
                              className="px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-500 hover:bg-slate-500/10"
                            >
                              Clear Routine
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Create Your Own Custom Exercise Builder */}
                      <form onSubmit={handleAddCustomExercise} className={`p-6 rounded-3xl border shadow-xs space-y-4 ${surface}`}>
                        <div>
                          <span className="text-[11px] font-extrabold uppercase tracking-wider text-blue-500">
                            Create Your Own Workout Plan
                          </span>
                          <h4 className="text-base font-extrabold">
                            Add Custom Exercise to Any Day (Mapped to Campus Gym Stations)
                          </h4>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end">
                          <div>
                            <label className="block text-xs font-bold text-slate-500 mb-1">Day</label>
                            <select
                              value={customExercise.day}
                              onChange={e => setCustomExercise({ ...customExercise, day: e.target.value })}
                              className={`w-full px-3 py-2.5 rounded-xl border text-xs outline-none ${inputStyle}`}
                            >
                              <option>Monday</option>
                              <option>Tuesday</option>
                              <option>Wednesday</option>
                              <option>Thursday</option>
                              <option>Friday</option>
                              <option>Saturday</option>
                            </select>
                          </div>

                          <div className="lg:col-span-2">
                            <label className="block text-xs font-bold text-slate-500 mb-1">Exercise Name *</label>
                            <input
                              type="text"
                              required
                              placeholder="e.g. Incline Dumbbell Press / Bulgarian Split Squat"
                              value={customExercise.exercise}
                              onChange={e => setCustomExercise({ ...customExercise, exercise: e.target.value })}
                              className={`w-full px-3 py-2.5 rounded-xl border text-xs outline-none ${inputStyle}`}
                            />
                          </div>

                          <div>
                            <label className="block text-xs font-bold text-slate-500 mb-1">Sets</label>
                            <input
                              type="text"
                              value={customExercise.sets}
                              onChange={e => setCustomExercise({ ...customExercise, sets: e.target.value })}
                              className={`w-full px-3 py-2.5 rounded-xl border text-xs font-mono outline-none ${inputStyle}`}
                            />
                          </div>

                          <div>
                            <label className="block text-xs font-bold text-slate-500 mb-1">Reps / Time</label>
                            <input
                              type="text"
                              value={customExercise.reps}
                              onChange={e => setCustomExercise({ ...customExercise, reps: e.target.value })}
                              className={`w-full px-3 py-2.5 rounded-xl border text-xs font-mono outline-none ${inputStyle}`}
                            />
                          </div>

                          <button
                            type="submit"
                            className="py-2.5 px-4 rounded-xl bg-blue-600 text-white text-xs font-bold hover:bg-blue-700 inline-flex items-center justify-center gap-1.5 shadow-sm"
                          >
                            <PlusCircle className="w-4 h-4" /> Add Exercise
                          </button>
                        </div>
                      </form>

                      {/* Weekly Workout Plan Cards */}
                      {workoutSchedule.length > 0 ? (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {workoutSchedule.map(dayPlan => (
                            <div key={dayPlan.id} className={`p-5 rounded-2xl border shadow-xs space-y-3 ${surface}`}>
                              <div className="flex items-center justify-between gap-2 border-b border-slate-200/60 dark:border-slate-800 pb-2.5">
                                <h4 className="font-extrabold text-sm text-indigo-600">{dayPlan.day}</h4>
                                <span className="px-2.5 py-0.5 rounded-md bg-indigo-500/10 text-indigo-600 font-mono text-[11px] font-bold">
                                  {dayPlan.station}
                                </span>
                              </div>
                              <ul className="space-y-2">
                                {(dayPlan.exercises || []).map((ex, idx) => (
                                  <li key={idx} className="flex items-center justify-between gap-2 text-xs font-medium p-2 rounded-xl bg-slate-500/5">
                                    <span>• {ex}</span>
                                    <button
                                      type="button"
                                      onClick={() => handleRemoveExercise(dayPlan.id, idx)}
                                      title="Remove exercise"
                                      className="text-slate-400 hover:text-rose-500 p-1"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className={`p-8 rounded-3xl border text-center space-y-2 ${surface}`}>
                          <Dumbbell className="w-8 h-8 text-indigo-500 mx-auto" />
                          <p className="font-bold text-sm">No workout schedule active yet</p>
                          <p className="text-xs text-slate-500">
                            Click <strong>Suggest Workout Plan</strong> above for an instant split, or build your own routine day-by-day!
                          </p>
                        </div>
                      )}
                    </div>
                  ) : (
                    <>
                      {myStatus?.activeResource && (
                        <div className="p-6 rounded-3xl bg-gradient-to-r from-blue-950 via-indigo-950 to-slate-900 text-white shadow-lg flex flex-wrap items-center justify-between gap-4">
                          <div>
                            <span className="text-xs uppercase font-bold tracking-wider text-cyan-300">
                              Active Escrow Hold • {myStatus.activeResource.status}
                            </span>
                            <h3 className="text-xl font-black mt-0.5">{myStatus.activeResource.name}</h3>
                            <p className="text-xs text-slate-300 mt-1">
                              Squad: {myStatus.activeResource.joinedCount}/{myStatus.activeResource.requiredPlayers} players
                              {myStatus.activeResource.joinCode && (
                                <> • Court Join Code: <strong className="text-amber-300 font-mono text-sm">{myStatus.activeResource.joinCode}</strong></>
                              )}
                            </p>
                          </div>

                          {myStatus.activeResource.pickupOtp && myStatus.activeResource.status === 'RESERVED' && (
                            <div className="px-5 py-3 rounded-2xl bg-white/10 border border-white/20 text-center">
                              <p className="text-[10px] uppercase tracking-wider text-emerald-300 font-bold">Desk Pickup OTP</p>
                              <p className="text-2xl font-mono font-black tracking-widest text-white">
                                {myStatus.activeResource.pickupOtp}
                              </p>
                            </div>
                          )}
                        </div>
                      )}

                      <div className={`p-4 rounded-2xl border flex flex-wrap items-center justify-between gap-3 ${surface}`}>
                        <div className="flex flex-wrap items-center gap-1.5">
                          {['ALL', 'Sports Gear', 'Gym Station', 'Playground Court'].map(cat => (
                            <button
                              key={cat}
                              onClick={() => setCategoryFilter(cat)}
                              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition ${
                                categoryFilter === cat
                                  ? 'bg-blue-600 text-white'
                                  : 'bg-slate-500/10 text-slate-500 hover:text-slate-800'
                              }`}
                            >
                              {cat === 'ALL' ? `All (${publicResources.length})` : cat}
                            </button>
                          ))}
                        </div>
                        <div className="relative w-full sm:w-64">
                          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                          <input
                            type="text"
                            placeholder="Filter by name or code..."
                            value={searchQuery}
                            onChange={e => setSearchQuery(e.target.value)}
                            className={`w-full pl-9 pr-3 py-2 rounded-xl border text-xs outline-none ${inputStyle}`}
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                        {filteredResources.map(r => (
                          <div key={r.code} className={`p-5 rounded-2xl border shadow-xs flex flex-col justify-between space-y-4 ${surface}`}>
                            <div>
                              <div className="flex items-center justify-between gap-2">
                                <span className="inline-flex items-center gap-1.5 text-xs font-mono font-bold px-2.5 py-1 rounded-lg bg-slate-500/10">
                                  {getCategoryIcon(r.category)}
                                  {r.code}
                                </span>
                                <span
                                  className={`text-[11px] font-extrabold px-2.5 py-1 rounded-full ${
                                    r.status === 'FREE'
                                      ? 'bg-emerald-500/15 text-emerald-600'
                                      : r.status === 'MAINTENANCE'
                                      ? 'bg-purple-500/15 text-purple-600'
                                      : r.status === 'OVERDUE'
                                      ? 'bg-rose-500/15 text-rose-600'
                                      : 'bg-amber-500/15 text-amber-600'
                                  }`}
                                >
                                  {r.status}
                                </span>
                              </div>
                              <h4 className="font-bold text-sm sm:text-base mt-3">{r.name}</h4>
                              <p className="text-xs text-slate-500 mt-1">
                                {r.category} • Condition: <span className="font-semibold">{r.condition || 'Mint'}</span>
                              </p>
                              {r.maintenanceNote && (
                                <p className="text-xs text-purple-500 mt-1">Note: {r.maintenanceNote}</p>
                              )}
                              {r.expiresOrAvailableAt && (
                                <div className="mt-2.5">
                                  <CountdownBadge targetTime={r.expiresOrAvailableAt} isOverdue={r.status === 'OVERDUE'} />
                                </div>
                              )}
                            </div>

                            <div className="pt-3 border-t border-slate-200/60 dark:border-slate-800 space-y-2">
                              {r.status === 'FREE' && (
                                <button
                                  onClick={() => handleReserve(r.code)}
                                  className="w-full py-2.5 rounded-xl bg-blue-600 text-white text-xs font-bold hover:bg-blue-700 transition"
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
                                    className={`w-28 px-2.5 py-2 rounded-xl border text-xs font-mono outline-none ${inputStyle}`}
                                  />
                                  <button
                                    onClick={() => handleJoinCourt(r.code)}
                                    className="flex-1 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-700"
                                  >
                                    Join Squad ({r.joinedCount}/{r.requiredPlayers})
                                  </button>
                                </div>
                              )}

                              {(r.status === 'RESERVED' || r.status === 'CHECKED_OUT' || r.status === 'OVERDUE') && (
                                <button
                                  onClick={() => handleWaitlist(r.code)}
                                  className="w-full py-2 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-600 text-xs font-bold hover:bg-amber-500/25 inline-flex items-center justify-center gap-1.5"
                                >
                                  <BellRing className="w-3.5 h-3.5" />
                                  Join FIFO Waitlist ({r.waitlistCount || 0} waiting)
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>
          )}

          {/* SPORTS ADMIN DESK */}
          {tab === 'attendant' && (
            <div className="space-y-6">
              {!adminUser ? (
                <div className={`max-w-xl mx-auto p-6 md:p-8 rounded-3xl border shadow-sm space-y-6 ${surface}`}>
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/70 dark:border-slate-800 pb-4">
                    <div>
                      <h2 className="text-xl font-extrabold">Sports Admin & Attendant Desk</h2>
                      <p className="text-xs text-slate-500">Sign in or register a new authorized coordinator</p>
                    </div>
                    <div className="flex bg-slate-500/10 p-1 rounded-xl">
                      <button
                        onClick={() => setAdminSubMode('login')}
                        className={`px-3.5 py-1.5 rounded-lg text-xs font-bold ${
                          adminSubMode === 'login' ? 'bg-blue-600 text-white' : 'text-slate-500'
                        }`}
                      >
                        Admin Login
                      </button>
                      <button
                        onClick={() => setAdminSubMode('register')}
                        className={`px-3.5 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1 ${
                          adminSubMode === 'register' ? 'bg-blue-600 text-white' : 'text-slate-500'
                        }`}
                      >
                        <UserPlus className="w-3.5 h-3.5" /> Register Admin
                      </button>
                    </div>
                  </div>

                  {adminSubMode === 'login' ? (
                    <form onSubmit={handleAdminLogin} className="space-y-4">
                      <div>
                        <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Staff ID</label>
                        <input
                          type="text"
                          value={adminLoginForm.staffId}
                          onChange={e => setAdminLoginForm({ ...adminLoginForm, staffId: e.target.value })}
                          placeholder="DESK-01"
                          className={`w-full px-3.5 py-2.5 rounded-xl border text-sm uppercase font-mono outline-none ${inputStyle}`}
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Admin PIN / Password</label>
                        <input
                          type="password"
                          required
                          value={adminLoginForm.pin}
                          onChange={e => setAdminLoginForm({ ...adminLoginForm, pin: e.target.value })}
                          placeholder="Default Desk PIN: 1234"
                          className={`w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none ${inputStyle}`}
                        />
                      </div>
                      <button
                        type="submit"
                        className="w-full py-3 rounded-xl bg-blue-600 text-white font-bold text-sm hover:bg-blue-700 inline-flex items-center justify-center gap-2"
                      >
                        <KeyRound className="w-4 h-4" /> Unlock Sports Admin Desk
                      </button>
                    </form>
                  ) : (
                    <form onSubmit={handleAdminRegister} className="space-y-4">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Staff / Faculty ID *</label>
                          <input
                            type="text"
                            required
                            placeholder="STF-104"
                            value={regAdmin.staffId}
                            onChange={e => setRegAdmin({ ...regAdmin, staffId: e.target.value })}
                            className={`w-full px-3 py-2.5 rounded-xl border text-sm uppercase font-mono outline-none ${inputStyle}`}
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Coordinator Name *</label>
                          <input
                            type="text"
                            required
                            placeholder="Prof. / Coach Name"
                            value={regAdmin.name}
                            onChange={e => setRegAdmin({ ...regAdmin, name: e.target.value })}
                            className={`w-full px-3 py-2.5 rounded-xl border text-sm outline-none ${inputStyle}`}
                          />
                        </div>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Role</label>
                          <select
                            value={regAdmin.role}
                            onChange={e => setRegAdmin({ ...regAdmin, role: e.target.value })}
                            className={`w-full px-3 py-2.5 rounded-xl border text-sm outline-none ${inputStyle}`}
                          >
                            <option>Sports Coordinator</option>
                            <option>Physical Education Director</option>
                            <option>Equipment Attendant</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Create PIN / Password *</label>
                          <input
                            type="password"
                            required
                            placeholder="Custom PIN"
                            value={regAdmin.pin}
                            onChange={e => setRegAdmin({ ...regAdmin, pin: e.target.value })}
                            className={`w-full px-3 py-2.5 rounded-xl border text-sm outline-none ${inputStyle}`}
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
                          Institutional Invite Code * <span className="font-normal text-slate-400">(Use: ATRIA-SPORTS-2026)</span>
                        </label>
                        <input
                          type="text"
                          required
                          placeholder="ATRIA-SPORTS-2026"
                          value={regAdmin.inviteCode}
                          onChange={e => setRegAdmin({ ...regAdmin, inviteCode: e.target.value })}
                          className={`w-full px-3 py-2.5 rounded-xl border text-sm font-mono outline-none ${inputStyle}`}
                        />
                      </div>
                      <button
                        type="submit"
                        className="w-full py-3 rounded-xl bg-blue-600 text-white font-bold text-sm hover:bg-blue-700"
                      >
                        Register & Open Admin Desk
                      </button>
                    </form>
                  )}
                </div>
              ) : (
                <div className="space-y-6">
                  <div className={`p-5 rounded-2xl border shadow-xs flex flex-wrap items-center justify-between gap-4 ${surface}`}>
                    <div>
                      <span className="text-xs font-bold uppercase text-blue-500">{adminUser.role}</span>
                      <h2 className="text-lg font-extrabold">
                        {adminUser.name} <span className="text-xs font-mono text-slate-400">({adminUser.staffId})</span>
                      </h2>
                    </div>
                    <button
                      onClick={() => setAdminUser(null)}
                      className="px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold hover:bg-slate-500/10 inline-flex items-center gap-1.5"
                    >
                      <LogOut className="w-3.5 h-3.5" /> Lock Admin Desk
                    </button>
                  </div>

                  <div className={`p-6 rounded-3xl border shadow-xs space-y-4 ${surface}`}>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="text-[11px] font-extrabold uppercase tracking-wider text-blue-500">
                          Admin Inventory & Facility Builder
                        </span>
                        <h3 className="text-base font-extrabold">
                          Add New Sports Gear, Gym Equipment, or Playground Court
                        </h3>
                      </div>
                      <div className="flex gap-1.5">
                        {[
                          { label: '+ Sports Gear', cat: 'Sports Gear', codePrefix: 'SPT-', players: 1 },
                          { label: '+ Gym Station', cat: 'Gym Station', codePrefix: 'GYM-', players: 1 },
                          { label: '+ Playground Court', cat: 'Playground Court', codePrefix: 'CRT-', players: 4 }
                        ].map(preset => (
                          <button
                            key={preset.cat}
                            type="button"
                            onClick={() =>
                              setNewAsset({
                                ...newAsset,
                                category: preset.cat,
                                code: preset.codePrefix,
                                requiredPlayers: preset.players
                              })
                            }
                            className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-blue-500/10 text-blue-600 hover:bg-blue-600 hover:text-white transition"
                          >
                            {preset.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <form onSubmit={handleAddResource} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end">
                      <div>
                        <label className="block text-xs font-bold text-slate-500 mb-1">Category *</label>
                        <select
                          value={newAsset.category}
                          onChange={e => {
                            const cat = e.target.value;
                            setNewAsset({
                              ...newAsset,
                              category: cat,
                              requiredPlayers: cat === 'Playground Court' ? 4 : 1
                            });
                          }}
                          className={`w-full px-3 py-2.5 rounded-xl border text-xs font-semibold outline-none ${inputStyle}`}
                        >
                          <option value="Sports Gear">Sports Gear</option>
                          <option value="Gym Station">Gym Station</option>
                          <option value="Playground Court">Playground Court</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-500 mb-1">Asset Code *</label>
                        <input
                          type="text"
                          required
                          placeholder="e.g. GYM-15 / CRT-07"
                          value={newAsset.code}
                          onChange={e => setNewAsset({ ...newAsset, code: e.target.value })}
                          className={`w-full px-3 py-2.5 rounded-xl border text-xs font-mono uppercase outline-none ${inputStyle}`}
                        />
                      </div>

                      <div className="lg:col-span-2">
                        <label className="block text-xs font-bold text-slate-500 mb-1">Equipment / Court Name *</label>
                        <input
                          type="text"
                          required
                          placeholder="e.g. Calf Raise Machine / Kabaddi Mat Court"
                          value={newAsset.name}
                          onChange={e => setNewAsset({ ...newAsset, name: e.target.value })}
                          className={`w-full px-3 py-2.5 rounded-xl border text-xs outline-none ${inputStyle}`}
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-500 mb-1">
                          {newAsset.category === 'Playground Court' ? 'Squad Quorum' : 'Condition'}
                        </label>
                        {newAsset.category === 'Playground Court' ? (
                          <input
                            type="number"
                            min={2}
                            max={22}
                            value={newAsset.requiredPlayers}
                            onChange={e => setNewAsset({ ...newAsset, requiredPlayers: Number(e.target.value) })}
                            className={`w-full px-3 py-2.5 rounded-xl border text-xs font-mono outline-none ${inputStyle}`}
                          />
                        ) : (
                          <select
                            value={newAsset.condition}
                            onChange={e => setNewAsset({ ...newAsset, condition: e.target.value })}
                            className={`w-full px-3 py-2.5 rounded-xl border text-xs outline-none ${inputStyle}`}
                          >
                            <option value="Mint">Mint (New)</option>
                            <option value="Minor Wear">Minor Wear</option>
                          </select>
                        )}
                      </div>

                      <button
                        type="submit"
                        className="py-2.5 px-4 rounded-xl bg-blue-600 text-white text-xs font-bold hover:bg-blue-700 inline-flex items-center justify-center gap-1.5 shadow-sm"
                      >
                        <PlusCircle className="w-4 h-4" /> Publish Live
                      </button>
                    </form>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {['ALL', 'Sports Gear', 'Gym Station', 'Playground Court'].map(cat => (
                      <button
                        key={cat}
                        onClick={() => setAdminCategoryFilter(cat)}
                        className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition ${
                          adminCategoryFilter === cat
                            ? 'bg-blue-600 text-white'
                            : 'bg-slate-500/10 text-slate-500 hover:text-slate-800'
                        }`}
                      >
                        {cat === 'ALL' ? `All Inventory (${deskResources.length})` : cat}
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {deskResources
                      .filter(r => adminCategoryFilter === 'ALL' || r.category === adminCategoryFilter)
                      .map(r => (
                        <div key={r.code} className={`p-5 rounded-2xl border shadow-xs space-y-3 ${surface}`}>
                          <div className="flex items-center justify-between">
                            <div>
                              <span className="text-xs font-mono font-bold text-slate-500">{r.code} • {r.category}</span>
                              <h3 className="font-bold text-sm sm:text-base">{r.name}</h3>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="px-2.5 py-1 rounded-full text-xs font-extrabold bg-slate-500/10">
                                {r.computedStatus}
                              </span>
                              {(r.computedStatus === 'FREE' || r.computedStatus === 'MAINTENANCE') && (
                                <button
                                  onClick={() => handleDeleteResource(r.code, r.name)}
                                  title="Remove from inventory"
                                  className="px-2 py-1 rounded-lg text-[11px] font-bold bg-rose-500/10 text-rose-500 hover:bg-rose-500 hover:text-white transition"
                                >
                                  Remove
                                </button>
                              )}
                            </div>
                          </div>

                          {r.memberUsns?.length > 0 && (
                            <p className="text-xs text-slate-500">
                              Holder(s): <strong className="font-mono">{r.memberUsns.join(', ')}</strong>
                              {r.pickupOtp && <> • Expected OTP: <strong className="font-mono text-blue-500">{r.pickupOtp}</strong></>}
                            </p>
                          )}

                          {r.waitlistUsns?.length > 0 && (
                            <p className="text-xs text-amber-500 font-semibold">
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
                                className={`w-28 px-2.5 py-2 rounded-xl border text-xs font-mono outline-none ${inputStyle}`}
                              />
                              <button
                                onClick={() => handleHandover(r.code)}
                                className="flex-1 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700"
                              >
                                Verify OTP & Handover
                              </button>
                            </div>
                          )}

                          {(r.computedStatus === 'CHECKED_OUT' || r.computedStatus === 'OVERDUE') && (
                            <div className="space-y-2 pt-2 border-t border-slate-200/60 dark:border-slate-800">
                              <div className="flex gap-2">
                                <select
                                  value={returnConditions[r.code] || 'Mint'}
                                  onChange={e => setReturnConditions({ ...returnConditions, [r.code]: e.target.value })}
                                  className={`px-2.5 py-2 rounded-xl border text-xs outline-none ${inputStyle}`}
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
                                  className={`flex-1 px-2.5 py-2 rounded-xl border text-xs outline-none ${inputStyle}`}
                                />
                              </div>
                              <button
                                onClick={() => handleReturn(r.code)}
                                className="w-full py-2.5 rounded-xl bg-blue-600 text-white text-xs font-bold hover:bg-blue-700"
                              >
                                Complete Desk Return & Update Trust Score
                              </button>
                            </div>
                          )}

                          {r.computedStatus === 'MAINTENANCE' && (
                            <div className="pt-2">
                              <p className="text-xs text-purple-500 mb-2">Quarantine Reason: {r.maintenanceNote}</p>
                              <button
                                onClick={() => handleClearMaintenance(r.code)}
                                className="w-full py-2.5 rounded-xl bg-purple-600 text-white text-xs font-bold hover:bg-purple-700 inline-flex items-center justify-center gap-1.5"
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

          {/* ANALYTICS & LEADERBOARD */}
          {tab === 'analytics' && analytics && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className={`p-5 rounded-2xl border ${surface}`}>
                  <p className="text-xs font-bold text-slate-500 uppercase">Registered Students</p>
                  <p className="text-3xl font-black mt-1">{analytics.summary.registeredStudents}</p>
                </div>
                <div className={`p-5 rounded-2xl border ${surface}`}>
                  <p className="text-xs font-bold text-slate-500 uppercase">Total Checkouts</p>
                  <p className="text-3xl font-black mt-1">{analytics.summary.totalCheckouts}</p>
                </div>
                <div className={`p-5 rounded-2xl border ${surface}`}>
                  <p className="text-xs font-bold text-slate-500 uppercase">Avg Campus Trust Score</p>
                  <p className="text-3xl font-black text-emerald-500 mt-1">{analytics.summary.avgTrust} / 100</p>
                </div>
                <div className={`p-5 rounded-2xl border ${surface}`}>
                  <p className="text-xs font-bold text-slate-500 uppercase">Maintenance Quarantined</p>
                  <p className="text-3xl font-black text-purple-500 mt-1">{analytics.summary.maintenanceCount}</p>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className={`p-6 rounded-3xl border shadow-xs ${surface}`}>
                  <h3 className="font-extrabold text-base mb-4 flex items-center gap-2">
                    <Award className="w-5 h-5 text-emerald-500" /> Student Fairness & Trust Leaderboard
                  </h3>
                  <div className="space-y-2.5">
                    {analytics.leaderboard.map((s, idx) => (
                      <div key={s.usn} className="flex items-center justify-between p-3 rounded-xl bg-slate-500/5 border border-slate-500/10">
                        <div>
                          <span className="font-bold text-xs text-slate-400 mr-2">#{idx + 1}</span>
                          <span className="font-bold text-sm">{s.name}</span>
                          <span className="ml-2 text-xs font-mono text-slate-500">{s.usn}</span>
                        </div>
                        <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-500/15 text-emerald-600">
                          {s.trustScore ?? 100} pts
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className={`p-6 rounded-3xl border shadow-xs ${surface}`}>
                  <h3 className="font-extrabold text-base mb-4 flex items-center gap-2">
                    <Lock className="w-5 h-5 text-blue-500" /> Immutable Escrow Audit Trail
                  </h3>
                  <div className="space-y-2.5 max-h-80 overflow-y-auto">
                    {analytics.recentLogs.map((log, idx) => (
                      <div key={idx} className="p-3 rounded-xl bg-slate-500/5 border border-slate-500/10 text-xs">
                        <div className="flex items-center justify-between font-bold">
                          <span>{log.action} {log.resourceCode ? `(${log.resourceCode})` : ''}</span>
                          <span className="font-mono text-slate-500">{log.actor}</span>
                        </div>
                        <p className="text-slate-500 mt-1">{log.details}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
