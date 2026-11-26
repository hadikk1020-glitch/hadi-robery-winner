import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  Award,
  CheckCircle2,
  Compass,
  Crown,
  Flame,
  HelpCircle,
  IndianRupee,
  Lock,
  LogOut,
  MapPin,
  Megaphone,
  Play,
  ShoppingBag,
  Sparkles,
  Star,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { soundEngine } from '../game/audio';
import { DISTRICTS, LEVELS } from '../game/levels';
import { getTotalToolsOwned } from '../game/tools';
import {
  DistrictName,
  GlobalGameSettings,
  LeaderboardEntry,
  LevelDef,
  StudentProfile,
} from '../game/types';
import { GameLogo } from './GameLogo';

interface StudentDashboardProps {
  student: StudentProfile;
  settings: GlobalGameSettings;
  leaderboard: LeaderboardEntry[];
  soundEnabled: boolean;
  onPlayLevel: (levelId: number) => void;
  onOpenShop: () => void;
  onOpenControls: () => void;
  onToggleSound: () => void;
  onSignOut: () => void;
}

function getThiefRank(completedCount: number): { label: string; color: string } {
  if (completedCount >= LEVELS.length) return { label: 'Grand Universe Legend', color: 'text-amber-300' };
  if (completedCount >= 24) return { label: 'Master Phantom', color: 'text-fuchsia-300' };
  if (completedCount >= 12) return { label: 'Shadow Agent', color: 'text-cyan-300' };
  if (completedCount >= 4) return { label: 'Clever Sneak', color: 'text-emerald-300' };
  return { label: 'Rookie Thief', color: 'text-sky-300' };
}

function formatTime(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export function StudentDashboard({
  student,
  settings,
  leaderboard,
  soundEnabled,
  onPlayLevel,
  onOpenShop,
  onOpenControls,
  onToggleSound,
  onSignOut,
}: StudentDashboardProps) {
  const [activeTab, setActiveTab] = useState<'places' | 'leaderboard' | 'trophies'>('places');
  const [selectedDistrict, setSelectedDistrict] = useState<'All' | DistrictName>('All');
  const [lockedNotice, setLockedNotice] = useState<string | null>(null);
  const ownedToolsCount = getTotalToolsOwned(student.tools);

  const maxStars = LEVELS.length * 3;
  const rank = getThiefRank(student.completedCount);
  const myLeaderboardIndex = leaderboard.findIndex((e) => e.id === student.id);
  const myRankNum = myLeaderboardIndex >= 0 ? myLeaderboardIndex + 1 : leaderboard.length + 1;

  const nextFrontierLevel = useMemo(() => {
    const targetId = Math.min(LEVELS.length, student.highestUnlocked);
    return LEVELS.find((l) => l.id === targetId) ?? LEVELS[0];
  }, [student.highestUnlocked]);

  const visibleLevels = useMemo(() => {
    if (selectedDistrict === 'All') return LEVELS;
    return LEVELS.filter((l) => l.district === selectedDistrict);
  }, [selectedDistrict]);

  const isPlaceUnlocked = (levelId: number) => {
    if (!settings.strictSequentialUnlock) return true;
    return levelId <= student.highestUnlocked;
  };

  const handleLockedClick = (lvl: LevelDef) => {
    soundEngine.unlock();
    soundEngine.playLocked();
    const prev = LEVELS.find((l) => l.id === lvl.id - 1);
    setLockedNotice(
      `Locked! You must complete ${prev ? `${prev.code} (${prev.name})` : `Mission ${lvl.id - 1}`} to unlock ${lvl.code} (${lvl.name}).`
    );
  };

  const trophies = useMemo(
    () => [
      {
        id: 'first-escape',
        title: 'First Clean Getaway',
        desc: 'Complete your very first heist mission.',
        unlocked: student.completedCount >= 1,
        accent: 'from-emerald-500 to-teal-400',
      },
      {
        id: 'ghost-master',
        title: 'Invisible Shadow',
        desc: 'Finish any mission with 0 police alerts (Ghost Heist).',
        unlocked: student.ghostCount >= 1,
        accent: 'from-cyan-500 to-blue-500',
      },
      {
        id: 'world-traveler',
        title: 'District Hopper',
        desc: 'Complete at least 5 different heist places.',
        unlocked: student.completedCount >= 5,
        accent: 'from-violet-500 to-fuchsia-500',
      },
      {
        id: 'vault-breaker',
        title: 'Master Vault Breaker',
        desc: 'Complete 10+ heist places across the globe.',
        unlocked: student.completedCount >= 10,
        accent: 'from-amber-400 to-orange-500',
      },
      {
        id: 'star-hunter',
        title: '25-Star Collector',
        desc: 'Earn at least 25 total stars across missions.',
        unlocked: student.totalStars >= 25,
        accent: 'from-yellow-400 to-amber-500',
      },
      {
        id: 'grand-winner',
        title: 'ROBERY WINNER Legend',
        desc: `Conquer all ${LEVELS.length} iconic heist places.`,
        unlocked: student.completedCount >= LEVELS.length,
        accent: 'from-rose-500 via-amber-400 to-emerald-400',
      },
    ],
    [student.completedCount, student.ghostCount, student.totalStars]
  );

  return (
    <div className="fixed inset-0 z-30 flex flex-col bg-[#080E1E]/95">
      {/* Vibrant top rainbow border */}
      <div className="h-1.5 w-full bg-gradient-to-r from-[#06B6D4] via-[#8B5CF6] via-[#EC4899] to-[#F5B82E]" />

      {/* Header */}
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[#0C1429] px-4 py-3 sm:px-8">
        <div className="flex items-center gap-3">
          <GameLogo size="sm" showSubtitle={false} align="left" />
          <div className="hidden md:flex items-center gap-2 border-l border-white/15 pl-3">
            <div
              className="flex h-9 w-9 items-center justify-center rounded-xl font-display text-sm font-extrabold text-[#0B1120] shadow"
              style={{ backgroundColor: student.avatarColor }}
            >
              {student.displayName.slice(0, 2).toUpperCase()}
            </div>
            <div>
              <div className="text-sm font-bold text-white leading-tight">
                {student.displayName}
              </div>
              <div className="text-[11px] font-semibold">
                <span className={rank.color}>{rank.label}</span>
                <span className="text-slate-500 mx-1.5">·</span>
                <span className="text-slate-400">{student.grade}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenShop}
            className="flex h-10 items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#F5B82E] to-[#FB923C] px-3.5 text-xs sm:text-sm font-display font-extrabold text-[#0B1120] shadow-md hover:brightness-110 transition-all"
          >
            <ShoppingBag className="h-4 w-4" />
            <span>Tool Shop</span>
            <span className="rounded-md bg-[#0B1120]/20 px-1.5 py-0.5 font-mono-num text-[11px]">
              ₹{(student.rupees || 0).toLocaleString()}
            </span>
          </button>
          <button
            type="button"
            onClick={onOpenControls}
            className="flex h-10 items-center gap-1.5 rounded-xl border border-cyan-400/35 bg-[#13203E] px-3 text-xs sm:text-sm font-semibold text-cyan-100 hover:border-cyan-300 transition-colors"
          >
            <HelpCircle className="h-4 w-4 text-cyan-300" />
            <span className="hidden sm:inline">Controls</span>
          </button>
          <button
            type="button"
            onClick={onToggleSound}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-[#13203E] text-slate-200 hover:border-amber-400 transition-colors"
            aria-label={soundEnabled ? 'Mute sound' : 'Unmute sound'}
          >
            {soundEnabled ? (
              <Volume2 className="h-4 w-4 text-amber-300" />
            ) : (
              <VolumeX className="h-4 w-4 text-slate-500" />
            )}
          </button>
          <button
            type="button"
            onClick={onSignOut}
            className="flex h-10 items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-950/50 px-3.5 text-xs sm:text-sm font-semibold text-rose-200 hover:bg-rose-900/60 transition-colors"
          >
            <LogOut className="h-4 w-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </header>

      {/* Main Scrollable Content */}
      <div className="safe-scroll flex-1 overflow-y-auto px-4 py-5 sm:px-8 sm:py-6">
        <div className="mx-auto max-w-6xl space-y-6">
          {/* Admin Broadcast Banner */}
          {settings.announcement && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex items-center gap-3 rounded-2xl border border-amber-400/45 bg-gradient-to-r from-amber-500/20 via-orange-500/15 to-rose-500/15 px-4 py-3 text-xs sm:text-sm text-amber-100 shadow-lg"
            >
              <Megaphone className="h-5 w-5 shrink-0 text-amber-300" />
              <div className="font-medium">
                <span className="font-bold text-amber-300 mr-2">Announcement:</span>
                {settings.announcement}
              </div>
            </motion.div>
          )}

          {/* Colorful Student KPI Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div className="rounded-2xl border border-cyan-400/35 bg-gradient-to-br from-[#102642] to-[#0C1830] p-4 shadow-lg">
              <div className="flex items-center justify-between text-xs font-semibold text-cyan-200">
                <span>Unlocked Places</span>
                <MapPin className="h-4 w-4 text-cyan-400" />
              </div>
              <div className="mt-2 font-display text-2xl sm:text-3xl font-extrabold text-white font-mono-num">
                {settings.strictSequentialUnlock ? student.highestUnlocked : LEVELS.length}
                <span className="text-base text-slate-400 font-normal">/{LEVELS.length}</span>
              </div>
              <div className="mt-1 text-[11px] text-cyan-300/80">
                {student.completedCount} Completed
              </div>
            </div>

            <div className="rounded-2xl border border-amber-400/35 bg-gradient-to-br from-[#2C2014] to-[#171422] p-4 shadow-lg">
              <div className="flex items-center justify-between text-xs font-semibold text-amber-200">
                <span>Stars Earned</span>
                <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
              </div>
              <div className="mt-2 font-display text-2xl sm:text-3xl font-extrabold text-white font-mono-num">
                {student.totalStars}
                <span className="text-base text-slate-400 font-normal">/{maxStars}</span>
              </div>
              <div className="mt-1 text-[11px] text-amber-300/80">
                {student.ghostCount} Ghost Heists
              </div>
            </div>

            <button
              type="button"
              onClick={onOpenShop}
              className="rounded-2xl border border-emerald-400/45 bg-gradient-to-br from-[#0F2A2A] to-[#0D1A26] p-4 text-left shadow-lg hover:border-amber-400 transition-colors"
            >
              <div className="flex items-center justify-between text-xs font-semibold text-emerald-200">
                <span>Rupee Wallet (+₹100/Win)</span>
                <IndianRupee className="h-4 w-4 text-amber-300" />
              </div>
              <div className="mt-2 font-display text-2xl sm:text-3xl font-extrabold text-amber-300 font-mono-num">
                ₹{(student.rupees || 0).toLocaleString()}
              </div>
              <div className="mt-1 flex items-center justify-between text-[11px] text-emerald-200/85">
                <span>{ownedToolsCount} Tools Ready</span>
                <span className="font-bold text-amber-300">Open Shop →</span>
              </div>
            </button>

            <div className="rounded-2xl border border-fuchsia-400/35 bg-gradient-to-br from-[#29153E] to-[#14132C] p-4 shadow-lg">
              <div className="flex items-center justify-between text-xs font-semibold text-fuchsia-200">
                <span>Global Rank · Haul</span>
                <Trophy className="h-4 w-4 text-fuchsia-400" />
              </div>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="font-display text-2xl sm:text-3xl font-extrabold text-white font-mono-num">
                  #{myRankNum}
                </span>
                <span className="font-mono-num text-xs font-bold text-emerald-300">
                  ${student.totalScore.toLocaleString()}
                </span>
              </div>
              <div className="mt-1 flex items-center gap-1 text-[11px] text-fuchsia-300/85 truncate">
                <Flame className="h-3 w-3 text-fuchsia-400 shrink-0" />
                <span>{rank.label}</span>
              </div>
            </div>
          </div>

          {/* Spotlight Next Mission Banner */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="grid grid-cols-1 md:grid-cols-12 overflow-hidden rounded-3xl border border-amber-400/45 bg-gradient-to-r from-[#131F3D] via-[#1C1B44] to-[#11243C] shadow-[0_18px_45px_rgba(0,0,0,0.45)]"
          >
            <div className="md:col-span-5 relative aspect-[16/10] md:aspect-auto min-h-[170px] overflow-hidden bg-[#0A1020]">
              <img
                src={nextFrontierLevel.thumbnail}
                alt={nextFrontierLevel.name}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t md:bg-gradient-to-r from-[#131F3D] via-transparent to-transparent" />
              <div className="absolute top-3 left-3 rounded-lg bg-[#0A1124]/90 border border-amber-400/50 px-2.5 py-1 text-[11px] font-bold text-amber-300">
                NEXT FRONTIER · {nextFrontierLevel.code}
              </div>
            </div>

            <div className="md:col-span-7 flex flex-col justify-center p-5 sm:p-6">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-cyan-300">
                <Sparkles className="h-3.5 w-3.5" />
                <span>{nextFrontierLevel.district}</span>
                <span aria-hidden="true" className="text-slate-500">·</span>
                <span className="text-amber-300">{nextFrontierLevel.difficulty}</span>
              </div>
              <h2 className="mt-1.5 font-display text-2xl sm:text-3xl font-extrabold text-white">
                {nextFrontierLevel.name}
              </h2>
              <p className="mt-1.5 text-sm text-slate-300 leading-relaxed">
                {nextFrontierLevel.subtitle} Target: <strong className="text-amber-300">{nextFrontierLevel.targetName}</strong>.
              </p>

              <div className="mt-4 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => onPlayLevel(nextFrontierLevel.id)}
                  className="flex h-12 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#F5B82E] via-[#FB923C] to-[#F43F5E] px-6 font-display text-base font-extrabold text-[#0B1120] shadow-[0_10px_26px_rgba(245,184,46,0.35)] hover:brightness-110 active:scale-[0.98] transition-all"
                >
                  <Play className="h-5 w-5 fill-current" />
                  <span>Play {nextFrontierLevel.code}</span>
                </button>
                <span className="text-xs text-slate-300 font-medium">
                  Par Time {formatTime(nextFrontierLevel.parTimeSec)} · Complete to unlock next place
                </span>
              </div>
            </div>
          </motion.div>

          {/* Navigation Tabs */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setActiveTab('places')}
                className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-display font-bold transition-all ${
                  activeTab === 'places'
                    ? 'bg-gradient-to-r from-cyan-500 to-blue-600 text-white shadow-md'
                    : 'bg-[#121D38] text-slate-300 hover:text-white'
                }`}
              >
                <Compass className="h-4 w-4" />
                <span>All {LEVELS.length} Places</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('leaderboard')}
                className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-display font-bold transition-all ${
                  activeTab === 'leaderboard'
                    ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-[#0B1120] shadow-md'
                    : 'bg-[#121D38] text-slate-300 hover:text-white'
                }`}
              >
                <Trophy className="h-4 w-4" />
                <span>Leaderboard</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('trophies')}
                className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-display font-bold transition-all ${
                  activeTab === 'trophies'
                    ? 'bg-gradient-to-r from-fuchsia-500 to-violet-600 text-white shadow-md'
                    : 'bg-[#121D38] text-slate-300 hover:text-white'
                }`}
              >
                <Award className="h-4 w-4" />
                <span>Trophy Room</span>
              </button>
            </div>

            {activeTab === 'places' && (
              <span className="text-xs font-semibold text-slate-300">
                {settings.strictSequentialUnlock
                  ? 'Rule: Complete each place to unlock the next.'
                  : 'Admin Free-Explore Mode Active (All Places Open)'}
              </span>
            )}
          </div>

          {/* TAB 1: 18 PLACES EXPLORER */}
          {activeTab === 'places' && (
            <div className="space-y-4">
              {/* District Filter Buttons */}
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedDistrict('All')}
                  className={`rounded-xl border px-3.5 py-2 text-xs font-bold transition-all ${
                    selectedDistrict === 'All'
                      ? 'border-amber-400 bg-amber-400 text-[#0B1120]'
                      : 'border-white/10 bg-[#121B33] text-slate-300 hover:border-white/30'
                  }`}
                >
                  All {LEVELS.length} Places
                </button>
                {DISTRICTS.map((district) => (
                  <button
                    key={district}
                    type="button"
                    onClick={() => setSelectedDistrict(district)}
                    className={`rounded-xl border px-3.5 py-2 text-xs font-bold transition-all ${
                      selectedDistrict === district
                        ? 'border-cyan-400 bg-cyan-400 text-[#0B1120]'
                        : 'border-white/10 bg-[#121B33] text-slate-300 hover:border-white/30'
                    }`}
                  >
                    {district}
                  </button>
                ))}
              </div>

              {lockedNotice && (
                <div className="rounded-xl border border-amber-400/50 bg-amber-950/70 px-4 py-2.5 text-xs sm:text-sm font-semibold text-amber-200">
                  {lockedNotice}
                </div>
              )}

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {visibleLevels.map((lvl) => {
                  const unlocked = isPlaceUnlocked(lvl.id);
                  const prog = student.levels[lvl.id];
                  const isFrontier =
                    unlocked && !prog?.completed && lvl.id === student.highestUnlocked;

                  return (
                    <motion.button
                      key={lvl.id}
                      type="button"
                      whileHover={unlocked ? { y: -3 } : undefined}
                      onClick={() =>
                        unlocked ? onPlayLevel(lvl.id) : handleLockedClick(lvl)
                      }
                      aria-disabled={!unlocked}
                      className={`group flex flex-col overflow-hidden rounded-2xl border text-left transition-all ${
                        !unlocked
                          ? 'border-slate-800 bg-[#0D1426] opacity-75 cursor-not-allowed'
                          : isFrontier
                          ? 'border-amber-400 bg-gradient-to-b from-[#172546] to-[#101A32] shadow-[0_12px_30px_rgba(245,184,46,0.2)]'
                          : 'border-white/15 bg-gradient-to-b from-[#141F3A] to-[#0E162B] hover:border-cyan-400'
                      }`}
                    >
                      <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#090F1E]">
                        <img
                          src={lvl.thumbnail}
                          alt={lvl.name}
                          referrerPolicy="no-referrer"
                          className={`h-full w-full object-cover transition-transform duration-300 ${
                            unlocked ? 'group-hover:scale-105' : 'grayscale brightness-50'
                          }`}
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-[#0A1124] via-transparent to-transparent" />

                        {!unlocked && (
                          <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#080E1E]/60 px-4 text-center">
                            <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-slate-600 bg-[#0D162C] text-slate-200 shadow-lg">
                              <Lock className="h-5 w-5" />
                            </div>
                            <span className="mt-2 text-xs font-bold text-slate-200">
                              Complete Mission {String(lvl.id - 1).padStart(2, '0')} to Unlock
                            </span>
                          </div>
                        )}

                        <div className="absolute top-2.5 left-3 right-3 flex items-center justify-between text-[11px] font-bold">
                          <span
                            className="rounded-md px-2 py-0.5 text-[#0B1120] shadow"
                            style={{ backgroundColor: unlocked ? lvl.accentColor : '#64748B' }}
                          >
                            {lvl.district}
                          </span>
                          {prog?.completed && (
                            <span className="flex items-center gap-1 rounded-md bg-emerald-950/90 border border-emerald-400/50 px-2 py-0.5 text-emerald-300">
                              <CheckCircle2 className="h-3 w-3" />
                              Cleared
                            </span>
                          )}
                        </div>

                        <div className="absolute bottom-2 left-3 right-3 flex items-center justify-between">
                          <span className="text-xs font-extrabold tracking-wider text-amber-300">
                            {lvl.code}
                          </span>
                          {unlocked ? (
                            <div className="flex items-center gap-0.5">
                              {[1, 2, 3].map((s) => (
                                <Star
                                  key={s}
                                  className={`h-4 w-4 ${
                                    (prog?.stars ?? 0) >= s
                                      ? 'fill-amber-400 text-amber-400'
                                      : 'text-slate-600'
                                  }`}
                                />
                              ))}
                            </div>
                          ) : (
                            <span className="flex items-center gap-1 text-[11px] font-semibold text-slate-400">
                              <Lock className="h-3 w-3" />
                              Locked
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-1 flex-col p-4">
                        <h3 className="font-display text-lg font-extrabold text-white group-hover:text-amber-300 transition-colors truncate">
                          {lvl.name}
                        </h3>
                        <div className="mt-1 flex items-center gap-2 text-xs text-slate-400">
                          <span className="truncate">{lvl.location}</span>
                          <span aria-hidden="true">·</span>
                          <span>{lvl.difficulty}</span>
                          <span aria-hidden="true">·</span>
                          <span>Par {formatTime(lvl.parTimeSec)}</span>
                        </div>
                        <p className="mt-2 text-xs text-slate-300 line-clamp-2 leading-relaxed">
                          {lvl.subtitle}
                        </p>

                        <div className="mt-auto pt-3.5 border-t border-white/10 flex items-center justify-between text-xs">
                          {!unlocked ? (
                            <span className="text-slate-500 font-medium">
                              Locked · Beat Mission {String(lvl.id - 1).padStart(2, '0')}
                            </span>
                          ) : (
                            <>
                              <span className="font-mono-num text-slate-300 truncate mr-2">
                                {prog?.completed
                                  ? `Best $${prog.bestScore.toLocaleString()}`
                                  : `Target: ${lvl.targetName}`}
                              </span>
                              <span className="font-bold text-amber-300 shrink-0">
                                {isFrontier ? 'Play Next →' : 'Play →'}
                              </span>
                            </>
                          )}
                        </div>
                      </div>
                    </motion.button>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 2: LEADERBOARD */}
          {activeTab === 'leaderboard' && (
            <div className="rounded-3xl border border-white/15 bg-[#101932] p-5 shadow-xl">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-display text-lg font-extrabold text-white flex items-center gap-2">
                  <Crown className="h-5 w-5 text-amber-400" />
                  ROBERY WINNER Student Standings
                </h3>
                <span className="text-xs text-slate-400">Sorted by Stars &amp; Career Haul</span>
              </div>

              <div className="space-y-2.5">
                {leaderboard.map((entry, idx) => {
                  const isMe = entry.id === student.id;
                  return (
                    <div
                      key={entry.id}
                      className={`flex items-center justify-between gap-4 rounded-2xl border px-4 py-3 ${
                        isMe
                          ? 'border-cyan-400 bg-cyan-950/45'
                          : 'border-white/10 bg-[#152140]'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl font-display text-sm font-extrabold text-[#0B1120]"
                          style={{ backgroundColor: entry.avatarColor }}
                        >
                          #{idx + 1}
                        </div>
                        <div className="min-w-0">
                          <div className="text-sm sm:text-base font-bold text-white truncate">
                            {entry.displayName}{' '}
                            {isMe && <span className="text-xs text-cyan-300">(You)</span>}
                          </div>
                          <div className="text-xs text-slate-300">
                            {entry.grade} · {entry.completedCount}/{LEVELS.length} Places Completed
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-5 shrink-0 font-mono-num">
                        <div className="flex items-center gap-1 text-sm font-bold text-amber-300">
                          <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                          <span>{entry.totalStars}</span>
                        </div>
                        <div className="text-sm sm:text-base font-extrabold text-emerald-300">
                          ${entry.totalScore.toLocaleString()}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 3: TROPHY ROOM */}
          {activeTab === 'trophies' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {trophies.map((t) => (
                <div
                  key={t.id}
                  className={`rounded-2xl border p-5 transition-all ${
                    t.unlocked
                      ? 'border-amber-400/50 bg-gradient-to-br from-[#172344] to-[#111932] shadow-lg'
                      : 'border-white/10 bg-[#0D1426] opacity-65'
                  }`}
                >
                  <div
                    className={`flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br ${
                      t.unlocked ? t.accent : 'from-slate-700 to-slate-800'
                    } text-[#0B1120] shadow`}
                  >
                    {t.unlocked ? (
                      <Trophy className="h-6 w-6" />
                    ) : (
                      <Lock className="h-5 w-5 text-slate-400" />
                    )}
                  </div>
                  <h4 className="mt-3 font-display text-base font-extrabold text-white">
                    {t.title}
                  </h4>
                  <p className="mt-1 text-xs text-slate-300 leading-relaxed">{t.desc}</p>
                  <div className="mt-3 text-xs font-bold">
                    {t.unlocked ? (
                      <span className="text-emerald-400">Unlocked!</span>
                    ) : (
                      <span className="text-slate-500">Locked</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
