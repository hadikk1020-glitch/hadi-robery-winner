export type GameScreen =
  | 'loading'
  | 'portal'
  | 'student_dashboard'
  | 'admin_dashboard'
  | 'levels'
  | 'playing'
  | 'paused'
  | 'gameover'
  | 'complete';

export type FloorTheme =
  | 'museum'
  | 'bank'
  | 'manor'
  | 'docks'
  | 'penthouse'
  | 'subway'
  | 'cruise'
  | 'pyramid'
  | 'ice'
  | 'observatory'
  | 'techlab';

export type DistrictName =
  | 'Museum District'
  | 'Financial Quarter'
  | 'Royal Estates'
  | 'Ocean & Rail'
  | 'Ancient & Arctic'
  | 'Tech & Finale'
  | 'Neon Skyway'
  | 'Emerald Jungle'
  | 'Desert Mirage'
  | 'Cosmic Legends';

export interface Vec2 {
  x: number;
  z: number;
}

export interface WallBox {
  x: number;
  z: number;
  w: number;
  d: number;
  h?: number;
  color?: number;
  trimColor?: number;
  style?: 'wall' | 'pillar' | 'counter' | 'container' | 'hedgeWall';
}

export interface LootDef {
  id: string;
  x: number;
  z: number;
  kind: 'coin' | 'goldbar' | 'gem' | 'target';
  value: number;
  label?: string;
}

export interface HidingSpotDef {
  id: string;
  x: number;
  z: number;
  radius: number;
  style: 'bush' | 'crate' | 'alcove';
}

export interface GuardDef {
  id: string;
  waypoints: Vec2[];
  speed: number;
  chaseSpeed: number;
  viewRange: number;
  viewAngle: number;
  pauseAtWaypoints?: number;
}

export interface CameraDef {
  id: string;
  x: number;
  z: number;
  baseYaw: number;
  sweepAngle: number;
  sweepSpeed: number;
  range: number;
  fovDeg: number;
  terminalId?: string;
}

export interface LaserDef {
  id: string;
  x1: number;
  z1: number;
  x2: number;
  z2: number;
  cycleOn: number;
  cycleOff: number;
  phaseOffset?: number;
  terminalId?: string;
}

export interface TerminalDef {
  id: string;
  x: number;
  z: number;
  label: string;
}

export interface DecorPropDef {
  kind: 'column' | 'fountain' | 'desk' | 'lamp' | 'painting' | 'vaultDoor' | 'carpet';
  x: number;
  z: number;
  rotY?: number;
  w?: number;
  d?: number;
  color?: number;
}

export interface LevelDef {
  id: number;
  code: string;
  name: string;
  district: DistrictName;
  subtitle: string;
  location: string;
  difficulty: 'Rookie' | 'Clever' | 'Master' | 'Legend' | 'Ultimate';
  theme: FloorTheme;
  targetName: string;
  thumbnail: string;
  accentColor: string;
  width: number;
  depth: number;
  parTimeSec: number;
  skyColor: number;
  fogColor: number;
  ambientSky: number;
  ambientGround: number;
  keyLightColor: number;
  spawn: Vec2;
  escapeZone: {
    x: number;
    z: number;
    radius: number;
    vanYaw: number;
  };
  cruiserPos: {
    x: number;
    z: number;
    yaw: number;
  };
  walls: WallBox[];
  loot: LootDef[];
  hidingSpots: HidingSpotDef[];
  guards: GuardDef[];
  cameras: CameraDef[];
  lasers: LaserDef[];
  terminals: TerminalDef[];
  decor: DecorPropDef[];
  keyPos?: Vec2;
  cashGoal?: number;
  tip: string;
}

export type AlertPhase = 'clear' | 'suspicious' | 'alert';

export type ToolId = 'decoy' | 'smoke' | 'emp' | 'turbo' | 'holo';

export type ToolInventory = Record<ToolId, number>;

export type TrickStationKind = 'fake_call' | 'cover_job';

export interface ActiveToolEffects {
  decoySec: number;
  smokeSec: number;
  empSec: number;
  turboSec: number;
  holoSec: number;
  disguiseSec: number;
  fakeCallSec: number;
  coinCooldownSec: number;
}

export interface RadarTrickStation {
  x: number;
  z: number;
  kind: TrickStationKind;
  ready: boolean;
  cooldownSec: number;
}

export interface RoomZoneInfo {
  id: 1 | 2 | 3;
  name: string;
  x: number;
  z: number;
  w: number;
  d: number;
  unlocked: boolean;
}

export interface RoomGateInfo {
  id: string;
  x: number;
  z: number;
  w: number;
  vertical: boolean;
  open: boolean;
}

export interface TaskStep {
  id: 1 | 2 | 3;
  roomName: string;
  title: string;
  detail: string;
  status: 'locked' | 'active' | 'done';
}

export interface RadarInsiderNpc {
  id: string;
  x: number;
  z: number;
  name: string;
  role: string;
  cost: number;
  paid: boolean;
}

export interface RadarEntity {
  x: number;
  z: number;
  yaw?: number;
  state?: 'patrol' | 'suspicious' | 'chase' | 'stunned';
  collected?: boolean;
  isTarget?: boolean;
  isKey?: boolean;
  hacked?: boolean;
}

export interface HudSnapshot {
  levelId: number;
  isFinalMission: boolean;
  walletRupees: number;
  currentRoomId: 1 | 2 | 3;
  currentRoomName: string;
  roomTransitionBanner: string | null;
  tasks: TaskStep[];
  activeTaskIndex: 0 | 1 | 2 | 3;
  lootValue: number;
  cashGoal: number;
  totalLootValue: number;
  lootCollectedCount: number;
  totalLootCount: number;
  hasCash: boolean;
  hasKey: boolean;
  hasTarget: boolean;
  evadesDone: number;
  evadesRequired: number;
  distractionsDone: number;
  distractionsRequired: number;
  terminalsHacked: number;
  terminalsRequired: number;
  tricksCompleted: number;
  insidersPaid: number;
  doorOpen: boolean;
  escapeReady: boolean;
  elapsedSec: number;
  stamina: number;
  suspicion: number;
  alertPhase: AlertPhase;
  alertCooldown: number;
  isSneaking: boolean;
  isHidden: boolean;
  isDisguised: boolean;
  isDashing: boolean;
  nearHidingSpot: boolean;
  nearTerminal: string | null;
  hackProgress: number;
  nearTrickStation: {
    label: string;
    kind: TrickStationKind;
    progress: number;
    ready: boolean;
    cooldownSec: number;
  } | null;
  nearInsider: RadarInsiderNpc | null;
  timesSpotted: number;
  statusBanner: string | null;
  tools: ToolInventory;
  activeEffects: ActiveToolEffects;
  decoyPos: { x: number; z: number } | null;
  holoPos: { x: number; z: number } | null;
  fakeCallPos: { x: number; z: number } | null;
  trickStations: RadarTrickStation[];
  insiders: RadarInsiderNpc[];
  rooms: RoomZoneInfo[];
  corridors: Array<{ x: number; z: number; w: number; d: number }>;
  roomGates: RoomGateInfo[];
  player: { x: number; z: number; yaw: number };
  guards: RadarEntity[];
  loot: RadarEntity[];
  key: { x: number; z: number; collected: boolean };
  terminals: RadarEntity[];
  escapeDoor: { x: number; z: number; w: number };
  escape: { x: number; z: number; radius: number };
  escapeDistance: number;
  escapeCourtyard: { x: number; z: number; w: number; d: number };
  mapMinX: number;
  mapMaxX: number;
  mapMinZ: number;
  mapMaxZ: number;
  mapWidth: number;
  mapDepth: number;
  walls: Array<{ x: number; z: number; w: number; d: number }>;
}

export interface MissionResult {
  levelId: number;
  isFinalMission: boolean;
  levelName: string;
  targetName: string;
  lootValue: number;
  totalLootValue: number;
  lootCollectedCount: number;
  totalLootCount: number;
  elapsedSec: number;
  parTimeSec: number;
  timesSpotted: number;
  stealthBonus: number;
  speedBonus: number;
  totalScore: number;
  rupeesEarned: number;
  evadesDone: number;
  distractionsDone: number;
  tricksCompleted: number;
  insidersPaid: number;
  stars: 1 | 2 | 3;
  isNewBest: boolean;
}

export interface GameOverInfo {
  levelId: number;
  levelName: string;
  reason: string;
  lootValue: number;
  elapsedSec: number;
  hasTarget: boolean;
}

export interface LevelProgress {
  completed: boolean;
  stars: number;
  bestScore: number;
  bestTimeSec: number;
  ghostCleared: boolean;
}

export interface SaveData {
  levels: Record<number, LevelProgress>;
  rupees: number;
  tools: ToolInventory;
  soundEnabled: boolean;
  musicEnabled: boolean;
  touchControlsMode: 'auto' | 'on' | 'off';
}

export type VenueLightingMode = 'vibrant' | 'neon' | 'sunset' | 'midnight';

export interface GlobalGameSettings {
  strictSequentialUnlock: boolean;
  guardSpeedMultiplier: number;
  playerSpeedMultiplier: number;
  guardVisionMultiplier: number;
  lootMultiplier: number;
  securitySystemsEnabled: boolean;
  lightingMode: VenueLightingMode;
  announcement: string;
}

export interface StudentProfile {
  id: string;
  username: string;
  displayName: string;
  grade: string;
  avatarColor: string;
  grantedUnlockUpTo: number;
  levels: Record<number, LevelProgress>;
  rupees: number;
  tools: ToolInventory;
  lastActiveAt: string;
  completedCount: number;
  totalStars: number;
  totalScore: number;
  ghostCount: number;
  highestUnlocked: number;
}

export interface LeaderboardEntry {
  id: string;
  displayName: string;
  grade: string;
  avatarColor: string;
  completedCount: number;
  totalStars: number;
  totalScore: number;
}

export interface AdminOverview {
  settings: GlobalGameSettings;
  students: StudentProfile[];
  leaderboard: LeaderboardEntry[];
  summary: {
    totalStudents: number;
    totalCompletedMissions: number;
    totalStarsEarned: number;
    highestHaul: number;
    totalPlaces: number;
  };
}

export type AuthSession =
  | { role: 'guest' }
  | { role: 'student'; token: string; student: StudentProfile }
  | { role: 'admin'; token: string; displayName: string };
