import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import type { Request, Response, NextFunction } from 'express';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const TOTAL_MISSIONS = 36;

// Session signing secret (process.env or ephemeral high-entropy in-memory key)
const SESSION_SECRET =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16
    ? process.env.SESSION_SECRET
    : crypto.randomBytes(32).toString('hex');

// Password hashing via Node's native scrypt + timingSafeEqual (used ONLY for Admin Login)
function hashPassword(plain: string, salt?: string): string {
  const usedSalt = salt ?? crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(plain, usedSalt, 64).toString('hex');
  return `${usedSalt}:${derived}`;
}

function verifyPassword(plain: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  const derived = crypto.scryptSync(plain, salt, 64);
  const keyBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

// Signed stateless Bearer token (HMAC-SHA256)
interface TokenPayload {
  role: 'admin' | 'student';
  sub: string;
  username: string;
  exp: number;
}

function signToken(payload: Omit<TokenPayload, 'exp'>, ttlMs = 1000 * 60 * 60 * 12): string {
  const full: TokenPayload = { ...payload, exp: Date.now() + ttlMs };
  const body = Buffer.from(JSON.stringify(full)).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(body).digest('base64url');
  return `${body}.${sig}`;
}

function verifyToken(token: string): TokenPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [body, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(body).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const decoded = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as TokenPayload;
    if (!decoded.exp || decoded.exp < Date.now()) return null;
    if (decoded.role !== 'admin' && decoded.role !== 'student') return null;
    return decoded;
  } catch {
    return null;
  }
}

interface LevelProgressRecord {
  completed: boolean;
  stars: number;
  bestScore: number;
  bestTimeSec: number;
  ghostCleared: boolean;
}

type ToolId = 'decoy' | 'smoke' | 'emp' | 'turbo' | 'holo';
type ToolInventory = Record<ToolId, number>;

const WIN_REWARD_RUPEES = 100;
const TOOL_PRICES: Record<ToolId, number> = {
  decoy: 50,
  smoke: 75,
  emp: 100,
  turbo: 100,
  holo: 75,
};

function createEmptyTools(): ToolInventory {
  return { decoy: 0, smoke: 0, emp: 0, turbo: 0, holo: 0 };
}

function isValidToolId(value: unknown): value is ToolId {
  return (
    value === 'decoy' ||
    value === 'smoke' ||
    value === 'emp' ||
    value === 'turbo' ||
    value === 'holo'
  );
}

interface StudentRecord {
  id: string;
  username: string;
  displayName: string;
  grade: string;
  avatarColor: string;
  grantedUnlockUpTo: number;
  levels: Record<number, LevelProgressRecord>;
  rupees: number;
  tools: ToolInventory;
  createdAt: string;
  lastActiveAt: string;
}

type VenueLightingMode = 'vibrant' | 'neon' | 'sunset' | 'midnight';

interface GlobalGameSettings {
  strictSequentialUnlock: boolean;
  guardSpeedMultiplier: number;
  playerSpeedMultiplier: number;
  guardVisionMultiplier: number;
  lootMultiplier: number;
  securitySystemsEnabled: boolean;
  lightingMode: VenueLightingMode;
  announcement: string;
}

// Admin passcode hash: reads process.env.ADMIN_PASSCODE if configured,
// otherwise initializes from user-requested passcode hashed with scrypt.
const initialAdminPass =
  process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim().length > 0
    ? process.env.ADMIN_PASSCODE.trim()
    : 'HADI123';
let adminPasscodeHash = hashPassword(initialAdminPass);

// In-memory rate limiter for Admin Login attempts
const adminLoginAttempts = new Map<string, { count: number; resetAt: number }>();
const ADMIN_RATE_WINDOW_MS = 5 * 60 * 1000;
const ADMIN_MAX_ATTEMPTS = 15;

const gameSettings: GlobalGameSettings = {
  strictSequentialUnlock: true,
  guardSpeedMultiplier: 1.0,
  playerSpeedMultiplier: 1.0,
  guardVisionMultiplier: 1.0,
  lootMultiplier: 1,
  securitySystemsEnabled: true,
  lightingMode: 'vibrant',
  announcement:
    'Welcome to ROBERY WINNER! Avoid police, collect the cash & Golden Key, and escape through the door across 36 colorful levels!',
};

// Seed sample student profiles (NO passwords for students)
const students = new Map<string, StudentRecord>();

function seedStudent(
  id: string,
  username: string,
  displayName: string,
  grade: string,
  avatarColor: string,
  completedUpTo: number,
  sampleStars: number[]
): void {
  const levels: Record<number, LevelProgressRecord> = {};
  for (let i = 1; i <= completedUpTo; i++) {
    const stars = sampleStars[i - 1] ?? 2;
    levels[i] = {
      completed: true,
      stars,
      bestScore: 2200 + i * 650 + stars * 400,
      bestTimeSec: Math.max(26, 48 + i * 3 - stars * 4),
      ghostCleared: stars === 3,
    };
  }
  const nowIso = new Date().toISOString();
  students.set(id, {
    id,
    username: username.toLowerCase(),
    displayName,
    grade,
    avatarColor,
    grantedUnlockUpTo: 1,
    levels,
    rupees: completedUpTo * WIN_REWARD_RUPEES,
    tools: createEmptyTools(),
    createdAt: nowIso,
    lastActiveAt: nowIso,
  });
}

seedStudent('stu-alex', 'alex', 'Alex Rivera', 'Student Player', '#F5B82E', 3, [3, 2, 3]);
seedStudent('stu-maya', 'maya', 'Maya Lin', 'Student Player', '#10B981', 5, [3, 3, 2, 3, 2]);
seedStudent('stu-zain', 'zain', 'Zain Malik', 'Student Player', '#38BDF8', 1, [2]);
seedStudent('stu-sofia', 'sofia', 'Sofia Chen', 'Student Player', '#8B5CF6', 7, [3, 3, 3, 2, 3, 2, 3]);

function computeStudentStats(s: StudentRecord) {
  const entries = Object.values(s.levels);
  const completedCount = entries.filter((e) => e.completed).length;
  const totalStars = entries.reduce((sum, e) => sum + (e.stars || 0), 0);
  const totalScore = entries.reduce((sum, e) => sum + (e.bestScore || 0), 0);
  const ghostCount = entries.filter((e) => e.ghostCleared).length;

  let sequentialMax = 1;
  for (let id = 2; id <= TOTAL_MISSIONS; id++) {
    if (s.levels[id - 1]?.completed) {
      sequentialMax = id;
    } else {
      break;
    }
  }
  const highestUnlocked = gameSettings.strictSequentialUnlock
    ? Math.max(sequentialMax, s.grantedUnlockUpTo)
    : TOTAL_MISSIONS;

  return {
    completedCount,
    totalStars,
    totalScore,
    ghostCount,
    highestUnlocked: Math.min(TOTAL_MISSIONS, highestUnlocked),
  };
}

function toSafeStudent(s: StudentRecord) {
  const stats = computeStudentStats(s);
  return {
    id: s.id,
    username: s.username,
    displayName: s.displayName,
    grade: s.grade,
    avatarColor: s.avatarColor,
    grantedUnlockUpTo: s.grantedUnlockUpTo,
    levels: s.levels,
    rupees: s.rupees,
    tools: s.tools,
    lastActiveAt: s.lastActiveAt,
    ...stats,
  };
}

function getLeaderboard() {
  return Array.from(students.values())
    .map((s) => {
      const stats = computeStudentStats(s);
      return {
        id: s.id,
        displayName: s.displayName,
        grade: s.grade,
        avatarColor: s.avatarColor,
        completedCount: stats.completedCount,
        totalStars: stats.totalStars,
        totalScore: stats.totalScore,
      };
    })
    .sort((a, b) => b.totalScore - a.totalScore || b.totalStars - a.totalStars);
}

interface AuthedRequest extends Request {
  auth?: TokenPayload;
}

function requireAuth(role?: 'admin' | 'student') {
  return (req: AuthedRequest, res: Response, next: NextFunction) => {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    const token = authHeader.slice(7).trim();
    const payload = verifyToken(token);
    if (!payload) {
      res.status(401).json({ error: 'Session expired or invalid. Please sign in again.' });
      return;
    }
    if (role && payload.role !== role) {
      res.status(403).json({ error: 'Insufficient permissions for this action.' });
      return;
    }
    req.auth = payload;
    next();
  };
}

function cleanString(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  // Public game settings & leaderboard
  app.get('/api/public/info', (_req, res) => {
    res.json({
      settings: gameSettings,
      leaderboard: getLeaderboard().slice(0, 10),
      totalMissions: TOTAL_MISSIONS,
    });
  });

  // 1. ADMIN LOGIN (Password Required — Verified server-side via scrypt + rate limit)
  app.post('/api/auth/admin/login', (req, res) => {
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    const now = Date.now();
    const record = adminLoginAttempts.get(clientIp);
    if (record && now < record.resetAt && record.count >= ADMIN_MAX_ATTEMPTS) {
      res.status(429).json({ error: 'Too many login attempts. Please wait a few minutes.' });
      return;
    }

    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!password) {
      res.status(400).json({ error: 'Please enter the Admin password.' });
      return;
    }
    if (!verifyPassword(password, adminPasscodeHash)) {
      const nextCount = record && now < record.resetAt ? record.count + 1 : 1;
      adminLoginAttempts.set(clientIp, {
        count: nextCount,
        resetAt: record && now < record.resetAt ? record.resetAt : now + ADMIN_RATE_WINDOW_MS,
      });
      res.status(401).json({ error: 'Incorrect Admin password.' });
      return;
    }
    adminLoginAttempts.delete(clientIp);
    const token = signToken({ role: 'admin', sub: 'admin-root', username: 'admin' });
    res.json({
      token,
      user: { role: 'admin', displayName: 'Game Administrator', username: 'admin' },
    });
  });

  // 2. STUDENT ONE-CLICK SIGN IN (No username, no password required!)
  app.post('/api/auth/student/signin', (req, res) => {
    const requestedId = cleanString(req.body?.studentId, 40);
    const customName = cleanString(req.body?.displayName, 40);

    let record: StudentRecord | undefined;
    if (requestedId) {
      record = students.get(requestedId);
    }

    if (!record && customName.length >= 2) {
      const matchByName = Array.from(students.values()).find(
        (s) => s.displayName.toLowerCase() === customName.toLowerCase()
      );
      if (matchByName) {
        record = matchByName;
      } else {
        const palette = ['#F5B82E', '#10B981', '#38BDF8', '#8B5CF6', '#F43F5E', '#FB923C'];
        const id = `stu-${crypto.randomBytes(6).toString('hex')}`;
        const slug = customName.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 16) || 'student';
        const nowIso = new Date().toISOString();
        record = {
          id,
          username: slug,
          displayName: customName,
          grade: 'Student Player',
          avatarColor: palette[students.size % palette.length],
          grantedUnlockUpTo: 1,
          levels: {},
          rupees: 0,
          tools: createEmptyTools(),
          createdAt: nowIso,
          lastActiveAt: nowIso,
        };
        students.set(id, record);
      }
    }

    // Default instant sign-in picks or creates a default Student Player profile
    if (!record) {
      record = students.get('stu-player');
      if (!record) {
        const nowIso = new Date().toISOString();
        record = {
          id: 'stu-player',
          username: 'student',
          displayName: 'Student Thief',
          grade: 'Student Player',
          avatarColor: '#06B6D4',
          grantedUnlockUpTo: 1,
          levels: {},
          rupees: 0,
          tools: createEmptyTools(),
          createdAt: nowIso,
          lastActiveAt: nowIso,
        };
        students.set(record.id, record);
      }
    }

    record.lastActiveAt = new Date().toISOString();
    const token = signToken({ role: 'student', sub: record.id, username: record.username });
    res.json({
      token,
      student: toSafeStudent(record),
      settings: gameSettings,
      leaderboard: getLeaderboard(),
    });
  });

  // 3. STUDENT PROTECTED ROUTES
  app.get('/api/student/profile', requireAuth('student'), (req: AuthedRequest, res) => {
    const record = students.get(req.auth!.sub);
    if (!record) {
      res.status(404).json({ error: 'Student profile not found.' });
      return;
    }
    res.json({
      student: toSafeStudent(record),
      settings: gameSettings,
      leaderboard: getLeaderboard(),
    });
  });

  app.post('/api/student/progress', requireAuth('student'), (req: AuthedRequest, res) => {
    const record = students.get(req.auth!.sub);
    if (!record) {
      res.status(404).json({ error: 'Student profile not found.' });
      return;
    }

    const levelId = Number(req.body?.levelId);
    const stars = Math.min(3, Math.max(1, Math.round(Number(req.body?.stars) || 1)));
    const totalScore = Math.min(1500000, Math.max(0, Math.round(Number(req.body?.totalScore) || 0)));
    const elapsedSec = Math.min(3600, Math.max(1, Math.round(Number(req.body?.elapsedSec) || 60)));
    const ghostCleared = Boolean(req.body?.ghostCleared);

    if (!Number.isInteger(levelId) || levelId < 1 || levelId > TOTAL_MISSIONS) {
      res.status(400).json({ error: 'Invalid mission ID.' });
      return;
    }

    const currentStats = computeStudentStats(record);
    if (gameSettings.strictSequentialUnlock && levelId > currentStats.highestUnlocked) {
      res.status(403).json({ error: 'You must complete the previous mission first.' });
      return;
    }

    const prev = record.levels[levelId];
    record.levels[levelId] = {
      completed: true,
      stars: Math.max(prev?.stars ?? 0, stars),
      bestScore: Math.max(prev?.bestScore ?? 0, totalScore),
      bestTimeSec: prev ? Math.min(prev.bestTimeSec, elapsedSec) : elapsedSec,
      ghostCleared: Boolean(prev?.ghostCleared || ghostCleared),
    };
    // Award ₹100 every single time the player wins a game!
    record.rupees = (record.rupees || 0) + WIN_REWARD_RUPEES;
    record.lastActiveAt = new Date().toISOString();

    res.json({
      student: toSafeStudent(record),
      leaderboard: getLeaderboard(),
    });
  });

  app.post('/api/student/shop/buy', requireAuth('student'), (req: AuthedRequest, res) => {
    const record = students.get(req.auth!.sub);
    if (!record) {
      res.status(404).json({ error: 'Student profile not found.' });
      return;
    }
    const toolId = req.body?.toolId;
    if (!isValidToolId(toolId)) {
      res.status(400).json({ error: 'Invalid tool selection.' });
      return;
    }
    const price = TOOL_PRICES[toolId];
    if ((record.rupees || 0) < price) {
      res.status(400).json({ error: `Not enough rupees! Need ₹${price}.` });
      return;
    }
    record.rupees -= price;
    record.tools[toolId] = (record.tools[toolId] || 0) + 1;
    record.lastActiveAt = new Date().toISOString();
    res.json({ student: toSafeStudent(record) });
  });

  app.post('/api/student/tools/use', requireAuth('student'), (req: AuthedRequest, res) => {
    const record = students.get(req.auth!.sub);
    if (!record) {
      res.status(404).json({ error: 'Student profile not found.' });
      return;
    }
    const toolId = req.body?.toolId;
    if (!isValidToolId(toolId)) {
      res.status(400).json({ error: 'Invalid tool selection.' });
      return;
    }
    if ((record.tools[toolId] || 0) <= 0) {
      res.status(400).json({ error: 'You do not own any of this tool.' });
      return;
    }
    record.tools[toolId] -= 1;
    record.lastActiveAt = new Date().toISOString();
    res.json({ student: toSafeStudent(record) });
  });

  app.post('/api/student/wallet/spend', requireAuth('student'), (req: AuthedRequest, res) => {
    const record = students.get(req.auth!.sub);
    if (!record) {
      res.status(404).json({ error: 'Student profile not found.' });
      return;
    }
    const amount = Math.round(Number(req.body?.amount));
    if (!Number.isInteger(amount) || amount < 10 || amount > 500) {
      res.status(400).json({ error: 'Invalid payment amount.' });
      return;
    }
    if ((record.rupees || 0) < amount) {
      res.status(400).json({ error: `Not enough rupees! Need ₹${amount}.` });
      return;
    }
    record.rupees -= amount;
    record.lastActiveAt = new Date().toISOString();
    res.json({ student: toSafeStudent(record) });
  });

  // 4. ADMIN PROTECTED ROUTES (Rich Options, NO Add-Student Route)
  app.get('/api/admin/overview', requireAuth('admin'), (_req, res) => {
    const allStudents = Array.from(students.values()).map(toSafeStudent);
    const totalCompletedMissions = allStudents.reduce((s, st) => s + st.completedCount, 0);
    const totalStarsEarned = allStudents.reduce((s, st) => s + st.totalStars, 0);
    const highestHaul = allStudents.reduce((m, st) => Math.max(m, st.totalScore), 0);

    res.json({
      settings: gameSettings,
      students: allStudents,
      leaderboard: getLeaderboard(),
      summary: {
        totalStudents: allStudents.length,
        totalCompletedMissions,
        totalStarsEarned,
        highestHaul,
        totalPlaces: TOTAL_MISSIONS,
      },
    });
  });

  app.patch('/api/admin/settings', requireAuth('admin'), (req, res) => {
    if (typeof req.body?.strictSequentialUnlock === 'boolean') {
      gameSettings.strictSequentialUnlock = req.body.strictSequentialUnlock;
    }
    if (typeof req.body?.guardSpeedMultiplier === 'number') {
      const val = req.body.guardSpeedMultiplier;
      if (val >= 0.7 && val <= 1.5) {
        gameSettings.guardSpeedMultiplier = Number(val.toFixed(2));
      }
    }
    if (typeof req.body?.playerSpeedMultiplier === 'number') {
      const val = req.body.playerSpeedMultiplier;
      if (val >= 0.85 && val <= 1.6) {
        gameSettings.playerSpeedMultiplier = Number(val.toFixed(2));
      }
    }
    if (typeof req.body?.guardVisionMultiplier === 'number') {
      const val = req.body.guardVisionMultiplier;
      if (val >= 0.65 && val <= 1.4) {
        gameSettings.guardVisionMultiplier = Number(val.toFixed(2));
      }
    }
    if (typeof req.body?.lootMultiplier === 'number') {
      const val = Math.round(req.body.lootMultiplier);
      if (val >= 1 && val <= 5) {
        gameSettings.lootMultiplier = val;
      }
    }
    if (typeof req.body?.securitySystemsEnabled === 'boolean') {
      gameSettings.securitySystemsEnabled = req.body.securitySystemsEnabled;
    }
    if (
      req.body?.lightingMode === 'vibrant' ||
      req.body?.lightingMode === 'neon' ||
      req.body?.lightingMode === 'sunset' ||
      req.body?.lightingMode === 'midnight'
    ) {
      gameSettings.lightingMode = req.body.lightingMode;
    }
    if (typeof req.body?.announcement === 'string') {
      gameSettings.announcement = cleanString(req.body.announcement, 220);
    }
    res.json({ settings: gameSettings });
  });

  app.post('/api/admin/students/bulk', requireAuth('admin'), (req, res) => {
    const action = req.body?.action;
    if (action !== 'unlock_all' && action !== 'reset_all') {
      res.status(400).json({ error: 'Invalid bulk action.' });
      return;
    }
    students.forEach((record) => {
      if (action === 'unlock_all') {
        record.grantedUnlockUpTo = TOTAL_MISSIONS;
      } else {
        record.levels = {};
        record.grantedUnlockUpTo = 1;
        record.rupees = 0;
        record.tools = createEmptyTools();
      }
    });
    res.json({ ok: true });
  });

  app.post('/api/admin/students/:id/unlock', requireAuth('admin'), (req, res) => {
    const record = students.get(req.params.id);
    if (!record) {
      res.status(404).json({ error: 'Student not found.' });
      return;
    }
    const unlockUpTo = Math.min(
      TOTAL_MISSIONS,
      Math.max(1, Math.round(Number(req.body?.unlockUpTo) || 1))
    );
    const resetProgress = Boolean(req.body?.resetProgress);
    if (resetProgress) {
      record.levels = {};
      record.grantedUnlockUpTo = 1;
      record.rupees = 0;
      record.tools = createEmptyTools();
    } else {
      record.grantedUnlockUpTo = unlockUpTo;
    }
    res.json({ student: toSafeStudent(record) });
  });

  app.delete('/api/admin/students/:id', requireAuth('admin'), (req, res) => {
    if (!students.has(req.params.id)) {
      res.status(404).json({ error: 'Student not found.' });
      return;
    }
    students.delete(req.params.id);
    res.json({ ok: true });
  });

  app.post('/api/admin/password', requireAuth('admin'), (req, res) => {
    const newPassword =
      typeof req.body?.newPassword === 'string' ? req.body.newPassword.trim() : '';
    if (newPassword.length < 4 || newPassword.length > 64) {
      res.status(400).json({ error: 'New admin password must be 4–64 characters.' });
      return;
    }
    adminPasscodeHash = hashPassword(newPassword);
    res.json({ ok: true });
  });

  // Frontend serving: Vite middleware in development, static dist in production
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ROBERY WINNER server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start ROBERY WINNER server:', err);
  process.exit(1);
});
