const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

mongoose.connect((process.env.MONGO_URI || process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/campus_athletics_escrow").trim().replace(/^["']|["']$/g, ""))
  .then(() => console.log('MongoDB Connected: campus_athletics_escrow'))
  .catch(err => console.error('MongoDB Error:', err));

const StudentSchema = new mongoose.Schema({
  usn: { type: String, unique: true, required: true },
  name: { type: String, required: true }
});

const ResourceSchema = new mongoose.Schema({
  code: { type: String, unique: true, required: true },
  name: { type: String, required: true },
  category: {
    type: String,
    enum: ['Sports Gear', 'Gym Station', 'Playground Court'],
    required: true
  },
  requiredPlayers: { type: Number, default: 1 },
  status: {
    type: String,
    enum: ['FREE', 'PENDING_QUORUM', 'RESERVED', 'CHECKED_OUT'],
    default: 'FREE'
  },
  leaderUsn: { type: String, default: null },
  memberUsns: { type: [String], default: [] },
  joinCode: { type: String, default: null },
  reservedAt: { type: Date, default: null },
  checkedOutAt: { type: Date, default: null },
  dueAt: { type: Date, default: null }
});

const CooldownSchema = new mongoose.Schema({
  usn: String,
  resourceCode: String,
  expiresAt: Date
});

const Student = mongoose.model('Student', StudentSchema);
const Resource = mongoose.model('Resource', ResourceSchema);
const Cooldown = mongoose.model('Cooldown', CooldownSchema);

let DEMO_MODE = false;

function getTimers() {
  return {
    PICKUP_LOCK_MS: DEMO_MODE ? 15 * 1000 : 10 * 60 * 1000,
    USAGE_LIMIT_MS: DEMO_MODE ? 30 * 1000 : 45 * 60 * 1000,
    COOLDOWN_MS:    DEMO_MODE ? 45 * 1000 : 2 * 60 * 60 * 1000
  };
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
      r.status = 'FREE';
      r.leaderUsn = null;
      r.memberUsns = [];
      r.joinCode = null;
      r.reservedAt = null;
      await r.save();
    }
  }
  return Resource.find().sort({ category: 1, code: 1 });
}

app.get('/api/students', async (req, res) => {
  const students = await Student.find().sort({ usn: 1 });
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

    if (r.status === 'PENDING_QUORUM' || r.status === 'RESERVED') {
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
      status: isOverdue ? 'OVERDUE' : r.status,
      expiresOrAvailableAt
    };
  });

  res.json(publicView);
});

app.get('/api/student/my-status/:usn', async (req, res) => {
  const { usn } = req.params;
  await syncServerStates();
  const now = new Date();

  const activeResource = await Resource.findOne({ memberUsns: usn });
  const activeCooldowns = await Cooldown.find({ usn, expiresAt: { $gt: now } });

  res.json({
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
          joinedCount: activeResource.memberUsns.length,
          requiredPlayers: activeResource.requiredPlayers,
          isLeader: activeResource.leaderUsn === usn
        }
      : null,
    cooldowns: activeCooldowns
  });
});

app.post('/api/student/reserve', async (req, res) => {
  const { usn, resourceCode } = req.body;
  if (!usn || !resourceCode) return res.status(400).json({ error: 'Select your USN first.' });

  await syncServerStates();
  const now = new Date();

  const existingHold = await Resource.findOne({ memberUsns: usn });
  if (existingHold) {
    return res.status(403).json({
      error: `Blocked: You already have an active hold on ${existingHold.name}.`
    });
  }

  const cooldown = await Cooldown.findOne({ usn, resourceCode, expiresAt: { $gt: now } });
  if (cooldown) {
    const secsLeft = Math.ceil((cooldown.expiresAt - now) / 1000);
    const label = secsLeft > 60 ? `${Math.ceil(secsLeft / 60)} min(s)` : `${secsLeft} sec(s)`;
    return res.status(403).json({
      error: `Cooldown Lock: You recently used this item. Available again in ${label}.`
    });
  }

  const target = await Resource.findOne({ code: resourceCode, status: 'FREE' });
  if (!target) return res.status(409).json({ error: 'Slot is no longer FREE.' });

  const isCourt = target.requiredPlayers > 1;
  const joinCode = isCourt ? Math.floor(1000 + Math.random() * 9000).toString() : null;

  const locked = await Resource.findOneAndUpdate(
    { code: resourceCode, status: 'FREE' },
    {
      status: isCourt ? 'PENDING_QUORUM' : 'RESERVED',
      leaderUsn: usn,
      memberUsns: [usn],
      joinCode,
      reservedAt: now
    },
    { new: true }
  );

  if (!locked) return res.status(409).json({ error: 'Just claimed by another student!' });

  res.json({
    message: isCourt
      ? `Court hold initiated! Share Join Code ${joinCode} with 3 teammates before timer expires.`
      : `Reserved! Report to the sports counter before the pickup timer expires.`,
    joinCode
  });
});

app.post('/api/student/join-court', async (req, res) => {
  const { usn, resourceCode, joinCode } = req.body;
  if (!usn || !resourceCode || !joinCode) {
    return res.status(400).json({ error: 'USN and 4-digit Join Code are required.' });
  }

  await syncServerStates();
  const now = new Date();

  const existingHold = await Resource.findOne({ memberUsns: usn });
  if (existingHold) {
    return res.status(403).json({ error: `You are already active on ${existingHold.name}.` });
  }

  const cooldown = await Cooldown.findOne({ usn, resourceCode, expiresAt: { $gt: now } });
  if (cooldown) {
    return res.status(403).json({ error: 'Cooldown active: You cannot re-book this court yet.' });
  }

  const court = await Resource.findOne({ code: resourceCode, status: 'PENDING_QUORUM' });
  if (!court) return res.status(400).json({ error: 'Court hold expired or already locked.' });
  if (court.joinCode !== joinCode.trim()) {
    return res.status(401).json({ error: 'Invalid 4-digit Join Code.' });
  }

  court.memberUsns.push(usn);
  if (court.memberUsns.length >= court.requiredPlayers) {
    court.status = 'RESERVED';
    court.reservedAt = now;
  }
  await court.save();

  res.json({
    message:
      court.status === 'RESERVED'
        ? 'Quorum Complete (4/4)! Team leader must check in at the desk now.'
        : `Joined squad! (${court.memberUsns.length}/${court.requiredPlayers} players locked in).`
  });
});

app.get('/api/attendant/resources', async (req, res) => {
  const list = await syncServerStates();
  const now = new Date();
  const { PICKUP_LOCK_MS } = getTimers();

  const deskView = list.map(r => {
    let deadline = null;
    if (r.status === 'PENDING_QUORUM' || r.status === 'RESERVED') {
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
  const { resourceCode } = req.body;
  await syncServerStates();

  const r = await Resource.findOne({ code: resourceCode, status: 'RESERVED' });
  if (!r) return res.status(400).json({ error: 'Reservation expired or quorum not yet met.' });

  const now = new Date();
  const { USAGE_LIMIT_MS } = getTimers();

  r.status = 'CHECKED_OUT';
  r.checkedOutAt = now;
  r.dueAt = new Date(now.getTime() + USAGE_LIMIT_MS);
  await r.save();

  res.json({ message: `${r.name} checked out! Usage countdown started.` });
});

app.post('/api/attendant/return', async (req, res) => {
  const { resourceCode } = req.body;
  const r = await Resource.findOne({ code: resourceCode, status: 'CHECKED_OUT' });
  if (!r) return res.status(400).json({ error: 'Item is not currently checked out.' });

  const { COOLDOWN_MS } = getTimers();
  const expiresAt = new Date(Date.now() + COOLDOWN_MS);

  if (r.memberUsns.length > 0) {
    await Cooldown.insertMany(
      r.memberUsns.map(usn => ({ usn, resourceCode: r.code, expiresAt }))
    );
  }

  r.status = 'FREE';
  r.leaderUsn = null;
  r.memberUsns = [];
  r.joinCode = null;
  r.reservedAt = null;
  r.checkedOutAt = null;
  r.dueAt = null;
  await r.save();

  res.json({ message: `${r.name} returned to FREE pool. Cooldown applied to all participants.` });
});

app.post('/api/seed', async (req, res) => {
  await Student.deleteMany({});
  await Resource.deleteMany({});
  await Cooldown.deleteMany({});

  await Student.insertMany([
    { usn: '1AT24CS001', name: 'Aarav Sharma' },
    { usn: '1AT24CS014', name: 'Diya Nair' },
    { usn: '1AT24CS028', name: 'Karthik Rao' },
    { usn: '1AT24CS042', name: 'Meghana Kulkarni' },
    { usn: '1AT24CS055', name: 'Rohan Verma' },
    { usn: '1AT24CS068', name: 'Sanni Kumar' },
    { usn: '1AT24CS079', name: 'Sneha Reddy' },
    { usn: '1AT24CS091', name: 'Vikram Gowda' }
  ]);

  await Resource.insertMany([
    { code: 'CRK-01', name: 'Cricket Kit A (Bat, Pads, Leather Ball)', category: 'Sports Gear', requiredPlayers: 1 },
    { code: 'CRK-02', name: 'Cricket Kit B (Tennis Ball + Stumps)', category: 'Sports Gear', requiredPlayers: 1 },
    { code: 'FB-01',  name: 'FIFA Match Football #1', category: 'Sports Gear', requiredPlayers: 1 },
    { code: 'BDM-01', name: 'Yonex Badminton Pair + Feather Shuttle', category: 'Sports Gear', requiredPlayers: 1 },
    { code: 'GYM-01', name: 'Adjustable Flat/Incline Bench + Dumbbells', category: 'Gym Station', requiredPlayers: 1 },
    { code: 'GYM-02', name: 'Olympic Squat Rack + Barbell', category: 'Gym Station', requiredPlayers: 1 },
    { code: 'GYM-03', name: 'Dual Cable Crossover Station', category: 'Gym Station', requiredPlayers: 1 },
    { code: 'CRT-01', name: 'Cricket Practice Net #1 (Turf)', category: 'Playground Court', requiredPlayers: 4 },
    { code: 'CRT-02', name: 'Main Basketball Full Court', category: 'Playground Court', requiredPlayers: 4 },
    { code: 'CRT-03', name: 'Volleyball Court A', category: 'Playground Court', requiredPlayers: 4 }
  ]);

  res.json({ message: 'Day-One Batch USNs & 10 Campus Resources Loaded!' });
});

app.listen(process.env.PORT || 5050, () => console.log('Server running on http://localhost:5050'));
