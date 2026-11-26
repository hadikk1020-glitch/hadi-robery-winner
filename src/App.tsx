import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AdminDashboard } from './components/AdminDashboard';
import { AuthPortal } from './components/AuthPortal';
import {
  ControlsModal,
  GameHud,
  GameOverScreen,
  LevelSelectScreen,
  LoadingScreen,
  MissionCompleteScreen,
  PauseMenu,
} from './components/Screens';
import { StudentDashboard } from './components/StudentDashboard';
import { ToolShopModal } from './components/ToolShopModal';
import { TouchControls } from './components/TouchControls';
import {
  buyStudentTool,
  consumeStudentTool,
  fetchPublicInfo,
  saveStudentProgress,
  spendStudentRupees,
} from './game/api';
import { soundEngine } from './game/audio';
import { RoberyWinnerEngine } from './game/engine';
import { LEVELS } from './game/levels';
import {
  buyGuestTool,
  consumeGuestTool,
  getHighestUnlockedLevelId,
  isLevelUnlocked,
  loadSaveData,
  persistSaveData,
  recordMissionWin,
  spendGuestRupees,
} from './game/storage';
import { ADMIN_PLAYTEST_TOOLS } from './game/tools';
import {
  AuthSession,
  GameOverInfo,
  GameScreen,
  GlobalGameSettings,
  HudSnapshot,
  LeaderboardEntry,
  MissionResult,
  SaveData,
  StudentProfile,
  ToolId,
  ToolInventory,
} from './game/types';

function detectTouchDevice(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    'ontouchstart' in window ||
    navigator.maxTouchPoints > 0 ||
    window.matchMedia('(pointer: coarse)').matches
  );
}

const DEFAULT_SETTINGS: GlobalGameSettings = {
  strictSequentialUnlock: true,
  guardSpeedMultiplier: 1.0,
  playerSpeedMultiplier: 1.0,
  guardVisionMultiplier: 1.0,
  lootMultiplier: 1,
  securitySystemsEnabled: true,
  lightingMode: 'vibrant',
  announcement: 'Welcome to ROBERY WINNER! Complete each heist place to unlock the next.',
};

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<RoberyWinnerEngine | null>(null);

  const [save, setSave] = useState<SaveData>(() => {
    const loaded = loadSaveData();
    soundEngine.setEnabled(loaded.soundEnabled);
    soundEngine.setMusicEnabled(loaded.musicEnabled);
    return loaded;
  });

  // Auth session kept strictly in memory (never written to localStorage/sessionStorage)
  const [session, setSession] = useState<AuthSession>({ role: 'guest' });
  const [settings, setSettings] = useState<GlobalGameSettings>(DEFAULT_SETTINGS);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);

  const [screen, setScreen] = useState<GameScreen>('loading');
  const [loadProgress, setLoadProgress] = useState(0);
  const [activeLevelId, setActiveLevelId] = useState<number>(1);
  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const [missionResult, setMissionResult] = useState<MissionResult | null>(null);
  const [gameOverInfo, setGameOverInfo] = useState<GameOverInfo | null>(null);
  const [showControlsModal, setShowControlsModal] = useState(false);
  const [showShopModal, setShowShopModal] = useState(false);
  const [travelOverlay, setTravelOverlay] = useState<{ code: string; name: string; location: string } | null>(null);
  const [webglError, setWebglError] = useState(false);
  const [isTouchDevice, setIsTouchDevice] = useState<boolean>(() => detectTouchDevice());

  const saveRef = useRef(save);
  saveRef.current = save;

  const sessionRef = useRef(session);
  sessionRef.current = session;

  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  const screenRef = useRef(screen);
  screenRef.current = screen;

  const activeLevel = useMemo(
    () => LEVELS.find((l) => l.id === activeLevelId) || LEVELS[0],
    [activeLevelId]
  );

  const walletRupees = useMemo(() => {
    if (session.role === 'student') return session.student.rupees || 0;
    if (session.role === 'admin') return 9999;
    return save.rupees || 0;
  }, [session, save.rupees]);

  const walletRupeesRef = useRef(walletRupees);
  walletRupeesRef.current = walletRupees;

  const activeTools: ToolInventory = useMemo(() => {
    if (session.role === 'student') return session.student.tools;
    if (session.role === 'admin') return ADMIN_PLAYTEST_TOOLS;
    return save.tools;
  }, [session, save.tools]);

  const activeToolsRef = useRef(activeTools);
  activeToolsRef.current = activeTools;

  const touchControlsActive = useMemo(() => {
    if (save.touchControlsMode === 'on') return true;
    if (save.touchControlsMode === 'off') return false;
    return isTouchDevice;
  }, [save.touchControlsMode, isTouchDevice]);

  // Fetch public server settings & live leaderboard on initial load
  useEffect(() => {
    fetchPublicInfo()
      .then((info) => {
        setSettings(info.settings);
        setLeaderboard(info.leaderboard);
        engineRef.current?.applyAdminSettings(info.settings);
      })
      .catch(() => {
        // Keep safe defaults if server is temporarily unreachable
      });
  }, []);

  // Sync all Admin game settings & tool inventory with 3D engine whenever updated
  useEffect(() => {
    engineRef.current?.applyAdminSettings(settings);
  }, [settings]);

  useEffect(() => {
    engineRef.current?.setToolInventory(activeTools);
  }, [activeTools]);

  useEffect(() => {
    engineRef.current?.setWalletRupees(walletRupees);
  }, [walletRupees]);

  // Keep touch detection accurate on viewport resize / hybrid laptops
  useEffect(() => {
    const onResize = () => setIsTouchDevice(detectTouchDevice());
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Unlock Web Audio and start robbery-themed background groove on first user gesture
  useEffect(() => {
    const unlockOnce = () => {
      soundEngine.unlock();
      if (screenRef.current !== 'playing') {
        soundEngine.setMusicMode('menu');
      }
    };
    window.addEventListener('pointerdown', unlockOnce, { once: true });
    window.addEventListener('keydown', unlockOnce, { once: true });
    return () => {
      window.removeEventListener('pointerdown', unlockOnce);
      window.removeEventListener('keydown', unlockOnce);
    };
  }, []);

  // Mount Three.js engine once inside isolated container ref
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    try {
      const engine = new RoberyWinnerEngine(container, {
        onHudUpdate: (snapshot) => {
          setHud(snapshot);
        },
        onMissionComplete: (result) => {
          const currentSession = sessionRef.current;

          if (currentSession.role === 'student') {
            const prevBest =
              currentSession.student.levels[result.levelId]?.bestScore ?? 0;
            setMissionResult({ ...result, isNewBest: result.totalScore > prevBest });
            setScreen('complete');

            saveStudentProgress(currentSession.token, {
              levelId: result.levelId,
              stars: result.stars,
              totalScore: result.totalScore,
              elapsedSec: result.elapsedSec,
              ghostCleared: result.timesSpotted === 0,
            })
              .then((res) => {
                setSession((prev) =>
                  prev.role === 'student'
                    ? { ...prev, student: res.student }
                    : prev
                );
                setLeaderboard(res.leaderboard);
              })
              .catch(() => {
                // Keep UI responsive even if network hiccups
              });
          } else if (currentSession.role === 'admin') {
            // Admin playtesting does not overwrite student save records
            setMissionResult({ ...result, isNewBest: false });
            setScreen('complete');
          } else {
            const { next, isNewBest } = recordMissionWin(saveRef.current, result);
            saveRef.current = next;
            setSave(next);
            setMissionResult({ ...result, isNewBest });
            setScreen('complete');
          }
        },
        onGameOver: (info) => {
          setGameOverInfo(info);
          setScreen('gameover');
        },
        onConsumeTool: (toolId) => {
          const currentSession = sessionRef.current;
          if (currentSession.role === 'student') {
            setSession((prev) =>
              prev.role === 'student'
                ? {
                    ...prev,
                    student: {
                      ...prev.student,
                      tools: {
                        ...prev.student.tools,
                        [toolId]: Math.max(0, (prev.student.tools[toolId] || 0) - 1),
                      },
                    },
                  }
                : prev
            );
            consumeStudentTool(currentSession.token, toolId)
              .then((res) => {
                setSession((prev) =>
                  prev.role === 'student' ? { ...prev, student: res.student } : prev
                );
              })
              .catch(() => {});
          } else if (currentSession.role === 'guest') {
            const { ok, next } = consumeGuestTool(saveRef.current, toolId);
            if (ok) {
              saveRef.current = next;
              setSave(next);
            }
          }
        },
        onSpendRupees: (amount) => {
          const currentSession = sessionRef.current;
          if (currentSession.role === 'student') {
            setSession((prev) =>
              prev.role === 'student'
                ? {
                    ...prev,
                    student: {
                      ...prev.student,
                      rupees: Math.max(0, (prev.student.rupees || 0) - amount),
                    },
                  }
                : prev
            );
            spendStudentRupees(currentSession.token, amount)
              .then((res) => {
                setSession((prev) =>
                  prev.role === 'student' ? { ...prev, student: res.student } : prev
                );
              })
              .catch(() => {});
          } else if (currentSession.role === 'guest') {
            const { ok, next } = spendGuestRupees(saveRef.current, amount);
            if (ok) {
              saveRef.current = next;
              setSave(next);
            }
          }
        },
        onWebGLContextLost: () => {
          setWebglError(true);
        },
        onWebGLContextRestored: () => {
          setWebglError(false);
        },
      });
      engine.applyAdminSettings(settingsRef.current);
      engine.setToolInventory(activeToolsRef.current);
      engine.setWalletRupees(walletRupeesRef.current);
      engineRef.current = engine;
    } catch {
      setWebglError(true);
    }

    return () => {
      engineRef.current?.dispose();
      engineRef.current = null;
    };
  }, []);

  // Official ROBERY WINNER Loading Screen sequence
  useEffect(() => {
    let pct = 0;
    const timer = window.setInterval(() => {
      pct = Math.min(100, pct + 18 + Math.random() * 14);
      setLoadProgress(pct);
      if (pct >= 100) {
        window.clearInterval(timer);
        window.setTimeout(() => {
          setScreen('portal');
        }, 220);
      }
    }, 110);
    return () => window.clearInterval(timer);
  }, []);

  const canStartLevel = useCallback((levelId: number): boolean => {
    const currentSession = sessionRef.current;
    if (currentSession.role === 'admin') return true;
    if (!settingsRef.current.strictSequentialUnlock) return true;
    if (currentSession.role === 'student') {
      return levelId <= currentSession.student.highestUnlocked;
    }
    return isLevelUnlocked(saveRef.current, levelId);
  }, []);

  // Actions (with smooth room-to-room travel transition overlay)
  const handleStartLevel = useCallback(
    (levelId: number) => {
      soundEngine.unlock();
      if (!canStartLevel(levelId)) {
        soundEngine.playLocked();
        return;
      }
      soundEngine.playUiClick();
      const targetLvl = LEVELS.find((l) => l.id === levelId) || LEVELS[0];
      setTravelOverlay({
        code: targetLvl.code,
        name: targetLvl.name,
        location: targetLvl.location,
      });
      setActiveLevelId(levelId);
      setMissionResult(null);
      setGameOverInfo(null);
      setScreen('playing');
      engineRef.current?.applyAdminSettings(settingsRef.current);
      engineRef.current?.setToolInventory(activeToolsRef.current);
      engineRef.current?.setWalletRupees(walletRupeesRef.current);
      engineRef.current?.startLevel(levelId);
      window.setTimeout(() => {
        setTravelOverlay(null);
      }, 650);
    },
    [canStartLevel]
  );

  const handleOpenShop = useCallback(() => {
    soundEngine.unlock();
    soundEngine.playUiClick();
    setShowShopModal(true);
  }, []);

  const handleBuyTool = useCallback(async (toolId: ToolId): Promise<{ ok: boolean; error?: string }> => {
    const currentSession = sessionRef.current;
    if (currentSession.role === 'student') {
      try {
        const res = await buyStudentTool(currentSession.token, toolId);
        setSession((prev) =>
          prev.role === 'student' ? { ...prev, student: res.student } : prev
        );
        return { ok: true };
      } catch (err) {
        return {
          ok: false,
          error: err instanceof Error ? err.message : 'Purchase failed.',
        };
      }
    }
    if (currentSession.role === 'admin') {
      return { ok: true };
    }
    const result = buyGuestTool(saveRef.current, toolId);
    if (result.ok) {
      saveRef.current = result.next;
      setSave(result.next);
      return { ok: true };
    }
    return { ok: false, error: result.error };
  }, []);

  const handleQuickPlayGuest = useCallback(() => {
    setSession({ role: 'guest' });
    const highestUnlocked = getHighestUnlockedLevelId(saveRef.current, LEVELS.length);
    handleStartLevel(highestUnlocked);
  }, [handleStartLevel]);

  const handlePause = useCallback(() => {
    if (screenRef.current !== 'playing') return;
    soundEngine.playUiClick();
    engineRef.current?.setPaused(true);
    setScreen('paused');
  }, []);

  const handleResume = useCallback(() => {
    if (screenRef.current !== 'paused') return;
    soundEngine.playUiClick();
    engineRef.current?.setPaused(false);
    setScreen('playing');
  }, []);

  const handleBackToHome = useCallback(() => {
    soundEngine.playUiClick();
    engineRef.current?.setShowcaseMode();
    const currentSession = sessionRef.current;
    if (currentSession.role === 'admin') {
      setScreen('admin_dashboard');
    } else if (currentSession.role === 'student') {
      setScreen('student_dashboard');
    } else {
      setScreen('portal');
    }
  }, []);

  const handleOpenLevels = useCallback(() => {
    soundEngine.unlock();
    soundEngine.playUiClick();
    if (screenRef.current === 'playing' || screenRef.current === 'paused') {
      engineRef.current?.setShowcaseMode();
    }
    setScreen('levels');
  }, []);

  const handleSignOut = useCallback(() => {
    soundEngine.playUiClick();
    setSession({ role: 'guest' });
    engineRef.current?.setShowcaseMode();
    setScreen('portal');
    fetchPublicInfo()
      .then((info) => {
        setSettings(info.settings);
        setLeaderboard(info.leaderboard);
      })
      .catch(() => {});
  }, []);

  const handleAdminAuthenticated = useCallback((token: string, displayName: string) => {
    setSession({ role: 'admin', token, displayName });
    setScreen('admin_dashboard');
  }, []);

  const handleStudentAuthenticated = useCallback(
    (
      token: string,
      student: StudentProfile,
      nextSettings: GlobalGameSettings,
      nextLeaderboard: LeaderboardEntry[]
    ) => {
      setSession({ role: 'student', token, student });
      setSettings(nextSettings);
      setLeaderboard(nextLeaderboard);
      setScreen('student_dashboard');
    },
    []
  );

  const handleToggleSound = useCallback(() => {
    const nextEnabled = !saveRef.current.soundEnabled;
    soundEngine.setEnabled(nextEnabled);
    if (nextEnabled) {
      soundEngine.unlock();
      soundEngine.playUiClick();
    }
    const next: SaveData = { ...saveRef.current, soundEnabled: nextEnabled };
    setSave(next);
    persistSaveData(next);
  }, []);

  const handleToggleMusic = useCallback(() => {
    const nextMusic = !saveRef.current.musicEnabled;
    soundEngine.unlock();
    soundEngine.setMusicEnabled(nextMusic);
    if (nextMusic && screenRef.current !== 'playing') {
      soundEngine.setMusicMode('menu');
    }
    soundEngine.playUiClick();
    const next: SaveData = { ...saveRef.current, musicEnabled: nextMusic };
    setSave(next);
    persistSaveData(next);
  }, []);

  const handleToggleTouch = useCallback(() => {
    soundEngine.playUiClick();
    const currentlyActive =
      saveRef.current.touchControlsMode === 'on' ||
      (saveRef.current.touchControlsMode === 'auto' && isTouchDevice);
    const nextMode: SaveData['touchControlsMode'] = currentlyActive ? 'off' : 'on';
    const next: SaveData = { ...saveRef.current, touchControlsMode: nextMode };
    setSave(next);
    persistSaveData(next);
  }, [isTouchDevice]);

  // Global keyboard shortcuts (Escape / P to Pause or Resume, R to Retry when Busted)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const targetTag = (e.target as HTMLElement | null)?.tagName;
      if (targetTag === 'INPUT' || targetTag === 'TEXTAREA') return;

      if (e.code === 'Escape' || e.code === 'KeyP') {
        if (showShopModal) {
          setShowShopModal(false);
          return;
        }
        if (showControlsModal) {
          setShowControlsModal(false);
          return;
        }
        if (screenRef.current === 'playing') {
          handlePause();
        } else if (screenRef.current === 'paused') {
          handleResume();
        }
      } else if (e.code === 'KeyR' && screenRef.current === 'gameover') {
        handleStartLevel(activeLevelId);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeLevelId, handlePause, handleResume, handleStartLevel, showControlsModal, showShopModal]);

  const hasNextLevel = activeLevelId < LEVELS.length;
  const homeLabel =
    session.role === 'admin'
      ? 'Admin Panel'
      : session.role === 'student'
      ? 'Dashboard'
      : 'Login Portal';

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#080E1E]">
      {/* Dedicated Isolated WebGL Viewport Container */}
      <div
        ref={mountRef}
        className="fixed inset-0 z-0 h-full w-full touch-game-surface"
        aria-label="ROBERY WINNER 3D Game Viewport"
      />

      {/* Graceful WebGL Fallback */}
      {webglError && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#080E1E] p-6 text-center">
          <div className="max-w-md rounded-2xl border border-slate-700 bg-[#121B2E] p-6">
            <h2 className="font-display text-xl font-extrabold text-[#F5B82E]">
              ROBERY WINNER — WebGL Notice
            </h2>
            <p className="mt-2 text-sm text-slate-300">
              Your browser interrupted 3D graphics rendering. Reload the page or enable hardware acceleration to continue the heist.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-4 h-10 rounded-xl bg-[#F5B82E] px-5 font-display text-sm font-bold text-[#0B1120]"
            >
              Reload Game
            </button>
          </div>
        </div>
      )}

      {/* 1. LOADING SCREEN */}
      {screen === 'loading' && <LoadingScreen progress={loadProgress} />}

      {/* 2. AUTH PORTAL (STUDENT LOGIN + ADMIN LOGIN + GUEST QUICK PLAY) */}
      {screen === 'portal' && (
        <AuthPortal
          settings={settings}
          leaderboard={leaderboard}
          soundEnabled={save.soundEnabled}
          onAdminAuthenticated={handleAdminAuthenticated}
          onStudentAuthenticated={handleStudentAuthenticated}
          onQuickPlayGuest={handleQuickPlayGuest}
          onOpenControls={() => {
            soundEngine.unlock();
            soundEngine.playUiClick();
            setShowControlsModal(true);
          }}
          onToggleSound={handleToggleSound}
        />
      )}

      {/* 3. STUDENT DASHBOARD */}
      {screen === 'student_dashboard' && session.role === 'student' && (
        <StudentDashboard
          student={session.student}
          settings={settings}
          leaderboard={leaderboard}
          soundEnabled={save.soundEnabled}
          onPlayLevel={handleStartLevel}
          onOpenShop={handleOpenShop}
          onOpenControls={() => {
            soundEngine.unlock();
            soundEngine.playUiClick();
            setShowControlsModal(true);
          }}
          onToggleSound={handleToggleSound}
          onSignOut={handleSignOut}
        />
      )}

      {/* 4. ADMIN DASHBOARD */}
      {screen === 'admin_dashboard' && session.role === 'admin' && (
        <AdminDashboard
          token={session.token}
          adminName={session.displayName}
          onPlaytestLevel={handleStartLevel}
          onSettingsChanged={(next) => setSettings(next)}
          onSignOut={handleSignOut}
        />
      )}

      {/* 5. LEVEL SELECTION (ALL 36 PLACES) */}
      {screen === 'levels' && (
        <LevelSelectScreen
          save={save}
          rupees={walletRupees}
          levelsProgressOverride={
            session.role === 'student' ? session.student.levels : undefined
          }
          highestUnlockedOverride={
            session.role === 'student' ? session.student.highestUnlocked : undefined
          }
          strictSequentialUnlock={settings.strictSequentialUnlock}
          allUnlockedForAdmin={session.role === 'admin'}
          backLabel={homeLabel}
          onSelectLevel={handleStartLevel}
          onOpenShop={handleOpenShop}
          onBack={handleBackToHome}
        />
      )}

      {/* 6. IN-GAME HUD & MOBILE TOUCH CONTROLS */}
      {screen === 'playing' && hud && (
        <>
          <GameHud
            hud={hud}
            level={activeLevel}
            soundEnabled={save.soundEnabled}
            musicEnabled={save.musicEnabled}
            touchEnabled={touchControlsActive}
            onPause={handlePause}
            onToggleSound={handleToggleSound}
            onToggleMusic={handleToggleMusic}
            onToggleTouch={handleToggleTouch}
            onUseTool={(toolId) => engineRef.current?.useTool(toolId)}
            onCoinToss={() => engineRef.current?.triggerCoinToss()}
            onBribeInsider={() => engineRef.current?.bribeNearInsider()}
          />
          {touchControlsActive && (
            <TouchControls
              hud={hud}
              onMove={(nx, nz) => engineRef.current?.setTouchMove(nx, nz)}
              onSneakToggle={(enabled) => engineRef.current?.setTouchSneak(enabled)}
              onDashChange={(held) => engineRef.current?.setTouchDash(held)}
              onActionChange={(held) => engineRef.current?.triggerActionPress(held)}
              onBribeInsider={() => engineRef.current?.bribeNearInsider()}
            />
          )}
        </>
      )}

      {/* SMOOTH ROOM-TO-ROOM MISSION TRAVEL TRANSITION OVERLAY */}
      {travelOverlay && (
        <div className="pointer-events-none fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#060C1D]/92 px-6 text-center transition-opacity duration-300">
          <div className="text-xs font-extrabold uppercase tracking-[0.28em] text-cyan-300">
            Entering 3-Room Connected Heist Complex
          </div>
          <div className="mt-2 font-display text-3xl sm:text-4xl font-extrabold text-[#F5B82E]">
            {travelOverlay.code} · {travelOverlay.name}
          </div>
          <div className="mt-1 text-sm text-slate-300">
            {travelOverlay.location} · Room 1 → Corridor 1 → Room 2 → Corridor 2 → Room 3 → Far-End Escape
          </div>
        </div>
      )}

      {/* 7. PAUSE MENU */}
      {screen === 'paused' && (
        <PauseMenu
          level={activeLevel}
          soundEnabled={save.soundEnabled}
          musicEnabled={save.musicEnabled}
          touchEnabled={touchControlsActive}
          homeLabel={homeLabel}
          onResume={handleResume}
          onRestart={() => handleStartLevel(activeLevelId)}
          onToggleSound={handleToggleSound}
          onToggleMusic={handleToggleMusic}
          onToggleTouch={handleToggleTouch}
          onLevelSelect={handleOpenLevels}
          onMainMenu={handleBackToHome}
        />
      )}

      {/* 8. GAME OVER (BUSTED!) */}
      {screen === 'gameover' && gameOverInfo && (
        <GameOverScreen
          info={gameOverInfo}
          homeLabel={homeLabel}
          onRetry={() => handleStartLevel(activeLevelId)}
          onLevelSelect={handleOpenLevels}
          onMainMenu={handleBackToHome}
        />
      )}

      {/* 9. MISSION COMPLETION */}
      {screen === 'complete' && missionResult && (
        <MissionCompleteScreen
          result={missionResult}
          rupees={walletRupees}
          hasNextLevel={hasNextLevel}
          homeLabel={homeLabel}
          onNextLevel={() => handleStartLevel(activeLevelId + 1)}
          onOpenShop={handleOpenShop}
          onReplay={() => handleStartLevel(activeLevelId)}
          onLevelSelect={handleOpenLevels}
          onBackHome={handleBackToHome}
        />
      )}

      {/* THIEF TOOL SHOP MODAL */}
      {showShopModal && (
        <ToolShopModal
          rupees={walletRupees}
          tools={activeTools}
          isAdminPlaytest={session.role === 'admin'}
          onBuyTool={handleBuyTool}
          onClose={() => {
            soundEngine.playUiClick();
            setShowShopModal(false);
          }}
        />
      )}

      {/* CONTROLS GUIDE MODAL */}
      {showControlsModal && (
        <ControlsModal
          onClose={() => {
            soundEngine.playUiClick();
            setShowControlsModal(false);
          }}
        />
      )}
    </div>
  );
}
