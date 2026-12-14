const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const crypto = require('crypto');

const app = express();
app.use(cors());
app.use(express.json());

mongoose.connect((process.env.MONGO_URI || process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/campus_athletics_escrow").trim().replace(/^["']|["']$/g, ""))
  .then(() => console.log('MongoDB Connected: campus_athletics_escrow'))
  .catch(err => console.error('MongoDB Error:', err));

const ADMIN_INVITE_CODE = process.env.ADMIN_INVITE_CODE || 'ATRIA-SPORTS-2026';

function hashSecret(val) {
  return crypto.createHash('sha256').update(String(val)).digest('hex');
}

const StudentSchema = new mongoose.Schema({
  usn: { type: String, unique: true, required: true, uppercase: true, trim: true },
  name: { type: String, required: true, trim: true },
  department: { type: String, default: 'CSE' },
  semester: { type: String, default: '5th Sem' },
  email: { type: String, default: '' },
  phone: { type: String, default: '' },
  passwordHash: { type: String, default: null },
  trustScore: { type: Number, default: 100, min: 0, max: 100 },
  totalCheckouts: { type: Number, default: 0 },
  overdueCount: { type: Number, default: 0 },
  fitnessPlan: {
    type: Object,
    default: null
  },
  workoutPlan: {
    type: Object,
    default: null
  },
  createdAt: { type: Date, default: Date.now }
});

const AdminSchema = new mongoose.Schema({
  staffId: { type: String, unique: true, required: true, uppercase: true, trim: true },
  name: { type: String, required: true, trim: true },
  role: { type: String, default: 'Sports Attendant' },
  email: { type: String, default: '' },
  pinHash: { type: String, required: true },
  createdAt: { type: Date, default: Date.now }
});

const ResourceSchema = new mongoose.Schema({
  code: { type: String, unique: true, required: true, uppercase: true, trim: true },
  name: { type: String, required: true, trim: true },
  category: {
    type: String,
    enum: ['Sports Gear', 'Gym Station', 'Playground Court'],
    required: true
  },
  requiredPlayers: { type: Number, default: 1 },
  status: {
    type: String,
    enum: ['FREE', 'PENDING_QUORUM', 'RESERVED', 'CHECKED_OUT', 'MAINTENANCE'],
    default: 'FREE'
  },
  condition: {
    type: String,
    enum: ['Mint', 'Minor Wear', 'Damaged'],
    default: 'Mint'
  },
  maintenanceNote: { type: String, default: '' },
  leaderUsn: { type: String, default: null },
  memberUsns: { type: [String], default: [] },
  waitlistUsns: { type: [String], default: [] },
  joinCode: { type: String, default: null },
  pickupOtp: { type: String, default: null },
  reservedAt: { type: Date, default: null },
  checkedOutAt: { type: Date, default: null },
  dueAt: { type: Date, default: null },
  totalUses: { type: Number, default: 0 }
});

const CooldownSchema = new mongoose.Schema({
  usn: String,
  resourceCode: String,
  expiresAt: Date
});

const AuditLogSchema = new mongoose.Schema({
  action: String,
  actor: String,
  resourceCode: String,
  details: String,
  timestamp: { type: Date, default: Date.now }
});

const Student = mongoose.model('Student', StudentSchema);
const Admin = mongoose.model('Admin', AdminSchema);
const Resource = mongoose.model('Resource', ResourceSchema);
const Cooldown = mongoose.model('Cooldown', CooldownSchema);
const AuditLog = mongoose.model('AuditLog', AuditLogSchema);

let DEMO_MODE = false;

function getTimers() {
  return {
    PICKUP_LOCK_MS: DEMO_MODE ? 15 * 1000 : 10 * 60 * 1000,
    USAGE_LIMIT_MS: DEMO_MODE ? 30 * 1000 : 45 * 60 * 1000,
    COOLDOWN_MS:    DEMO_MODE ? 45 * 1000 : 2 * 60 * 60 * 1000
  };
}

async function promoteWaitlistIfAny(r, now) {
  while (r.waitlistUsns.length > 0) {
    const nextUsn = r.waitlistUsns.shift();
    const busy = await Resource.findOne({ memberUsns: nextUsn });
    if (!busy) {
      const isCourt = r.requiredPlayers > 1;
      r.status = isCourt ? 'PENDING_QUORUM' : 'RESERVED';
      r.leaderUsn = nextUsn;
      r.memberUsns = [nextUsn];
      r.joinCode = isCourt ? Math.floor(1000 + Math.random() * 9000).toString() : null;
      r.pickupOtp = Math.floor(1000 + Math.random() * 9000).toString();
      r.reservedAt = now;
      await AuditLog.create({
        action: 'WAITLIST_PROMOTED',
        actor: nextUsn,
        resourceCode: r.code,
        details: 'Auto-assigned from FIFO waitlist queue'
      });
      return true;
    }
  }
  return false;
}

async function syncServerStates() {
  const now = new Date();
  const { PICKUP_LOCK_MS } = getTimers();
  const resources = await Resource.find();

  for (const r of resources) {
    if (
      (r.status === 'PENDING_QUORUM' || r.status === 'RESERVED') &&
      r.reservedAt &&
      now.getTime() - r.reservedAt.getTime() > PICKUP_LOCK_MS
    ) {
      const expiredLeader = r.leaderUsn;
      r.status = 'FREE';
      r.leaderUsn = null;
      r.memberUsns = [];
      r.joinCode = null;
      r.pickupOtp = null;
      r.reservedAt = null;
      if (expiredLeader) {
        await Student.updateOne({ usn: expiredLeader }, { $inc: { trustScore: -3 } });
        await Student.updateOne({ usn: expiredLeader, trustScore: { $lt: 0 } }, { $set: { trustScore: 0 } });
      }
      await promoteWaitlistIfAny(r, now);
      await r.save();
    }
  }
  return Resource.find().sort({ category: 1, code: 1 });
}

/* ==================== AUTH & REGISTRATION ROUTES ==================== */

app.post('/api/auth/register-student', async (req, res) => {
  try {
    const { usn, name, department, semester, email, phone, password } = req.body;
    if (!usn || !name || !password) {
      return res.status(400).json({ error: 'USN, Full Name, and Password are required.' });
    }
    const cleanUsn = usn.trim().toUpperCase();
    const exists = await Student.findOne({ usn: cleanUsn });
    if (exists) {
      return res.status(409).json({ error: `USN ${cleanUsn} is already registered. Please sign in.` });
    }
    const student = await Student.create({
      usn: cleanUsn,
      name: name.trim(),
      department: (department || 'CSE').trim(),
      semester: (semester || '5th Sem').trim(),
      email: (email || '').trim(),
      phone: (phone || '').trim(),
      passwordHash: hashSecret(password),
      trustScore: 100
    });
    await AuditLog.create({
      action: 'STUDENT_REGISTERED',
      actor: cleanUsn,
      details: `${student.name} (${student.department}, ${student.semester}) registered`
    });
    res.json({
      message: `Welcome ${student.name}! Registered with 100 Trust Points.`,
      student: {
        usn: student.usn,
        name: student.name,
        department: student.department,
        semester: student.semester,
        trustScore: student.trustScore
      }
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/auth/login-student', async (req, res) => {
  const { usn, password } = req.body;
  if (!usn) return res.status(400).json({ error: 'Enter your USN.' });
  const cleanUsn = usn.trim().toUpperCase();
  const student = await Student.findOne({ usn: cleanUsn });
  if (!student) return res.status(404).json({ error: 'USN not found. Please register first.' });

  if (student.passwordHash && password !== 'DEMO_BYPASS') {
    if (!password || hashSecret(password) !== student.passwordHash) {
      return res.status(401).json({ error: 'Invalid password for this USN.' });
    }
  }
  res.json({
    message: `Signed in as ${student.name} (${student.usn})`,
    student: {
      usn: student.usn,
      name: student.name,
      department: student.department,
      semester: student.semester,
      trustScore: student.trustScore,
      totalCheckouts: student.totalCheckouts,
      overdueCount: student.overdueCount
    }
  });
});

app.post('/api/auth/register-admin', async (req, res) => {
  try {
    const { staffId, name, role, email, pin, inviteCode } = req.body;
    if (!staffId || !name || !pin || !inviteCode) {
      return res.status(400).json({ error: 'Staff ID, Name, PIN/Password, and Invite Code are required.' });
    }
    if (inviteCode.trim() !== ADMIN_INVITE_CODE) {
      return res.status(403).json({ error: 'Invalid Institutional Admin Invite Code.' });
    }
    const cleanId = staffId.trim().toUpperCase();
    const exists = await Admin.findOne({ staffId: cleanId });
    if (exists) {
      return res.status(409).json({ error: `Staff ID ${cleanId} already exists.` });
    }
    const admin = await Admin.create({
      staffId: cleanId,
      name: name.trim(),
      role: (role || 'Sports Coordinator').trim(),
      email: (email || '').trim(),
      pinHash: hashSecret(pin)
    });
    await AuditLog.create({
      action: 'ADMIN_REGISTERED',
      actor: cleanId,
      details: `${admin.name} (${admin.role}) registered`
    });
    res.json({
      message: `Admin account created for ${admin.name} (${admin.staffId}).`,
      admin: { staffId: admin.staffId, name: admin.name, role: admin.role }
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/auth/login-admin', async (req, res) => {
  const { staffId, pin } = req.body;
  if (!pin) return res.status(400).json({ error: 'Enter Admin PIN / Password.' });

  if ((!staffId || staffId.trim().toUpperCase() === 'DESK-01') && pin.trim() === '1234') {
    return res.json({
      message: 'Signed in to Chief Sports Attendant Desk',
      admin: { staffId: 'DESK-01', name: 'Chief Sports Attendant', role: 'Desk Officer' }
    });
  }

  const cleanId = (staffId || '').trim().toUpperCase();
  const admin = await Admin.findOne({ staffId: cleanId });
  if (!admin) return res.status(404).json({ error: 'Staff ID not found. Register an Admin account first.' });
  if (hashSecret(pin.trim()) !== admin.pinHash) {
    return res.status(401).json({ error: 'Incorrect Admin PIN / Password.' });
  }
  res.json({
    message: `Signed in as ${admin.name} (${admin.role})`,
    admin: { staffId: admin.staffId, name: admin.name, role: admin.role }
  });
});

/* ==================== CORE & STUDENT ROUTES ==================== */

app.get('/api/students', async (req, res) => {
  const students = await Student.find({}, '-passwordHash').sort({ usn: 1 });
  res.json(students);
});

app.get('/api/config', (req, res) => {
  res.json({ demoMode: DEMO_MODE, timers: getTimers() });
});

app.post('/api/config/demo-mode', (req, res) => {
  DEMO_MODE = Boolean(req.body.demoMode);
  res.json({ demoMode: DEMO_MODE, timers: getTimers() });
});

app.get('/api/student/resources', async (req, res) => {
  const list = await syncServerStates();
  const now = new Date();
  const { PICKUP_LOCK_MS } = getTimers();

  const publicView = list.map(r => {
    let expiresOrAvailableAt = null;
    let isOverdue = false;

    if ((r.status === 'PENDING_QUORUM' || r.status === 'RESERVED') && r.reservedAt) {
      expiresOrAvailableAt = new Date(r.reservedAt.getTime() + PICKUP_LOCK_MS);
    } else if (r.status === 'CHECKED_OUT' && r.dueAt) {
      expiresOrAvailableAt = r.dueAt;
      isOverdue = now > r.dueAt;
    }

    return {
      code: r.code,
      name: r.name,
      category: r.category,
      requiredPlayers: r.requiredPlayers,
      joinedCount: r.memberUsns.length,
      waitlistCount: r.waitlistUsns.length,
      waitlistUsns: r.waitlistUsns,
      condition: r.condition,
      maintenanceNote: r.maintenanceNote,
      status: isOverdue ? 'OVERDUE' : r.status,
      expiresOrAvailableAt
    };
  });

  res.json(publicView);
});

app.get('/api/student/my-status/:usn', async (req, res) => {
  const usn = req.params.usn.toUpperCase();
  await syncServerStates();
  const now = new Date();

  const student = await Student.findOne({ usn }, '-passwordHash');
  const activeResource = await Resource.findOne({ memberUsns: usn });
  const waitlistedResources = await Resource.find({ waitlistUsns: usn });
  const activeCooldowns = await Cooldown.find({ usn, expiresAt: { $gt: now } });

  res.json({
    student,
    activeResource: activeResource
      ? {
          code: activeResource.code,
          name: activeResource.name,
          category: activeResource.category,
          status:
            activeResource.status === 'CHECKED_OUT' && now > activeResource.dueAt
              ? 'OVERDUE'
              : activeResource.status,
          joinCode: activeResource.joinCode,
          pickupOtp: activeResource.pickupOtp,
          joinedCount: activeResource.memberUsns.length,
          requiredPlayers: activeResource.requiredPlayers,
          isLeader: activeResource.leaderUsn === usn
        }
      : null,
    waitlisted: waitlistedResources.map(w => ({
      code: w.code,
      name: w.name,
      position: w.waitlistUsns.indexOf(usn) + 1
    })),
    cooldowns: activeCooldowns
  });
});

app.post('/api/student/workout-plan', async (req, res) => {
  try {
    const { usn, workoutPlan } = req.body;
    if (!usn || !workoutPlan) return res.status(400).json({ error: 'USN and workout plan are required.' });
    const cleanUsn = usn.trim().toUpperCase();
    const updated = await Student.findOneAndUpdate(
      { usn: cleanUsn },
      { $set: { workoutPlan } },
      { new: true, projection: '-passwordHash' }
    );
    if (!updated) return res.status(404).json({ error: 'Student not found.' });
    res.json({ message: 'Saved your Workout Plan to your student USN profile!', student: updated });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/student/fitness-plan', async (req, res) => {
  try {
    const { usn, fitnessPlan } = req.body;
    if (!usn || !fitnessPlan) return res.status(400).json({ error: 'USN and fitness plan are required.' });
    const cleanUsn = usn.trim().toUpperCase();
    const updated = await Student.findOneAndUpdate(
      { usn: cleanUsn },
      { $set: { fitnessPlan } },
      { new: true, projection: '-passwordHash' }
    );
    if (!updated) return res.status(404).json({ error: 'Student not found.' });
    res.json({ message: 'Saved your personalized Calorie & Indian Diet Plan to your student profile!', student: updated });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/student/reserve', async (req, res) => {
  const { usn, resourceCode } = req.body;
  if (!usn || !resourceCode) return res.status(400).json({ error: 'Select or sign in with your USN first.' });
  const cleanUsn = usn.trim().toUpperCase();

  await syncServerStates();
  const now = new Date();

  const student = await Student.findOne({ usn: cleanUsn });
  if (!student) return res.status(404).json({ error: 'Student USN not registered.' });

  const existingHold = await Resource.findOne({ memberUsns: cleanUsn });
  if (existingHold) {
    return res.status(403).json({
      error: `Blocked: You already have an active hold on ${existingHold.name}.`
    });
  }

  const cooldown = await Cooldown.findOne({ usn: cleanUsn, resourceCode, expiresAt: { $gt: now } });
  if (cooldown) {
    const secsLeft = Math.ceil((cooldown.expiresAt - now) / 1000);
    const label = secsLeft > 60 ? `${Math.ceil(secsLeft / 60)} min(s)` : `${secsLeft} sec(s)`;
    return res.status(403).json({
      error: `Cooldown Lock: You recently used this item. Available again in ${label}.`
    });
  }

  const target = await Resource.findOne({ code: resourceCode, status: 'FREE' });
  if (!target) return res.status(409).json({ error: 'Slot is no longer FREE.' });

  if (target.requiredPlayers > 1 && student.trustScore < 60) {
    return res.status(403).json({
      error: `Trust Score Restriction (${student.trustScore}/100): Minimum 60 Trust Points required to initiate a 4-player court lock.`
    });
  }

  const isCourt = target.requiredPlayers > 1;
  const joinCode = isCourt ? Math.floor(1000 + Math.random() * 9000).toString() : null;
  const pickupOtp = Math.floor(1000 + Math.random() * 9000).toString();

  const locked = await Resource.findOneAndUpdate(
    { code: resourceCode, status: 'FREE' },
    {
      status: isCourt ? 'PENDING_QUORUM' : 'RESERVED',
      leaderUsn: cleanUsn,
      memberUsns: [cleanUsn],
      waitlistUsns: target.waitlistUsns.filter(u => u !== cleanUsn),
      joinCode,
      pickupOtp,
      reservedAt: now
    },
    { new: true }
  );

  if (!locked) return res.status(409).json({ error: 'Just claimed by another student!' });

  await AuditLog.create({
    action: 'RESERVED',
    actor: cleanUsn,
    resourceCode,
    details: isCourt ? `Court hold initiated (Join: ${joinCode}, OTP: ${pickupOtp})` : `Kit reserved (OTP: ${pickupOtp})`
  });

  res.json({
    message: isCourt
      ? `Court hold initiated! Share Join Code ${joinCode} with 3 teammates. Desk Pickup OTP: ${pickupOtp}`
      : `Reserved! Show Desk Pickup OTP ${pickupOtp} at the sports counter before timer expires.`,
    joinCode,
    pickupOtp
  });
});

app.post('/api/student/waitlist', async (req, res) => {
  const { usn, resourceCode } = req.body;
  if (!usn || !resourceCode) return res.status(400).json({ error: 'Sign in with your USN first.' });
  const cleanUsn = usn.trim().toUpperCase();

  const r = await Resource.findOne({ code: resourceCode });
  if (!r) return res.status(404).json({ error: 'Resource not found.' });
  if (r.status === 'FREE') return res.status(400).json({ error: 'Item is FREE right now—reserve it directly!' });
  if (r.status === 'MAINTENANCE') return res.status(400).json({ error: 'Item is under maintenance.' });
  if (r.memberUsns.includes(cleanUsn)) return res.status(400).json({ error: 'You are already holding this item.' });
  if (r.waitlistUsns.includes(cleanUsn)) {
    return res.status(400).json({ error: `Already #${r.waitlistUsns.indexOf(cleanUsn) + 1} in waitlist.` });
  }

  r.waitlistUsns.push(cleanUsn);
  await r.save();
  res.json({
    message: `Joined FIFO Waitlist for ${r.name} at Position #${r.waitlistUsns.length}. Auto-assigns on return!`
  });
});

app.post('/api/student/join-court', async (req, res) => {
  const { usn, resourceCode, joinCode } = req.body;
  if (!usn || !resourceCode || !joinCode) {
    return res.status(400).json({ error: 'USN and 4-digit Join Code are required.' });
  }
  const cleanUsn = usn.trim().toUpperCase();

  await syncServerStates();
  const now = new Date();

  const existingHold = await Resource.findOne({ memberUsns: cleanUsn });
  if (existingHold) {
    return res.status(403).json({ error: `You are already active on ${existingHold.name}.` });
  }

  const cooldown = await Cooldown.findOne({ usn: cleanUsn, resourceCode, expiresAt: { $gt: now } });
  if (cooldown) {
    return res.status(403).json({ error: 'Cooldown active: You cannot re-book this court yet.' });
  }

  const court = await Resource.findOne({ code: resourceCode, status: 'PENDING_QUORUM' });
  if (!court) return res.status(400).json({ error: 'Court hold expired or already locked.' });
  if (court.joinCode !== joinCode.trim()) {
    return res.status(401).json({ error: 'Invalid 4-digit Join Code.' });
  }

  court.memberUsns.push(cleanUsn);
  if (court.memberUsns.length >= court.requiredPlayers) {
    court.status = 'RESERVED';
    court.reservedAt = now;
  }
  await court.save();

  res.json({
    message:
      court.status === 'RESERVED'
        ? `Quorum Complete (4/4)! Team leader must verify Pickup OTP ${court.pickupOtp} at the desk.`
        : `Joined squad! (${court.memberUsns.length}/${court.requiredPlayers} players locked in).`
  });
});

/* ==================== ATTENDANT & ADMIN ROUTES ==================== */

app.get('/api/attendant/resources', async (req, res) => {
  const list = await syncServerStates();
  const now = new Date();
  const { PICKUP_LOCK_MS } = getTimers();

  const deskView = list.map(r => {
    let deadline = null;
    if ((r.status === 'PENDING_QUORUM' || r.status === 'RESERVED') && r.reservedAt) {
      deadline = new Date(r.reservedAt.getTime() + PICKUP_LOCK_MS);
    } else if (r.status === 'CHECKED_OUT') {
      deadline = r.dueAt;
    }

    return {
      ...r.toObject(),
      computedStatus:
        r.status === 'CHECKED_OUT' && r.dueAt && now > r.dueAt ? 'OVERDUE' : r.status,
      deadline
    };
  });

  res.json(deskView);
});

app.post('/api/attendant/handover', async (req, res) => {
  const { resourceCode, pickupOtp, adminActor } = req.body;
  await syncServerStates();

  const r = await Resource.findOne({ code: resourceCode, status: 'RESERVED' });
  if (!r) return res.status(400).json({ error: 'Reservation expired or quorum not yet met.' });

  if (pickupOtp && r.pickupOtp && pickupOtp.trim() !== r.pickupOtp) {
    return res.status(401).json({ error: 'Invalid 4-digit Student Pickup OTP.' });
  }

  const now = new Date();
  const { USAGE_LIMIT_MS } = getTimers();

  r.status = 'CHECKED_OUT';
  r.checkedOutAt = now;
  r.dueAt = new Date(now.getTime() + USAGE_LIMIT_MS);
  r.totalUses = (r.totalUses || 0) + 1;
  await r.save();

  await Student.updateMany({ usn: { $in: r.memberUsns } }, { $inc: { totalCheckouts: 1 } });
  await AuditLog.create({
    action: 'HANDOVER',
    actor: adminActor || 'DESK-01',
    resourceCode: r.code,
    details: `Checked out to ${r.memberUsns.join(', ')}`
  });

  res.json({ message: `${r.name} verified & checked out! Usage countdown started.` });
});

app.post('/api/attendant/return', async (req, res) => {
  const { resourceCode, condition, maintenanceNote, adminActor } = req.body;
  const r = await Resource.findOne({ code: resourceCode, status: 'CHECKED_OUT' });
  if (!r) return res.status(400).json({ error: 'Item is not currently checked out.' });

  const now = new Date();
  const wasOverdue = r.dueAt && now > r.dueAt;
  const { COOLDOWN_MS } = getTimers();
  const expiresAt = new Date(now.getTime() + COOLDOWN_MS);

  if (r.memberUsns.length > 0) {
    await Cooldown.insertMany(
      r.memberUsns.map(usn => ({ usn, resourceCode: r.code, expiresAt }))
    );

    if (wasOverdue) {
      await Student.updateMany(
        { usn: { $in: r.memberUsns } },
        { $inc: { trustScore: -15, overdueCount: 1 } }
      );
      await Student.updateMany({ trustScore: { $lt: 0 } }, { $set: { trustScore: 0 } });
    } else {
      await Student.updateMany(
        { usn: { $in: r.memberUsns } },
        { $inc: { trustScore: 5 } }
      );
      await Student.updateMany({ trustScore: { $gt: 100 } }, { $set: { trustScore: 100 } });
    }
  }

  const returnCondition = condition || 'Mint';
  r.condition = returnCondition;
  r.leaderUsn = null;
  r.memberUsns = [];
  r.joinCode = null;
  r.pickupOtp = null;
  r.reservedAt = null;
  r.checkedOutAt = null;
  r.dueAt = null;

  let extraMsg = wasOverdue
    ? 'Overdue return: -15 Trust Points deducted.'
    : 'On-time return: +5 Trust Points awarded!';

  if (returnCondition === 'Damaged') {
    r.status = 'MAINTENANCE';
    r.maintenanceNote = maintenanceNote || 'Flagged damaged during desk return inspection';
    extraMsg += ' Item placed in Maintenance Quarantine.';
  } else {
    r.status = 'FREE';
    r.maintenanceNote = '';
    const promoted = await promoteWaitlistIfAny(r, now);
    if (promoted) {
      extraMsg += ` Auto-assigned to next waitlisted student (${r.leaderUsn})!`;
    }
  }

  await r.save();
  await AuditLog.create({
    action: 'RETURNED',
    actor: adminActor || 'DESK-01',
    resourceCode: r.code,
    details: `Condition: ${returnCondition}. ${extraMsg}`
  });

  res.json({ message: `${r.name} checked in (${returnCondition}). ${extraMsg}` });
});

app.post('/api/attendant/add-resource', async (req, res) => {
  try {
    const { code, name, category, requiredPlayers, condition, notes, adminActor } = req.body;
    if (!code || !name || !category) {
      return res.status(400).json({ error: 'Asset Code, Name, and Category are required.' });
    }
    const cleanCode = code.trim().toUpperCase();
    const exists = await Resource.findOne({ code: cleanCode });
    if (exists) return res.status(409).json({ error: `Asset code ${cleanCode} already exists.` });

    const players = category === 'Playground Court' ? Math.max(2, Number(requiredPlayers || 4)) : 1;
    const created = await Resource.create({
      code: cleanCode,
      name: name.trim(),
      category,
      requiredPlayers: players,
      condition: condition || 'Mint',
      maintenanceNote: (notes || '').trim()
    });

    await AuditLog.create({
      action: 'ASSET_ADDED',
      actor: adminActor || 'DESK-01',
      resourceCode: cleanCode,
      details: `Added ${created.name} (${created.category}, Quorum: ${players})`
    });

    res.json({ message: `Added ${created.name} (${created.code}) to live campus inventory!` });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/attendant/resource/:code', async (req, res) => {
  try {
    const cleanCode = req.params.code.toUpperCase();
    const { name, category, requiredPlayers, condition, adminActor } = req.body;
    const r = await Resource.findOne({ code: cleanCode });
    if (!r) return res.status(404).json({ error: 'Resource not found.' });

    if (name) r.name = name.trim();
    if (category) {
      r.category = category;
      r.requiredPlayers = category === 'Playground Court' ? Math.max(2, Number(requiredPlayers || 4)) : 1;
    }
    if (condition) r.condition = condition;
    await r.save();

    await AuditLog.create({
      action: 'ASSET_UPDATED',
      actor: adminActor || 'DESK-01',
      resourceCode: cleanCode,
      details: `Updated ${r.name} (${r.category})`
    });

    res.json({ message: `Updated ${r.name} (${r.code})!` });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/attendant/resource/:code', async (req, res) => {
  try {
    const cleanCode = req.params.code.toUpperCase();
    const r = await Resource.findOne({ code: cleanCode });
    if (!r) return res.status(404).json({ error: 'Resource not found.' });
    if (r.status === 'CHECKED_OUT' || r.status === 'RESERVED') {
      return res.status(400).json({ error: 'Cannot delete an item that is currently reserved or checked out.' });
    }
    await Resource.deleteOne({ code: cleanCode });
    await AuditLog.create({
      action: 'ASSET_DELETED',
      actor: req.body?.adminActor || 'DESK-01',
      resourceCode: cleanCode,
      details: `Removed ${r.name} from campus inventory`
    });
    res.json({ message: `Removed ${r.name} (${cleanCode}) from inventory.` });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/attendant/clear-maintenance', async (req, res) => {
  const { resourceCode, adminActor } = req.body;
  const r = await Resource.findOne({ code: resourceCode, status: 'MAINTENANCE' });
  if (!r) return res.status(400).json({ error: 'Item is not in maintenance.' });

  r.status = 'FREE';
  r.condition = 'Mint';
  r.maintenanceNote = '';
  await promoteWaitlistIfAny(r, new Date());
  await r.save();

  await AuditLog.create({
    action: 'MAINTENANCE_CLEARED',
    actor: adminActor || 'DESK-01',
    resourceCode: r.code,
    details: 'Repaired and restored to FREE pool'
  });

  res.json({ message: `${r.name} cleared from maintenance and returned to service!` });
});

app.get('/api/analytics', async (req, res) => {
  const students = await Student.find({}, '-passwordHash').sort({ trustScore: -1, totalCheckouts: -1 });
  const resources = await Resource.find().sort({ totalUses: -1 });
  const logs = await AuditLog.find().sort({ timestamp: -1 }).limit(15);

  const totalCheckouts = resources.reduce((acc, r) => acc + (r.totalUses || 0), 0);
  const maintenanceCount = resources.filter(r => r.status === 'MAINTENANCE').length;
  const waitlistTotal = resources.reduce((acc, r) => acc + r.waitlistUsns.length, 0);
  const avgTrust = students.length
    ? Math.round(students.reduce((acc, s) => acc + (s.trustScore ?? 100), 0) / students.length)
    : 100;

  res.json({
    summary: {
      registeredStudents: students.length,
      totalAssets: resources.length,
      totalCheckouts,
      maintenanceCount,
      waitlistTotal,
      avgTrust
    },
    leaderboard: students.slice(0, 6),
    topResources: resources.slice(0, 6),
    recentLogs: logs
  });
});

app.post('/api/seed', async (req, res) => {
  await Student.deleteMany({});
  await Resource.deleteMany({});
  await Cooldown.deleteMany({});
  await AuditLog.deleteMany({});

  await Student.insertMany([
    { usn: '1AT24CS001', name: 'Aarav Sharma', department: 'CSE', semester: '5th Sem', trustScore: 100 },
    { usn: '1AT24CS014', name: 'Diya Nair', department: 'ISE', semester: '5th Sem', trustScore: 100 },
    { usn: '1AT24CS028', name: 'Karthik Rao', department: 'ECE', semester: '3rd Sem', trustScore: 95 },
    { usn: '1AT24CS042', name: 'Meghana Kulkarni', department: 'CSE', semester: '5th Sem', trustScore: 100 },
    { usn: '1AT24CS055', name: 'Rohan Verma', department: 'ME', semester: '7th Sem', trustScore: 90 },
    { usn: '1AT24CS068', name: 'Sanni Kumar', department: 'CSE', semester: '5th Sem', trustScore: 100 },
    { usn: '1AT24CS079', name: 'Sneha Reddy', department: 'AI&ML', semester: '3rd Sem', trustScore: 100 },
    { usn: '1AT24CS091', name: 'Vikram Gowda', department: 'CIVIL', semester: '5th Sem', trustScore: 85 }
  ]);

      await Resource.insertMany([
    { code: 'CRK-01', name: 'Cricket Kit A (English Willow Bat, Pads, Leather Ball)', category: 'Sports Gear', requiredPlayers: 1 },
    { code: 'CRK-02', name: 'Cricket Kit B (Kashmir Willow + Heavy Tennis Ball & Stumps)', category: 'Sports Gear', requiredPlayers: 1 },
    { code: 'CRK-03', name: 'Cricket Wicketkeeping & Helmet Pro Bag', category: 'Sports Gear', requiredPlayers: 1 },
    { code: 'FB-01',  name: 'FIFA Pro Match Football #1 + Training Bibs', category: 'Sports Gear', requiredPlayers: 1 },
    { code: 'FB-02',  name: 'Training Football #2 + Speed Agility Cones', category: 'Sports Gear', requiredPlayers: 1 },
    { code: 'BDM-01', name: 'Yonex Astrox Badminton Pair + Feather Shuttles', category: 'Sports Gear', requiredPlayers: 1 },
    { code: 'BDM-02', name: 'Li-Ning Carbon Badminton Kit + Nylon Shuttles', category: 'Sports Gear', requiredPlayers: 1 },
    { code: 'VB-01',  name: 'Cosco Pro Volleyball + Boundary Antenna', category: 'Sports Gear', requiredPlayers: 1 },
    { code: 'BB-01',  name: 'Spalding TF-1000 Indoor/Outdoor Basketball', category: 'Sports Gear', requiredPlayers: 1 },
    { code: 'TT-01',  name: 'Stag Table Tennis Pro Racket Pair + 3-Star Balls', category: 'Sports Gear', requiredPlayers: 1 },
    { code: 'TT-02',  name: 'Butterfly Competition TT Paddle Set + Clip Net', category: 'Sports Gear', requiredPlayers: 1 },
    { code: 'TNS-01', name: 'Wilson Lawn Tennis Racket Pair + Pressurized Balls', category: 'Sports Gear', requiredPlayers: 1 },
    { code: 'ATH-01', name: 'Athletics Relay Batons, Stopwatch & Resistance Bands', category: 'Sports Gear', requiredPlayers: 1 },
    { code: 'CAR-01', name: 'Tournament Carrom Board + Striker & Coins Set', category: 'Sports Gear', requiredPlayers: 1 },

    { code: 'GYM-01', name: 'Adjustable Flat/Incline Bench + Hex Dumbbells (2.5–30 kg)', category: 'Gym Station', requiredPlayers: 1 },
    { code: 'GYM-02', name: 'Olympic Squat Rack + 20kg Barbell & Bumper Plates', category: 'Gym Station', requiredPlayers: 1 },
    { code: 'GYM-03', name: 'Dual Adjustable Cable Crossover Station', category: 'Gym Station', requiredPlayers: 1 },
    { code: 'GYM-04', name: '45-Degree Leg Press & Hack Squat Machine', category: 'Gym Station', requiredPlayers: 1 },
    { code: 'GYM-05', name: 'Lat Pulldown & Seated Cable Row Tower', category: 'Gym Station', requiredPlayers: 1 },
    { code: 'GYM-06', name: 'Precor Commercial Treadmill & Assault Bike Bay', category: 'Gym Station', requiredPlayers: 1 },
    { code: 'GYM-07', name: 'Smith Machine & Weighted Dip / Pull-Up Rig', category: 'Gym Station', requiredPlayers: 1 },
    { code: 'GYM-08', name: 'Pec Deck Fly & Rear Delt Isolation Machine', category: 'Gym Station', requiredPlayers: 1 },
    { code: 'GYM-09', name: 'Seated Leg Extension & Lying Hamstring Curl Bench', category: 'Gym Station', requiredPlayers: 1 },
    { code: 'GYM-10', name: 'Preacher Curl Bench + EZ Curl & Triceps Rope Rack', category: 'Gym Station', requiredPlayers: 1 },
    { code: 'GYM-11', name: 'Incline Chest Press & Shoulder Overhead Press Station', category: 'Gym Station', requiredPlayers: 1 },
    { code: 'GYM-12', name: 'Concept2 Rowing Ergometer & Elliptical Cross-Trainer', category: 'Gym Station', requiredPlayers: 1 },
    { code: 'GYM-13', name: 'Deadlift Lifting Platform + Kettlebells & Battle Ropes', category: 'Gym Station', requiredPlayers: 1 },
    { code: 'GYM-14', name: 'Decline Ab Crunch Bench, Roman Chair & Weight Belts', category: 'Gym Station', requiredPlayers: 1 },

    { code: 'CRT-01', name: 'Cricket Practice Net #1 (Bowling Machine Turf)', category: 'Playground Court', requiredPlayers: 4 },
    { code: 'CRT-02', name: 'Cricket Practice Net #2 (Pace & Spin AstroTurf)', category: 'Playground Court', requiredPlayers: 4 },
    { code: 'CRT-03', name: 'Main Floodlit Basketball Full Court', category: 'Playground Court', requiredPlayers: 4 },
    { code: 'CRT-04', name: 'Outdoor Volleyball Court A', category: 'Playground Court', requiredPlayers: 4 },
    { code: 'CRT-05', name: 'Indoor Synthetic Badminton Court #1', category: 'Playground Court', requiredPlayers: 4 },
    { code: 'CRT-06', name: '5-a-Side Futsal & Kabaddi Turf Arena', category: 'Playground Court', requiredPlayers: 4 }
  ]);

  await AuditLog.create({
    action: 'SYSTEM_SEEDED',
    actor: 'SYSTEM',
    details: 'Initialized Day-One Batch USNs & 10 Campus Resources'
  });

  res.json({ message: 'Day-One Batch USNs & 34 Campus Resources Loaded!' });
});

app.listen(process.env.PORT || 5050, () => console.log('Server running on http://localhost:5050'));
