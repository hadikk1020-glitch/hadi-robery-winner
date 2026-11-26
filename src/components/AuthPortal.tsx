import { FormEvent, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowRight,
  Compass,
  Crown,
  Eye,
  EyeOff,
  GraduationCap,
  HelpCircle,
  KeyRound,
  Lock,
  LogIn,
  MapPin,
  Play,
  ShieldCheck,
  Sparkles,
  Star,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { loginAdmin, signInStudent } from '../game/api';
import { soundEngine } from '../game/audio';
import { DISTRICTS, LEVELS } from '../game/levels';
import {
  GlobalGameSettings,
  LeaderboardEntry,
  StudentProfile,
} from '../game/types';
import { GameLogo } from './GameLogo';

interface AuthPortalProps {
  settings: GlobalGameSettings;
  leaderboard: LeaderboardEntry[];
  soundEnabled: boolean;
  onAdminAuthenticated: (token: string, displayName: string) => void;
  onStudentAuthenticated: (
    token: string,
    student: StudentProfile,
    settings: GlobalGameSettings,
    leaderboard: LeaderboardEntry[]
  ) => void;
  onQuickPlayGuest: () => void;
  onOpenControls: () => void;
  onToggleSound: () => void;
}

export function AuthPortal({
  settings,
  leaderboard,
  soundEnabled,
  onAdminAuthenticated,
  onStudentAuthenticated,
  onQuickPlayGuest,
  onOpenControls,
  onToggleSound,
}: AuthPortalProps) {
  const [roleTab, setRoleTab] = useState<'student' | 'admin'>('student');

  // Admin form state (ONLY Admin uses a password)
  const [adminPassword, setAdminPassword] = useState('');
  const [showAdminPassword, setShowAdminPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [busyStudentId, setBusyStudentId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Featured places strip from diverse colorful districts
  const featuredPlaces = useMemo(
    () =>
      [
        LEVELS[0],  // Midnight Museum
        LEVELS[8],  // Sapphire Cruise Liner
        LEVELS[11], // Pharaoh's Sun Pyramid
        LEVELS[12], // Arctic Ice Palace
        LEVELS[13], // Starlight Observatory
        LEVELS[15], // Quantum Robotics Lab
      ].filter(Boolean),
    []
  );

  // Passwordless & usernameless one-click Student Sign In
  const handleStudentSignIn = async (studentId?: string) => {
    setErrorMsg(null);
    soundEngine.unlock();
    setLoading(true);
    setBusyStudentId(studentId ?? 'instant');
    try {
      const res = await signInStudent(studentId ? { studentId } : {});
      soundEngine.playUiClick();
      onStudentAuthenticated(res.token, res.student, res.settings, res.leaderboard);
    } catch (err) {
      soundEngine.playLocked();
      setErrorMsg(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setLoading(false);
      setBusyStudentId(null);
    }
  };

  const handleAdminSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    soundEngine.unlock();
    if (!adminPassword.trim()) {
      soundEngine.playLocked();
      setErrorMsg('Please enter the admin password.');
      return;
    }
    setLoading(true);
    try {
      const res = await loginAdmin(adminPassword);
      soundEngine.playUiClick();
      onAdminAuthenticated(res.token, res.user.displayName);
    } catch (err) {
      soundEngine.playLocked();
      setErrorMsg(err instanceof Error ? err.message : 'Invalid admin password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-30 flex flex-col bg-gradient-to-br from-[#091229]/92 via-[#151D42]/88 to-[#0B1730]/94">
      {/* Colorful top ambient accent strip */}
      <div className="h-1.5 w-full bg-gradient-to-r from-[#F5B82E] via-[#EC4899] via-[#38BDF8] to-[#10B981]" />

      {/* Top Navigation Bar */}
      <header className="flex items-center justify-between gap-3 border-b border-white/10 bg-[#0A1228]/92 px-4 py-3 sm:px-8">
        <GameLogo size="sm" showSubtitle align="left" />

        <div className="hidden lg:flex items-center gap-4 text-xs font-semibold text-slate-300">
          <span className="flex items-center gap-1.5 text-cyan-300">
            <MapPin className="h-3.5 w-3.5" />
            {LEVELS.length} Spacious Colorful Places
          </span>
          <span aria-hidden="true" className="text-slate-600">·</span>
          <span className="flex items-center gap-1.5 text-amber-300">
            <Compass className="h-3.5 w-3.5" />
            {DISTRICTS.length} World Districts
          </span>
          <span aria-hidden="true" className="text-slate-600">·</span>
          <span className="text-emerald-300">PC · Laptop · Android Mobile</span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenControls}
            className="flex h-10 items-center gap-2 rounded-xl border border-cyan-400/35 bg-[#121F3D] px-3.5 text-xs sm:text-sm font-semibold text-cyan-100 hover:border-cyan-300 hover:bg-[#192B52] transition-colors whitespace-nowrap"
          >
            <HelpCircle className="h-4 w-4 text-cyan-300" />
            <span>Controls</span>
          </button>
          <button
            type="button"
            onClick={onToggleSound}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-[#121F3D] text-slate-200 hover:border-amber-400 hover:text-white transition-colors shrink-0"
            aria-label={soundEnabled ? 'Mute sound' : 'Unmute sound'}
          >
            {soundEnabled ? (
              <Volume2 className="h-4 w-4 text-amber-300" />
            ) : (
              <VolumeX className="h-4 w-4 text-slate-500" />
            )}
          </button>
        </div>
      </header>

      {/* Main Scrollable Split Portal */}
      <div className="safe-scroll flex-1 overflow-y-auto px-4 py-6 sm:px-8 sm:py-8">
        <div className="mx-auto grid max-w-6xl grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
          {/* LEFT COLUMN: Realistic Vibrant Hero + 18 Places Gallery + Leaderboard */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: 'easeOut' }}
            className="lg:col-span-7 flex flex-col gap-6"
          >
            {/* Hero Banner Card */}
            <div className="relative overflow-hidden rounded-3xl border border-amber-400/35 bg-gradient-to-br from-[#16244A]/96 via-[#1F1A48]/96 to-[#0E223A]/96 p-6 sm:p-7 shadow-[0_24px_60px_rgba(0,0,0,0.5)]">
              <div className="flex flex-wrap items-center gap-2 text-xs font-bold uppercase tracking-widest text-amber-300">
                <Sparkles className="h-3.5 w-3.5" />
                <span>Official 3D Stealth Adventure Portal</span>
              </div>

              <h1 className="mt-3 font-display text-3xl sm:text-5xl font-extrabold tracking-tight text-white leading-[1.06]">
                ROBERY{' '}
                <span className="bg-gradient-to-r from-[#F5B82E] via-[#FB7185] to-[#38BDF8] bg-clip-text text-transparent">
                  WINNER
                </span>
              </h1>
              <p className="mt-1.5 font-display text-sm sm:text-base font-bold tracking-[0.14em] uppercase text-cyan-200">
                THE ULTIMATE POLICE ESCAPE
              </p>

              <p className="mt-3 text-sm sm:text-base text-slate-200 leading-relaxed max-w-2xl">
                Avoid watching &amp; chasing police across {LEVELS.length} huge, super-colorful 3D heist levels in {DISTRICTS.length} world districts! Collect the cash, find the glowing Golden Key, and escape through the door to unlock the next level!
              </p>

              {settings.announcement && (
                <div className="mt-4 rounded-2xl border border-emerald-400/40 bg-emerald-950/70 px-4 py-2.5 text-xs sm:text-sm font-medium text-emerald-100">
                  <span className="font-bold text-emerald-300 mr-2">LIVE NOTICE:</span>
                  {settings.announcement}
                </div>
              )}

              {/* Vibrant 6-Place Visual Preview Strip */}
              <div className="mt-5">
                <div className="flex items-center justify-between mb-2.5">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-300">
                    Explore {LEVELS.length} Colorful &amp; Spacious Heist Levels
                  </span>
                  <span className="text-xs font-semibold text-amber-300">
                    {DISTRICTS.length} Districts · {LEVELS.length * 3} Stars
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {featuredPlaces.map((place, idx) => (
                    <motion.div
                      key={place.id}
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ delay: 0.08 + idx * 0.05, duration: 0.35 }}
                      className="group relative overflow-hidden rounded-xl border border-white/15 bg-[#0C1428] aspect-[16/10] shadow-md"
                    >
                      <img
                        src={place.thumbnail}
                        alt={place.name}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#070C1D]/92 via-[#070C1D]/20 to-transparent" />
                      <div className="absolute bottom-1.5 left-2 right-2">
                        <div className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
                          {place.district}
                        </div>
                        <div className="text-xs font-display font-bold text-white truncate">
                          {place.name}
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </div>
            </div>

            {/* Live Top Student Thieves Leaderboard Preview */}
            <div className="rounded-3xl border border-violet-400/30 bg-[#101A36]/95 p-5 shadow-xl">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <Trophy className="h-5 w-5 text-amber-400" />
                  <h2 className="font-display text-base sm:text-lg font-extrabold text-white">
                    Top Student Heist Champions
                  </h2>
                </div>
                <span className="text-xs text-slate-400 font-medium">Live Rankings</span>
              </div>

              {leaderboard.length === 0 ? (
                <p className="text-xs text-slate-400">
                  Click Student Sign In to claim #1 on the leaderboard.
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {leaderboard.slice(0, 4).map((entry, index) => (
                    <div
                      key={entry.id}
                      className="flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#162344] px-3.5 py-2.5"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div
                          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl font-display text-xs font-extrabold text-[#0B1120] shadow"
                          style={{ backgroundColor: entry.avatarColor }}
                        >
                          #{index + 1}
                        </div>
                        <div className="min-w-0">
                          <div className="text-sm font-bold text-white truncate">
                            {entry.displayName}
                          </div>
                          <div className="text-[11px] text-slate-300">
                            {entry.grade} · {entry.completedCount}/{LEVELS.length} Places
                          </div>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="flex items-center justify-end gap-1 text-xs font-bold text-amber-300 font-mono-num">
                          <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                          {entry.totalStars}
                        </div>
                        <div className="text-[11px] font-mono-num text-emerald-300 font-semibold">
                          ${entry.totalScore.toLocaleString()}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </motion.div>

          {/* RIGHT COLUMN: Dual Login System (Passwordless Student Sign In + Password Admin Login) */}
          <motion.div
            initial={{ opacity: 0, y: 22 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.08, ease: 'easeOut' }}
            className="lg:col-span-5 flex flex-col gap-4"
          >
            <div className="overflow-hidden rounded-3xl border border-white/15 bg-[#101A36]/96 shadow-[0_24px_60px_rgba(0,0,0,0.55)]">
              {/* Role Switcher Tabs */}
              <div className="grid grid-cols-2 border-b border-white/10 bg-[#0B1226]">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.unlock();
                    soundEngine.playUiClick();
                    setRoleTab('student');
                    setErrorMsg(null);
                  }}
                  className={`flex items-center justify-center gap-2 py-4 text-sm font-display font-extrabold transition-all border-b-2 ${
                    roleTab === 'student'
                      ? 'border-cyan-400 bg-gradient-to-b from-cyan-500/20 to-transparent text-white'
                      : 'border-transparent text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <GraduationCap
                    className={`h-4 w-4 ${
                      roleTab === 'student' ? 'text-cyan-300' : 'text-slate-500'
                    }`}
                  />
                  <span>Student Login</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    soundEngine.unlock();
                    soundEngine.playUiClick();
                    setRoleTab('admin');
                    setErrorMsg(null);
                  }}
                  className={`flex items-center justify-center gap-2 py-4 text-sm font-display font-extrabold transition-all border-b-2 ${
                    roleTab === 'admin'
                      ? 'border-amber-400 bg-gradient-to-b from-amber-500/20 to-transparent text-white'
                      : 'border-transparent text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <ShieldCheck
                    className={`h-4 w-4 ${
                      roleTab === 'admin' ? 'text-amber-300' : 'text-slate-500'
                    }`}
                  />
                  <span>Admin Login</span>
                </button>
              </div>

              <div className="p-6">
                {roleTab === 'student' ? (
                  <div className="space-y-5">
                    <div>
                      <div className="flex items-center gap-2">
                        <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-cyan-400 via-blue-500 to-violet-500 text-white shadow-lg">
                          <GraduationCap className="h-5 w-5" />
                        </div>
                        <div>
                          <h2 className="font-display text-xl font-extrabold text-white">
                            Student Sign In
                          </h2>
                          <p className="text-xs text-cyan-200/90">
                            No username or password needed — instant sign in!
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="rounded-2xl border border-cyan-400/25 bg-gradient-to-br from-[#0F2442] to-[#131C3E] p-4 text-xs text-slate-200 leading-relaxed">
                      Jump straight into your Student Dashboard to unlock all{' '}
                      <strong className="text-amber-300">{LEVELS.length} spacious colorful heist places</strong>, earn stars, unlock trophies, and climb the live leaderboard.
                    </div>

                    {errorMsg && (
                      <div
                        role="alert"
                        className="rounded-xl border border-rose-500/50 bg-rose-950/75 px-3.5 py-2.5 text-xs font-semibold text-rose-200"
                      >
                        {errorMsg}
                      </div>
                    )}

                    {/* Primary One-Click Student Sign In Button */}
                    <button
                      type="button"
                      disabled={loading}
                      onClick={() => handleStudentSignIn()}
                      className="flex h-14 w-full items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-r from-[#06B6D4] via-[#3B82F6] to-[#8B5CF6] font-display text-lg font-extrabold text-white shadow-[0_12px_32px_rgba(59,130,246,0.42)] hover:brightness-110 active:scale-[0.98] disabled:opacity-60 transition-all"
                    >
                      <LogIn className="h-5 w-5" />
                      <span>
                        {busyStudentId === 'instant'
                          ? 'Signing In...'
                          : 'Sign In as Student'}
                      </span>
                      <ArrowRight className="h-5 w-5" />
                    </button>

                    {/* Optional One-Click Student Profile Picker (Still Zero Username / Zero Password) */}
                    {leaderboard.length > 0 && (
                      <div className="pt-4 border-t border-white/10">
                        <div className="flex items-center justify-between text-xs text-slate-300 mb-2.5">
                          <span className="font-semibold">Or Tap a Student Profile to Continue</span>
                          <span className="text-[11px] text-emerald-300 font-semibold">
                            1-Tap Sign In
                          </span>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          {leaderboard.slice(0, 4).map((entry) => (
                            <button
                              key={entry.id}
                              type="button"
                              disabled={loading}
                              onClick={() => handleStudentSignIn(entry.id)}
                              className="flex items-center gap-2.5 rounded-xl border border-white/12 bg-[#162344] px-3 py-2 text-left hover:border-cyan-400 hover:bg-[#1D2D56] disabled:opacity-50 transition-all"
                            >
                              <div
                                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg font-display text-xs font-extrabold text-[#0B1120]"
                                style={{ backgroundColor: entry.avatarColor }}
                              >
                                {entry.displayName.slice(0, 2).toUpperCase()}
                              </div>
                              <div className="min-w-0">
                                <div className="text-xs font-bold text-white truncate">
                                  {busyStudentId === entry.id
                                    ? 'Opening...'
                                    : entry.displayName}
                                </div>
                                <div className="text-[10px] text-cyan-200/80">
                                  {entry.completedCount}/{LEVELS.length} · {entry.totalStars} ★
                                </div>
                              </div>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div>
                    <div className="mb-4">
                      <div className="flex items-center gap-2">
                        <Crown className="h-5 w-5 text-amber-400" />
                        <h2 className="font-display text-xl font-extrabold text-white">
                          Admin Command Center
                        </h2>
                      </div>
                      <p className="text-xs text-slate-300 mt-1">
                        Password protected for Admin only. Control game speed, venue lighting themes, loot multipliers, lasers, student unlocks, announcements, and 3D playtesting.
                      </p>
                    </div>

                    <form onSubmit={handleAdminSubmit} className="space-y-4">
                      <div>
                        <div className="flex items-center justify-between mb-1.5">
                          <label className="block text-xs font-semibold text-slate-300">
                            Admin Password
                          </label>
                          <span className="text-[11px] font-semibold text-amber-300">
                            Admin Only
                          </span>
                        </div>
                        <div className="relative">
                          <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-amber-400" />
                          <input
                            type={showAdminPassword ? 'text' : 'password'}
                            required
                            autoComplete="current-password"
                            value={adminPassword}
                            onChange={(e) => setAdminPassword(e.target.value)}
                            placeholder="Enter admin password"
                            className="h-12 w-full rounded-xl border border-amber-400/35 bg-[#0A1122] pl-10 pr-11 text-sm font-mono-num tracking-widest text-white placeholder:tracking-normal placeholder:font-sans placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => setShowAdminPassword((v) => !v)}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 hover:text-white transition-colors"
                            aria-label={showAdminPassword ? 'Hide password' : 'Show password'}
                          >
                            {showAdminPassword ? (
                              <EyeOff className="h-4 w-4" />
                            ) : (
                              <Eye className="h-4 w-4" />
                            )}
                          </button>
                        </div>
                      </div>

                      {errorMsg && (
                        <div
                          role="alert"
                          className="rounded-xl border border-rose-500/50 bg-rose-950/70 px-3.5 py-2.5 text-xs font-semibold text-rose-200"
                        >
                          {errorMsg}
                        </div>
                      )}

                      <button
                        type="submit"
                        disabled={loading}
                        className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#F5B82E] via-[#FB923C] to-[#F43F5E] font-display text-base font-extrabold text-[#0B1120] shadow-[0_10px_28px_rgba(245,184,46,0.32)] hover:brightness-110 active:scale-[0.98] disabled:opacity-60 transition-all"
                      >
                        <Lock className="h-4 w-4" />
                        <span>{loading ? 'Verifying...' : 'Unlock Admin Dashboard'}</span>
                      </button>
                    </form>
                  </div>
                )}
              </div>
            </div>

            {/* Instant Guest Play Card */}
            <button
              type="button"
              onClick={() => {
                soundEngine.unlock();
                soundEngine.playUiClick();
                onQuickPlayGuest();
              }}
              className="group flex items-center justify-between rounded-2xl border border-emerald-400/35 bg-gradient-to-r from-[#0F262E]/95 to-[#13213D]/95 px-5 py-4 text-left hover:border-emerald-300 transition-all shadow-lg"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500 text-[#0B1120] shadow-md group-hover:scale-105 transition-transform">
                  <Play className="h-5 w-5 fill-current" />
                </div>
                <div>
                  <div className="font-display text-sm sm:text-base font-extrabold text-white">
                    Quick Play as Guest
                  </div>
                  <div className="text-xs text-emerald-200/85">
                    Jump straight into the colorful 3D robbery arena right now
                  </div>
                </div>
              </div>
              <ArrowRight className="h-5 w-5 text-emerald-300 group-hover:translate-x-1 transition-transform" />
            </button>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
