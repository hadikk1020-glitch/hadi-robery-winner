import { DEFAULT_TOOLS, TOOL_PRICE_MAP, WIN_REWARD_RUPEES } from './tools';
import { LevelProgress, MissionResult, SaveData, ToolId, ToolInventory } from './types';

const STORAGE_KEY = 'robery_winner_save_v1';

const DEFAULT_SAVE: SaveData = {
  levels: {},
  rupees: 0,
  tools: { ...DEFAULT_TOOLS },
  soundEnabled: true,
  musicEnabled: true,
  touchControlsMode: 'auto',
};

function sanitizeTools(raw: unknown): ToolInventory {
  const obj = raw && typeof raw === 'object' ? (raw as Partial<ToolInventory>) : {};
  return {
    decoy: Math.max(0, Math.floor(Number(obj.decoy) || 0)),
    smoke: Math.max(0, Math.floor(Number(obj.smoke) || 0)),
    emp: Math.max(0, Math.floor(Number(obj.emp) || 0)),
    turbo: Math.max(0, Math.floor(Number(obj.turbo) || 0)),
    holo: Math.max(0, Math.floor(Number(obj.holo) || 0)),
  };
}

export function loadSaveData(): SaveData {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_SAVE, levels: {}, tools: { ...DEFAULT_TOOLS } };
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    return {
      levels: parsed.levels && typeof parsed.levels === 'object' ? parsed.levels : {},
      rupees: Math.max(0, Math.floor(Number(parsed.rupees) || 0)),
      tools: sanitizeTools(parsed.tools),
      soundEnabled: typeof parsed.soundEnabled === 'boolean' ? parsed.soundEnabled : true,
      musicEnabled: typeof parsed.musicEnabled === 'boolean' ? parsed.musicEnabled : true,
      touchControlsMode:
        parsed.touchControlsMode === 'on' ||
        parsed.touchControlsMode === 'off' ||
        parsed.touchControlsMode === 'auto'
          ? parsed.touchControlsMode
          : 'auto',
    };
  } catch {
    return { ...DEFAULT_SAVE, levels: {}, tools: { ...DEFAULT_TOOLS } };
  }
}

export function persistSaveData(data: SaveData): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors in private browsing
  }
}

export function recordMissionWin(
  current: SaveData,
  result: MissionResult
): { next: SaveData; isNewBest: boolean } {
  const prev: LevelProgress | undefined = current.levels[result.levelId];
  const isNewBest = !prev || result.totalScore > prev.bestScore;
  const updatedLevel: LevelProgress = {
    completed: true,
    stars: Math.max(prev?.stars ?? 0, result.stars),
    bestScore: Math.max(prev?.bestScore ?? 0, result.totalScore),
    bestTimeSec: prev ? Math.min(prev.bestTimeSec, result.elapsedSec) : result.elapsedSec,
    ghostCleared: Boolean(prev?.ghostCleared || result.timesSpotted === 0),
  };

  const next: SaveData = {
    ...current,
    rupees: (current.rupees || 0) + WIN_REWARD_RUPEES,
    levels: {
      ...current.levels,
      [result.levelId]: updatedLevel,
    },
  };
  persistSaveData(next);
  return { next, isNewBest };
}

export function buyGuestTool(
  current: SaveData,
  toolId: ToolId
): { ok: boolean; next: SaveData; error?: string } {
  const price = TOOL_PRICE_MAP[toolId];
  if ((current.rupees || 0) < price) {
    return { ok: false, next: current, error: `Need ₹${price} to purchase this tool.` };
  }
  const next: SaveData = {
    ...current,
    rupees: (current.rupees || 0) - price,
    tools: {
      ...sanitizeTools(current.tools),
      [toolId]: (current.tools?.[toolId] || 0) + 1,
    },
  };
  persistSaveData(next);
  return { ok: true, next };
}

export function consumeGuestTool(
  current: SaveData,
  toolId: ToolId
): { ok: boolean; next: SaveData } {
  const count = current.tools?.[toolId] || 0;
  if (count <= 0) return { ok: false, next: current };
  const next: SaveData = {
    ...current,
    tools: {
      ...sanitizeTools(current.tools),
      [toolId]: count - 1,
    },
  };
  persistSaveData(next);
  return { ok: true, next };
}

export function spendGuestRupees(
  current: SaveData,
  amount: number
): { ok: boolean; next: SaveData; error?: string } {
  const cost = Math.max(0, Math.round(amount));
  if ((current.rupees || 0) < cost) {
    return { ok: false, next: current, error: `Need ₹${cost} in your wallet.` };
  }
  const next: SaveData = {
    ...current,
    rupees: (current.rupees || 0) - cost,
  };
  persistSaveData(next);
  return { ok: true, next };
}

export function getTotalStats(save: SaveData): {
  totalStars: number;
  totalScore: number;
  completedCount: number;
} {
  const values = Object.values(save.levels);
  return {
    totalStars: values.reduce((acc, item) => acc + (item.stars || 0), 0),
    totalScore: values.reduce((acc, item) => acc + (item.bestScore || 0), 0),
    completedCount: values.filter((item) => item.completed).length,
  };
}

export function isLevelUnlocked(save: SaveData, levelId: number): boolean {
  if (levelId <= 1) return true;
  return Boolean(save.levels[levelId - 1]?.completed);
}

export function getHighestUnlockedLevelId(save: SaveData, totalLevels: number): number {
  let highest = 1;
  for (let id = 2; id <= totalLevels; id++) {
    if (isLevelUnlocked(save, id)) {
      highest = id;
    } else {
      break;
    }
  }
  return highest;
}
