import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  CheckCircle2,
  CloudFog,
  Coins,
  Crown,
  EyeOff,
  Flame,
  IndianRupee,
  KeyRound,
  Lock,
  Music,
  Pause,
  PhoneCall,
  Play,
  Radio,
  RotateCcw,
  ShieldAlert,
  ShoppingBag,
  Smartphone,
  Star,
  Trophy,
  Unlock,
  UserCheck,
  Users,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import { soundEngine } from '../game/audio';
import { DISTRICTS, LEVELS } from '../game/levels';
import {
  getHighestUnlockedLevelId,
  getTotalStats,
  isLevelUnlocked,
} from '../game/storage';
import { TOOLS_CATALOG, WIN_REWARD_RUPEES } from '../game/tools';
import {
  DistrictName,
  GameOverInfo,
  HudSnapshot,
  LevelDef,
  LevelProgress,
  MissionResult,
  SaveData,
  ToolId,
} from '../game/types';
import { GameLogo } from './GameLogo';
import { MiniRadar } from './MiniRadar';

function formatTime(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

/* ============================================================================
   1. LOADING SCREEN (ROBERY WINNER)
   ============================================================================ */
export function LoadingScreen({ progress }: { progress: number }) {
  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-gradient-to-br from-[#070C1E] via-[#13193A] to-[#081326] px-6 text-center">
      <motion.div
        initial={{ opacity: 0, scale: 0.94 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.35 }}
        className="w-full max-w-md flex flex-col items-center"
      >
        <GameLogo size="lg" showSubtitle align="center" />

        <div className="mt-10 w-full">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-300 mb-2">
            <span>Loading {LEVELS.length} 3D Heist Places</span>
            <span className="font-mono-num text-[#F5B82E] font-bold">
              {Math.round(progress)}%
            </span>
          </div>
          <div className="h-3.5 w-full overflow-hidden rounded-full bg-[#0C1428] border border-white/15 p-0.5">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#06B6D4] via-[#F5B82E] to-[#EC4899] transition-all duration-150 ease-out"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        <p className="mt-6 text-xs sm:text-sm text-slate-300 max-w-sm leading-relaxed">
          Tip: Hide inside green bushes, crates, or alcoves when police sweep nearby, and hack glowing blue panels to disable security lasers.
        </p>
      </motion.div>
    </div>
  );
}

/* ============================================================================
   2. LEVEL SELECTION SCREEN (ROBERY WINNER — 18 PLACES + DISTRICT FILTERS)
   ============================================================================ */
interface LevelSelectProps {
  save: SaveData;
  rupees: number;
  levelsProgressOverride?: Record<number, LevelProgress>;
  highestUnlockedOverride?: number;
  strictSequentialUnlock?: boolean;
  allUnlockedForAdmin?: boolean;
  backLabel?: string;
  onSelectLevel: (levelId: number) => void;
  onOpenShop: () => void;
  onBack: () => void;
}

function MissionCard({
  level,
  progress,
  unlocked,
  isCurrentFrontier,
  onSelect,
  onLockedClick,
}: {
  level: LevelDef;
  progress?: LevelProgress;
  unlocked: boolean;
  isCurrentFrontier: boolean;
  onSelect: () => void;
  onLockedClick: () => void;
}) {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <motion.button
      type="button"
      whileHover={unlocked ? { y: -3 } : undefined}
      onClick={unlocked ? onSelect : onLockedClick}
      aria-disabled={!unlocked}
      className={`group flex flex-col overflow-hidden rounded-2xl border text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5B82E] ${
        !unlocked
          ? 'border-slate-800 bg-[#0D1426] opacity-75 cursor-not-allowed'
          : isCurrentFrontier
          ? 'border-[#F5B82E] bg-gradient-to-b from-[#172546] to-[#101A32] shadow-[0_12px_30px_rgba(245,184,46,0.2)]'
          : 'border-white/15 bg-gradient-to-b from-[#141F3A] to-[#0E162B] hover:border-cyan-400'
      }`}
    >
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#0A1020]">
        {!imgFailed ? (
          <img
            src={level.thumbnail}
            alt={`${level.name} mission preview`}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className={`h-full w-full object-cover transition-transform duration-300 ${
              unlocked ? 'group-hover:scale-105' : 'grayscale brightness-50'
            }`}
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-slate-800 to-slate-900">
            <Crown className="h-10 w-10 text-[#F5B82E]" />
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[#0B1120] via-transparent to-transparent" />

        {!unlocked && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#080E1E]/60 px-4 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-slate-600 bg-[#0F172A]/95 text-slate-200 shadow-lg">
              <Lock className="h-5 w-5" />
            </div>
            <span className="mt-2 text-xs font-bold text-slate-200">
              Complete Mission {String(level.id - 1).padStart(2, '0')} to Unlock
            </span>
          </div>
        )}

        <div className="absolute top-2.5 left-3 right-3 flex items-center justify-between text-[11px] font-bold">
          <span
            className="rounded-md px-2 py-0.5 text-[#0B1120] shadow"
            style={{
              backgroundColor:
                level.id === 36
                  ? '#FDE047'
                  : unlocked
                  ? level.accentColor
                  : '#64748B',
            }}
          >
            {level.id === 36 ? '★ FINAL ESCAPE' : level.district}
          </span>
          {progress?.completed && (
            <span className="flex items-center gap-1 rounded-md bg-emerald-950/90 border border-emerald-400/50 px-2 py-0.5 text-emerald-300">
              <CheckCircle2 className="h-3 w-3" />
              Cleared
            </span>
          )}
        </div>

        <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between">
          <span
            className={`text-xs font-extrabold tracking-wider ${
              unlocked ? 'text-[#F5B82E]' : 'text-slate-400'
            }`}
          >
            {level.code}
          </span>
          {unlocked ? (
            <div className="flex items-center gap-0.5" aria-label={`${progress?.stars ?? 0} of 3 stars`}>
              {[1, 2, 3].map((s) => (
                <Star
                  key={s}
                  className={`h-4 w-4 ${
                    (progress?.stars ?? 0) >= s
                      ? 'fill-[#F5B82E] text-[#F5B82E]'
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
        <div className="flex items-center justify-between gap-2">
          <h3
            className={`font-display text-lg font-extrabold transition-colors truncate ${
              unlocked ? 'text-white group-hover:text-[#F5B82E]' : 'text-slate-400'
            }`}
          >
            {level.name}
          </h3>
        </div>
        <div className="mt-1 flex items-center gap-2 text-xs text-slate-400">
          <span className="truncate">{level.location}</span>
          <span aria-hidden="true">·</span>
          <span>{level.difficulty}</span>
          <span aria-hidden="true">·</span>
          <span>Par {formatTime(level.parTimeSec)}</span>
        </div>
        <p className="mt-2 text-xs text-slate-300 line-clamp-2 leading-relaxed">
          {level.subtitle}
        </p>

        <div className="mt-auto pt-3.5 flex items-center justify-between border-t border-white/10 text-xs">
          {!unlocked ? (
            <span className="text-slate-500 font-medium">
              Locked · Finish Mission {String(level.id - 1).padStart(2, '0')}
            </span>
          ) : (
            <>
              <span className="text-slate-300 font-mono-num truncate mr-2">
                {progress?.completed
                  ? `Best $${progress.bestScore.toLocaleString()}`
                  : `Target: ${level.targetName}`}
              </span>
              <span className="font-bold text-[#F5B82E] whitespace-nowrap shrink-0 group-hover:translate-x-0.5 transition-transform">
                {isCurrentFrontier ? 'Play Next →' : 'Play →'}
              </span>
            </>
          )}
        </div>
      </div>
    </motion.button>
  );
}

export function LevelSelectScreen({
  save,
  rupees,
  levelsProgressOverride,
  highestUnlockedOverride,
  strictSequentialUnlock = true,
  allUnlockedForAdmin = false,
  backLabel = 'Back',
  onSelectLevel,
  onOpenShop,
  onBack,
}: LevelSelectProps) {
  const progressMap = levelsProgressOverride ?? save.levels;
  const effectiveSave: SaveData = useMemo(
    () => ({ ...save, levels: progressMap }),
    [save, progressMap]
  );
  const stats = getTotalStats(effectiveSave);
  const highestUnlocked =
    allUnlockedForAdmin
      ? LEVELS.length
      : highestUnlockedOverride ?? getHighestUnlockedLevelId(effectiveSave, LEVELS.length);

  const [selectedDistrict, setSelectedDistrict] = useState<'All' | DistrictName>('All');
  const [lockedNotice, setLockedNotice] = useState<string | null>(null);

  const visibleLevels = useMemo(() => {
    if (selectedDistrict === 'All') return LEVELS;
    return LEVELS.filter((l) => l.district === selectedDistrict);
  }, [selectedDistrict]);

  const handleLockedAttempt = (level: LevelDef) => {
    soundEngine.unlock();
    soundEngine.playLocked();
    const prevLevel = LEVELS.find((l) => l.id === level.id - 1);
    setLockedNotice(
      `Locked! You must complete ${prevLevel ? `${prevLevel.code} (${prevLevel.name})` : `Mission ${level.id - 1}`} to unlock ${level.code}.`
    );
  };

  return (
    <div className="fixed inset-0 z-30 flex flex-col bg-[#080E1E]/96">
      <div className="h-1.5 w-full bg-gradient-to-r from-[#06B6D4] via-[#F5B82E] via-[#EC4899] to-[#10B981]" />

      {/* Header */}
      <header className="flex items-center justify-between gap-4 border-b border-white/10 bg-[#0C1429] px-4 py-3.5 sm:px-8">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="flex h-10 items-center gap-2 rounded-xl border border-white/15 bg-[#14203E] px-3.5 text-sm font-semibold text-slate-200 hover:border-amber-400 hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>{backLabel}</span>
          </button>
          <div className="hidden sm:block">
            <GameLogo size="sm" showSubtitle={false} align="left" />
          </div>
        </div>

        <div className="text-center">
          <h2 className="font-display text-lg sm:text-2xl font-extrabold text-white">
            Select Heist Place
          </h2>
          <p className="text-xs text-slate-300">
            ROBERY WINNER · {strictSequentialUnlock ? highestUnlocked : LEVELS.length}/{LEVELS.length} Unlocked · {stats.totalStars}/{LEVELS.length * 3} Stars
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenShop}
          className="flex h-10 items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#F5B82E] to-[#FB923C] px-3 text-xs sm:text-sm font-display font-extrabold text-[#0B1120] shadow-md hover:brightness-110 transition-all shrink-0"
        >
          <ShoppingBag className="h-4 w-4" />
          <span className="hidden sm:inline">Tool Shop</span>
          <span className="rounded-md bg-[#0B1120]/20 px-1.5 py-0.5 font-mono-num text-[11px]">
            ₹{rupees.toLocaleString()}
          </span>
        </button>
      </header>

      {/* District Filter Strip & Sequential Rule */}
      <div className="border-b border-white/10 bg-[#0F1830] px-4 py-3 sm:px-8">
        <div className="mx-auto max-w-6xl space-y-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedDistrict('All')}
              className={`rounded-xl border px-3 py-1.5 text-xs font-bold transition-all ${
                selectedDistrict === 'All'
                  ? 'border-amber-400 bg-amber-400 text-[#0B1120]'
                  : 'border-white/10 bg-[#152140] text-slate-300 hover:border-white/30'
              }`}
            >
              All {LEVELS.length} Places
            </button>
            {DISTRICTS.map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setSelectedDistrict(d)}
                className={`rounded-xl border px-3 py-1.5 text-xs font-bold transition-all ${
                  selectedDistrict === d
                    ? 'border-cyan-400 bg-cyan-400 text-[#0B1120]'
                    : 'border-white/10 bg-[#152140] text-slate-300 hover:border-white/30'
                }`}
              >
                {d}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className={lockedNotice ? 'font-semibold text-amber-300' : 'text-slate-300'}>
              {lockedNotice ??
                (allUnlockedForAdmin
                  ? 'Admin Playtest Mode: Every heist place is open.'
                  : strictSequentialUnlock
                  ? 'Campaign Rule: You must complete one level to unlock the next level.'
                  : `Free Explore Mode: All ${LEVELS.length} heist places are open.`)}
            </span>
            <span className="font-mono-num text-cyan-300 font-semibold">
              Completed {stats.completedCount} / {LEVELS.length}
            </span>
          </div>
        </div>
      </div>

      {/* Scrollable Mission Grid */}
      <div className="safe-scroll flex-1 overflow-y-auto px-4 py-6 sm:px-8">
        <div className="mx-auto grid max-w-6xl grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {visibleLevels.map((lvl) => {
            const unlocked =
              allUnlockedForAdmin ||
              !strictSequentialUnlock ||
              (highestUnlockedOverride !== undefined
                ? lvl.id <= highestUnlockedOverride
                : isLevelUnlocked(effectiveSave, lvl.id));
            const isCurrentFrontier =
              unlocked && !progressMap[lvl.id]?.completed && lvl.id === highestUnlocked;
            return (
              <MissionCard
                key={lvl.id}
                level={lvl}
                progress={progressMap[lvl.id]}
                unlocked={unlocked}
                isCurrentFrontier={isCurrentFrontier}
                onSelect={() => onSelectLevel(lvl.id)}
                onLockedClick={() => handleLockedAttempt(lvl)}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
   3. IN-GAME HUD (ZERO VIEWPORT OCCLUSION, NO BACKDROP-BLUR OVER WEBGL)
   ============================================================================ */
interface GameHudProps {
  hud: HudSnapshot;
  level: LevelDef;
  soundEnabled: boolean;
  musicEnabled: boolean;
  touchEnabled: boolean;
  onPause: () => void;
  onToggleSound: () => void;
  onToggleMusic: () => void;
  onToggleTouch: () => void;
  onUseTool: (toolId: ToolId) => void;
  onCoinToss: () => void;
  onBribeInsider: () => void;
}

export function GameHud({
  hud,
  level,
  soundEnabled,
  musicEnabled,
  touchEnabled,
  onPause,
  onToggleSound,
  onToggleMusic,
  onToggleTouch,
  onUseTool,
  onCoinToss,
  onBribeInsider,
}: GameHudProps) {
  const alertColor =
    hud.alertPhase === 'alert'
      ? 'border-rose-500 bg-rose-950/92 text-rose-100'
      : hud.alertPhase === 'suspicious'
      ? 'border-amber-400 bg-amber-950/92 text-amber-100'
      : 'border-white/15 bg-[#0B1120]/92 text-slate-200';

  const activeTask = hud.tasks[Math.min(hud.activeTaskIndex, hud.tasks.length - 1)];

  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between p-3 sm:p-4">
      {/* Police Alert Vignette Border when Chased */}
      {hud.alertPhase === 'alert' && (
        <div className="animate-siren pointer-events-none fixed inset-0 border-4 border-rose-500/85" />
      )}

      {/* TOP ROW */}
      <div className="flex items-start justify-between gap-2">
        {/* Top-Left: Brand + Wallet + Current Room + Sequential 3-Room Task Tracker */}
        <div className="pointer-events-auto flex flex-col gap-1.5 max-w-[270px] sm:max-w-[365px]">
          <div className="flex items-center justify-between gap-2 rounded-xl border border-cyan-400/35 bg-[#0B1328]/92 px-3 py-1.5 shadow-lg">
            <div className="flex flex-col min-w-0">
              <div className="flex items-center gap-1.5 text-xs">
                <span className="font-display font-extrabold text-[#F5B82E] tracking-tight shrink-0">
                  {hud.isFinalMission ? '★ FINAL ESCAPE' : 'ROBERY WINNER'}
                </span>
                <span className="text-slate-600" aria-hidden="true">·</span>
                <span className="font-semibold text-white truncate">
                  {level.name}
                </span>
              </div>
              <div className="mt-0.5 flex items-center gap-2 text-[11px] sm:text-xs text-slate-300 font-mono-num">
                <span className="text-emerald-300 font-bold">
                  ${hud.lootValue.toLocaleString()}
                </span>
                <span className="text-slate-600" aria-hidden="true">·</span>
                <span className="text-cyan-300 font-bold">Room {hud.currentRoomId}/3</span>
                <span className="text-slate-600" aria-hidden="true">·</span>
                <span>{formatTime(hud.elapsedSec)}</span>
              </div>
            </div>

            {/* Live Rupee Wallet Badge */}
            <div className="flex items-center gap-0.5 rounded-lg border border-amber-400/60 bg-amber-950/75 px-2 py-1 font-mono-num text-xs font-extrabold text-amber-300 shrink-0">
              <IndianRupee className="h-3.5 w-3.5" />
              <span>{hud.walletRupees.toLocaleString()}</span>
            </div>
          </div>

          {/* Sequential 3-Room Task Progression Panel */}
          <div className="rounded-xl border border-white/15 bg-[#0B1328]/92 px-2.5 py-2 shadow-lg space-y-1">
            <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider">
              <span className="text-cyan-300">{hud.currentRoomName}</span>
              <span className={hud.doorOpen ? 'text-emerald-300' : 'text-amber-300'}>
                {hud.doorOpen ? `EXIT OPEN · ${hud.escapeDistance}m` : `Task ${Math.min(3, hud.activeTaskIndex + 1)}/3`}
              </span>
            </div>

            <div className="space-y-1">
              {hud.tasks.map((task) => (
                <div
                  key={task.id}
                  className={`flex items-center justify-between gap-2 rounded-lg border px-2 py-1 text-[10px] sm:text-[11px] ${
                    task.status === 'done'
                      ? 'border-emerald-400/50 bg-emerald-950/60 text-emerald-200'
                      : task.status === 'active'
                      ? 'border-amber-400/70 bg-amber-950/50 text-white'
                      : 'border-white/10 bg-[#080F20]/80 text-slate-500'
                  }`}
                >
                  <span className="font-bold truncate">
                    {task.status === 'done' ? '✓' : task.status === 'active' ? '▶' : '🔒'} R{task.id}: {task.detail}
                  </span>
                </div>
              ))}
            </div>

            {(hud.isDisguised || hud.isHidden) && (
              <div className="flex items-center gap-1.5 pt-0.5">
                {hud.isDisguised && (
                  <div className="flex items-center gap-1 rounded-md border border-amber-300 bg-amber-950/95 px-2 py-0.5 text-[10px] font-extrabold text-amber-200 font-mono-num">
                    <UserCheck className="h-3 w-3 text-amber-300" />
                    <span>DISGUISED {hud.activeEffects.disguiseSec}s</span>
                  </div>
                )}
                {hud.isHidden && (
                  <div className="flex items-center gap-1 rounded-md border border-emerald-400 bg-emerald-950/95 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                    <EyeOff className="h-3 w-3" />
                    <span>HIDDEN</span>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Top-Center: Room Transition Banner, Alert, Insider Pay Prompt & Station Progress */}
        <div className="hidden md:flex flex-col items-center gap-2 max-w-sm">
          {hud.roomTransitionBanner && (
            <motion.div
              key={hud.roomTransitionBanner}
              initial={{ opacity: 0, y: -10, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              className="rounded-xl border-2 border-cyan-400 bg-[#081530]/96 px-4 py-2 text-center font-display text-xs sm:text-sm font-extrabold tracking-wide text-cyan-200 shadow-[0_10px_28px_rgba(34,211,238,0.3)]"
            >
              {hud.roomTransitionBanner}
            </motion.div>
          )}

          {(hud.suspicion > 5 || hud.alertPhase !== 'clear') && (
            <div className={`w-64 rounded-xl border px-3 py-2 shadow-lg ${alertColor}`}>
              <div className="flex items-center justify-between text-xs font-bold mb-1">
                <span>
                  {hud.alertPhase === 'alert'
                    ? 'POLICE ALERT!'
                    : 'GUARD SUSPICIOUS'}
                </span>
                <span className="font-mono-num">
                  {hud.alertPhase === 'alert'
                    ? `${hud.alertCooldown}s`
                    : `${hud.suspicion}%`}
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-black/40">
                <div
                  className={`h-full transition-all duration-75 ${
                    hud.alertPhase === 'alert' ? 'bg-rose-500' : 'bg-amber-400'
                  }`}
                  style={{
                    width: `${
                      hud.alertPhase === 'alert'
                        ? (hud.alertCooldown / 6.5) * 100
                        : hud.suspicion
                    }%`,
                  }}
                />
              </div>
            </div>
          )}

          {hud.nearInsider && !hud.nearInsider.paid && (
            <button
              type="button"
              onClick={onBribeInsider}
              className="pointer-events-auto flex items-center gap-2.5 rounded-xl border-2 border-amber-300 bg-[#14203B]/96 px-3.5 py-2 text-left shadow-xl hover:brightness-110 active:scale-[0.98] transition-all"
            >
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#F5B82E] text-[#0B1120] shrink-0">
                <IndianRupee className="h-4 w-4" />
              </div>
              <div className="text-xs">
                <div className="font-display font-extrabold text-amber-300">
                  Pay {hud.nearInsider.name} · ₹{hud.nearInsider.cost} [B]
                </div>
                <div className="text-[11px] text-slate-200">{hud.nearInsider.role}</div>
              </div>
            </button>
          )}

          {hud.nearTerminal && (
            <div className="w-64 rounded-xl border border-cyan-400 bg-[#0B1328]/95 px-3 py-2 text-xs text-cyan-200 shadow-lg">
              <div className="flex items-center justify-between font-semibold mb-1">
                <span className="flex items-center gap-1.5">
                  <KeyRound className="h-3.5 w-3.5 text-cyan-400" />
                  Hacking {hud.nearTerminal}
                </span>
                <span className="font-mono-num">{Math.round(hud.hackProgress * 100)}%</span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full bg-cyan-400"
                  style={{ width: `${hud.hackProgress * 100}%` }}
                />
              </div>
            </div>
          )}

          {hud.nearTrickStation && (
            <div className="w-64 rounded-xl border border-amber-400 bg-[#0B1328]/95 px-3 py-2 text-xs text-amber-200 shadow-lg">
              {hud.nearTrickStation.ready ? (
                <>
                  <div className="flex items-center justify-between font-semibold mb-1">
                    <span className="flex items-center gap-1.5">
                      {hud.nearTrickStation.kind === 'fake_call' ? (
                        <PhoneCall className="h-3.5 w-3.5 text-rose-400" />
                      ) : (
                        <UserCheck className="h-3.5 w-3.5 text-amber-300" />
                      )}
                      {hud.nearTrickStation.label}
                    </span>
                    <span className="font-mono-num">
                      {Math.round(hud.nearTrickStation.progress * 100)}%
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                    <div
                      className={`h-full ${
                        hud.nearTrickStation.kind === 'fake_call' ? 'bg-rose-400' : 'bg-amber-400'
                      }`}
                      style={{ width: `${hud.nearTrickStation.progress * 100}%` }}
                    />
                  </div>
                </>
              ) : (
                <div className="flex items-center justify-between font-semibold text-slate-300">
                  <span>{hud.nearTrickStation.label}</span>
                  <span className="font-mono-num text-amber-300">
                    Ready again in {hud.nearTrickStation.cooldownSec}s
                  </span>
                </div>
              )}
            </div>
          )}

          {hud.statusBanner ? (
            <div className="rounded-xl border border-[#F5B82E]/80 bg-[#0B1328]/95 px-4 py-2 text-center text-xs sm:text-sm font-semibold text-white shadow-lg">
              {hud.statusBanner}
            </div>
          ) : activeTask && !hud.doorOpen ? (
            <div className="rounded-xl border border-white/15 bg-[#0B1328]/88 px-3.5 py-1.5 text-center text-[11px] font-semibold text-slate-200">
              {activeTask.title}
            </div>
          ) : null}
        </div>

        {/* Top-Right: Controls + Mini-Radar */}
        <div className="pointer-events-auto flex flex-col items-end gap-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onToggleTouch}
              title="Toggle on-screen touch controls"
              className={`flex h-10 w-10 items-center justify-center rounded-xl border transition-colors ${
                touchEnabled
                  ? 'border-[#F5B82E] bg-[#F5B82E]/25 text-[#F5B82E]'
                  : 'border-white/15 bg-[#0B1328]/92 text-slate-300 hover:text-white'
              }`}
              aria-label="Toggle touch controls"
            >
              <Smartphone className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onToggleMusic}
              title={musicEnabled ? 'Mute robbery music' : 'Play robbery music'}
              className={`flex h-10 w-10 items-center justify-center rounded-xl border transition-colors ${
                musicEnabled && soundEnabled
                  ? 'border-fuchsia-400/60 bg-fuchsia-950/65 text-fuchsia-300'
                  : 'border-white/15 bg-[#0B1328]/92 text-slate-500 hover:text-white'
              }`}
              aria-label={musicEnabled ? 'Mute robbery music' : 'Enable robbery music'}
            >
              <Music className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onToggleSound}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-[#0B1328]/92 text-slate-300 hover:text-white transition-colors"
              aria-label={soundEnabled ? 'Mute sound' : 'Unmute sound'}
            >
              {soundEnabled ? <Volume2 className="h-4 w-4 text-amber-300" /> : <VolumeX className="h-4 w-4 text-slate-500" />}
            </button>
            <button
              type="button"
              onClick={onPause}
              className="flex h-10 items-center gap-1.5 rounded-xl border border-white/15 bg-[#0B1328]/92 px-3 text-xs font-semibold text-white hover:border-[#F5B82E] transition-colors whitespace-nowrap"
              aria-label="Pause game"
            >
              <Pause className="h-4 w-4 text-[#F5B82E]" />
              <span className="hidden sm:inline">Pause</span>
            </button>
          </div>

          <div className="hidden sm:block">
            <MiniRadar hud={hud} />
          </div>
        </div>
      </div>

      {/* Mobile Center Alert / Room Transition / Insider Prompt */}
      <div className="md:hidden flex flex-col items-center gap-1.5 px-2 mt-2 mb-auto">
        {hud.roomTransitionBanner && (
          <div className="w-full max-w-xs rounded-xl border border-cyan-400 bg-[#081530]/95 px-3 py-1.5 text-center font-display text-xs font-extrabold text-cyan-200">
            {hud.roomTransitionBanner}
          </div>
        )}
        {(hud.suspicion > 5 || hud.alertPhase !== 'clear') && (
          <div className={`w-full max-w-xs rounded-xl border px-3 py-1.5 ${alertColor}`}>
            <div className="flex items-center justify-between text-xs font-bold">
              <span>{hud.alertPhase === 'alert' ? 'POLICE ALERT!' : 'SUSPICIOUS'}</span>
              <span className="font-mono-num">
                {hud.alertPhase === 'alert' ? `${hud.alertCooldown}s` : `${hud.suspicion}%`}
              </span>
            </div>
          </div>
        )}
        {hud.nearInsider && !hud.nearInsider.paid && (
          <button
            type="button"
            onClick={onBribeInsider}
            className="pointer-events-auto w-full max-w-xs rounded-xl border-2 border-amber-300 bg-amber-500 px-3 py-2 text-center font-display text-xs font-extrabold text-[#0B1120] shadow-lg"
          >
            Tap to Pay {hud.nearInsider.name} ₹{hud.nearInsider.cost} ({hud.nearInsider.role})
          </button>
        )}
        {hud.nearTerminal && (
          <div className="w-full max-w-xs rounded-xl border border-cyan-400 bg-[#0B1328]/95 px-3 py-1.5 text-xs text-cyan-200">
            Hacking {hud.nearTerminal} · {Math.round(hud.hackProgress * 100)}%
          </div>
        )}
        {hud.nearTrickStation && (
          <div className="w-full max-w-xs rounded-xl border border-amber-400 bg-[#0B1328]/95 px-3 py-1.5 text-xs text-amber-200">
            {hud.nearTrickStation.ready
              ? `${hud.nearTrickStation.label} · ${Math.round(hud.nearTrickStation.progress * 100)}%`
              : `${hud.nearTrickStation.label} · Ready again in ${hud.nearTrickStation.cooldownSec}s`}
          </div>
        )}
        {hud.statusBanner && (
          <div className="rounded-xl border border-[#F5B82E]/80 bg-[#0B1328]/95 px-3 py-1.5 text-center text-xs font-semibold text-white">
            {hud.statusBanner}
          </div>
        )}
      </div>

      {/* BOTTOM DOCK: Compact Tactical Tool Belt (Free Coin Toss + 4 Shop Tools) + Desktop Controls */}
      <div
        className={`mx-auto flex flex-col items-center gap-2 ${
          touchEnabled ? 'mb-36 sm:mb-4' : ''
        }`}
      >
        <div className="pointer-events-auto flex items-center gap-1.5 rounded-2xl border border-white/15 bg-[#0B1328]/94 p-1.5 shadow-xl">
          {/* Built-in Free Coin Toss Distraction */}
          <button
            type="button"
            onClick={onCoinToss}
            disabled={hud.activeEffects.coinCooldownSec > 0}
            className={`relative flex h-11 min-w-[62px] flex-col items-center justify-center rounded-xl border px-2 text-[10px] font-bold transition-all ${
              hud.activeEffects.coinCooldownSec > 0
                ? 'border-slate-700 bg-slate-900/90 text-slate-500 cursor-not-allowed'
                : 'border-amber-400/70 bg-amber-950/70 text-amber-200 hover:bg-amber-900/80 active:scale-95'
            }`}
            title="Free Coin Toss Distraction [Q]"
          >
            <span className="absolute top-0.5 left-1 text-[9px] text-amber-300/90 font-mono-num">
              Q
            </span>
            <Coins className="h-3.5 w-3.5 text-amber-300" />
            <span className="leading-none mt-0.5 font-mono-num">
              {hud.activeEffects.coinCooldownSec > 0
                ? `${hud.activeEffects.coinCooldownSec}s`
                : 'Coin'}
            </span>
          </button>

          {/* 5 Purchased Tactical Tools */}
          {TOOLS_CATALOG.map((tool) => {
            const count = hud.tools[tool.id] || 0;
            const activeSec =
              tool.id === 'decoy'
                ? hud.activeEffects.decoySec
                : tool.id === 'smoke'
                ? hud.activeEffects.smokeSec
                : tool.id === 'emp'
                ? hud.activeEffects.empSec
                : tool.id === 'holo'
                ? hud.activeEffects.holoSec
                : hud.activeEffects.turboSec;

            const icon =
              tool.id === 'decoy' ? (
                <Radio className="h-3.5 w-3.5 text-cyan-300" />
              ) : tool.id === 'smoke' ? (
                <CloudFog className="h-3.5 w-3.5 text-fuchsia-300" />
              ) : tool.id === 'emp' ? (
                <Zap className="h-3.5 w-3.5 text-amber-300" />
              ) : tool.id === 'holo' ? (
                <Users className="h-3.5 w-3.5 text-indigo-300" />
              ) : (
                <Flame className="h-3.5 w-3.5 text-emerald-300" />
              );

            return (
              <button
                key={tool.id}
                type="button"
                onClick={() => onUseTool(tool.id)}
                className={`relative flex h-11 min-w-[54px] sm:min-w-[60px] flex-col items-center justify-center rounded-xl border px-1.5 sm:px-2 text-[10px] font-bold transition-all ${
                  activeSec > 0
                    ? 'border-emerald-400 bg-emerald-950/90 text-emerald-200 shadow'
                    : count > 0
                    ? `${tool.badgeClass} hover:brightness-125 active:scale-95`
                    : 'border-white/10 bg-[#0F172A]/85 text-slate-500'
                }`}
                title={`${tool.name} [${tool.hotkey}] — Owned: ${count}`}
              >
                <span className="absolute top-0.5 left-1 text-[9px] opacity-80 font-mono-num">
                  {tool.hotkey}
                </span>
                <span className="absolute top-0.5 right-1 text-[9px] font-mono-num text-white">
                  x{count}
                </span>
                {icon}
                <span className="leading-none mt-0.5 font-mono-num">
                  {activeSec > 0 ? `${activeSec}s` : tool.shortName}
                </span>
              </button>
            );
          })}
        </div>

        {/* Desktop Stamina + Compact Keyboard Hints when Touch Controls Off */}
        {!touchEnabled && (
          <div className="flex items-center gap-3 rounded-xl border border-white/15 bg-[#0B1328]/92 px-3.5 py-1.5 text-[11px] text-slate-300 shadow-lg">
            <div className="flex items-center gap-2">
              <span className="text-cyan-300 font-semibold">Dash</span>
              <div className="h-2 w-16 overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full bg-gradient-to-r from-[#06B6D4] to-[#F5B82E] transition-all duration-75"
                  style={{ width: `${hud.stamina}%` }}
                />
              </div>
            </div>
            <span className="text-slate-600" aria-hidden="true">·</span>
            <span className="whitespace-nowrap">
              <strong className="text-white">WASD</strong> Move
            </span>
            <span className="hidden sm:inline text-slate-600" aria-hidden="true">·</span>
            <span className="hidden sm:inline whitespace-nowrap">
              <strong className="text-white">Shift</strong> Sneak
            </span>
            <span className="hidden sm:inline text-slate-600" aria-hidden="true">·</span>
            <span className="hidden sm:inline whitespace-nowrap">
              <strong className="text-white">Space</strong> Dash
            </span>
            <span className="hidden md:inline text-slate-600" aria-hidden="true">·</span>
            <span className="hidden md:inline whitespace-nowrap">
              <strong className="text-amber-300">B</strong> Pay ₹50 · <strong className="text-white">Q</strong> Coin · <strong className="text-white">1–5</strong> Tools
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

/* ============================================================================
   4. PAUSE MENU (ROBERY WINNER)
   ============================================================================ */
interface PauseMenuProps {
  level: LevelDef;
  soundEnabled: boolean;
  musicEnabled: boolean;
  touchEnabled: boolean;
  homeLabel?: string;
  onResume: () => void;
  onRestart: () => void;
  onToggleSound: () => void;
  onToggleMusic: () => void;
  onToggleTouch: () => void;
  onLevelSelect: () => void;
  onMainMenu: () => void;
}

export function PauseMenu({
  level,
  soundEnabled,
  musicEnabled,
  touchEnabled,
  homeLabel = 'Dashboard',
  onResume,
  onRestart,
  onToggleSound,
  onToggleMusic,
  onToggleTouch,
  onLevelSelect,
  onMainMenu,
}: PauseMenuProps) {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#070C1D]/86 p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.92 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.22 }}
        className="w-full max-w-md rounded-3xl border border-cyan-400/35 bg-gradient-to-b from-[#131F3D] to-[#0D152B] p-6 sm:p-7 shadow-[0_24px_60px_rgba(0,0,0,0.6)]"
      >
        <GameLogo size="sm" showSubtitle align="center" />

        <div className="mt-5 text-center border-y border-white/10 py-3">
          <h2 className="font-display text-2xl font-extrabold text-white">Game Paused</h2>
          <p className="mt-0.5 text-xs text-cyan-300 font-medium">
            {level.code} · {level.name} ({level.district})
          </p>
        </div>

        <div className="mt-5 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#F5B82E] via-[#FB923C] to-[#F43F5E] font-display text-base font-extrabold text-[#0B1120] hover:brightness-110 transition-all"
          >
            <Play className="h-4 w-4 fill-current" />
            <span>Resume Mission</span>
          </button>

          <button
            type="button"
            onClick={onRestart}
            className="flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-[#182546] text-sm font-semibold text-white hover:border-amber-400 transition-colors"
          >
            <RotateCcw className="h-4 w-4 text-[#F5B82E]" />
            <span>Restart Mission</span>
          </button>

          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={onToggleSound}
              className="flex h-11 items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-[#182546] text-xs font-medium text-slate-200 hover:border-cyan-400 transition-colors"
            >
              {soundEnabled ? <Volume2 className="h-4 w-4 text-emerald-400" /> : <VolumeX className="h-4 w-4 text-slate-500" />}
              <span>SFX: {soundEnabled ? 'On' : 'Off'}</span>
            </button>
            <button
              type="button"
              onClick={onToggleMusic}
              className="flex h-11 items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-[#182546] text-xs font-medium text-slate-200 hover:border-fuchsia-400 transition-colors"
            >
              <Music className={`h-4 w-4 ${musicEnabled ? 'text-fuchsia-400' : 'text-slate-500'}`} />
              <span>Music: {musicEnabled ? 'On' : 'Off'}</span>
            </button>
            <button
              type="button"
              onClick={onToggleTouch}
              className="flex h-11 items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-[#182546] text-xs font-medium text-slate-200 hover:border-cyan-400 transition-colors"
            >
              <Smartphone className="h-4 w-4 text-[#F5B82E]" />
              <span>Touch: {touchEnabled ? 'On' : 'Off'}</span>
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2.5 pt-1">
            <button
              type="button"
              onClick={onLevelSelect}
              className="h-11 rounded-xl border border-white/15 bg-transparent text-sm font-semibold text-slate-200 hover:bg-white/10 hover:text-white transition-colors"
            >
              All {LEVELS.length} Places
            </button>
            <button
              type="button"
              onClick={onMainMenu}
              className="h-11 rounded-xl border border-white/15 bg-transparent text-sm font-semibold text-slate-200 hover:bg-white/10 hover:text-white transition-colors"
            >
              {homeLabel}
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

/* ============================================================================
   5. GAME OVER SCREEN — BUSTED! (ROBERY WINNER)
   ============================================================================ */
interface GameOverScreenProps {
  info: GameOverInfo;
  homeLabel?: string;
  onRetry: () => void;
  onLevelSelect: () => void;
  onMainMenu: () => void;
}

export function GameOverScreen({
  info,
  homeLabel = 'Dashboard',
  onRetry,
  onLevelSelect,
  onMainMenu,
}: GameOverScreenProps) {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#070C1D]/88 p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.25 }}
        className="w-full max-w-md rounded-3xl border-2 border-rose-500/80 bg-gradient-to-b from-[#1D152A] to-[#0F1426] p-6 sm:p-7 text-center shadow-[0_24px_60px_rgba(244,63,94,0.28)]"
      >
        <div className="mb-4">
          <GameLogo size="sm" showSubtitle={false} align="center" />
        </div>

        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-rose-500/20 border border-rose-500/50 text-rose-400">
          <ShieldAlert className="h-9 w-9" />
        </div>

        <h2 className="mt-4 font-display text-3xl sm:text-4xl font-extrabold text-rose-400 tracking-tight">
          BUSTED!
        </h2>
        <p className="mt-1.5 text-sm text-slate-300">{info.reason}</p>

        <div className="mt-5 grid grid-cols-2 gap-3 rounded-2xl bg-[#0B1122] p-4 border border-white/10 text-left">
          <div>
            <div className="text-xs text-slate-400">Mission</div>
            <div className="mt-0.5 text-sm font-bold text-white truncate">{info.levelName}</div>
          </div>
          <div>
            <div className="text-xs text-slate-400">Time Survived</div>
            <div className="mt-0.5 font-mono-num text-sm font-bold text-white">
              {formatTime(info.elapsedSec)}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-400">Loot Dropped</div>
            <div className="mt-0.5 font-mono-num text-sm font-bold text-[#F5B82E]">
              ${info.lootValue.toLocaleString()}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-400">Target Status</div>
            <div className="mt-0.5 text-sm font-bold text-slate-200">
              {info.hasTarget ? 'Confiscated' : 'Unclaimed'}
            </div>
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onRetry}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#F5B82E] via-[#FB923C] to-[#F43F5E] font-display text-base font-extrabold text-[#0B1120] hover:brightness-110 transition-all"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Try Again</span>
          </button>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onLevelSelect}
              className="h-11 rounded-xl border border-white/15 bg-[#192440] text-sm font-semibold text-slate-200 hover:text-white transition-colors"
            >
              All Places
            </button>
            <button
              type="button"
              onClick={onMainMenu}
              className="h-11 rounded-xl border border-white/15 bg-[#192440] text-sm font-semibold text-slate-200 hover:text-white transition-colors"
            >
              {homeLabel}
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

/* ============================================================================
   6. MISSION COMPLETION SCREEN (ROBERY WINNER)
   ============================================================================ */
interface MissionCompleteProps {
  result: MissionResult;
  rupees: number;
  hasNextLevel: boolean;
  homeLabel?: string;
  onNextLevel: () => void;
  onOpenShop: () => void;
  onReplay: () => void;
  onLevelSelect: () => void;
  onBackHome: () => void;
}

export function MissionCompleteScreen({
  result,
  rupees,
  hasNextLevel,
  homeLabel = 'Dashboard',
  onNextLevel,
  onOpenShop,
  onReplay,
  onLevelSelect,
  onBackHome,
}: MissionCompleteProps) {
  const nextLevelDef = hasNextLevel
    ? LEVELS.find((l) => l.id === result.levelId + 1)
    : undefined;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#070C1D]/88 p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.28 }}
        className="w-full max-w-md rounded-3xl border-2 border-[#F5B82E] bg-gradient-to-b from-[#132240] to-[#0D162C] p-5 sm:p-6 text-center shadow-[0_24px_60px_rgba(245,184,46,0.28)]"
      >
        <div className="mb-2.5">
          <GameLogo size="sm" showSubtitle={false} align="center" />
        </div>

        <div className="mt-1 flex items-center justify-center gap-2">
          {[1, 2, 3].map((s) => (
            <motion.div
              key={s}
              initial={{ scale: 0.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.1 * s, type: 'spring', stiffness: 320 }}
            >
              <Star
                className={`h-9 w-9 ${
                  result.stars >= s
                    ? 'fill-[#F5B82E] text-[#F5B82E] drop-shadow-[0_4px_12px_rgba(245,184,46,0.55)]'
                    : 'text-slate-700'
                }`}
              />
            </motion.div>
          ))}
        </div>

        <h2
          className={`mt-2.5 font-display text-2xl sm:text-3xl font-extrabold ${
            result.isFinalMission ? 'text-[#FDE047]' : 'text-emerald-400'
          }`}
        >
          {result.isFinalMission ? 'GRAND FINAL ESCAPE COMPLETE!' : 'ESCAPE SUCCESSFUL!'}
        </h2>
        <p className="mt-1 text-xs sm:text-sm text-slate-200">
          {result.levelName} · Avoided {result.evadesDone}x · Distracted {result.distractionsDone}x
          {result.tricksCompleted > 0 ? ` · Tricks ${result.tricksCompleted}x` : ''}
          {result.insidersPaid > 0 ? ` · Paid ${result.insidersPaid}x` : ''}
        </p>

        {result.isFinalMission && (
          <div className="mt-2.5 rounded-xl border border-amber-300/70 bg-gradient-to-r from-amber-500/25 via-fuchsia-500/20 to-cyan-500/25 px-3 py-2 text-xs font-bold text-amber-100">
            CHAMPION FINALE! You conquered every room, outsmarted every patrol, and escaped from the Ultimate Universe Treasury!
          </div>
        )}

        {/* ₹100 Win Reward Banner */}
        <div className="mt-3 flex items-center justify-between gap-2 rounded-xl border border-amber-400/70 bg-gradient-to-r from-amber-500/25 via-orange-500/20 to-emerald-500/20 px-3.5 py-2.5 text-left shadow">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#F5B82E] text-[#0B1120]">
              <IndianRupee className="h-4 w-4" />
            </div>
            <div>
              <div className="font-display text-sm font-extrabold text-amber-300">
                +₹{result.rupeesEarned || WIN_REWARD_RUPEES} Win Reward!
              </div>
              <div className="text-[11px] text-slate-200">
                Wallet Balance: <strong className="font-mono-num text-white">₹{rupees.toLocaleString()}</strong>
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenShop}
            className="flex h-9 items-center gap-1.5 rounded-lg bg-[#F5B82E] px-3 font-display text-xs font-extrabold text-[#0B1120] hover:brightness-110 transition-all shrink-0"
          >
            <ShoppingBag className="h-3.5 w-3.5" />
            <span>Buy Tools</span>
          </button>
        </div>

        {nextLevelDef && (
          <div className="mt-2.5 flex items-center justify-center gap-2 rounded-xl border border-emerald-400/50 bg-emerald-950/65 px-3 py-1.5 text-xs font-bold text-emerald-300">
            <Unlock className="h-4 w-4 shrink-0" />
            <span>
              Unlocked {nextLevelDef.code}: {nextLevelDef.name}
            </span>
          </div>
        )}

        {/* Breakdown */}
        <div className="mt-3.5 space-y-1.5 rounded-2xl border border-white/10 bg-[#0A1124] p-3.5 text-xs sm:text-sm">
          <div className="flex items-center justify-between text-slate-300">
            <span>
              Loot Collected ({result.lootCollectedCount}/{result.totalLootCount})
            </span>
            <span className="font-mono-num font-bold text-[#F5B82E]">
              ${result.lootValue.toLocaleString()}
            </span>
          </div>
          <div className="flex items-center justify-between text-slate-300">
            <span>Stealth Bonus ({result.timesSpotted === 0 ? 'Undetected' : `${result.timesSpotted} Alerts`})</span>
            <span className="font-mono-num font-bold text-emerald-400">
              +${result.stealthBonus.toLocaleString()}
            </span>
          </div>
          <div className="flex items-center justify-between text-slate-300">
            <span>
              Speed Bonus ({formatTime(result.elapsedSec)} / Par {formatTime(result.parTimeSec)})
            </span>
            <span className="font-mono-num font-bold text-cyan-400">
              +${result.speedBonus.toLocaleString()}
            </span>
          </div>
          <div className="border-t border-white/10 pt-2 flex items-center justify-between text-base font-extrabold text-white">
            <span className="flex items-center gap-1.5">
              <Trophy className="h-4 w-4 text-[#F5B82E]" />
              Total Score
            </span>
            <span className="font-mono-num text-[#F5B82E]">
              ${result.totalScore.toLocaleString()}
            </span>
          </div>
        </div>

        <div className="mt-4 flex flex-col gap-2">
          {nextLevelDef ? (
            <button
              type="button"
              onClick={onNextLevel}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-400 to-cyan-400 font-display text-base font-extrabold text-[#0B1120] hover:brightness-110 transition-all"
            >
              <Play className="h-4 w-4 fill-current" />
              <span>Play {nextLevelDef.code}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onBackHome}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#F5B82E] via-[#FB923C] to-[#F43F5E] font-display text-base font-extrabold text-[#0B1120] hover:brightness-110 transition-all"
            >
              <Trophy className="h-4 w-4" />
              <span>All {LEVELS.length} Places Conquered!</span>
            </button>
          )}

          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={onReplay}
              className="h-10 rounded-xl border border-white/15 bg-[#182546] text-xs sm:text-sm font-semibold text-slate-200 hover:text-white transition-colors"
            >
              Replay
            </button>
            <button
              type="button"
              onClick={onLevelSelect}
              className="h-10 rounded-xl border border-white/15 bg-[#182546] text-xs sm:text-sm font-semibold text-slate-200 hover:text-white transition-colors"
            >
              Places
            </button>
            <button
              type="button"
              onClick={onBackHome}
              className="h-10 rounded-xl border border-white/15 bg-[#182546] text-xs sm:text-sm font-semibold text-slate-200 hover:text-white transition-colors truncate px-1"
            >
              {homeLabel}
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

/* ============================================================================
   7. CONTROLS GUIDE MODAL (PC / LAPTOP / ANDROID MOBILE)
   ============================================================================ */
export function ControlsModal({ onClose }: { onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#070C1D]/90 p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.94 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.2 }}
        className="w-full max-w-lg rounded-3xl border border-cyan-400/35 bg-gradient-to-b from-[#131F3D] to-[#0D152B] p-6 shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-white/10 pb-4">
          <div>
            <h2 className="font-display text-xl font-extrabold text-white">
              How to Play ROBERY WINNER
            </h2>
            <p className="text-xs text-cyan-300">PC, Laptop, Android Mobile &amp; Browsers</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 text-slate-300 hover:text-white"
            aria-label="Close controls guide"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div className="rounded-2xl bg-[#0B1226] border border-amber-400/25 p-4">
            <h3 className="font-display font-bold text-[#F5B82E] mb-2">PC &amp; Laptop</h3>
            <ul className="space-y-1.5 text-xs text-slate-300">
              <li><strong className="text-white">WASD / Arrows</strong> — Move Thief</li>
              <li><strong className="text-cyan-300">Mouse Move / Drag</strong> — Look &amp; Orbit Camera 360°</li>
              <li><strong className="text-cyan-300">Scroll Wheel</strong> — Zoom &amp; Tilt Camera Angle</li>
              <li><strong className="text-white">R / Middle Click</strong> — Reset Camera View</li>
              <li><strong className="text-white">Shift / C</strong> — Quiet Sneak</li>
              <li><strong className="text-white">Space</strong> — Sprint Dash</li>
              <li><strong className="text-white">E</strong> — Hide / Fast Hack / Fast Trick</li>
              <li><strong className="text-amber-300">B</strong> — Pay Insider NPC (₹50)</li>
              <li><strong className="text-white">Q</strong> — Free Coin Toss Distraction</li>
              <li><strong className="text-white">1–5</strong> — Use Shop Tools &amp; Holo Clone</li>
            </ul>
          </div>

          <div className="rounded-2xl bg-[#0B1226] border border-emerald-400/25 p-4">
            <h3 className="font-display font-bold text-emerald-400 mb-2">Android &amp; Mobile</h3>
            <ul className="space-y-1.5 text-xs text-slate-300">
              <li><strong className="text-white">Left Stick</strong> — 360° Smooth Movement</li>
              <li><strong className="text-white">Sneak &amp; Dash</strong> — Evade Pursuing Police</li>
              <li><strong className="text-amber-300">Pay ₹50 / Hide / Trick</strong> — Appears Near Targets</li>
              <li><strong className="text-white">Bottom Tool Belt</strong> — Tap Coin &amp; Shop Tools</li>
              <li><strong className="text-white">Tool Shop</strong> — Spend ₹100 Win Rewards!</li>
            </ul>
          </div>
        </div>

        <div className="mt-4 rounded-2xl bg-[#0B1226] border border-white/10 p-4 text-xs text-slate-300 leading-relaxed">
          <strong className="text-white">3-Room Connected Heist:</strong> Complete <strong className="text-amber-300">Task 1 in Room 1</strong> to open Corridor 1, travel to <strong className="text-cyan-300">Room 2</strong> for the Golden Key &amp; Task 2, then cross Corridor 2 into <strong className="text-emerald-300">Room 3</strong> to steal the Final Target and unlock the <strong className="text-white">Far-End Final Escape Door</strong>! Pay Insider NPCs (₹50) or buy Tools with your <strong className="text-amber-300">₹100</strong> win rewards.
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-5 h-11 w-full rounded-xl bg-gradient-to-r from-[#F5B82E] via-[#FB923C] to-[#F43F5E] font-display text-sm font-extrabold text-[#0B1120] hover:brightness-110 transition-all"
        >
          Got It
        </button>
      </motion.div>
    </div>
  );
}
