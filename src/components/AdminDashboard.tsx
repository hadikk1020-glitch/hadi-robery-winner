import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  CheckCircle2,
  Coins,
  Compass,
  Crown,
  Download,
  Eye,
  Flame,
  Gauge,
  KeyRound,
  Lock,
  LogOut,
  MapPin,
  Megaphone,
  Palette,
  Play,
  RefreshCw,
  RotateCcw,
  Search,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Star,
  Trash2,
  Unlock,
  Users,
  Zap,
} from 'lucide-react';
import {
  adminBulkStudentsAction,
  adminDeleteStudent,
  adminUnlockStudent,
  adminUpdatePassword,
  fetchAdminOverview,
  updateAdminSettings,
} from '../game/api';
import { soundEngine } from '../game/audio';
import { DISTRICTS, LEVELS } from '../game/levels';
import {
  AdminOverview,
  DistrictName,
  GlobalGameSettings,
  VenueLightingMode,
} from '../game/types';
import { GameLogo } from './GameLogo';

interface AdminDashboardProps {
  token: string;
  adminName: string;
  onPlaytestLevel: (levelId: number) => void;
  onSettingsChanged: (settings: GlobalGameSettings) => void;
  onSignOut: () => void;
}

const LIGHTING_THEMES: {
  id: VenueLightingMode;
  label: string;
  desc: string;
  swatch: string;
}[] = [
  {
    id: 'vibrant',
    label: 'Vibrant Colorful',
    desc: 'Bright rainbow galleries & luminous architecture',
    swatch: 'from-amber-400 via-pink-500 to-cyan-400',
  },
  {
    id: 'neon',
    label: 'Neon Carnival',
    desc: 'Electric magenta, cyan & glowing laser club vibe',
    swatch: 'from-fuchsia-500 via-violet-500 to-cyan-400',
  },
  {
    id: 'sunset',
    label: 'Golden Sunset',
    desc: 'Warm coral-gold evening heist glow',
    swatch: 'from-amber-400 via-orange-500 to-rose-500',
  },
  {
    id: 'midnight',
    label: 'Midnight Glow',
    desc: 'Classic moonlit stealth atmosphere with vivid accents',
    swatch: 'from-indigo-600 via-blue-600 to-teal-400',
  },
];

const QUICK_BROADCASTS = [
  `Welcome to ROBERY WINNER! Collect the cash & Golden Key, avoid police, and escape through the door across ${LEVELS.length} levels!`,
  '2X LOOT EVENT LIVE! Collect extra cash stacks & diamonds in every spacious heist gallery!',
  `Practice Hour: Security lasers & cameras are paused — explore all ${LEVELS.length} colorful levels!`,
  'Speedrun Tournament: Can you grab the Cash & Golden Key and escape through the door with 0 police alerts?',
];

export function AdminDashboard({
  token,
  adminName,
  onPlaytestLevel,
  onSettingsChanged,
  onSignOut,
}: AdminDashboardProps) {
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [activeTab, setActiveTab] = useState<
    'students' | 'controls' | 'places' | 'broadcast'
  >('controls');
  const [selectedDistrict, setSelectedDistrict] = useState<'All' | DistrictName>('All');
  const [studentQuery, setStudentQuery] = useState('');

  // Live Game Controls & Settings drafts
  const [strictUnlockDraft, setStrictUnlockDraft] = useState(true);
  const [guardSpeedDraft, setGuardSpeedDraft] = useState(1.0);
  const [playerSpeedDraft, setPlayerSpeedDraft] = useState(1.0);
  const [guardVisionDraft, setGuardVisionDraft] = useState(1.0);
  const [lootMultiplierDraft, setLootMultiplierDraft] = useState(1);
  const [securitySystemsDraft, setSecuritySystemsDraft] = useState(true);
  const [lightingModeDraft, setLightingModeDraft] = useState<VenueLightingMode>('vibrant');
  const [announcementDraft, setAnnouncementDraft] = useState('');
  const [newAdminPassword, setNewAdminPassword] = useState('');

  const showToast = (kind: 'ok' | 'err', text: string) => {
    setToast({ kind, text });
    window.setTimeout(() => {
      setToast((curr) => (curr?.text === text ? null : curr));
    }, 3600);
  };

  const syncDrafts = useCallback((s: GlobalGameSettings) => {
    setStrictUnlockDraft(s.strictSequentialUnlock);
    setGuardSpeedDraft(s.guardSpeedMultiplier);
    setPlayerSpeedDraft(s.playerSpeedMultiplier);
    setGuardVisionDraft(s.guardVisionMultiplier);
    setLootMultiplierDraft(s.lootMultiplier);
    setSecuritySystemsDraft(s.securitySystemsEnabled);
    setLightingModeDraft(s.lightingMode);
    setAnnouncementDraft(s.announcement);
  }, []);

  const refreshData = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchAdminOverview(token);
      setOverview(data);
      syncDrafts(data.settings);
      onSettingsChanged(data.settings);
    } catch (err) {
      showToast('err', err instanceof Error ? err.message : 'Failed to load admin overview.');
    } finally {
      setLoading(false);
    }
  }, [token, onSettingsChanged, syncDrafts]);

  useEffect(() => {
    refreshData();
  }, [refreshData]);

  const visiblePlaces = useMemo(() => {
    if (selectedDistrict === 'All') return LEVELS;
    return LEVELS.filter((l) => l.district === selectedDistrict);
  }, [selectedDistrict]);

  const filteredStudents = useMemo(() => {
    if (!overview) return [];
    const q = studentQuery.trim().toLowerCase();
    if (!q) return overview.students;
    return overview.students.filter(
      (s) =>
        s.displayName.toLowerCase().includes(q) ||
        s.grade.toLowerCase().includes(q)
    );
  }, [overview, studentQuery]);

  const applySettingsPatch = async (
    patch: Partial<GlobalGameSettings>,
    successMsg: string
  ) => {
    setBusyId('settings');
    try {
      const res = await updateAdminSettings(token, patch);
      soundEngine.playUiClick();
      syncDrafts(res.settings);
      onSettingsChanged(res.settings);
      setOverview((prev) => (prev ? { ...prev, settings: res.settings } : prev));
      showToast('ok', successMsg);
    } catch (err) {
      showToast('err', err instanceof Error ? err.message : 'Could not update settings.');
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveAllControls = async (e: FormEvent) => {
    e.preventDefault();
    await applySettingsPatch(
      {
        strictSequentialUnlock: strictUnlockDraft,
        guardSpeedMultiplier: guardSpeedDraft,
        playerSpeedMultiplier: playerSpeedDraft,
        guardVisionMultiplier: guardVisionDraft,
        lootMultiplier: lootMultiplierDraft,
        securitySystemsEnabled: securitySystemsDraft,
        lightingMode: lightingModeDraft,
      },
      'All live 3D game controls saved and applied!'
    );
  };

  const handleApplyPreset = async (
    presetName: string,
    patch: Partial<GlobalGameSettings>
  ) => {
    await applySettingsPatch(patch, `Applied "${presetName}" preset live!`);
  };

  const handleSaveBroadcast = async (e: FormEvent) => {
    e.preventDefault();
    await applySettingsPatch(
      { announcement: announcementDraft.trim() },
      'Live student announcement updated!'
    );
  };

  const handleBulkAction = async (
    action: 'unlock_all' | 'reset_all',
    label: string
  ) => {
    setBusyId(`bulk-${action}`);
    try {
      await adminBulkStudentsAction(token, action);
      soundEngine.playUiClick();
      showToast('ok', label);
      await refreshData();
    } catch (err) {
      showToast('err', err instanceof Error ? err.message : 'Bulk action failed.');
    } finally {
      setBusyId(null);
    }
  };

  const handleUnlockChange = async (
    studentId: string,
    payload: { unlockUpTo?: number; resetProgress?: boolean },
    label: string
  ) => {
    setBusyId(studentId);
    try {
      await adminUnlockStudent(token, studentId, payload);
      soundEngine.playUiClick();
      showToast('ok', label);
      await refreshData();
    } catch (err) {
      showToast('err', err instanceof Error ? err.message : 'Update failed.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteStudent = async (studentId: string, name: string) => {
    setBusyId(studentId);
    try {
      await adminDeleteStudent(token, studentId);
      soundEngine.playUiClick();
      showToast('ok', `Removed student ${name}.`);
      await refreshData();
    } catch (err) {
      showToast('err', err instanceof Error ? err.message : 'Delete failed.');
    } finally {
      setBusyId(null);
    }
  };

  const handleExportCsv = () => {
    if (!overview) return;
    soundEngine.playUiClick();
    const header = [
      'Rank',
      'Student Name',
      'Group',
      'Unlocked Places',
      'Cleared Places',
      'Total Stars',
      'Ghost Clears',
      'Total Score',
    ];
    const sorted = [...overview.students].sort(
      (a, b) => b.totalScore - a.totalScore || b.totalStars - a.totalStars
    );
    const rows = sorted.map((s, idx) => [
      String(idx + 1),
      `"${s.displayName.replace(/"/g, '""')}"`,
      `"${s.grade.replace(/"/g, '""')}"`,
      `${s.highestUnlocked}/${LEVELS.length}`,
      String(s.completedCount),
      String(s.totalStars),
      String(s.ghostCount),
      String(s.totalScore),
    ]);
    const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'robery-winner-leaderboard.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast('ok', 'Exported ROBERY WINNER leaderboard CSV.');
  };

  const handleChangeAdminPass = async (e: FormEvent) => {
    e.preventDefault();
    setBusyId('password');
    try {
      await adminUpdatePassword(token, newAdminPassword);
      soundEngine.playUiClick();
      setNewAdminPassword('');
      showToast('ok', 'Admin password updated for this session.');
    } catch (err) {
      showToast('err', err instanceof Error ? err.message : 'Could not update password.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="fixed inset-0 z-30 flex flex-col bg-[#080E1E]/96">
      {/* Admin golden-magenta header ribbon */}
      <div className="h-1.5 w-full bg-gradient-to-r from-[#F5B82E] via-[#F43F5E] via-[#A855F7] to-[#38BDF8]" />

      {/* Top Bar */}
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[#0D152B] px-4 py-3 sm:px-8">
        <div className="flex items-center gap-3">
          <GameLogo size="sm" showSubtitle={false} align="left" />
          <div className="hidden sm:flex items-center gap-2 border-l border-white/15 pl-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 to-rose-500 text-[#0B1120] shadow">
              <ShieldCheck className="h-4 w-4" />
            </div>
            <div>
              <div className="font-display text-sm font-extrabold text-amber-300 leading-tight">
                Admin Command Center
              </div>
              <div className="text-[11px] text-slate-400">Signed in as {adminName}</div>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={!overview}
            className="flex h-10 items-center gap-1.5 rounded-xl border border-emerald-400/35 bg-emerald-950/60 px-3 text-xs sm:text-sm font-semibold text-emerald-200 hover:border-emerald-300 transition-colors"
          >
            <Download className="h-4 w-4 text-emerald-300" />
            <span className="hidden md:inline">Export CSV</span>
          </button>
          <button
            type="button"
            onClick={refreshData}
            disabled={loading}
            className="flex h-10 items-center gap-1.5 rounded-xl border border-white/15 bg-[#152140] px-3 text-xs sm:text-sm font-semibold text-slate-200 hover:border-amber-400 transition-colors"
          >
            <RefreshCw className={`h-4 w-4 text-amber-300 ${loading ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Refresh</span>
          </button>
          <button
            type="button"
            onClick={onSignOut}
            className="flex h-10 items-center gap-1.5 rounded-xl border border-rose-500/45 bg-rose-950/60 px-3.5 text-xs sm:text-sm font-semibold text-rose-200 hover:bg-rose-900/70 transition-colors"
          >
            <LogOut className="h-4 w-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </header>

      {/* Main Scrollable Content */}
      <div className="safe-scroll flex-1 overflow-y-auto px-4 py-5 sm:px-8 sm:py-6">
        <div className="mx-auto max-w-6xl space-y-6">
          {toast && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              className={`rounded-2xl border px-4 py-3 text-xs sm:text-sm font-semibold ${
                toast.kind === 'ok'
                  ? 'border-emerald-400/50 bg-emerald-950/75 text-emerald-200'
                  : 'border-rose-500/50 bg-rose-950/75 text-rose-200'
              }`}
            >
              {toast.text}
            </motion.div>
          )}

          {/* 4-Column Admin KPI Strip */}
          {overview && (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
              <div className="rounded-2xl border border-amber-400/35 bg-gradient-to-br from-[#2C1F13] to-[#151424] p-4 shadow-lg">
                <div className="flex items-center justify-between text-xs font-semibold text-amber-200">
                  <span>Active Students</span>
                  <Users className="h-4 w-4 text-amber-400" />
                </div>
                <div className="mt-2 font-display text-2xl sm:text-3xl font-extrabold text-white font-mono-num">
                  {overview.summary.totalStudents}
                </div>
                <div className="mt-1 text-[11px] text-amber-300/80">1-Click Sign In Active</div>
              </div>

              <div className="rounded-2xl border border-cyan-400/35 bg-gradient-to-br from-[#0F2442] to-[#0D172E] p-4 shadow-lg">
                <div className="flex items-center justify-between text-xs font-semibold text-cyan-200">
                  <span>Missions Cleared</span>
                  <CheckCircle2 className="h-4 w-4 text-cyan-400" />
                </div>
                <div className="mt-2 font-display text-2xl sm:text-3xl font-extrabold text-white font-mono-num">
                  {overview.summary.totalCompletedMissions}
                </div>
                <div className="mt-1 text-[11px] text-cyan-300/80">
                  Across {overview.summary.totalPlaces} Heist Places
                </div>
              </div>

              <div className="rounded-2xl border border-fuchsia-400/35 bg-gradient-to-br from-[#2B1540] to-[#15132D] p-4 shadow-lg">
                <div className="flex items-center justify-between text-xs font-semibold text-fuchsia-200">
                  <span>Total Stars Won</span>
                  <Star className="h-4 w-4 fill-fuchsia-400 text-fuchsia-400" />
                </div>
                <div className="mt-2 font-display text-2xl sm:text-3xl font-extrabold text-white font-mono-num">
                  {overview.summary.totalStarsEarned}
                </div>
                <div className="mt-1 text-[11px] text-fuchsia-300/80">
                  Loot Multiplier: {overview.settings.lootMultiplier}x
                </div>
              </div>

              <div className="rounded-2xl border border-emerald-400/35 bg-gradient-to-br from-[#0E2B2A] to-[#0D1927] p-4 shadow-lg">
                <div className="flex items-center justify-between text-xs font-semibold text-emerald-200">
                  <span>Top Student Haul</span>
                  <Crown className="h-4 w-4 text-emerald-400" />
                </div>
                <div className="mt-2 font-display text-2xl sm:text-3xl font-extrabold text-emerald-300 font-mono-num">
                  ${overview.summary.highestHaul.toLocaleString()}
                </div>
                <div className="mt-1 text-[11px] text-emerald-200/80">
                  Theme: {overview.settings.lightingMode.toUpperCase()}
                </div>
              </div>
            </div>
          )}

          {/* 4-Tab Admin Navigation */}
          <div className="flex flex-wrap items-center gap-2 border-b border-white/10 pb-3">
            <button
              type="button"
              onClick={() => setActiveTab('controls')}
              className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-display font-bold transition-all ${
                activeTab === 'controls'
                  ? 'bg-gradient-to-r from-fuchsia-500 to-violet-500 text-white shadow-md'
                  : 'bg-[#121D38] text-slate-300 hover:text-white'
              }`}
            >
              <Settings className="h-4 w-4" />
              <span>Game Controls &amp; Tuning</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('students')}
              className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-display font-bold transition-all ${
                activeTab === 'students'
                  ? 'bg-gradient-to-r from-amber-400 to-orange-500 text-[#0B1120] shadow-md'
                  : 'bg-[#121D38] text-slate-300 hover:text-white'
              }`}
            >
              <Users className="h-4 w-4" />
              <span>Students &amp; Bulk Actions</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('places')}
              className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-display font-bold transition-all ${
                activeTab === 'places'
                  ? 'bg-gradient-to-r from-cyan-400 to-blue-500 text-[#0B1120] shadow-md'
                  : 'bg-[#121D38] text-slate-300 hover:text-white'
              }`}
            >
              <Compass className="h-4 w-4" />
              <span>{LEVELS.length} Places Playtest</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('broadcast')}
              className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-display font-bold transition-all ${
                activeTab === 'broadcast'
                  ? 'bg-gradient-to-r from-emerald-400 to-teal-500 text-[#0B1120] shadow-md'
                  : 'bg-[#121D38] text-slate-300 hover:text-white'
              }`}
            >
              <Megaphone className="h-4 w-4" />
              <span>Broadcast &amp; Security</span>
            </button>
          </div>

          {/* TAB 1: RICH GAME CONTROLS & LIVE 3D TUNING */}
          {activeTab === 'controls' && (
            <div className="space-y-6">
              {/* Quick 1-Click Game Mode Presets */}
              <div className="rounded-3xl border border-amber-400/30 bg-gradient-to-br from-[#162142] to-[#111834] p-5 shadow-xl">
                <div className="flex items-center gap-2 mb-3">
                  <Sparkles className="h-5 w-5 text-amber-400" />
                  <h3 className="font-display text-base sm:text-lg font-extrabold text-white">
                    One-Click Heist Mode Presets
                  </h3>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <button
                    type="button"
                    disabled={busyId === 'settings'}
                    onClick={() =>
                      handleApplyPreset('Practice / Kids Mode', {
                        strictSequentialUnlock: false,
                        guardSpeedMultiplier: 0.75,
                        playerSpeedMultiplier: 1.25,
                        guardVisionMultiplier: 0.75,
                        lootMultiplier: 2,
                        securitySystemsEnabled: false,
                        lightingMode: 'vibrant',
                      })
                    }
                    className="rounded-2xl border border-emerald-400/40 bg-emerald-950/55 p-3.5 text-left hover:border-emerald-300 transition-all"
                  >
                    <div className="font-display text-sm font-extrabold text-emerald-300">
                      Practice / Friendly
                    </div>
                    <div className="mt-1 text-[11px] text-slate-300">
                      All places open, lasers OFF, slow police, 1.25x thief speed, 2x loot.
                    </div>
                  </button>

                  <button
                    type="button"
                    disabled={busyId === 'settings'}
                    onClick={() =>
                      handleApplyPreset('Balanced Classic', {
                        strictSequentialUnlock: true,
                        guardSpeedMultiplier: 1.0,
                        playerSpeedMultiplier: 1.0,
                        guardVisionMultiplier: 1.0,
                        lootMultiplier: 1,
                        securitySystemsEnabled: true,
                        lightingMode: 'vibrant',
                      })
                    }
                    className="rounded-2xl border border-cyan-400/40 bg-cyan-950/55 p-3.5 text-left hover:border-cyan-300 transition-all"
                  >
                    <div className="font-display text-sm font-extrabold text-cyan-300">
                      Balanced Classic
                    </div>
                    <div className="mt-1 text-[11px] text-slate-300">
                      Sequential unlock ON, standard speeds, lasers ON, vibrant lighting.
                    </div>
                  </button>

                  <button
                    type="button"
                    disabled={busyId === 'settings'}
                    onClick={() =>
                      handleApplyPreset('Neon Party Jackpot', {
                        strictSequentialUnlock: false,
                        guardSpeedMultiplier: 1.0,
                        playerSpeedMultiplier: 1.45,
                        guardVisionMultiplier: 0.9,
                        lootMultiplier: 5,
                        securitySystemsEnabled: true,
                        lightingMode: 'neon',
                      })
                    }
                    className="rounded-2xl border border-fuchsia-400/40 bg-fuchsia-950/55 p-3.5 text-left hover:border-fuchsia-300 transition-all"
                  >
                    <div className="font-display text-sm font-extrabold text-fuchsia-300">
                      Neon Party Jackpot
                    </div>
                    <div className="mt-1 text-[11px] text-slate-300">
                      Neon Carnival theme, Super Thief 1.45x speed, 5x Jackpot loot!
                    </div>
                  </button>

                  <button
                    type="button"
                    disabled={busyId === 'settings'}
                    onClick={() =>
                      handleApplyPreset('Pro Escape Challenge', {
                        strictSequentialUnlock: true,
                        guardSpeedMultiplier: 1.35,
                        playerSpeedMultiplier: 1.0,
                        guardVisionMultiplier: 1.25,
                        lootMultiplier: 3,
                        securitySystemsEnabled: true,
                        lightingMode: 'midnight',
                      })
                    }
                    className="rounded-2xl border border-rose-400/40 bg-rose-950/55 p-3.5 text-left hover:border-rose-300 transition-all"
                  >
                    <div className="font-display text-sm font-extrabold text-rose-300">
                      Pro Challenge
                    </div>
                    <div className="mt-1 text-[11px] text-slate-300">
                      Extreme 1.35x police speed, long vision range, 3x reward, Midnight Glow.
                    </div>
                  </button>
                </div>
              </div>

              {/* Detailed Live Tuning Grid */}
              <form onSubmit={handleSaveAllControls} className="space-y-5">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                  {/* Venue Lighting & Color Theme */}
                  <div className="rounded-3xl border border-white/15 bg-[#101A34] p-5 shadow-xl lg:col-span-2">
                    <div className="flex items-center gap-2 mb-3">
                      <Palette className="h-5 w-5 text-pink-400" />
                      <h3 className="font-display text-base font-extrabold text-white">
                        3D Robbery Venue Color &amp; Lighting Theme
                      </h3>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                      {LIGHTING_THEMES.map((theme) => (
                        <button
                          key={theme.id}
                          type="button"
                          onClick={() => setLightingModeDraft(theme.id)}
                          className={`rounded-2xl border p-3.5 text-left transition-all ${
                            lightingModeDraft === theme.id
                              ? 'border-amber-400 bg-[#1B2B54] shadow-lg'
                              : 'border-white/10 bg-[#0B1226] hover:border-white/30'
                          }`}
                        >
                          <div
                            className={`h-3 w-full rounded-full bg-gradient-to-r ${theme.swatch} mb-2.5`}
                          />
                          <div className="font-display text-sm font-extrabold text-white">
                            {theme.label}
                          </div>
                          <div className="text-[11px] text-slate-300 mt-0.5">
                            {theme.desc}
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Police Patrol Speed */}
                  <div className="rounded-3xl border border-white/15 bg-[#101A34] p-5 shadow-xl">
                    <div className="flex items-center gap-2 mb-3">
                      <Gauge className="h-5 w-5 text-cyan-400" />
                      <h3 className="font-display text-base font-extrabold text-white">
                        Police Patrol Speed
                      </h3>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {[
                        { label: 'Relaxed', sub: '0.75x', val: 0.75 },
                        { label: 'Standard', sub: '1.0x', val: 1.0 },
                        { label: 'Fast', sub: '1.2x', val: 1.2 },
                        { label: 'Extreme', sub: '1.35x', val: 1.35 },
                      ].map((opt) => (
                        <button
                          key={opt.val}
                          type="button"
                          onClick={() => setGuardSpeedDraft(opt.val)}
                          className={`rounded-xl border py-2.5 px-2 text-center transition-all ${
                            Math.abs(guardSpeedDraft - opt.val) < 0.03
                              ? 'border-cyan-400 bg-cyan-400 text-[#0B1120]'
                              : 'border-white/10 bg-[#0B1226] text-slate-200 hover:border-white/30'
                          }`}
                        >
                          <div className="text-xs font-extrabold">{opt.label}</div>
                          <div className="text-[11px] font-mono-num opacity-80">{opt.sub}</div>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Thief Movement Speed Boost */}
                  <div className="rounded-3xl border border-white/15 bg-[#101A34] p-5 shadow-xl">
                    <div className="flex items-center gap-2 mb-3">
                      <Zap className="h-5 w-5 text-amber-400" />
                      <h3 className="font-display text-base font-extrabold text-white">
                        Thief Speed Boost
                      </h3>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      {[
                        { label: 'Normal', sub: '1.0x', val: 1.0 },
                        { label: 'Turbo Thief', sub: '1.25x', val: 1.25 },
                        { label: 'Super Thief', sub: '1.45x', val: 1.45 },
                      ].map((opt) => (
                        <button
                          key={opt.val}
                          type="button"
                          onClick={() => setPlayerSpeedDraft(opt.val)}
                          className={`rounded-xl border py-2.5 px-2 text-center transition-all ${
                            Math.abs(playerSpeedDraft - opt.val) < 0.03
                              ? 'border-amber-400 bg-amber-400 text-[#0B1120]'
                              : 'border-white/10 bg-[#0B1226] text-slate-200 hover:border-white/30'
                          }`}
                        >
                          <div className="text-xs font-extrabold">{opt.label}</div>
                          <div className="text-[11px] font-mono-num opacity-80">{opt.sub}</div>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Police Vision Range */}
                  <div className="rounded-3xl border border-white/15 bg-[#101A34] p-5 shadow-xl">
                    <div className="flex items-center gap-2 mb-3">
                      <Eye className="h-5 w-5 text-rose-400" />
                      <h3 className="font-display text-base font-extrabold text-white">
                        Police Vision Range
                      </h3>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      {[
                        { label: 'Short / Easy', sub: '0.75x', val: 0.75 },
                        { label: 'Standard', sub: '1.0x', val: 1.0 },
                        { label: 'Eagle Eye', sub: '1.25x', val: 1.25 },
                      ].map((opt) => (
                        <button
                          key={opt.val}
                          type="button"
                          onClick={() => setGuardVisionDraft(opt.val)}
                          className={`rounded-xl border py-2.5 px-2 text-center transition-all ${
                            Math.abs(guardVisionDraft - opt.val) < 0.03
                              ? 'border-rose-400 bg-rose-400 text-[#0B1120]'
                              : 'border-white/10 bg-[#0B1226] text-slate-200 hover:border-white/30'
                          }`}
                        >
                          <div className="text-xs font-extrabold">{opt.label}</div>
                          <div className="text-[11px] font-mono-num opacity-80">{opt.sub}</div>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Loot & Reward Multiplier */}
                  <div className="rounded-3xl border border-white/15 bg-[#101A34] p-5 shadow-xl">
                    <div className="flex items-center gap-2 mb-3">
                      <Coins className="h-5 w-5 text-emerald-400" />
                      <h3 className="font-display text-base font-extrabold text-white">
                        Loot &amp; Score Multiplier
                      </h3>
                    </div>
                    <div className="grid grid-cols-4 gap-2">
                      {[
                        { label: '1x', sub: 'Normal', val: 1 },
                        { label: '2x', sub: 'Double', val: 2 },
                        { label: '3x', sub: 'Mega', val: 3 },
                        { label: '5x', sub: 'Jackpot', val: 5 },
                      ].map((opt) => (
                        <button
                          key={opt.val}
                          type="button"
                          onClick={() => setLootMultiplierDraft(opt.val)}
                          className={`rounded-xl border py-2.5 px-2 text-center transition-all ${
                            lootMultiplierDraft === opt.val
                              ? 'border-emerald-400 bg-emerald-400 text-[#0B1120]'
                              : 'border-white/10 bg-[#0B1226] text-slate-200 hover:border-white/30'
                          }`}
                        >
                          <div className="text-xs font-extrabold">{opt.label}</div>
                          <div className="text-[11px] opacity-80">{opt.sub}</div>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Rule Toggles */}
                  <div className="rounded-3xl border border-white/15 bg-[#101A34] p-5 shadow-xl lg:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="flex items-center justify-between gap-4 rounded-2xl border border-white/10 bg-[#0B1226] p-4">
                      <div>
                        <div className="font-display text-sm font-bold text-white flex items-center gap-2">
                          <Lock className="h-4 w-4 text-amber-400" />
                          Strict Sequential Level Unlock
                        </div>
                        <p className="text-xs text-slate-400 mt-0.5">
                          Require completing one level to unlock the next place.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setStrictUnlockDraft((v) => !v)}
                        className={`h-9 min-w-[82px] rounded-xl px-3 text-xs font-extrabold transition-colors ${
                          strictUnlockDraft
                            ? 'bg-emerald-500 text-[#0B1120]'
                            : 'bg-slate-700 text-slate-200'
                        }`}
                      >
                        {strictUnlockDraft ? 'ON' : 'OFF'}
                      </button>
                    </div>

                    <div className="flex items-center justify-between gap-4 rounded-2xl border border-white/10 bg-[#0B1226] p-4">
                      <div>
                        <div className="font-display text-sm font-bold text-white flex items-center gap-2">
                          <ShieldAlert className="h-4 w-4 text-rose-400" />
                          Lasers &amp; Security Cameras
                        </div>
                        <p className="text-xs text-slate-400 mt-0.5">
                          Disable lasers &amp; CCTV cameras for relaxed practice runs.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSecuritySystemsDraft((v) => !v)}
                        className={`h-9 min-w-[82px] rounded-xl px-3 text-xs font-extrabold transition-colors ${
                          securitySystemsDraft
                            ? 'bg-rose-500 text-white'
                            : 'bg-emerald-500 text-[#0B1120]'
                        }`}
                      >
                        {securitySystemsDraft ? 'ACTIVE' : 'PAUSED'}
                      </button>
                    </div>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={busyId === 'settings'}
                  className="flex h-13 w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#F5B82E] via-[#FB923C] to-[#F43F5E] font-display text-base font-extrabold text-[#0B1120] shadow-[0_10px_28px_rgba(245,184,46,0.3)] hover:brightness-110 transition-all"
                >
                  <Flame className="h-5 w-5" />
                  <span>
                    {busyId === 'settings'
                      ? 'Applying Live Changes...'
                      : 'Apply All Game Controls Live'}
                  </span>
                </button>
              </form>
            </div>
          )}

          {/* TAB 2: FULL-WIDTH STUDENTS ROSTER + BULK ACTIONS (NO ADD-STUDENT FORM) */}
          {activeTab === 'students' && overview && (
            <div className="space-y-4">
              {/* Bulk Admin Action Toolbar */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/12 bg-[#101A34] p-4 shadow-lg">
                <div className="relative flex-1 min-w-[200px] max-w-sm">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={studentQuery}
                    onChange={(e) => setStudentQuery(e.target.value)}
                    placeholder="Filter students by name or group..."
                    className="h-10 w-full rounded-xl border border-white/15 bg-[#0A1122] pl-9 pr-3 text-sm text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={busyId !== null}
                    onClick={() =>
                      handleBulkAction(
                        'unlock_all',
                        `Unlocked all ${LEVELS.length} heist places for every student!`
                      )
                    }
                    className="flex h-10 items-center gap-1.5 rounded-xl border border-emerald-400/45 bg-emerald-950/65 px-3.5 text-xs font-extrabold text-emerald-200 hover:bg-emerald-900/75 disabled:opacity-50 transition-colors"
                  >
                    <Unlock className="h-4 w-4" />
                    <span>Unlock All Places for Everyone</span>
                  </button>

                  <button
                    type="button"
                    disabled={busyId !== null}
                    onClick={() =>
                      handleBulkAction(
                        'reset_all',
                        'Reset progress for all students back to Mission 1.'
                      )
                    }
                    className="flex h-10 items-center gap-1.5 rounded-xl border border-amber-400/45 bg-amber-950/65 px-3.5 text-xs font-extrabold text-amber-200 hover:bg-amber-900/75 disabled:opacity-50 transition-colors"
                  >
                    <RotateCcw className="h-4 w-4" />
                    <span>Reset All Students</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleExportCsv}
                    className="flex h-10 items-center gap-1.5 rounded-xl border border-cyan-400/45 bg-cyan-950/65 px-3.5 text-xs font-extrabold text-cyan-200 hover:bg-cyan-900/75 transition-colors"
                  >
                    <Download className="h-4 w-4" />
                    <span>Export CSV</span>
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <h3 className="font-display text-lg font-extrabold text-white">
                  Student Players ({filteredStudents.length})
                </h3>
                <span className="text-xs text-slate-400">
                  Students sign in with 1 click (no username or password)
                </span>
              </div>

              {filteredStudents.length === 0 ? (
                <div className="rounded-2xl border border-white/10 bg-[#101A34] p-8 text-center text-sm text-slate-400">
                  No students match your filter.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  {filteredStudents.map((st) => (
                    <div
                      key={st.id}
                      className="rounded-2xl border border-white/12 bg-gradient-to-r from-[#131E3A] to-[#0F1830] p-4 shadow-md flex flex-col justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl font-display text-sm font-extrabold text-[#0B1120]"
                          style={{ backgroundColor: st.avatarColor }}
                        >
                          {st.displayName.slice(0, 2).toUpperCase()}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-display text-base font-extrabold text-white truncate">
                              {st.displayName}
                            </span>
                            <span className="text-xs font-mono-num font-bold text-emerald-300 shrink-0">
                              ${st.totalScore.toLocaleString()}
                            </span>
                          </div>
                          <div className="text-xs text-slate-300 mt-0.5">
                            {st.grade} · Unlocked{' '}
                            <strong className="text-amber-300">
                              {st.highestUnlocked}/{LEVELS.length}
                            </strong>{' '}
                            · Cleared {st.completedCount} · {st.totalStars} ★
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-white/10">
                        <button
                          type="button"
                          disabled={busyId === st.id || st.highestUnlocked >= LEVELS.length}
                          onClick={() =>
                            handleUnlockChange(
                              st.id,
                              { unlockUpTo: Math.min(LEVELS.length, st.highestUnlocked + 1) },
                              `Unlocked Mission ${Math.min(LEVELS.length, st.highestUnlocked + 1)} for ${st.displayName}.`
                            )
                          }
                          className="flex h-9 items-center gap-1 rounded-xl border border-cyan-400/40 bg-cyan-950/60 px-3 text-xs font-bold text-cyan-200 hover:bg-cyan-900/70 disabled:opacity-40 transition-colors"
                        >
                          <Unlock className="h-3.5 w-3.5" />
                          <span>+1 Place</span>
                        </button>

                        <button
                          type="button"
                          disabled={busyId === st.id || st.highestUnlocked >= LEVELS.length}
                          onClick={() =>
                            handleUnlockChange(
                              st.id,
                              { unlockUpTo: LEVELS.length },
                              `Unlocked all ${LEVELS.length} places for ${st.displayName}.`
                            )
                          }
                          className="flex h-9 items-center gap-1 rounded-xl border border-emerald-400/40 bg-emerald-950/60 px-3 text-xs font-bold text-emerald-200 hover:bg-emerald-900/70 disabled:opacity-40 transition-colors"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>Unlock All</span>
                        </button>

                        <button
                          type="button"
                          disabled={busyId === st.id}
                          onClick={() =>
                            handleUnlockChange(
                              st.id,
                              { resetProgress: true },
                              `Reset progress for ${st.displayName}.`
                            )
                          }
                          className="flex h-9 items-center gap-1 rounded-xl border border-amber-400/40 bg-amber-950/60 px-3 text-xs font-bold text-amber-200 hover:bg-amber-900/70 disabled:opacity-40 transition-colors"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          <span>Reset</span>
                        </button>

                        <button
                          type="button"
                          disabled={busyId === st.id}
                          onClick={() => handleDeleteStudent(st.id, st.displayName)}
                          className="ml-auto flex h-9 w-9 items-center justify-center rounded-xl border border-rose-500/40 bg-rose-950/60 text-rose-300 hover:bg-rose-900/70 disabled:opacity-40 transition-colors"
                          aria-label={`Remove ${st.displayName}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 3: ALL 18 PLACES PLAYTEST (ADMIN BYPASSES LOCKS) */}
          {activeTab === 'places' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedDistrict('All')}
                    className={`rounded-xl border px-3.5 py-2 text-xs font-bold transition-all ${
                      selectedDistrict === 'All'
                        ? 'border-amber-400 bg-amber-400 text-[#0B1120]'
                        : 'border-white/10 bg-[#121B33] text-slate-300'
                    }`}
                  >
                    All {LEVELS.length} Places
                  </button>
                  {DISTRICTS.map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setSelectedDistrict(d)}
                      className={`rounded-xl border px-3.5 py-2 text-xs font-bold transition-all ${
                        selectedDistrict === d
                          ? 'border-cyan-400 bg-cyan-400 text-[#0B1120]'
                          : 'border-white/10 bg-[#121B33] text-slate-300'
                      }`}
                    >
                      {d}
                    </button>
                  ))}
                </div>
                <span className="text-xs font-semibold text-emerald-300">
                  Admin Playtest: All {LEVELS.length} colorful places unlocked directly
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {visiblePlaces.map((lvl) => (
                  <div
                    key={lvl.id}
                    className="group flex flex-col overflow-hidden rounded-2xl border border-white/15 bg-[#121C36] hover:border-amber-400 transition-all shadow-lg"
                  >
                    <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#090F1E]">
                      <img
                        src={lvl.thumbnail}
                        alt={lvl.name}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#0B1120] via-transparent to-transparent" />
                      <div className="absolute top-2.5 left-3">
                        <span
                          className="rounded-md px-2 py-0.5 text-[11px] font-bold text-[#0B1120]"
                          style={{ backgroundColor: lvl.accentColor }}
                        >
                          {lvl.district}
                        </span>
                      </div>
                      <div className="absolute bottom-2 left-3 right-3 flex items-center justify-between text-xs font-bold">
                        <span className="text-amber-300">{lvl.code}</span>
                        <span className="text-slate-200">{lvl.difficulty}</span>
                      </div>
                    </div>

                    <div className="flex flex-1 flex-col p-4">
                      <h4 className="font-display text-base font-extrabold text-white truncate">
                        {lvl.name}
                      </h4>
                      <div className="mt-1 flex items-center gap-1.5 text-xs text-slate-400">
                        <MapPin className="h-3.5 w-3.5 text-cyan-400 shrink-0" />
                        <span className="truncate">{lvl.location}</span>
                      </div>
                      <p className="mt-2 text-xs text-slate-300 line-clamp-2">
                        Target: <strong className="text-amber-300">{lvl.targetName}</strong> ·{' '}
                        {lvl.guards.length} Police · {lvl.cameras.length} Cameras · {lvl.lasers.length} Lasers
                      </p>

                      <button
                        type="button"
                        onClick={() => onPlaytestLevel(lvl.id)}
                        className="mt-4 flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#F5B82E] to-[#FB923C] font-display text-sm font-extrabold text-[#0B1120] hover:brightness-110 transition-all"
                      >
                        <Play className="h-4 w-4 fill-current" />
                        <span>Playtest in 3D</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 4: LIVE ANNOUNCEMENTS & ADMIN PASSWORD SECURITY */}
          {activeTab === 'broadcast' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <form
                onSubmit={handleSaveBroadcast}
                className="lg:col-span-7 space-y-4 rounded-3xl border border-white/15 bg-[#101A34] p-6 shadow-xl"
              >
                <div className="flex items-center gap-2">
                  <Megaphone className="h-5 w-5 text-emerald-400" />
                  <h3 className="font-display text-lg font-extrabold text-white">
                    Live Student Announcement Banner
                  </h3>
                </div>
                <p className="text-xs text-slate-300">
                  Instantly display an announcement banner across the login portal and Student Dashboard.
                </p>

                <textarea
                  rows={3}
                  maxLength={200}
                  value={announcementDraft}
                  onChange={(e) => setAnnouncementDraft(e.target.value)}
                  placeholder="Write a live notice for all students..."
                  className="w-full rounded-xl border border-white/15 bg-[#0A1122] p-3 text-sm text-white placeholder:text-slate-500 focus:border-emerald-400 focus:outline-none"
                />

                <div>
                  <div className="text-xs font-semibold text-slate-300 mb-2">
                    Quick Notice Templates
                  </div>
                  <div className="space-y-1.5">
                    {QUICK_BROADCASTS.map((tpl) => (
                      <button
                        key={tpl}
                        type="button"
                        onClick={() => setAnnouncementDraft(tpl)}
                        className="w-full rounded-xl border border-white/10 bg-[#0B1226] px-3 py-2 text-left text-xs text-slate-300 hover:border-emerald-400/50 hover:text-white transition-colors"
                      >
                        {tpl}
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={busyId === 'settings'}
                  className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-400 to-cyan-500 font-display text-base font-extrabold text-[#0B1120] hover:brightness-110 transition-all"
                >
                  <Megaphone className="h-4 w-4" />
                  <span>
                    {busyId === 'settings' ? 'Publishing...' : 'Publish Live Announcement'}
                  </span>
                </button>
              </form>

              {/* Change Admin Password (Admin-only password) */}
              <form
                onSubmit={handleChangeAdminPass}
                className="lg:col-span-5 space-y-4 rounded-3xl border border-amber-400/30 bg-[#101A34] p-6 shadow-xl h-fit"
              >
                <div className="flex items-center gap-2">
                  <KeyRound className="h-5 w-5 text-amber-400" />
                  <h3 className="font-display text-lg font-extrabold text-white">
                    Admin Password Security
                  </h3>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Only the Admin Dashboard is password-protected and verified securely on the server. Students sign in directly without a password.
                </p>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    New Admin Password
                  </label>
                  <input
                    type="password"
                    required
                    minLength={4}
                    value={newAdminPassword}
                    onChange={(e) => setNewAdminPassword(e.target.value)}
                    placeholder="Enter new admin passcode (min 4 chars)"
                    className="h-11 w-full rounded-xl border border-white/15 bg-[#0A1122] px-3.5 text-sm text-white focus:border-amber-400 focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={busyId === 'password'}
                  className="flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-amber-400/50 bg-amber-400/20 font-display text-sm font-extrabold text-amber-200 hover:bg-amber-400/30 transition-colors"
                >
                  <span>{busyId === 'password' ? 'Updating...' : 'Update Admin Password'}</span>
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
