import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { soundEngine } from './audio';
import { LEVELS } from './levels';
import {
  createDecorProp,
  createEscapeCompassArrow,
  createEscapeGateArchModel,
  createEscapeKeyModel,
  createFakeCallBeaconModel,
  createGetawayVanModel,
  createHidingSpotModel,
  createHoloCloneModel,
  createInsiderNpcModel,
  createLaserGateModel,
  createLootModel,
  createNoiseDecoyModel,
  createOfficerModel,
  createPoliceCruiserModel,
  createRoomBulkheadModel,
  createSecurityCameraModel,
  createSecurityTerminalModel,
  createThiefModel,
  createTrickStationModel,
  EscapeGateRig,
  FakeCallBeaconRig,
  GetawayVanRig,
  HoloCloneRig,
  InsiderNpcRig,
  KeyRig,
  LaserRig,
  LootRig,
  NoiseDecoyRig,
  OfficerRig,
  PoliceCruiserRig,
  RoomBulkheadRig,
  SecurityCameraRig,
  TerminalRig,
  ThiefRig,
  TrickStationRig,
} from './models';
import { createFloorTexture } from './textures';
import { BRIBE_INSIDER_COST, DEFAULT_TOOLS, WIN_REWARD_RUPEES } from './tools';
import {
  AlertPhase,
  FloorTheme,
  GameOverInfo,
  GlobalGameSettings,
  HudSnapshot,
  LevelDef,
  MissionResult,
  RoomGateInfo,
  RoomZoneInfo,
  TaskStep,
  ToolId,
  ToolInventory,
  TrickStationKind,
  VenueLightingMode,
  WallBox,
} from './types';

export interface EngineCallbacks {
  onHudUpdate: (hud: HudSnapshot) => void;
  onMissionComplete: (result: MissionResult) => void;
  onGameOver: (info: GameOverInfo) => void;
  onConsumeTool?: (toolId: ToolId) => void;
  onSpendRupees?: (amount: number) => void;
  onWebGLContextLost?: () => void;
  onWebGLContextRestored?: () => void;
}

interface GuardRuntime {
  id: string;
  roomId: 1 | 2 | 3;
  def: LevelDef['guards'][number];
  rig: OfficerRig;
  x: number;
  z: number;
  yaw: number;
  waypointIdx: number;
  pauseTimer: number;
  state: 'patrol' | 'suspicious' | 'chase';
  targetX: number;
  targetZ: number;
  walkPhase: number;
  stunTimer: number;
  evadeCooldown: number;
  distractedByCurrentLure: boolean;
  fooledByDisguiseCooldown: number;
}

interface CameraRuntime {
  id: string;
  roomId: 1 | 2 | 3;
  def: LevelDef['cameras'][number];
  rig: SecurityCameraRig;
  yaw: number;
  disabled: boolean;
  phase: number;
}

interface LaserRuntime {
  id: string;
  roomId: 1 | 2 | 3;
  def: LevelDef['lasers'][number];
  rig: LaserRig;
  active: boolean;
  disabled: boolean;
  triggerCooldown: number;
}

interface TerminalRuntime {
  id: string;
  roomId: 1 | 2 | 3;
  def: LevelDef['terminals'][number];
  rig: TerminalRig;
  hacked: boolean;
  progress: number;
}

interface TrickStationRuntime {
  id: string;
  roomId: 1 | 2 | 3;
  kind: TrickStationKind;
  label: string;
  x: number;
  z: number;
  rig: TrickStationRig;
  progress: number;
  cooldown: number;
  timesUsed: number;
}

interface InsiderRuntime {
  id: string;
  roomId: 1 | 2 | 3;
  name: string;
  role: string;
  cost: number;
  x: number;
  z: number;
  paid: boolean;
  rig: InsiderNpcRig;
}

interface LootRuntime {
  id: string;
  roomId: 1 | 2 | 3;
  def: LevelDef['loot'][number];
  rig: LootRig;
  collected: boolean;
}

interface SparkParticle {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
}

// Reusable module-scope math objects (Zero GC inside render loop)
const _camDesired = new THREE.Vector3();
const _camLookTarget = new THREE.Vector3();
const _tempMatrix = new THREE.Matrix4();
const _tempPos = new THREE.Vector3();
const _tempQuat = new THREE.Quaternion();
const _tempScale = new THREE.Vector3();
const _tempColor = new THREE.Color();

// Spacious Multi-Room Connected Complex Geometry Constants
const WORLD_SCALE = 1.75;
const CORRIDOR_LEN = 18.0;
const CORRIDOR_WIDTH = 9.0;
const ROOM2_W = 34.0;
const ROOM2_D = 24.0;
const ROOM3_W = 28.0;
const ROOM3_D = 24.0;
const TERRACE_D = 18.0;

const ROOM2_THEMES: FloorTheme[] = ['bank', 'techlab', 'ice', 'observatory', 'penthouse'];
const ROOM3_THEMES: FloorTheme[] = ['penthouse', 'pyramid', 'museum', 'techlab', 'observatory'];

function scaleWallSpan(size: number): number {
  return size <= 1.65 ? Number((size * 1.12).toFixed(2)) : Number((size * WORLD_SCALE).toFixed(2));
}

interface BuiltComplexData {
  level: LevelDef;
  room1HalfW: number;
  room1HalfD: number;
  room2CenterZ: number;
  room3CenterX: number;
  room2Theme: FloorTheme;
  room3Theme: FloorTheme;
  rooms: RoomZoneInfo[];
  corridors: Array<{ x: number; z: number; w: number; d: number }>;
  gate1Pos: { x: number; z: number; w: number };
  gate2Pos: { x: number; z: number; w: number };
  escapeDoorPos: { x: number; z: number; w: number };
  terrace: { x: number; z: number; w: number; d: number };
  mapMinX: number;
  mapMaxX: number;
  mapMinZ: number;
  mapMaxZ: number;
  room1Terminals: LevelDef['terminals'];
  room2Terminals: LevelDef['terminals'];
  room3Terminals: LevelDef['terminals'];
  room1GuardCount: number;
  room2GuardCount: number;
  room1CameraCount: number;
  room2CameraCount: number;
  room1LaserCount: number;
  room2LaserCount: number;
  room1LootCount: number;
  room2LootCount: number;
}

function buildConnectedMultiRoomComplex(raw: LevelDef): BuiltComplexData {
  const S = WORLD_SCALE;
  const r1W = Number((raw.width * S).toFixed(2));
  const r1D = Number((raw.depth * S).toFixed(2));
  const r1HalfW = r1W / 2;
  const r1HalfD = r1D / 2;

  // Room 2 sits 18m north of Room 1 across Corridor 1
  const corr1CenterZ = -r1HalfD - CORRIDOR_LEN / 2;
  const r2SouthZ = -r1HalfD - CORRIDOR_LEN;
  const r2CenterZ = r2SouthZ - ROOM2_D / 2;
  const r2NorthZ = r2CenterZ - ROOM2_D / 2;
  const r2HalfW = ROOM2_W / 2; // 17

  // Room 3 sits 18m east of Room 2 across Corridor 2
  const corr2CenterX = r2HalfW + CORRIDOR_LEN / 2; // 26
  const r3WestX = r2HalfW + CORRIDOR_LEN; // 35
  const r3CenterX = r3WestX + ROOM3_W / 2; // 49
  const r3EastX = r3WestX + ROOM3_W; // 63
  const r3NorthZ = r2NorthZ;
  const r3SouthZ = r2SouthZ;

  // Far-End Escape Extraction Terrace sits 18m north of Room 3 (very end of the complex!)
  const terraceCenterZ = r3NorthZ - TERRACE_D / 2;
  const terraceNorthZ = r3NorthZ - TERRACE_D;

  // Filter out raw outer perimeter walls of Room 1 so we construct crisp, leak-proof sealed walls
  // with NO south exit near spawn and a clean 9m North Gate opening at x = 0!
  const interiorRoom1Walls: WallBox[] = raw.walls
    .map((w) => ({
      ...w,
      x: Number((w.x * S).toFixed(2)),
      z: Number((w.z * S).toFixed(2)),
      w: scaleWallSpan(w.w),
      d: scaleWallSpan(w.d),
      h: w.h ? Number((w.h * 1.12).toFixed(2)) : 3.2,
    }))
    .filter((w) => {
      const nearNorthOrSouth = Math.abs(w.z) >= r1HalfD - 1.8 && w.w >= r1W * 0.35;
      const nearWestOrEast = Math.abs(w.x) >= r1HalfW - 1.8 && w.d >= r1D * 0.35;
      return !nearNorthOrSouth && !nearWestOrEast;
    })
    .map((w) => {
      // Ensure no interior wall blocks the Room 1 North Gate approach at x in [-5.4, 5.4]
      const minX = w.x - w.w / 2;
      const maxX = w.x + w.w / 2;
      const minZ = w.z - w.d / 2;
      if (maxX > -5.5 && minX < 5.5 && minZ < -r1HalfD + 4.5) {
        return { ...w, z: Number((w.z + 4.4).toFixed(2)) };
      }
      return w;
    });

  const wallT = 0.95;
  const gateHalf = CORRIDOR_WIDTH / 2; // 4.5
  const r1NorthSegW = Math.max(2, r1HalfW - gateHalf);

  const perimeterAndComplexWalls: WallBox[] = [
    // --- ROOM 1 PERIMETER (South, West, East completely SEALED; North opens to Corridor 1) ---
    { x: 0, z: r1HalfD, w: r1W + wallT, d: wallT, h: 3.8, color: 0x334e8a, trimColor: 0xf5b82e },
    { x: -r1HalfW, z: 0, w: wallT, d: r1D + wallT, h: 3.8, color: 0x334e8a, trimColor: 0x38bdf8 },
    { x: r1HalfW, z: 0, w: wallT, d: r1D + wallT, h: 3.8, color: 0x334e8a, trimColor: 0x38bdf8 },
    {
      x: -gateHalf - r1NorthSegW / 2,
      z: -r1HalfD,
      w: r1NorthSegW + 0.4,
      d: wallT,
      h: 3.8,
      color: 0x2d6a8e,
      trimColor: 0x38bdf8,
    },
    {
      x: gateHalf + r1NorthSegW / 2,
      z: -r1HalfD,
      w: r1NorthSegW + 0.4,
      d: wallT,
      h: 3.8,
      color: 0x2d6a8e,
      trimColor: 0x38bdf8,
    },

    // --- CORRIDOR 1 (18m Northbound Travel Hall) ---
    {
      x: -gateHalf - wallT / 2,
      z: corr1CenterZ,
      w: wallT,
      d: CORRIDOR_LEN + 0.5,
      h: 3.5,
      color: 0x2a4d7c,
      trimColor: 0x22d3ee,
    },
    {
      x: gateHalf + wallT / 2,
      z: corr1CenterZ,
      w: wallT,
      d: CORRIDOR_LEN + 0.5,
      h: 3.5,
      color: 0x2a4d7c,
      trimColor: 0x22d3ee,
    },

    // --- ROOM 2 PERIMETER (Security Vault Annex: South opens from Corr 1, East opens to Corr 2) ---
    { x: 0, z: r2NorthZ, w: ROOM2_W + wallT, d: wallT, h: 3.8, color: 0x5b3e8e, trimColor: 0xf472b6 },
    { x: -r2HalfW, z: r2CenterZ, w: wallT, d: ROOM2_D + wallT, h: 3.8, color: 0x5b3e8e, trimColor: 0xa78bfa },
    // Room 2 South split around x = [-4.5, 4.5]
    {
      x: -gateHalf - (r2HalfW - gateHalf) / 2,
      z: r2SouthZ,
      w: r2HalfW - gateHalf + 0.4,
      d: wallT,
      h: 3.8,
      color: 0x5b3e8e,
      trimColor: 0x38bdf8,
    },
    {
      x: gateHalf + (r2HalfW - gateHalf) / 2,
      z: r2SouthZ,
      w: r2HalfW - gateHalf + 0.4,
      d: wallT,
      h: 3.8,
      color: 0x5b3e8e,
      trimColor: 0x38bdf8,
    },
    // Room 2 East split around z = [r2CenterZ - 4.5, r2CenterZ + 4.5]
    {
      x: r2HalfW,
      z: r2CenterZ - gateHalf - (ROOM2_D / 2 - gateHalf) / 2,
      w: wallT,
      d: ROOM2_D / 2 - gateHalf + 0.4,
      h: 3.8,
      color: 0x5b3e8e,
      trimColor: 0xf5b82e,
    },
    {
      x: r2HalfW,
      z: r2CenterZ + gateHalf + (ROOM2_D / 2 - gateHalf) / 2,
      w: wallT,
      d: ROOM2_D / 2 - gateHalf + 0.4,
      h: 3.8,
      color: 0x5b3e8e,
      trimColor: 0xf5b82e,
    },
    // Room 2 Interior Vault Pillars / Cover Dividers
    { x: -6.5, z: r2CenterZ - 1.5, w: 3.4, d: 2.2, h: 3.1, color: 0x4c1d95, trimColor: 0x38bdf8, style: 'pillar' },
    { x: 6.2, z: r2CenterZ + 1.8, w: 3.4, d: 2.2, h: 3.1, color: 0x4c1d95, trimColor: 0xf472b6, style: 'pillar' },

    // --- CORRIDOR 2 (18m Eastbound Vault Skybridge) ---
    {
      x: corr2CenterX,
      z: r2CenterZ - gateHalf - wallT / 2,
      w: CORRIDOR_LEN + 0.5,
      d: wallT,
      h: 3.5,
      color: 0x2c6e6a,
      trimColor: 0x34d399,
    },
    {
      x: corr2CenterX,
      z: r2CenterZ + gateHalf + wallT / 2,
      w: CORRIDOR_LEN + 0.5,
      d: wallT,
      h: 3.5,
      color: 0x2c6e6a,
      trimColor: 0x34d399,
    },

    // --- ROOM 3 PERIMETER (Final Escape Chamber: West opens from Corr 2, North opens to Final Escape Door) ---
    { x: r3EastX, z: r2CenterZ, w: wallT, d: ROOM3_D + wallT, h: 4.0, color: 0x6d3b68, trimColor: 0xfde047 },
    { x: r3CenterX, z: r3SouthZ, w: ROOM3_W + wallT, d: wallT, h: 4.0, color: 0x6d3b68, trimColor: 0xf5b82e },
    // Room 3 West split around z = [r2CenterZ - 4.5, r2CenterZ + 4.5]
    {
      x: r3WestX,
      z: r2CenterZ - gateHalf - (ROOM3_D / 2 - gateHalf) / 2,
      w: wallT,
      d: ROOM3_D / 2 - gateHalf + 0.4,
      h: 4.0,
      color: 0x6d3b68,
      trimColor: 0x34d399,
    },
    {
      x: r3WestX,
      z: r2CenterZ + gateHalf + (ROOM3_D / 2 - gateHalf) / 2,
      w: wallT,
      d: ROOM3_D / 2 - gateHalf + 0.4,
      h: 4.0,
      color: 0x6d3b68,
      trimColor: 0x34d399,
    },
    // Room 3 North split around x = [r3CenterX - 4.5, r3CenterX + 4.5] for FINAL ESCAPE DOOR
    {
      x: r3CenterX - gateHalf - (ROOM3_W / 2 - gateHalf) / 2,
      z: r3NorthZ,
      w: ROOM3_W / 2 - gateHalf + 0.4,
      d: wallT,
      h: 4.0,
      color: 0x6d3b68,
      trimColor: 0x34d399,
    },
    {
      x: r3CenterX + gateHalf + (ROOM3_W / 2 - gateHalf) / 2,
      z: r3NorthZ,
      w: ROOM3_W / 2 - gateHalf + 0.4,
      d: wallT,
      h: 4.0,
      color: 0x6d3b68,
      trimColor: 0x34d399,
    },
    // Room 3 Interior Columns flanking the Grand Vault Centerpiece
    { x: r3CenterX - 6.8, z: r2CenterZ + 4.8, w: 2.4, d: 2.4, h: 3.4, color: 0x3b2f63, trimColor: 0xfde047, style: 'pillar' },
    { x: r3CenterX + 6.8, z: r2CenterZ + 4.8, w: 2.4, d: 2.4, h: 3.4, color: 0x3b2f63, trimColor: 0xfde047, style: 'pillar' },

    // --- FAR-END ESCAPE EXTRACTION TERRACE CURB WALLS (North of Room 3) ---
    { x: r3CenterX, z: terraceNorthZ, w: ROOM3_W + wallT, d: wallT, h: 1.4, color: 0x1e3a5f, trimColor: 0x34d399 },
    { x: r3WestX, z: terraceCenterZ, w: wallT, d: TERRACE_D + wallT, h: 1.4, color: 0x1e3a5f, trimColor: 0x34d399 },
    { x: r3EastX, z: terraceCenterZ, w: wallT, d: TERRACE_D + wallT, h: 1.4, color: 0x1e3a5f, trimColor: 0x34d399 },
  ];

  const allWalls = [...interiorRoom1Walls, ...perimeterAndComplexWalls];

  // Separate Room 1 non-target loot from the Grand Target Centerpiece (Target moves to Room 3!)
  const rawScaledLoot = raw.loot.map((l) => ({
    ...l,
    x: Number((l.x * S).toFixed(2)),
    z: Number((l.z * S).toFixed(2)),
  }));
  const targetTemplate = rawScaledLoot.find((l) => l.kind === 'target');
  const room1Loot = rawScaledLoot.filter((l) => l.kind !== 'target');

  const room2Loot: LevelDef['loot'] = [
    { id: 'r2-gold-1', x: -11.8, z: r2CenterZ - 7.5, kind: 'goldbar', value: 450 },
    { id: 'r2-gem-1', x: 10.5, z: r2CenterZ - 8.0, kind: 'gem', value: 650 },
    { id: 'r2-coin-1', x: -12.0, z: r2CenterZ + 1.5, kind: 'coin', value: 250 },
    { id: 'r2-gold-2', x: 1.5, z: r2CenterZ + 8.0, kind: 'goldbar', value: 450 },
  ];

  const room3Loot: LevelDef['loot'] = [
    {
      id: targetTemplate?.id ?? 'final-target',
      x: r3CenterX,
      z: r2CenterZ + 1.2,
      kind: 'target',
      value: targetTemplate?.value ?? 1800,
      label: raw.targetName,
    },
    { id: 'r3-gem-1', x: r3CenterX - 9.5, z: r2CenterZ - 6.5, kind: 'gem', value: 750 },
    { id: 'r3-gem-2', x: r3CenterX + 9.5, z: r2CenterZ + 7.2, kind: 'gem', value: 750 },
    { id: 'r3-gold-1', x: r3CenterX - 9.5, z: r2CenterZ + 7.2, kind: 'goldbar', value: 550 },
  ];

  const allLoot = [...room1Loot, ...room2Loot, ...room3Loot];

  // Room 1 Cash Goal is strictly achievable inside Room 1!
  const r1LootSum = room1Loot.reduce((acc, item) => acc + item.value, 0);
  const computedCashGoal = Math.max(400, Math.round((r1LootSum * 0.56) / 50) * 50);

  // Terminals split cleanly across Room 1, Room 2, and Room 3
  const room1Terminals: LevelDef['terminals'] =
    raw.terminals.length > 0
      ? raw.terminals.map((t) => ({
          ...t,
          x: Number((t.x * S).toFixed(2)),
          z: Number((t.z * S).toFixed(2)),
        }))
      : [
          {
            id: 'r1-gate-terminal',
            x: Number((r1HalfW * 0.36).toFixed(2)),
            z: Number((-r1HalfD * 0.36).toFixed(2)),
            label: 'Room 1 Gate Panel',
          },
        ];

  const room2Terminals: LevelDef['terminals'] = [
    {
      id: 'r2-vault-terminal',
      x: 8.5,
      z: Number((r2CenterZ - 7.0).toFixed(2)),
      label: 'Room 2 Vault Override',
    },
  ];

  const room3Terminals: LevelDef['terminals'] = [
    {
      id: 'r3-escape-terminal',
      x: Number((r3CenterX + 8.5).toFixed(2)),
      z: Number((r2CenterZ - 6.5).toFixed(2)),
      label: 'Final Escape Lock',
    },
  ];

  const allTerminals = [...room1Terminals, ...room2Terminals, ...room3Terminals];

  // Progressive guard speed scaling for Room 2 & Room 3
  const tierBoost = 1 + Math.min(0.45, (raw.id - 1) * 0.012);
  const room1Guards = raw.guards.map((g) => ({
    ...g,
    waypoints: g.waypoints.map((wp) => ({
      x: Number((wp.x * S).toFixed(2)),
      z: Number((wp.z * S).toFixed(2)),
    })),
    speed: Number((g.speed * 1.15).toFixed(2)),
    chaseSpeed: Number((g.chaseSpeed * 1.15).toFixed(2)),
    viewRange: Number((g.viewRange * 1.18).toFixed(2)),
  }));

  const room2Guards: LevelDef['guards'] = [
    {
      id: 'r2-guard-west',
      waypoints: [
        { x: -13.0, z: r2CenterZ - 7.8 },
        { x: -2.0, z: r2CenterZ - 7.8 },
        { x: -2.0, z: r2CenterZ + 7.0 },
        { x: -13.0, z: r2CenterZ + 7.0 },
      ],
      speed: Number((3.6 * tierBoost).toFixed(2)),
      chaseSpeed: Number((6.4 * tierBoost).toFixed(2)),
      viewRange: 10.5,
      viewAngle: 64,
      pauseAtWaypoints: 0.7,
    },
    {
      id: 'r2-guard-east',
      waypoints: [
        { x: 12.5, z: r2CenterZ - 7.5 },
        { x: 12.5, z: r2CenterZ + 7.5 },
        { x: 1.5, z: r2CenterZ + 7.5 },
        { x: 1.5, z: r2CenterZ - 7.5 },
      ],
      speed: Number((3.8 * tierBoost).toFixed(2)),
      chaseSpeed: Number((6.6 * tierBoost).toFixed(2)),
      viewRange: 10.8,
      viewAngle: 64,
      pauseAtWaypoints: 0.6,
    },
  ];

  const room3Guards: LevelDef['guards'] = [
    {
      id: 'r3-guard-1',
      waypoints: [
        { x: r3CenterX - 9.2, z: r2CenterZ - 7.2 },
        { x: r3CenterX + 9.2, z: r2CenterZ - 7.2 },
        { x: r3CenterX + 9.2, z: r2CenterZ + 7.8 },
        { x: r3CenterX - 9.2, z: r2CenterZ + 7.8 },
      ],
      speed: Number((4.0 * tierBoost).toFixed(2)),
      chaseSpeed: Number((6.9 * tierBoost).toFixed(2)),
      viewRange: 11.2,
      viewAngle: 66,
      pauseAtWaypoints: 0.55,
    },
    {
      id: 'r3-guard-2',
      waypoints: [
        { x: r3CenterX + 9.2, z: r2CenterZ + 7.8 },
        { x: r3CenterX - 9.2, z: r2CenterZ + 7.8 },
        { x: r3CenterX - 9.2, z: r2CenterZ - 7.2 },
        { x: r3CenterX + 9.2, z: r2CenterZ - 7.2 },
      ],
      speed: Number((3.85 * tierBoost).toFixed(2)),
      chaseSpeed: Number((6.8 * tierBoost).toFixed(2)),
      viewRange: 10.6,
      viewAngle: 62,
      pauseAtWaypoints: 0.65,
    },
  ];

  const allGuards = [...room1Guards, ...room2Guards, ...room3Guards];

  // Cameras across Rooms 1, 2, 3
  const room1Cameras = raw.cameras.map((c) => ({
    ...c,
    x: Number((c.x * S).toFixed(2)),
    z: Number((c.z * S).toFixed(2)),
    range: Number((c.range * 1.18).toFixed(2)),
  }));

  const room2Cameras: LevelDef['cameras'] = [
    {
      id: 'r2-cam-1',
      x: 0,
      z: r2NorthZ + 0.9,
      baseYaw: 0,
      sweepAngle: 0.72,
      sweepSpeed: 0.85,
      range: 11.5,
      fovDeg: 52,
      terminalId: 'r2-vault-terminal',
    },
  ];

  const room3Cameras: LevelDef['cameras'] = [
    {
      id: 'r3-cam-1',
      x: r3EastX - 1.1,
      z: r2CenterZ,
      baseYaw: -Math.PI / 2,
      sweepAngle: 0.68,
      sweepSpeed: 0.95,
      range: 11.5,
      fovDeg: 52,
      terminalId: 'r3-escape-terminal',
    },
  ];

  const allCameras = [...room1Cameras, ...room2Cameras, ...room3Cameras];

  // Lasers across Room 1 + Corridor 1 + Corridor 2
  const room1Lasers = raw.lasers.map((las) => ({
    ...las,
    x1: Number((las.x1 * S).toFixed(2)),
    z1: Number((las.z1 * S).toFixed(2)),
    x2: Number((las.x2 * S).toFixed(2)),
    z2: Number((las.z2 * S).toFixed(2)),
  }));

  const room2Lasers: LevelDef['lasers'] = [
    {
      id: 'corr1-laser',
      x1: -gateHalf + 0.5,
      z1: corr1CenterZ,
      x2: gateHalf - 0.5,
      z2: corr1CenterZ,
      cycleOn: 2.1,
      cycleOff: 2.4,
      phaseOffset: 0.4,
      terminalId: room1Terminals[0]?.id,
    },
  ];

  const room3Lasers: LevelDef['lasers'] = [
    {
      id: 'corr2-laser',
      x1: corr2CenterX,
      z1: r2CenterZ - gateHalf + 0.5,
      x2: corr2CenterX,
      z2: r2CenterZ + gateHalf - 0.5,
      cycleOn: 2.0,
      cycleOff: 2.3,
      phaseOffset: 0.9,
      terminalId: 'r2-vault-terminal',
    },
  ];

  const allLasers = [...room1Lasers, ...room2Lasers, ...room3Lasers];

  // Hiding Spots across all 3 Rooms & Both Corridors
  const allHidingSpots: LevelDef['hidingSpots'] = [
    ...raw.hidingSpots.map((h) => ({
      ...h,
      x: Number((h.x * S).toFixed(2)),
      z: Number((h.z * S).toFixed(2)),
      radius: Number((h.radius * 1.16).toFixed(2)),
    })),
    { id: 'corr1-cover', x: -2.6, z: Number((corr1CenterZ + 3.8).toFixed(2)), radius: 1.8, style: 'crate' },
    { id: 'r2-hide-1', x: -13.5, z: Number((r2CenterZ - 1.5).toFixed(2)), radius: 1.95, style: 'alcove' },
    { id: 'r2-hide-2', x: 1.8, z: Number((r2CenterZ - 8.5).toFixed(2)), radius: 1.95, style: 'bush' },
    { id: 'corr2-cover', x: Number((corr2CenterX - 3.6).toFixed(2)), z: Number((r2CenterZ - 2.6).toFixed(2)), radius: 1.8, style: 'crate' },
    { id: 'r3-hide-1', x: Number((r3CenterX - 10.2).toFixed(2)), z: Number((r2CenterZ - 0.5).toFixed(2)), radius: 1.95, style: 'alcove' },
    { id: 'r3-hide-2', x: Number((r3CenterX + 10.2).toFixed(2)), z: Number((r2CenterZ + 2.5).toFixed(2)), radius: 1.95, style: 'alcove' },
  ];

  // Rich Decorative Props for Room 1, Room 2, and Room 3
  const allDecor: LevelDef['decor'] = [
    ...raw.decor.map((d) => ({
      ...d,
      x: Number((d.x * S).toFixed(2)),
      z: Number((d.z * S).toFixed(2)),
      w: d.w ? Number((d.w * S).toFixed(2)) : undefined,
      d: d.d ? Number((d.d * S).toFixed(2)) : undefined,
    })),
    // Room 2 ornate carpet & glowing lamps
    { kind: 'carpet', x: 0, z: r2CenterZ, w: 18, d: 10, color: 0x312e81 },
    { kind: 'lamp', x: -14.5, z: r2NorthZ + 2.0 },
    { kind: 'lamp', x: 14.5, z: r2NorthZ + 2.0 },
    { kind: 'lamp', x: -14.5, z: r2SouthZ - 2.0 },
    { kind: 'lamp', x: 14.5, z: r2SouthZ - 2.0 },
    // Room 3 grand royal carpet & dramatic lamps
    { kind: 'carpet', x: r3CenterX, z: r2CenterZ + 1.0, w: 14, d: 12, color: 0x7f1d1d },
    { kind: 'lamp', x: r3WestX + 2.4, z: r3NorthZ + 2.2 },
    { kind: 'lamp', x: r3EastX - 2.4, z: r3NorthZ + 2.2 },
    { kind: 'lamp', x: r3WestX + 2.4, z: r3SouthZ - 2.2 },
    { kind: 'lamp', x: r3EastX - 2.4, z: r3SouthZ - 2.2 },
  ];

  const spawnScaled = {
    x: Number(THREE.MathUtils.clamp(raw.spawn.x * S, -r1HalfW + 3.5, r1HalfW - 3.5).toFixed(2)),
    z: Number(THREE.MathUtils.clamp(raw.spawn.z * S, -r1HalfD + 5.5, r1HalfD - 3.5).toFixed(2)),
  };

  // Golden Key sits safely in Room 2!
  const keyPos = { x: -9.5, z: Number((r2CenterZ - 5.2).toFixed(2)) };

  // Final Escape Zone sits at the FAR END of the entire complex (Terrace North of Room 3)
  const escapeX = r3CenterX;
  const escapeZ = Number((r3NorthZ - 9.2).toFixed(2));

  const rooms: RoomZoneInfo[] = [
    { id: 1, name: `Room 1 · ${raw.name}`, x: 0, z: 0, w: r1W, d: r1D, unlocked: true },
    { id: 2, name: 'Room 2 · Vault Security Annex', x: 0, z: r2CenterZ, w: ROOM2_W, d: ROOM2_D, unlocked: false },
    {
      id: 3,
      name: raw.id === 36 ? 'Room 3 · Grand Final Escape Sanctum' : 'Room 3 · Final Escape Chamber',
      x: r3CenterX,
      z: r2CenterZ,
      w: ROOM3_W,
      d: ROOM3_D,
      unlocked: false,
    },
  ];

  const corridors = [
    { x: 0, z: corr1CenterZ, w: CORRIDOR_WIDTH, d: CORRIDOR_LEN },
    { x: corr2CenterX, z: r2CenterZ, w: CORRIDOR_LEN, d: CORRIDOR_WIDTH },
  ];

  const terrace = { x: r3CenterX, z: terraceCenterZ, w: ROOM3_W, d: TERRACE_D };
  const mapMinX = Math.min(-r1HalfW, -r2HalfW) - 1;
  const mapMaxX = Math.max(r1HalfW, r3EastX) + 1;
  const mapMinZ = terraceNorthZ - 1;
  const mapMaxZ = r1HalfD + 1;

  const room2Theme = ROOM2_THEMES[(raw.id - 1) % ROOM2_THEMES.length];
  const room3Theme = ROOM3_THEMES[(raw.id + 1) % ROOM3_THEMES.length];

  const expanded: LevelDef = {
    ...raw,
    width: r1W,
    depth: r1D,
    parTimeSec: Math.round(raw.parTimeSec * 1.95) + 35,
    spawn: spawnScaled,
    keyPos,
    cashGoal: computedCashGoal,
    escapeZone: {
      x: escapeX,
      z: escapeZ,
      radius: 4.3,
      vanYaw: Math.PI,
    },
    cruiserPos: {
      x: Number((r3EastX - 5.2).toFixed(2)),
      z: Number((terraceNorthZ + 4.2).toFixed(2)),
      yaw: Math.PI * 0.72,
    },
    walls: allWalls,
    loot: allLoot,
    hidingSpots: allHidingSpots,
    guards: allGuards,
    cameras: allCameras,
    lasers: allLasers,
    terminals: allTerminals,
    decor: allDecor,
  };

  return {
    level: expanded,
    room1HalfW: r1HalfW,
    room1HalfD: r1HalfD,
    room2CenterZ: r2CenterZ,
    room3CenterX: r3CenterX,
    room2Theme,
    room3Theme,
    rooms,
    corridors,
    gate1Pos: { x: 0, z: -r1HalfD, w: CORRIDOR_WIDTH },
    gate2Pos: { x: r2HalfW, z: r2CenterZ, w: CORRIDOR_WIDTH },
    escapeDoorPos: { x: r3CenterX, z: r3NorthZ, w: CORRIDOR_WIDTH },
    terrace,
    mapMinX,
    mapMaxX,
    mapMinZ,
    mapMaxZ,
    room1Terminals,
    room2Terminals,
    room3Terminals,
    room1GuardCount: room1Guards.length,
    room2GuardCount: room2Guards.length,
    room1CameraCount: room1Cameras.length,
    room2CameraCount: room2Cameras.length,
    room1LaserCount: room1Lasers.length,
    room2LaserCount: room2Lasers.length,
    room1LootCount: room1Loot.length,
    room2LootCount: room2Loot.length,
  };
}

function normalizeAngle(a: number): number {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

function lerpAngle(current: number, target: number, t: number): number {
  const diff = normalizeAngle(target - current);
  return current + diff * t;
}

function segmentIntersectsBox(
  x1: number,
  z1: number,
  x2: number,
  z2: number,
  box: WallBox
): boolean {
  const minX = box.x - box.w / 2;
  const maxX = box.x + box.w / 2;
  const minZ = box.z - box.d / 2;
  const maxZ = box.z + box.d / 2;

  let t0 = 0;
  let t1 = 1;
  const dx = x2 - x1;
  const dz = z2 - z1;

  const clip = (p: number, q: number): boolean => {
    if (Math.abs(p) < 1e-6) return q >= 0;
    const r = q / p;
    if (p < 0) {
      if (r > t1) return false;
      if (r > t0) t0 = r;
    } else {
      if (r < t0) return false;
      if (r < t1) t1 = r;
    }
    return true;
  };

  if (
    clip(-dx, x1 - minX) &&
    clip(dx, maxX - x1) &&
    clip(-dz, z1 - minZ) &&
    clip(dz, maxZ - z1)
  ) {
    return t0 <= t1;
  }
  return false;
}

function distPointToSegment(
  px: number,
  pz: number,
  x1: number,
  z1: number,
  x2: number,
  z2: number
): number {
  const dx = x2 - x1;
  const dz = z2 - z1;
  const lenSq = dx * dx + dz * dz;
  if (lenSq < 1e-6) return Math.hypot(px - x1, pz - z1);
  const t = THREE.MathUtils.clamp(((px - x1) * dx + (pz - z1) * dz) / lenSq, 0, 1);
  return Math.hypot(px - (x1 + t * dx), pz - (z1 + t * dz));
}

export class RoberyWinnerEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private isSoftwareGl: boolean;
  private maxAnisotropy: number;

  private worldGroup = new THREE.Group();
  private levelGroup = new THREE.Group();
  private particleGroup = new THREE.Group();
  private envTexture: THREE.Texture | null = null;

  private keyLight!: THREE.DirectionalLight;
  private hemiLight!: THREE.HemisphereLight;
  private rimLight!: THREE.DirectionalLight;

  private frameId = 0;
  private destroyed = false;
  private lastTimeMs = 0;
  private elapsedClock = 0;
  private hudEmitAccum = 0;

  // Game Mode & Multi-Room Complex Layout State
  private mode: 'showcase' | 'playing' | 'paused' | 'ended' = 'showcase';
  private currentLevel: LevelDef = LEVELS[0];
  private mapMinX = -30;
  private mapMaxX = 64;
  private mapMinZ = -90;
  private mapMaxZ = 30;
  private room1HalfD = 20;
  private room2CenterZ = -50;
  private room3CenterX = 49;
  private rooms: RoomZoneInfo[] = [];
  private corridors: Array<{ x: number; z: number; w: number; d: number }> = [];
  private escapeCourtyard = { x: 49, z: -72, w: ROOM3_W, d: TERRACE_D };

  // Admin & Wallet Settings
  private guardSpeedMultiplier = 1.0;
  private playerSpeedMultiplier = 1.0;
  private guardVisionMultiplier = 1.0;
  private lootMultiplier = 1;
  private securitySystemsEnabled = true;
  private lightingMode: VenueLightingMode = 'vibrant';
  private walletRupees = 0;

  // Entities
  private thiefRig: ThiefRig | null = null;
  private escapeArrow: THREE.Group | null = null;
  private gate1Rig: RoomBulkheadRig | null = null;
  private gate2Rig: RoomBulkheadRig | null = null;
  private escapeGateRig: EscapeGateRig | null = null;
  private keyRig: KeyRig | null = null;
  private getawayRig: GetawayVanRig | null = null;
  private cruiserRig: PoliceCruiserRig | null = null;
  private guards: GuardRuntime[] = [];
  private cameras: CameraRuntime[] = [];
  private lasers: LaserRuntime[] = [];
  private terminals: TerminalRuntime[] = [];
  private trickStations: TrickStationRuntime[] = [];
  private insiders: InsiderRuntime[] = [];
  private loots: LootRuntime[] = [];
  private particles: SparkParticle[] = [];

  // Gates, Sequential 3-Room Tasks & Progression
  private gate1Pos = { x: 0, z: -20, w: CORRIDOR_WIDTH };
  private gate2Pos = { x: 17, z: -50, w: CORRIDOR_WIDTH };
  private escapeDoorPos = { x: 49, z: -62, w: CORRIDOR_WIDTH };
  private keyPos = { x: -9.5, z: -55 };
  private cashGoal = 1000;
  private hasCash = false;
  private hasKey = false;
  private evadesDone = 0;
  private evadesRequired = 3;
  private distractionsDone = 0;
  private distractionsRequired = 2;
  private terminalsRequired = 3;
  private tricksCompleted = 0;
  private insidersPaid = 0;

  private room2Unlocked = false;
  private room3Unlocked = false;
  private doorOpen = false;
  private gate1OpenAngle = 0;
  private gate2OpenAngle = 0;
  private doorOpenAngle = 0;
  private lockedDoorNoticeCooldown = 0;
  private currentRoomId: 1 | 2 | 3 = 1;
  private roomTransitionBanner: string | null = null;
  private roomTransitionTimer = 0;
  private finaleFireworkAccum = 0;

  // Player Tools & Active Distraction/Deception Effects
  private toolInventory: ToolInventory = { ...DEFAULT_TOOLS };
  private decoyRig: NoiseDecoyRig | null = null;
  private decoyPos: { x: number; z: number } | null = null;
  private decoyTimer = 0;
  private decoyRadius = 24;
  private decoyIsCoin = false;
  private coinCooldown = 0;
  private smokeTimer = 0;
  private smokeGroup: THREE.Group | null = null;
  private empTimer = 0;
  private empWaveMesh: THREE.Mesh | null = null;
  private empWaveProgress = 0;
  private turboTimer = 0;
  private turboSparkAccum = 0;
  private holoRig: HoloCloneRig | null = null;
  private holoPos: { x: number; z: number } | null = null;
  private holoDir = { x: 0, z: 1 };
  private holoTimer = 0;
  private holoWalkPhase = 0;
  private disguiseTimer = 0;
  private fakeCallRig: FakeCallBeaconRig | null = null;
  private fakeCallPos: { x: number; z: number } | null = null;
  private fakeCallTimer = 0;

  // Player Physics & Stealth State
  private playerX = 0;
  private playerZ = 0;
  private playerYaw = 0;
  private walkPhase = 0;
  private stepTimer = 0;
  private stamina = 100;
  private suspicion = 0;
  private alertPhase: AlertPhase = 'clear';
  private alertCooldown = 0;
  private timesSpotted = 0;
  private lootValue = 0;
  private totalLootValue = 0;
  private lootCollectedCount = 0;
  private hasTarget = false;
  private levelElapsedSec = 0;
  private isHidden = false;
  private nearHidingSpot = false;
  private nearTerminalLabel: string | null = null;
  private currentHackProgress = 0;
  private nearTrickStation: HudSnapshot['nearTrickStation'] = null;
  private nearInsider: HudSnapshot['nearInsider'] = null;
  private statusBanner: string | null = null;
  private statusBannerTimer = 0;
  private shakeIntensity = 0;
  private dustAccum = 0;

  // Input State (PC Keyboard + Mobile Touch + Mouse Camera)
  private keys = new Set<string>();
  private touchMoveX = 0;
  private touchMoveZ = 0;
  private touchSneakToggle = false;
  private touchDashHeld = false;
  private touchActionHeld = false;
  private manualHideToggle = false;

  // Interactive Mouse & Scroll Wheel Camera State
  private camYaw = 0;
  private camYawTarget = 0;
  private camPitch = 0.84; // Radians from horizontal (~48° isometric default)
  private camPitchTarget = 0.84;
  private camDistance = 24.5;
  private camDistanceTarget = 24.5;
  private mouseNormX = 0;
  private mouseNormY = 0;
  private mouseLookX = 0;
  private mouseLookY = 0;
  private isDraggingCamera = false;
  private dragPointerId: number | null = null;
  private lastPointerX = 0;
  private lastPointerY = 0;

  // Shared particle geometry
  private sparkGeo = new THREE.OctahedronGeometry(0.11, 0);
  private dustGeo = new THREE.SphereGeometry(0.12, 6, 6);

  constructor(container: HTMLElement, callbacks: EngineCallbacks) {
    this.container = container;
    this.callbacks = callbacks;

    this.isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.32;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2)
    );
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.maxAnisotropy = this.renderer.capabilities.getMaxAnisotropy();

    const width = Math.max(container.clientWidth, 1);
    const height = Math.max(container.clientHeight, 1);
    this.renderer.setSize(width, height);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(48, width / height, 0.2, 360);
    this.camera.position.set(-22, 24, 30);
    this.camera.lookAt(0, 0, 0);

    // Studio Environment Reflections via RoomEnvironment
    const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.envTexture = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environment = this.envTexture;
    pmremGenerator.dispose();

    // Vibrant 3-Point Realistic Studio Lighting Rig
    this.hemiLight = new THREE.HemisphereLight(0xa5f3fc, 0x3b2f63, 1.38);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xfff3d6, 1.78);
    this.keyLight.position.set(18, 36, 20);
    this.keyLight.castShadow = !this.isSoftwareGl;
    this.keyLight.shadow.mapSize.width = 1024;
    this.keyLight.shadow.mapSize.height = 1024;
    this.keyLight.shadow.camera.near = 2;
    this.keyLight.shadow.camera.far = 115;
    const d = 38;
    this.keyLight.shadow.camera.left = -d;
    this.keyLight.shadow.camera.right = d;
    this.keyLight.shadow.camera.top = d;
    this.keyLight.shadow.camera.bottom = -d;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.02;
    this.scene.add(this.keyLight);
    this.scene.add(this.keyLight.target);

    this.rimLight = new THREE.DirectionalLight(0xf472b6, 0.8);
    this.rimLight.position.set(-22, 18, -24);
    this.scene.add(this.rimLight);

    this.scene.add(this.worldGroup);
    this.worldGroup.add(this.levelGroup);
    this.worldGroup.add(this.particleGroup);

    // Build initial showcase level
    this.buildLevel(LEVELS[0]);
    this.mode = 'showcase';

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    // Event Listeners
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('pointerdown', this.handlePointerDown);
    window.addEventListener('pointermove', this.handlePointerMove);
    window.addEventListener('pointerup', this.handlePointerUp);
    window.addEventListener('pointercancel', this.handlePointerUp);
    window.addEventListener('wheel', this.handleWheel, { passive: false });
    this.renderer.domElement.addEventListener('contextmenu', this.handleContextMenu);
    this.renderer.domElement.addEventListener('webglcontextlost', this.handleContextLost);
    this.renderer.domElement.addEventListener('webglcontextrestored', this.handleContextRestored);

    this.lastTimeMs = performance.now();
    this.scheduleNextFrame();
  }

  public setShowcaseMode(): void {
    this.mode = 'showcase';
    this.clearInputs();
    this.buildLevel(LEVELS[0]);
    soundEngine.setMusicMode('menu');
  }

  public setGuardSpeedMultiplier(mult: number): void {
    this.guardSpeedMultiplier = THREE.MathUtils.clamp(mult, 0.7, 1.5);
  }

  public setWalletRupees(rupees: number): void {
    this.walletRupees = Math.max(0, Math.floor(rupees || 0));
    if (this.mode === 'playing') {
      this.emitHud();
    }
  }

  public applyAdminSettings(settings: GlobalGameSettings): void {
    this.guardSpeedMultiplier = THREE.MathUtils.clamp(settings.guardSpeedMultiplier, 0.7, 1.5);
    this.playerSpeedMultiplier = THREE.MathUtils.clamp(settings.playerSpeedMultiplier, 0.85, 1.6);
    this.guardVisionMultiplier = THREE.MathUtils.clamp(settings.guardVisionMultiplier, 0.65, 1.4);
    this.lootMultiplier = Math.max(1, Math.min(5, Math.round(settings.lootMultiplier)));
    this.securitySystemsEnabled = settings.securitySystemsEnabled;
    this.lightingMode = settings.lightingMode;
    this.applySceneLighting(this.currentLevel);
  }

  private applySceneLighting(level: LevelDef): void {
    if (this.lightingMode === 'neon') {
      this.scene.background = new THREE.Color(0x1e1348);
      this.scene.fog = new THREE.FogExp2(0x1e1348, 0.0052);
      this.hemiLight.color.setHex(0x67e8f9);
      this.hemiLight.groundColor.setHex(0x701a75);
      this.keyLight.color.setHex(0xfde047);
      this.rimLight.color.setHex(0xf472b6);
    } else if (this.lightingMode === 'sunset') {
      this.scene.background = new THREE.Color(0x3b1d4a);
      this.scene.fog = new THREE.FogExp2(0x3b1d4a, 0.005);
      this.hemiLight.color.setHex(0xfdba74);
      this.hemiLight.groundColor.setHex(0x4c1d45);
      this.keyLight.color.setHex(0xfef08a);
      this.rimLight.color.setHex(0xfb7185);
    } else if (this.lightingMode === 'midnight') {
      this.scene.background = new THREE.Color(0x0f172a);
      this.scene.fog = new THREE.FogExp2(0x0f172a, 0.0062);
      this.hemiLight.color.setHex(0x7dd3fc);
      this.hemiLight.groundColor.setHex(0x1e293b);
      this.keyLight.color.setHex(0xe0f2fe);
      this.rimLight.color.setHex(0x818cf8);
    } else {
      this.scene.background = new THREE.Color(0x1a2752);
      this.scene.fog = new THREE.FogExp2(0x1a2752, 0.0048);
      this.hemiLight.color.setHex(0xbae6fd);
      this.hemiLight.groundColor.setHex(0x3b2f63);
      this.keyLight.color.setHex(level.keyLightColor || 0xfff3d6);
      this.rimLight.color.setHex(0xf472b6);
    }
  }

  public startLevel(levelId: number): void {
    const found = LEVELS.find((l) => l.id === levelId) || LEVELS[0];
    this.clearInputs();
    this.buildLevel(found);
    this.mode = 'playing';
    soundEngine.setMusicMode('stealth');
    this.triggerRoomTransition(`ENTERING ROOM 1 · ${found.name.toUpperCase()}`);
    this.showBanner(
      found.id === 36
        ? 'FINAL ESCAPE MISSION! Complete all 3 Connected Rooms to unlock the Far-End Escape Terrace!'
        : `TASK 1 (Room 1): Collect $${this.cashGoal.toLocaleString()} Cash, hack Security & outsmart Police to unlock Room 2!`,
      5.2
    );
    this.emitHud();
  }

  public setToolInventory(inv: ToolInventory): void {
    this.toolInventory = {
      decoy: Math.max(0, Math.floor(inv.decoy || 0)),
      smoke: Math.max(0, Math.floor(inv.smoke || 0)),
      emp: Math.max(0, Math.floor(inv.emp || 0)),
      turbo: Math.max(0, Math.floor(inv.turbo || 0)),
      holo: Math.max(0, Math.floor(inv.holo || 0)),
    };
    if (this.mode === 'playing') {
      this.emitHud();
    }
  }

  private triggerRoomTransition(title: string): void {
    this.roomTransitionBanner = title;
    this.roomTransitionTimer = 2.8;
  }

  private clearDecoyEffect(): void {
    if (this.decoyRig) {
      this.levelGroup.remove(this.decoyRig.root);
      this.decoyRig.root.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          m.geometry?.dispose();
          if (Array.isArray(m.material)) m.material.forEach((mat) => mat.dispose());
          else m.material?.dispose();
        }
      });
      this.decoyRig = null;
    }
    this.decoyPos = null;
    this.decoyTimer = 0;
    this.decoyIsCoin = false;
  }

  private clearSmokeEffect(): void {
    if (this.smokeGroup) {
      this.levelGroup.remove(this.smokeGroup);
      this.smokeGroup.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          m.geometry?.dispose();
          if (Array.isArray(m.material)) m.material.forEach((mat) => mat.dispose());
          else m.material?.dispose();
        }
      });
      this.smokeGroup = null;
    }
    this.smokeTimer = 0;
  }

  private clearEmpWave(): void {
    if (this.empWaveMesh) {
      this.levelGroup.remove(this.empWaveMesh);
      this.empWaveMesh.geometry.dispose();
      (this.empWaveMesh.material as THREE.Material).dispose();
      this.empWaveMesh = null;
    }
    this.empWaveProgress = 0;
  }

  private clearHoloEffect(): void {
    if (this.holoRig) {
      this.levelGroup.remove(this.holoRig.root);
      this.holoRig.root.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          m.geometry?.dispose();
          if (Array.isArray(m.material)) m.material.forEach((mat) => mat.dispose());
          else m.material?.dispose();
        }
      });
      this.holoRig = null;
    }
    this.holoPos = null;
    this.holoTimer = 0;
    this.holoWalkPhase = 0;
  }

  private clearFakeCallEffect(): void {
    if (this.fakeCallRig) {
      this.levelGroup.remove(this.fakeCallRig.root);
      this.fakeCallRig.root.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          m.geometry?.dispose();
          if (Array.isArray(m.material)) m.material.forEach((mat) => mat.dispose());
          else m.material?.dispose();
        }
      });
      this.fakeCallRig = null;
    }
    this.fakeCallPos = null;
    this.fakeCallTimer = 0;
  }

  private spawnLureAtPlayerFront(durationSec: number, radius: number, isCoin: boolean): number {
    this.clearDecoyEffect();
    const throwDist = isCoin ? 4.8 : 5.2;
    const rawX = this.playerX + Math.sin(this.playerYaw) * throwDist;
    const rawZ = this.playerZ + Math.cos(this.playerYaw) * throwDist;
    const clamped = this.resolveCircleWalls(rawX, rawZ, 0.7);
    const rig = createNoiseDecoyModel(isCoin);
    rig.root.position.set(clamped.x, 0, clamped.z);
    this.levelGroup.add(rig.root);

    this.decoyRig = rig;
    this.decoyPos = { x: clamped.x, z: clamped.z };
    this.decoyTimer = durationSec;
    this.decoyRadius = radius;
    this.decoyIsCoin = isCoin;

    let luredCount = 0;
    this.guards.forEach((g) => {
      g.distractedByCurrentLure = false;
      if (g.stunTimer > 0) return;
      const dist = Math.hypot(g.x - clamped.x, g.z - clamped.z);
      if (dist <= radius) {
        g.state = 'suspicious';
        g.targetX = clamped.x;
        g.targetZ = clamped.z;
        g.distractedByCurrentLure = true;
        luredCount += 1;
      }
    });

    this.spawnBurst(clamped.x, 0.5, clamped.z, isCoin ? 0xfde047 : 0x22d3ee, isCoin ? 10 : 18);
    return luredCount;
  }

  private isRoomTerminalsHacked(roomId: 1 | 2 | 3): boolean {
    if (!this.securitySystemsEnabled) return true;
    const roomTerms = this.terminals.filter((t) => t.roomId === roomId);
    if (roomTerms.length === 0) return true;
    if (roomId === 1) {
      // Room 1 requires at least 1 hacked terminal (so big legacy levels stay snappy!)
      return roomTerms.some((t) => t.hacked);
    }
    return roomTerms.every((t) => t.hacked);
  }

  private getTerminalsHackedCount(): number {
    let count = 0;
    for (let i = 0; i < this.terminals.length; i++) {
      if (this.terminals[i].hacked) count += 1;
    }
    return count;
  }

  private checkSequentialProgression(): void {
    // TASK 1 (Room 1): Cash Goal + Room 1 Terminal + >=1 Police Evade/Distraction -> Unlocks Bulkhead Gate 1 & Room 2!
    if (!this.room2Unlocked) {
      const r1TermOk = this.isRoomTerminalsHacked(1);
      const r1StealthOk = this.evadesDone + this.distractionsDone >= 1;
      if (this.hasCash && r1TermOk && r1StealthOk) {
        this.room2Unlocked = true;
        if (this.rooms[1]) this.rooms[1].unlocked = true;
        soundEngine.playDoorUnlock();
        this.spawnBurst(this.gate1Pos.x, 2.2, this.gate1Pos.z, 0x38bdf8, 24);
        this.spawnBurst(this.gate1Pos.x, 2.5, this.gate1Pos.z, 0x34d399, 18);
        this.showBanner(
          'TASK 1 COMPLETE! Room 2 Gate OPEN — travel North down Corridor 1 to the Vault Annex!',
          5.0
        );
      }
    }

    // TASK 2 (Room 2): Room 2 Unlocked + Golden Key + Room 2 Vault Terminal + Police Evade & Distraction Goals -> Unlocks Bulkhead Gate 2 & Room 3!
    if (this.room2Unlocked && !this.room3Unlocked) {
      const r2TermOk = this.isRoomTerminalsHacked(2);
      const evadesReady = this.evadesDone >= this.evadesRequired;
      const distractionsReady = this.distractionsDone >= this.distractionsRequired;
      if (this.hasKey && r2TermOk && evadesReady && distractionsReady) {
        this.room3Unlocked = true;
        if (this.rooms[2]) this.rooms[2].unlocked = true;
        soundEngine.playDoorUnlock();
        this.spawnBurst(this.gate2Pos.x, 2.2, this.gate2Pos.z, 0xf5b82e, 24);
        this.spawnBurst(this.gate2Pos.x, 2.5, this.gate2Pos.z, 0x34d399, 18);
        this.showBanner(
          'TASK 2 COMPLETE! Room 3 Gate OPEN — travel East across Corridor 2 to the Final Escape Chamber!',
          5.2
        );
      }
    }

    // TASK 3 (Room 3): Room 3 Unlocked + Final Centerpiece Target + Room 3 Escape Terminal -> Unlocks FAR-END FINAL ESCAPE DOOR!
    if (this.room3Unlocked && !this.doorOpen) {
      const r3TermOk = this.isRoomTerminalsHacked(3);
      if (this.hasTarget && r3TermOk) {
        this.doorOpen = true;
        soundEngine.playDoorUnlock();
        this.spawnBurst(this.escapeDoorPos.x, 2.2, this.escapeDoorPos.z, 0x34d399, 30);
        this.spawnBurst(this.escapeDoorPos.x, 2.6, this.escapeDoorPos.z, 0xfde047, 24);
        this.showBanner(
          this.currentLevel.id === 36
            ? 'GRAND FINALE ESCAPE DOOR UNLOCKED! Sprint North to the Final Getaway Terrace!'
            : 'ALL 3 ROOM TASKS COMPLETE! Final Escape Door UNLOCKED — sprint North to escape!',
          5.6
        );
      }
    }
  }

  private creditPoliceEvade(reason: string): void {
    if (this.evadesDone < this.evadesRequired) {
      this.evadesDone += 1;
      soundEngine.playChallengeStep();
      this.spawnBurst(this.playerX, 1.4, this.playerZ, 0x34d399, 10);
      this.showBanner(
        `${reason} (${this.evadesDone}/${this.evadesRequired} Police Avoided)`,
        2.4
      );
      this.checkSequentialProgression();
    }
  }

  private creditPoliceDistraction(amount: number, reason: string): void {
    if (amount <= 0) return;
    if (this.distractionsDone < this.distractionsRequired) {
      this.distractionsDone = Math.min(this.distractionsRequired, this.distractionsDone + amount);
      soundEngine.playChallengeStep();
      this.showBanner(
        `${reason} (${this.distractionsDone}/${this.distractionsRequired} Distractions)`,
        2.5
      );
      this.checkSequentialProgression();
    } else {
      this.showBanner(reason, 2.2);
    }
  }

  public bribeNearInsider(): boolean {
    if (this.mode !== 'playing') return false;
    const candidate = this.insiders.find(
      (ins) => !ins.paid && Math.hypot(this.playerX - ins.x, this.playerZ - ins.z) < 3.1
    );
    if (!candidate) return false;

    soundEngine.unlock();
    if (this.walletRupees < candidate.cost) {
      soundEngine.playLocked();
      this.showBanner(
        `Need ₹${candidate.cost} to pay ${candidate.name}! Win missions for ₹100 each.`,
        2.8
      );
      this.emitHud();
      return false;
    }

    this.walletRupees = Math.max(0, this.walletRupees - candidate.cost);
    this.callbacks.onSpendRupees?.(candidate.cost);
    candidate.paid = true;
    this.insidersPaid += 1;

    // Update 3D insider appearance to friendly emerald
    candidate.rig.ringMat.color.setHex(0x10b981);
    candidate.rig.ringMat.opacity = 0.35;
    candidate.rig.badgeMat.color.setHex(0x34d399);
    candidate.rig.badgeMat.emissive.setHex(0x10b981);

    soundEngine.playHackComplete();
    this.spawnBurst(candidate.x, 1.8, candidate.z, 0xfde047, 18);
    this.spawnBurst(candidate.x, 1.4, candidate.z, 0x34d399, 14);

    const wasChased = this.alertPhase !== 'clear' || this.guards.some((g) => g.state === 'chase');

    // Clear heat, distract/stun police in this room, and disable room cameras/lasers!
    this.alertPhase = 'clear';
    this.suspicion = 0;
    this.alertCooldown = 0;
    soundEngine.setMusicMode('stealth');

    let helpedGuards = 0;
    this.guards.forEach((g) => {
      if (g.roomId === candidate.roomId || g.state === 'chase') {
        g.stunTimer = Math.max(g.stunTimer, 7.5);
        g.state = 'patrol';
        helpedGuards += 1;
        this.spawnBurst(g.x, 1.9, g.z, 0xfde047, 8);
      }
    });
    this.cameras.forEach((c) => {
      if (c.roomId === candidate.roomId) c.disabled = true;
    });
    this.lasers.forEach((l) => {
      if (l.roomId === candidate.roomId) l.disabled = true;
    });

    if (wasChased) {
      this.creditPoliceEvade(`${candidate.name} called off the police chase!`);
    }
    this.creditPoliceDistraction(
      1,
      `Paid ${candidate.name} ₹${candidate.cost}! ${helpedGuards} officer${helpedGuards !== 1 ? 's' : ''} bribed & room security off!`
    );
    this.checkSequentialProgression();
    this.emitHud();
    return true;
  }

  public triggerCoinToss(): boolean {
    if (this.mode !== 'playing') return false;
    if (this.coinCooldown > 0) {
      soundEngine.playLocked();
      return false;
    }
    soundEngine.unlock();
    soundEngine.playCoinToss();
    this.coinCooldown = 5.5;
    const lured = this.spawnLureAtPlayerFront(4.5, 20, true);
    if (lured > 0) {
      this.creditPoliceDistraction(1, `Coin Toss lured ${lured} police officer${lured > 1 ? 's' : ''}!`);
    } else {
      this.showBanner('Coin tossed! Throw closer to a patrolling officer to distract them.', 2.2);
    }
    this.emitHud();
    return true;
  }

  public useTool(toolId: ToolId): boolean {
    if (this.mode !== 'playing') return false;
    const owned = this.toolInventory[toolId] || 0;
    if (owned <= 0) {
      soundEngine.playLocked();
      this.showBanner('Out of that tool! Win games for ₹100 each & stock up in the Tool Shop.', 2.6);
      this.emitHud();
      return false;
    }

    soundEngine.unlock();
    this.toolInventory[toolId] = owned - 1;
    this.callbacks.onConsumeTool?.(toolId);
    soundEngine.playToolUse(toolId);

    if (toolId === 'decoy') {
      const lured = this.spawnLureAtPlayerFront(8.0, 27, false);
      if (lured > 0) {
        this.creditPoliceDistraction(
          Math.min(2, lured),
          `Boombox Decoy lured ${lured} police officer${lured > 1 ? 's' : ''}!`
        );
      } else {
        this.creditPoliceDistraction(1, 'Boombox Noise Decoy deployed!');
      }
    } else if (toolId === 'smoke') {
      const wasChased = this.alertPhase !== 'clear' || this.guards.some((g) => g.state === 'chase');
      this.clearSmokeEffect();
      const smokeGrp = new THREE.Group();
      const puffColors = [0xc084fc, 0x94a3b8, 0xe2e8f0, 0xa855f7];
      for (let i = 0; i < 7; i++) {
        const puff = new THREE.Mesh(
          new THREE.DodecahedronGeometry(0.75 + (i % 3) * 0.28, 1),
          new THREE.MeshBasicMaterial({
            color: puffColors[i % puffColors.length],
            transparent: true,
            opacity: 0.42,
            depthWrite: false,
          })
        );
        const angle = (i / 7) * Math.PI * 2;
        const r = i === 0 ? 0 : 0.95;
        puff.position.set(Math.cos(angle) * r, 0.75 + (i % 2) * 0.45, Math.sin(angle) * r);
        smokeGrp.add(puff);
      }
      smokeGrp.position.set(this.playerX, 0, this.playerZ);
      this.levelGroup.add(smokeGrp);
      this.smokeGroup = smokeGrp;
      this.smokeTimer = 6.5;

      this.alertPhase = 'clear';
      this.suspicion = 0;
      this.alertCooldown = 0;
      this.guards.forEach((g) => {
        if (g.state === 'chase' || g.state === 'suspicious') {
          g.state = 'patrol';
        }
      });
      soundEngine.setMusicMode('stealth');
      this.spawnBurst(this.playerX, 1.1, this.playerZ, 0xc084fc, 18);

      if (wasChased) {
        this.creditPoliceEvade('Smoke Bomb broke police chase!');
        this.creditPoliceDistraction(1, 'Smoke Bomb blinded pursuing police!');
      } else {
        this.creditPoliceDistraction(1, 'Phantom Smoke Cloak active for 6.5s!');
      }
    } else if (toolId === 'emp') {
      this.clearEmpWave();
      const waveMat = new THREE.MeshBasicMaterial({
        color: 0x22d3ee,
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const wave = new THREE.Mesh(new THREE.RingGeometry(0.6, 1.35, 36), waveMat);
      wave.rotation.x = -Math.PI / 2;
      wave.position.set(this.playerX, 0.14, this.playerZ);
      this.levelGroup.add(wave);
      this.empWaveMesh = wave;
      this.empWaveProgress = 0.01;
      this.empTimer = 9.5;
      this.shakeIntensity = 0.35;

      let stunnedCount = 0;
      this.guards.forEach((g) => {
        const d = Math.hypot(g.x - this.playerX, g.z - this.playerZ);
        if (d <= 24) {
          g.stunTimer = 6.5;
          g.state = 'patrol';
          stunnedCount += 1;
          this.spawnBurst(g.x, 1.9, g.z, 0x22d3ee, 10);
        }
      });
      if (stunnedCount > 0) {
        this.alertPhase = 'clear';
        this.suspicion = 0;
        this.alertCooldown = 0;
        soundEngine.setMusicMode('stealth');
        this.creditPoliceDistraction(
          Math.min(2, stunnedCount),
          `EMP Jammer stunned ${stunnedCount} police & jammed lasers/cameras!`
        );
      } else {
        this.showBanner('EMP Jammer active! All lasers & security cameras offline for 9.5s!', 3.0);
      }
    } else if (toolId === 'turbo') {
      this.turboTimer = 7.0;
      this.stamina = 100;
      this.spawnBurst(this.playerX, 0.8, this.playerZ, 0x34d399, 16);
      this.spawnBurst(this.playerX, 1.1, this.playerZ, 0xfde047, 12);
      this.showBanner('TURBO ESCAPE BOOTS! Super speed & unlimited stamina for 7s!', 2.8);
    } else if (toolId === 'holo') {
      const wasChased = this.alertPhase !== 'clear' || this.guards.some((g) => g.state === 'chase');
      this.clearHoloEffect();
      const startRawX = this.playerX + Math.sin(this.playerYaw) * 1.4;
      const startRawZ = this.playerZ + Math.cos(this.playerYaw) * 1.4;
      const safeStart = this.resolveCircleWalls(startRawX, startRawZ, 0.65);

      const rig = createHoloCloneModel();
      rig.root.position.set(safeStart.x, 0, safeStart.z);
      rig.root.rotation.y = this.playerYaw;
      this.levelGroup.add(rig.root);

      this.holoRig = rig;
      this.holoPos = { x: safeStart.x, z: safeStart.z };
      this.holoDir = { x: Math.sin(this.playerYaw), z: Math.cos(this.playerYaw) };
      this.holoTimer = 7.5;
      this.holoWalkPhase = 0;
      this.tricksCompleted += 1;

      let fooledCount = 0;
      this.guards.forEach((g) => {
        if (g.stunTimer > 0) return;
        const d = Math.hypot(g.x - safeStart.x, g.z - safeStart.z);
        if (d <= 28 || g.state === 'chase') {
          g.state = 'suspicious';
          g.targetX = safeStart.x;
          g.targetZ = safeStart.z;
          g.distractedByCurrentLure = true;
          fooledCount += 1;
        }
      });

      this.alertPhase = 'clear';
      this.suspicion = 0;
      this.alertCooldown = 0;
      soundEngine.setMusicMode('stealth');
      this.spawnBurst(safeStart.x, 1.1, safeStart.z, 0x38bdf8, 18);
      this.spawnBurst(safeStart.x, 1.5, safeStart.z, 0xfde047, 10);

      if (wasChased) {
        this.creditPoliceEvade('Hologram Clone fooled chasing police!');
      }
      this.creditPoliceDistraction(
        Math.max(1, Math.min(2, fooledCount)),
        fooledCount > 0
          ? `Hologram Clone deceived ${fooledCount} police officer${fooledCount > 1 ? 's' : ''}!`
          : 'Hologram Thief Clone deployed to deceive police!'
      );
    }

    this.emitHud();
    return true;
  }

  public setPaused(paused: boolean): void {
    if (this.mode === 'playing' && paused) {
      this.mode = 'paused';
      this.clearInputs();
      soundEngine.setMusicMode('menu');
    } else if (this.mode === 'paused' && !paused) {
      this.mode = 'playing';
      this.lastTimeMs = performance.now();
      soundEngine.setMusicMode(this.alertPhase === 'alert' ? 'chase' : 'stealth');
    }
  }

  // Mobile Touch Control Inputs
  public setTouchMove(nx: number, nz: number): void {
    this.touchMoveX = THREE.MathUtils.clamp(nx, -1, 1);
    this.touchMoveZ = THREE.MathUtils.clamp(nz, -1, 1);
  }

  public setTouchSneak(enabled: boolean): void {
    this.touchSneakToggle = enabled;
    if (!enabled) {
      this.manualHideToggle = false;
    }
  }

  public setTouchDash(held: boolean): void {
    this.touchDashHeld = held;
  }

  public triggerActionPress(held: boolean): void {
    if (held && !this.touchActionHeld) {
      if (this.nearInsider && !this.nearInsider.paid) {
        this.bribeNearInsider();
      } else if (this.nearHidingSpot) {
        this.manualHideToggle = !this.manualHideToggle;
        soundEngine.playHideToggle(this.manualHideToggle);
      }
    }
    this.touchActionHeld = held;
  }

  private clearInputs(): void {
    this.keys.clear();
    this.touchMoveX = 0;
    this.touchMoveZ = 0;
    this.touchSneakToggle = false;
    this.touchDashHeld = false;
    this.touchActionHeld = false;
    this.manualHideToggle = false;
    this.isDraggingCamera = false;
    this.dragPointerId = null;
  }

  private showBanner(msg: string, duration = 2.6): void {
    this.statusBanner = msg;
    this.statusBannerTimer = duration;
  }

  private clearGroup(group: THREE.Group): void {
    while (group.children.length > 0) {
      const child = group.children[0];
      group.remove(child);
      child.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const mesh = obj as THREE.Mesh;
          if (mesh.geometry && mesh.geometry !== this.sparkGeo && mesh.geometry !== this.dustGeo) {
            mesh.geometry.dispose();
          }
          if (Array.isArray(mesh.material)) {
            mesh.material.forEach((m) => m.dispose());
          } else if (mesh.material) {
            mesh.material.dispose();
          }
        }
      });
    }
  }

  private buildLevel(rawLevel: LevelDef): void {
    const built = buildConnectedMultiRoomComplex(rawLevel);
    const level = built.level;
    this.currentLevel = level;
    this.room1HalfD = built.room1HalfD;
    this.room2CenterZ = built.room2CenterZ;
    this.room3CenterX = built.room3CenterX;
    this.rooms = built.rooms;
    this.corridors = built.corridors;
    this.gate1Pos = built.gate1Pos;
    this.gate2Pos = built.gate2Pos;
    this.escapeDoorPos = built.escapeDoorPos;
    this.escapeCourtyard = built.terrace;
    this.mapMinX = built.mapMinX;
    this.mapMaxX = built.mapMaxX;
    this.mapMinZ = built.mapMinZ;
    this.mapMaxZ = built.mapMaxZ;
    this.keyPos = level.keyPos ?? { x: -9.5, z: built.room2CenterZ - 5.2 };
    this.cashGoal = level.cashGoal ?? 1000;

    this.clearDecoyEffect();
    this.clearSmokeEffect();
    this.clearEmpWave();
    this.clearHoloEffect();
    this.clearFakeCallEffect();
    this.coinCooldown = 0;
    this.empTimer = 0;
    this.turboTimer = 0;
    this.turboSparkAccum = 0;
    this.disguiseTimer = 0;

    this.clearGroup(this.levelGroup);
    this.clearGroup(this.particleGroup);
    this.particles = [];
    this.guards = [];
    this.cameras = [];
    this.lasers = [];
    this.terminals = [];
    this.trickStations = [];
    this.insiders = [];
    this.loots = [];
    this.gate1Rig = null;
    this.gate2Rig = null;
    this.escapeGateRig = null;
    this.keyRig = null;
    this.escapeArrow = null;

    this.applySceneLighting(level);

    // 1. Extended Colorful Night-Festival Plaza Ground
    const outerGround = new THREE.Mesh(
      new THREE.PlaneGeometry(460, 460),
      new THREE.MeshStandardMaterial({ color: 0x162447, roughness: 0.85, metalness: 0.08 })
    );
    outerGround.rotation.x = -Math.PI / 2;
    outerGround.position.set(16, -0.09, -32);
    outerGround.receiveShadow = true;
    this.levelGroup.add(outerGround);

    this.buildOuterCityPerimeter();

    // 2. THREE DISTINCT COLORFUL ROOM FLOORS + TWO WALKABLE TRAVEL CORRIDORS + FAR-END ESCAPE TERRACE
    // Room 1 Floor
    const r1FloorTex = createFloorTexture(level.theme, level.width, level.depth, this.maxAnisotropy);
    const r1Floor = new THREE.Mesh(
      new THREE.BoxGeometry(level.width + 0.8, 0.16, level.depth + 0.8),
      new THREE.MeshStandardMaterial({
        map: r1FloorTex,
        roughness: 0.42,
        metalness: 0.14,
      })
    );
    r1Floor.position.set(0, -0.08, 0);
    r1Floor.receiveShadow = true;
    this.levelGroup.add(r1Floor);

    // Room 2 Floor (Distinct Vault Annex theme)
    const r2FloorTex = createFloorTexture(built.room2Theme, ROOM2_W, ROOM2_D, this.maxAnisotropy);
    const r2Floor = new THREE.Mesh(
      new THREE.BoxGeometry(ROOM2_W + 0.8, 0.16, ROOM2_D + 0.8),
      new THREE.MeshStandardMaterial({
        map: r2FloorTex,
        roughness: 0.34,
        metalness: 0.22,
      })
    );
    r2Floor.position.set(0, -0.08, built.room2CenterZ);
    r2Floor.receiveShadow = true;
    this.levelGroup.add(r2Floor);

    // Room 3 Floor (Distinct Grand Final Escape Sanctum theme)
    const r3FloorTex = createFloorTexture(built.room3Theme, ROOM3_W, ROOM3_D, this.maxAnisotropy);
    const r3Floor = new THREE.Mesh(
      new THREE.BoxGeometry(ROOM3_W + 0.8, 0.16, ROOM3_D + 0.8),
      new THREE.MeshStandardMaterial({
        map: r3FloorTex,
        roughness: 0.3,
        metalness: 0.24,
      })
    );
    r3Floor.position.set(built.room3CenterX, -0.08, built.room2CenterZ);
    r3Floor.receiveShadow = true;
    this.levelGroup.add(r3Floor);

    // Connected Corridor 1 & Corridor 2 Floors with Glowing Floor Runner Chevrons
    const corrMat = new THREE.MeshStandardMaterial({
      color: 0x1e3a5f,
      roughness: 0.38,
      metalness: 0.3,
    });
    const chevMat1 = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.78 });
    const chevMat2 = new THREE.MeshBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.78 });

    const corr1 = built.corridors[0];
    const c1Mesh = new THREE.Mesh(new THREE.BoxGeometry(corr1.w + 0.6, 0.15, corr1.d + 0.8), corrMat);
    c1Mesh.position.set(corr1.x, -0.075, corr1.z);
    c1Mesh.receiveShadow = true;
    this.levelGroup.add(c1Mesh);
    for (let cz = -built.room1HalfD - 2.2; cz > -built.room1HalfD - CORRIDOR_LEN + 1.5; cz -= 2.6) {
      const strip = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 0.42), chevMat1);
      strip.rotation.x = -Math.PI / 2;
      strip.position.set(0, 0.018, cz);
      this.levelGroup.add(strip);
    }

    const corr2 = built.corridors[1];
    const c2Mesh = new THREE.Mesh(new THREE.BoxGeometry(corr2.w + 0.8, 0.15, corr2.d + 0.6), corrMat);
    c2Mesh.position.set(corr2.x, -0.075, corr2.z);
    c2Mesh.receiveShadow = true;
    this.levelGroup.add(c2Mesh);
    for (let cx = ROOM2_W / 2 + 2.2; cx < ROOM2_W / 2 + CORRIDOR_LEN - 1.5; cx += 2.6) {
      const strip = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 3.6), chevMat2);
      strip.rotation.x = -Math.PI / 2;
      strip.position.set(cx, 0.018, built.room2CenterZ);
      this.levelGroup.add(strip);
    }

    // Far-End Outdoor Final Escape Extraction Terrace (North of Room 3!)
    const terrace = built.terrace;
    const terraceFloor = new THREE.Mesh(
      new THREE.BoxGeometry(terrace.w + 1.0, 0.15, terrace.d + 0.8),
      new THREE.MeshStandardMaterial({ color: 0x162e4d, roughness: 0.72, metalness: 0.12 })
    );
    terraceFloor.position.set(terrace.x, -0.075, terrace.z);
    terraceFloor.receiveShadow = true;
    this.levelGroup.add(terraceFloor);

    // Emerald extraction runway leading from Room 3's North Final Escape Door to the Getaway Van
    for (let gz = built.escapeDoorPos.z - 1.5; gz > level.escapeZone.z + 3.2; gz -= 1.8) {
      const chevron = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.48), chevMat2);
      chevron.rotation.x = -Math.PI / 2;
      chevron.position.set(built.room3CenterX, 0.02, gz);
      this.levelGroup.add(chevron);
    }

    // Festive Glowing Streetlamps & Floral Planters framing the Far-End Escape Terrace
    const flowerColors = [0xf43f5e, 0xf59e0b, 0x22d3ee, 0xa855f7, 0x34d399];
    [
      [built.room3CenterX - 11.5, built.escapeDoorPos.z - TERRACE_D + 2.4],
      [built.room3CenterX - 5.5, built.escapeDoorPos.z - TERRACE_D + 2.4],
      [built.room3CenterX + 5.5, built.escapeDoorPos.z - TERRACE_D + 2.4],
      [built.room3CenterX + 11.5, built.escapeDoorPos.z - TERRACE_D + 2.4],
    ].forEach(([px, pz], idx) => {
      const lamp = createDecorProp('lamp');
      lamp.position.set(px, 0, pz);
      this.levelGroup.add(lamp);

      const bloom = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.72, 1),
        new THREE.MeshStandardMaterial({
          color: flowerColors[idx % flowerColors.length],
          emissive: flowerColors[idx % flowerColors.length],
          emissiveIntensity: 0.35,
          roughness: 0.5,
        })
      );
      bloom.position.set(px + 1.2, 0.9, pz);
      bloom.castShadow = true;
      this.levelGroup.add(bloom);
    });

    // 2b. 3D SWINGING ROOM BULKHEAD GATES + FAR-END FINAL ESCAPE ARCH DOOR
    this.gate1Rig = createRoomBulkheadModel(built.gate1Pos.w, 'ROOM 2 · VAULT ANNEX');
    this.gate1Rig.root.position.set(built.gate1Pos.x, 0, built.gate1Pos.z);
    this.levelGroup.add(this.gate1Rig.root);

    this.gate2Rig = createRoomBulkheadModel(built.gate2Pos.w, 'ROOM 3 · ESCAPE VAULT');
    this.gate2Rig.root.position.set(built.gate2Pos.x, 0, built.gate2Pos.z);
    this.gate2Rig.root.rotation.y = Math.PI / 2;
    this.levelGroup.add(this.gate2Rig.root);

    this.escapeGateRig = createEscapeGateArchModel(built.escapeDoorPos.w);
    this.escapeGateRig.root.position.set(built.escapeDoorPos.x, 0, built.escapeDoorPos.z);
    this.levelGroup.add(this.escapeGateRig.root);

    // 3. Vibrant Colorful Walls, Pillars & Neon Architectural Trim
    const accentPalette = [0xf5b82e, 0x38bdf8, 0xf472b6, 0x34d399, 0xa78bfa, 0xfb923c];
    const wallBrightPalette = [0x3b5998, 0x2d6a8e, 0x5b3e8e, 0x2c6e6a, 0x6d3b68, 0x395c8a];

    level.walls.forEach((wall, wallIdx) => {
      const h = wall.h ?? 3.4;
      const wallGroup = new THREE.Group();
      wallGroup.position.set(wall.x, 0, wall.z);

      const rawColor = wall.color ?? 0x3b5998;
      const baseColor =
        wall.style === 'hedgeWall'
          ? 0x16a34a
          : rawColor < 0x2c3648
          ? wallBrightPalette[wallIdx % wallBrightPalette.length]
          : rawColor;

      const mainMat = new THREE.MeshStandardMaterial({
        color: baseColor,
        roughness: wall.style === 'container' ? 0.38 : wall.style === 'hedgeWall' ? 0.78 : 0.48,
        metalness: wall.style === 'container' ? 0.35 : 0.16,
      });
      const mainMesh = new THREE.Mesh(new THREE.BoxGeometry(wall.w, h, wall.d), mainMat);
      mainMesh.position.y = h / 2;
      mainMesh.castShadow = true;
      mainMesh.receiveShadow = true;
      wallGroup.add(mainMesh);

      if (wall.style !== 'hedgeWall') {
        const ribbonHex = wall.trimColor ?? accentPalette[wallIdx % accentPalette.length];
        const trimMat = new THREE.MeshStandardMaterial({
          color: ribbonHex,
          emissive: ribbonHex,
          emissiveIntensity: 0.38,
          roughness: 0.24,
          metalness: 0.65,
        });
        const cap = new THREE.Mesh(
          new THREE.BoxGeometry(wall.w + 0.16, 0.22, wall.d + 0.16),
          trimMat
        );
        cap.position.y = h + 0.11;
        wallGroup.add(cap);

        const neonBandHex = accentPalette[(wallIdx + 1) % accentPalette.length];
        const neonBandMat = new THREE.MeshStandardMaterial({
          color: neonBandHex,
          emissive: neonBandHex,
          emissiveIntensity: 0.55,
          roughness: 0.2,
        });
        const midBand = new THREE.Mesh(
          new THREE.BoxGeometry(wall.w + 0.08, 0.14, wall.d + 0.08),
          neonBandMat
        );
        midBand.position.y = h * 0.58;
        wallGroup.add(midBand);

        const baseTrim = new THREE.Mesh(
          new THREE.BoxGeometry(wall.w + 0.1, 0.24, wall.d + 0.1),
          trimMat
        );
        baseTrim.position.y = 0.12;
        wallGroup.add(baseTrim);
      } else {
        const topLeaves = new THREE.Mesh(
          new THREE.BoxGeometry(wall.w + 0.22, 0.42, wall.d + 0.22),
          new THREE.MeshStandardMaterial({ color: 0x4ade80, roughness: 0.72 })
        );
        topLeaves.position.y = h + 0.12;
        wallGroup.add(topLeaves);
      }

      this.levelGroup.add(wallGroup);
    });

    // 4. Decor Props
    level.decor.forEach((prop) => {
      const mesh = createDecorProp(prop.kind, prop.w, prop.d, prop.color);
      mesh.position.set(prop.x, 0, prop.z);
      if (prop.rotY) mesh.rotation.y = prop.rotY;
      this.levelGroup.add(mesh);
    });

    // 5. Hiding Spots
    level.hidingSpots.forEach((spot) => {
      const model = createHidingSpotModel(spot.style, spot.radius, this.maxAnisotropy);
      model.position.set(spot.x, 0, spot.z);
      this.levelGroup.add(model);
    });

    // 6. Security Terminals across Rooms 1, 2, 3
    const addTerminal = (termDef: LevelDef['terminals'][number], roomId: 1 | 2 | 3) => {
      const rig = createSecurityTerminalModel();
      const safePos = this.resolveCircleWalls(termDef.x, termDef.z, 1.15);
      const placedDef = { ...termDef, x: safePos.x, z: safePos.z };
      rig.root.position.set(placedDef.x, 0, placedDef.z);
      this.levelGroup.add(rig.root);
      this.terminals.push({
        id: placedDef.id,
        roomId,
        def: placedDef,
        rig,
        hacked: false,
        progress: 0,
      });
    };
    built.room1Terminals.forEach((t) => addTerminal(t, 1));
    built.room2Terminals.forEach((t) => addTerminal(t, 2));
    built.room3Terminals.forEach((t) => addTerminal(t, 3));

    // 6b. Repeatable 3D Police Deception Job Stations (Room 1 Phone Booth & Room 2 Disguise Locker)
    const trickSpecs: Array<{
      id: string;
      roomId: 1 | 2 | 3;
      kind: TrickStationKind;
      label: string;
      rawX: number;
      rawZ: number;
    }> = [
      {
        id: 'trick-fake-call',
        roomId: 1,
        kind: 'fake_call',
        label: 'False Tip Phone',
        rawX: THREE.MathUtils.clamp(-built.room1HalfW * 0.48, -built.room1HalfW + 4.2, built.room1HalfW - 4.2),
        rawZ: THREE.MathUtils.clamp(built.room1HalfD * 0.14, -built.room1HalfD + 4.5, built.room1HalfD - 4.5),
      },
      {
        id: 'trick-cover-job',
        roomId: 2,
        kind: 'cover_job',
        label: 'Cover Job Disguise',
        rawX: -11.8,
        rawZ: built.room2CenterZ + 6.5,
      },
    ];

    trickSpecs.forEach((spec) => {
      const safe = this.resolveCircleWalls(spec.rawX, spec.rawZ, 1.35);
      const rig = createTrickStationModel(spec.kind);
      rig.root.position.set(safe.x, 0, safe.z);
      this.levelGroup.add(rig.root);
      this.trickStations.push({
        id: spec.id,
        roomId: spec.roomId,
        kind: spec.kind,
        label: spec.label,
        x: safe.x,
        z: safe.z,
        rig,
        progress: 0,
        cooldown: 0,
        timesUsed: 0,
      });
    });

    // 6c. Interactive 3D Insider Informant NPCs (Pay ₹50 inside the game to bribe police & disable security!)
    const insiderSpecs: Array<{
      id: string;
      roomId: 1 | 2 | 3;
      name: string;
      role: string;
      rawX: number;
      rawZ: number;
    }> = [
      {
        id: 'insider-room1',
        roomId: 1,
        name: 'Vicky the Guard',
        role: 'Bribe Room 1 Police & Cams',
        rawX: THREE.MathUtils.clamp(built.room1HalfW * 0.44, -built.room1HalfW + 4.0, built.room1HalfW - 4.0),
        rawZ: THREE.MathUtils.clamp(built.room1HalfD * 0.24, -built.room1HalfD + 4.5, built.room1HalfD - 4.5),
      },
      {
        id: 'insider-room2',
        roomId: 2,
        name: 'Riya the Tech',
        role: 'Clear Room 2 Patrol & Lasers',
        rawX: 10.2,
        rawZ: built.room2CenterZ + 6.8,
      },
    ];

    insiderSpecs.forEach((spec) => {
      const safe = this.resolveCircleWalls(spec.rawX, spec.rawZ, 1.35);
      const rig = createInsiderNpcModel();
      rig.root.position.set(safe.x, 0, safe.z);
      this.levelGroup.add(rig.root);
      this.insiders.push({
        id: spec.id,
        roomId: spec.roomId,
        name: spec.name,
        role: spec.role,
        cost: BRIBE_INSIDER_COST,
        x: safe.x,
        z: safe.z,
        paid: false,
        rig,
      });
    });

    // 7. Laser Tripwires
    level.lasers.forEach((lasDef, idx) => {
      const roomId: 1 | 2 | 3 =
        idx < built.room1LaserCount
          ? 1
          : idx < built.room1LaserCount + built.room2LaserCount
          ? 2
          : 3;
      const rig = createLaserGateModel(lasDef.x1, lasDef.z1, lasDef.x2, lasDef.z2);
      this.levelGroup.add(rig.root);
      this.lasers.push({
        id: lasDef.id,
        roomId,
        def: lasDef,
        rig,
        active: true,
        disabled: false,
        triggerCooldown: 0,
      });
    });

    // 8. Security Cameras
    level.cameras.forEach((camDef, idx) => {
      const roomId: 1 | 2 | 3 =
        idx < built.room1CameraCount
          ? 1
          : idx < built.room1CameraCount + built.room2CameraCount
          ? 2
          : 3;
      const rig = createSecurityCameraModel(camDef.range, camDef.fovDeg);
      rig.root.position.set(camDef.x, 0, camDef.z);
      rig.headPivot.rotation.y = camDef.baseYaw;
      this.levelGroup.add(rig.root);
      this.cameras.push({
        id: camDef.id,
        roomId,
        def: camDef,
        rig,
        yaw: camDef.baseYaw,
        disabled: false,
        phase: 0,
      });
    });

    // 9. Loot, Cash Stacks & Room 3 Final Target Centerpiece
    this.totalLootValue = 0;
    level.loot.forEach((lootDef, idx) => {
      const roomId: 1 | 2 | 3 =
        idx < built.room1LootCount
          ? 1
          : idx < built.room1LootCount + built.room2LootCount
          ? 2
          : 3;
      const rig = createLootModel(lootDef.kind);
      rig.root.position.set(lootDef.x, 0, lootDef.z);
      this.levelGroup.add(rig.root);
      this.totalLootValue += lootDef.value;
      this.loots.push({
        id: lootDef.id,
        roomId,
        def: lootDef,
        rig,
        collected: false,
      });
    });

    // 9b. Glowing Golden Escape Key inside Room 2
    this.keyRig = createEscapeKeyModel();
    this.keyRig.root.position.set(this.keyPos.x, 0, this.keyPos.z);
    this.levelGroup.add(this.keyRig.root);

    // 10. Far-End Getaway Escape Van & Extraction Pad
    this.getawayRig = createGetawayVanModel(level.escapeZone.radius);
    this.getawayRig.root.position.set(level.escapeZone.x, 0, level.escapeZone.z);
    this.getawayRig.root.rotation.y = level.escapeZone.vanYaw;
    this.levelGroup.add(this.getawayRig.root);

    // 11. Parked Flashing Police Cruiser outside the Far-End Terrace
    this.cruiserRig = createPoliceCruiserModel();
    this.cruiserRig.root.position.set(level.cruiserPos.x, 0, level.cruiserPos.z);
    this.cruiserRig.root.rotation.y = level.cruiserPos.yaw;
    this.levelGroup.add(this.cruiserRig.root);

    // 12. Patrolling Police Officers across Room 1, Room 2, and Room 3
    level.guards.forEach((gDef, idx) => {
      const roomId: 1 | 2 | 3 =
        idx < built.room1GuardCount
          ? 1
          : idx < built.room1GuardCount + built.room2GuardCount
          ? 2
          : 3;
      const rig = createOfficerModel(gDef.viewRange, gDef.viewAngle);
      const start = gDef.waypoints[0];
      const next = gDef.waypoints[1] || start;
      const startYaw = Math.atan2(next.x - start.x, next.z - start.z);
      rig.root.position.set(start.x, 0, start.z);
      rig.root.rotation.y = startYaw;
      this.levelGroup.add(rig.root);

      this.guards.push({
        id: gDef.id,
        roomId,
        def: gDef,
        rig,
        x: start.x,
        z: start.z,
        yaw: startYaw,
        waypointIdx: gDef.waypoints.length > 1 ? 1 : 0,
        pauseTimer: 0,
        state: 'patrol',
        targetX: next.x,
        targetZ: next.z,
        walkPhase: Math.random() * Math.PI * 2,
        stunTimer: 0,
        evadeCooldown: 2.5,
        distractedByCurrentLure: false,
        fooledByDisguiseCooldown: 0,
      });
    });

    // 13. The Clever Thief (Player) + 3D Dynamic Compass Arrow
    this.thiefRig = createThiefModel(this.maxAnisotropy);
    const safeSpawn = this.resolveCircleWalls(level.spawn.x, level.spawn.z, 0.7);
    this.playerX = safeSpawn.x;
    this.playerZ = safeSpawn.z;
    this.playerYaw = Math.PI;
    this.thiefRig.root.position.set(this.playerX, 0, this.playerZ);
    this.levelGroup.add(this.thiefRig.root);

    this.escapeArrow = createEscapeCompassArrow();
    this.escapeArrow.position.set(this.playerX, 0, this.playerZ);
    this.levelGroup.add(this.escapeArrow);

    // Reset gameplay & 3-room sequential task state
    this.stamina = 100;
    this.suspicion = 0;
    this.alertPhase = 'clear';
    this.alertCooldown = 0;
    this.timesSpotted = 0;
    this.lootValue = 0;
    this.lootCollectedCount = 0;
    this.hasTarget = false;
    this.hasCash = false;
    this.hasKey = false;
    this.evadesDone = 0;
    this.evadesRequired = level.id >= 20 ? 4 : level.id >= 8 ? 3 : 2;
    this.distractionsDone = 0;
    this.distractionsRequired = level.id >= 14 ? 3 : 2;
    this.terminalsRequired = this.securitySystemsEnabled ? 3 : 0;
    this.tricksCompleted = 0;
    this.insidersPaid = 0;
    this.room2Unlocked = false;
    this.room3Unlocked = false;
    this.doorOpen = false;
    this.gate1OpenAngle = 0;
    this.gate2OpenAngle = 0;
    this.doorOpenAngle = 0;
    this.lockedDoorNoticeCooldown = 0;
    this.currentRoomId = 1;
    this.roomTransitionBanner = null;
    this.roomTransitionTimer = 0;
    this.finaleFireworkAccum = 0;
    this.levelElapsedSec = 0;
    this.isHidden = false;
    this.nearHidingSpot = false;
    this.nearTerminalLabel = null;
    this.currentHackProgress = 0;
    this.nearTrickStation = null;
    this.nearInsider = null;
    this.shakeIntensity = 0;
    this.camYaw = 0;
    this.camYawTarget = 0;
    this.camPitch = 0.84;
    this.camPitchTarget = 0.84;
    this.camDistance = 24.5;
    this.camDistanceTarget = 24.5;
    this.mouseLookX = 0;
    this.mouseLookY = 0;
    this.isDraggingCamera = false;
    this.dragPointerId = null;

    const initHoriz = Math.cos(this.camPitch) * this.camDistance;
    const initHeight = Math.sin(this.camPitch) * this.camDistance;
    this.camera.position.set(this.playerX, initHeight, this.playerZ + initHoriz);
    this.camera.lookAt(this.playerX, 0.8, this.playerZ);
  }

  private buildOuterCityPerimeter(): void {
    const count = 56;
    const bldgGeo = new THREE.BoxGeometry(1, 1, 1);
    const bldgMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.55,
      metalness: 0.25,
    });
    const instanced = new THREE.InstancedMesh(bldgGeo, bldgMat, count);

    const centerX = (this.mapMinX + this.mapMaxX) / 2;
    const centerZ = (this.mapMinZ + this.mapMaxZ) / 2;
    const radiusX = (this.mapMaxX - this.mapMinX) / 2 + 18;
    const radiusZ = (this.mapMaxZ - this.mapMinZ) / 2 + 18;
    const palette = [0x3b82f6, 0x8b5cf6, 0xec4899, 0x06b6d4, 0x10b981, 0xf59e0b];

    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2;
      const distX = radiusX + 6 + (i % 3) * 8;
      const distZ = radiusZ + 6 + ((i + 1) % 3) * 8;
      const bx = centerX + Math.cos(angle) * distX;
      const bz = centerZ + Math.sin(angle) * distZ;
      const bw = 6.5 + (i % 4) * 2.2;
      const bd = 6.5 + ((i + 2) % 3) * 2.2;
      const bh = 10.0 + (i % 5) * 5.2;

      _tempPos.set(bx, bh / 2 - 0.1, bz);
      _tempQuat.identity();
      _tempScale.set(bw, bh, bd);
      _tempMatrix.compose(_tempPos, _tempQuat, _tempScale);
      instanced.setMatrixAt(i, _tempMatrix);
      _tempColor.setHex(palette[i % palette.length]);
      instanced.setColorAt(i, _tempColor);
    }

    instanced.instanceMatrix.needsUpdate = true;
    if (instanced.instanceColor) instanced.instanceColor.needsUpdate = true;
    instanced.computeBoundingSphere();
    this.levelGroup.add(instanced);
  }

  private spawnBurst(x: number, y: number, z: number, colorHex: number, count: number, isDust = false): void {
    const mat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.92,
    });
    for (let i = 0; i < count; i++) {
      const mesh = new THREE.Mesh(isDust ? this.dustGeo : this.sparkGeo, mat.clone());
      mesh.position.set(x, y, z);
      const angle = Math.random() * Math.PI * 2;
      const speed = isDust ? 0.6 + Math.random() * 1.2 : 1.7 + Math.random() * 3.1;
      this.particleGroup.add(mesh);
      this.particles.push({
        mesh,
        vx: Math.cos(angle) * speed,
        vy: isDust ? 0.8 + Math.random() * 0.9 : 2.8 + Math.random() * 2.8,
        vz: Math.sin(angle) * speed,
        life: isDust ? 0.38 : 0.62,
        maxLife: isDust ? 0.38 : 0.62,
      });
    }
    mat.dispose();
  }

  private updateParticles(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particleGroup.remove(p.mesh);
        (p.mesh.material as THREE.Material).dispose();
        this.particles.splice(i, 1);
        continue;
      }
      p.vy -= 7.5 * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y = Math.max(0.06, p.mesh.position.y + p.vy * dt);
      p.mesh.position.z += p.vz * dt;
      p.mesh.rotation.y += 5 * dt;
      const ratio = p.life / p.maxLife;
      p.mesh.scale.setScalar(0.35 + ratio * 0.85);
      (p.mesh.material as THREE.MeshBasicMaterial).opacity = ratio;
    }
  }

  private resolveCircleWalls(x: number, z: number, radius: number): { x: number; z: number } {
    let outX = THREE.MathUtils.clamp(x, this.mapMinX + radius, this.mapMaxX - radius);
    let outZ = THREE.MathUtils.clamp(z, this.mapMinZ + radius, this.mapMaxZ - radius);

    const resolveBox = (minX: number, maxX: number, minZ: number, maxZ: number) => {
      const closestX = THREE.MathUtils.clamp(outX, minX, maxX);
      const closestZ = THREE.MathUtils.clamp(outZ, minZ, maxZ);
      const dx = outX - closestX;
      const dz = outZ - closestZ;
      const distSq = dx * dx + dz * dz;

      if (distSq < radius * radius) {
        if (distSq > 1e-6) {
          const dist = Math.sqrt(distSq);
          const overlap = radius - dist;
          outX += (dx / dist) * overlap;
          outZ += (dz / dist) * overlap;
        } else {
          const penLeft = Math.abs(outX - minX);
          const penRight = Math.abs(maxX - outX);
          const penTop = Math.abs(outZ - minZ);
          const penBottom = Math.abs(maxZ - outZ);
          const minPen = Math.min(penLeft, penRight, penTop, penBottom);
          if (minPen === penLeft) outX = minX - radius;
          else if (minPen === penRight) outX = maxX + radius;
          else if (minPen === penTop) outZ = minZ - radius;
          else outZ = maxZ + radius;
        }
      }
    };

    for (let i = 0; i < this.currentLevel.walls.length; i++) {
      const wall = this.currentLevel.walls[i];
      resolveBox(
        wall.x - wall.w / 2,
        wall.x + wall.w / 2,
        wall.z - wall.d / 2,
        wall.z + wall.d / 2
      );
    }

    // Locked Bulkhead Gate 1 (Room 1 -> Corridor 1)
    if (!this.room2Unlocked) {
      resolveBox(
        this.gate1Pos.x - this.gate1Pos.w / 2,
        this.gate1Pos.x + this.gate1Pos.w / 2,
        this.gate1Pos.z - 0.72,
        this.gate1Pos.z + 0.72
      );
    }

    // Locked Bulkhead Gate 2 (Room 2 -> Corridor 2, vertical gate!)
    if (!this.room3Unlocked) {
      resolveBox(
        this.gate2Pos.x - 0.72,
        this.gate2Pos.x + 0.72,
        this.gate2Pos.z - this.gate2Pos.w / 2,
        this.gate2Pos.z + this.gate2Pos.w / 2
      );
    }

    // Locked Far-End Final Escape Door (Room 3 -> Final Escape Terrace)
    if (!this.doorOpen) {
      resolveBox(
        this.escapeDoorPos.x - this.escapeDoorPos.w / 2,
        this.escapeDoorPos.x + this.escapeDoorPos.w / 2,
        this.escapeDoorPos.z - 0.75,
        this.escapeDoorPos.z + 0.75
      );
    }

    return { x: outX, z: outZ };
  }

  private hasLineOfSight(x1: number, z1: number, x2: number, z2: number): boolean {
    for (let i = 0; i < this.currentLevel.walls.length; i++) {
      if (segmentIntersectsBox(x1, z1, x2, z2, this.currentLevel.walls[i])) {
        return false;
      }
    }
    return true;
  }

  private triggerFullAlert(reasonText: string, alertX: number, alertZ: number): void {
    const wasClear = this.alertPhase !== 'alert';
    this.alertPhase = 'alert';
    this.suspicion = 100;
    this.alertCooldown = 6.5;
    if (wasClear) {
      this.timesSpotted += 1;
      this.shakeIntensity = 0.42;
      soundEngine.playPoliceAlert();
      soundEngine.setMusicMode('chase');
      this.showBanner(reasonText, 2.8);
    }

    this.guards.forEach((g) => {
      if (g.stunTimer > 0) return;
      if (g.roomId !== this.currentRoomId) return;
      const d = Math.hypot(g.x - alertX, g.z - alertZ);
      if (d < 26 || g.state === 'chase') {
        g.state = 'chase';
        g.targetX = alertX;
        g.targetZ = alertZ;
      }
    });
  }

  private updateShowcase(dt: number): void {
    const t = this.elapsedClock;
    this.mouseLookX = THREE.MathUtils.damp(this.mouseLookX, this.mouseNormX, 4.5, dt);
    this.mouseLookY = THREE.MathUtils.damp(this.mouseLookY, this.mouseNormY, 4.5, dt);
    const camAngle = t * 0.22 + this.mouseLookX * 0.5;
    const radius = 19.5;
    this.camera.position.set(
      Math.cos(camAngle) * radius,
      13.5 + Math.sin(t * 0.4) * 1.2 - this.mouseLookY * 2.4,
      Math.sin(camAngle) * radius
    );
    this.camera.lookAt(0, 1.0, -2.5);

    if (this.thiefRig) {
      this.thiefRig.root.position.set(-4.5, 0, 5.5);
      this.thiefRig.root.rotation.y = Math.sin(t * 1.1) * 0.75 + 0.4;
      this.thiefRig.bodyGroup.position.y = Math.abs(Math.sin(t * 3.2)) * 0.08;
      this.thiefRig.head.rotation.y = Math.sin(t * 2.2) * 0.35;
    }

    this.updateAmbientWorldAnimations(dt, true);
  }

  private updateAmbientWorldAnimations(dt: number, patrolGuards = false): void {
    const t = this.elapsedClock;

    this.loots.forEach((item, idx) => {
      if (item.collected) return;
      item.rig.spinner.rotation.y += (item.def.kind === 'target' ? 1.45 : 2.1) * dt;
      item.rig.spinner.position.y = Math.sin(t * 2.8 + idx) * 0.1;
      const ringScale = 1 + Math.sin(t * 3.5 + idx) * 0.08;
      item.rig.ring.scale.set(ringScale, ringScale, 1);
    });

    if (this.keyRig && !this.hasKey) {
      this.keyRig.spinner.rotation.y += 2.2 * dt;
      this.keyRig.spinner.position.y = Math.sin(t * 3.2) * 0.14;
      const kScale = 1 + Math.sin(t * 4.0) * 0.1;
      this.keyRig.ring.scale.set(kScale, kScale, 1);
    }

    // Animate Insider Informant NPCs
    this.insiders.forEach((ins, idx) => {
      ins.rig.coinBadge.rotation.y += (ins.paid ? 0.6 : 2.6) * dt;
      ins.rig.coinBadge.position.y = 2.55 + Math.sin(t * 3.0 + idx) * 0.1;
      ins.rig.bodyGroup.position.y = Math.abs(Math.sin(t * 2.0 + idx)) * 0.04;
      const rScale = 1 + Math.sin(t * 3.8 + idx) * 0.08;
      ins.rig.ring.scale.set(rScale, rScale, 1);
    });

    if (this.cruiserRig) {
      const redActive = Math.floor(t * 5.2) % 2 === 0;
      this.cruiserRig.redMat.emissiveIntensity = redActive ? 2.4 : 0.2;
      this.cruiserRig.blueMat.emissiveIntensity = redActive ? 0.2 : 2.4;
    }

    this.cameras.forEach((cam) => {
      if (cam.disabled) {
        cam.rig.visionCone.visible = false;
        (cam.rig.statusLed.material as THREE.MeshStandardMaterial).emissiveIntensity = 0;
        return;
      }
      cam.phase += dt * cam.def.sweepSpeed;
      cam.yaw = cam.def.baseYaw + Math.sin(cam.phase) * cam.def.sweepAngle;
      cam.rig.headPivot.rotation.y = cam.yaw;
    });

    this.lasers.forEach((las) => {
      if (las.disabled) {
        las.active = false;
        las.rig.beams.forEach((b) => (b.visible = false));
        las.rig.ledMat.color.setHex(0x10b981);
        las.rig.ledMat.emissive.setHex(0x10b981);
        return;
      }
      if (las.def.cycleOff > 0) {
        const period = las.def.cycleOn + las.def.cycleOff;
        const cycleT = (t + (las.def.phaseOffset ?? 0)) % period;
        las.active = cycleT < las.def.cycleOn;
        const warningSoon = !las.active && period - cycleT < 0.45;
        las.rig.beams.forEach((b) => {
          b.visible = las.active || (warningSoon && Math.floor(t * 18) % 2 === 0);
        });
        las.rig.beamMat.opacity = las.active ? 0.88 : 0.35;
      } else {
        las.active = true;
        las.rig.beams.forEach((b) => (b.visible = true));
      }
    });

    if (patrolGuards) {
      this.guards.forEach((g) => {
        const wp = g.def.waypoints[g.waypointIdx];
        const dx = wp.x - g.x;
        const dz = wp.z - g.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 0.35) {
          g.waypointIdx = (g.waypointIdx + 1) % g.def.waypoints.length;
        } else {
          const step = Math.min(dist, g.def.speed * dt);
          g.x += (dx / dist) * step;
          g.z += (dz / dist) * step;
          g.yaw = lerpAngle(g.yaw, Math.atan2(dx, dz), Math.min(1, dt * 6));
          g.walkPhase += dt * 7;
          g.rig.leftLeg.rotation.x = Math.sin(g.walkPhase) * 0.5;
          g.rig.rightLeg.rotation.x = -Math.sin(g.walkPhase) * 0.5;
          g.rig.leftArm.rotation.x = -Math.sin(g.walkPhase) * 0.35;
        }
        g.rig.root.position.set(g.x, 0, g.z);
        g.rig.root.rotation.y = g.yaw;
      });
    }
  }

  private updateGameplay(dt: number): void {
    this.levelElapsedSec += dt;
    if (this.statusBannerTimer > 0) {
      this.statusBannerTimer -= dt;
      if (this.statusBannerTimer <= 0) this.statusBanner = null;
    }
    if (this.roomTransitionTimer > 0) {
      this.roomTransitionTimer -= dt;
      if (this.roomTransitionTimer <= 0) this.roomTransitionBanner = null;
    }

    // 0. Update Active Tool & Deception Timers
    if (this.coinCooldown > 0) this.coinCooldown = Math.max(0, this.coinCooldown - dt);

    if (this.decoyTimer > 0 && this.decoyRig && this.decoyPos) {
      this.decoyTimer -= dt;
      this.decoyRig.body.rotation.y += (this.decoyIsCoin ? 5.5 : 2.6) * dt;
      const pulse = 1 + ((this.elapsedClock * 2.8) % 1) * (this.decoyIsCoin ? 2.4 : 3.8);
      this.decoyRig.ring.scale.set(pulse, pulse, 1);
      this.decoyRig.ringMat.opacity = Math.max(0.08, 0.72 * (1 - ((this.elapsedClock * 2.8) % 1)));
      if (this.decoyTimer <= 0) this.clearDecoyEffect();
    }

    if (this.smokeTimer > 0) {
      this.smokeTimer = Math.max(0, this.smokeTimer - dt);
      if (this.smokeGroup) {
        this.smokeGroup.position.set(this.playerX, 0, this.playerZ);
        this.smokeGroup.rotation.y += 1.4 * dt;
        const fade = Math.min(1, this.smokeTimer / 1.4);
        this.smokeGroup.scale.setScalar(0.95 + Math.sin(this.elapsedClock * 4) * 0.08);
        this.smokeGroup.children.forEach((child) => {
          const mat = (child as THREE.Mesh).material as THREE.MeshBasicMaterial | undefined;
          if (mat) mat.opacity = 0.38 * fade;
        });
      }
      if (this.smokeTimer <= 0) this.clearSmokeEffect();
    }

    if (this.empTimer > 0) this.empTimer = Math.max(0, this.empTimer - dt);
    if (this.empWaveMesh) {
      this.empWaveProgress += dt * 1.9;
      const scale = 1 + this.empWaveProgress * 18;
      this.empWaveMesh.scale.set(scale, scale, 1);
      (this.empWaveMesh.material as THREE.MeshBasicMaterial).opacity = Math.max(
        0,
        0.85 * (1 - this.empWaveProgress)
      );
      if (this.empWaveProgress >= 1) this.clearEmpWave();
    }

    if (this.turboTimer > 0) {
      this.turboTimer = Math.max(0, this.turboTimer - dt);
      this.stamina = 100;
    }

    if (this.disguiseTimer > 0) {
      this.disguiseTimer = Math.max(0, this.disguiseTimer - dt);
      if (this.disguiseTimer <= 0) {
        this.showBanner('Cover Job Disguise wore off! Revisit the Locker anytime to fool police again.', 2.6);
      }
    }

    if (this.fakeCallTimer > 0 && this.fakeCallRig && this.fakeCallPos) {
      this.fakeCallTimer = Math.max(0, this.fakeCallTimer - dt);
      this.fakeCallRig.spinner.rotation.y += 3.2 * dt;
      this.fakeCallRig.spinner.position.y = Math.sin(this.elapsedClock * 4.5) * 0.16;
      const p = 1 + ((this.elapsedClock * 2.4) % 1) * 3.2;
      this.fakeCallRig.ring.scale.set(p, p, 1);
      this.fakeCallRig.ringMat.opacity = Math.max(0.08, 0.78 * (1 - ((this.elapsedClock * 2.4) % 1)));
      if (this.fakeCallTimer <= 0) this.clearFakeCallEffect();
    }

    if (this.holoTimer > 0 && this.holoRig && this.holoPos) {
      this.holoTimer = Math.max(0, this.holoTimer - dt);
      const cloneSpeed = 8.4;
      const tryX = this.holoPos.x + this.holoDir.x * cloneSpeed * dt;
      const tryZ = this.holoPos.z + this.holoDir.z * cloneSpeed * dt;
      const resolved = this.resolveCircleWalls(tryX, tryZ, 0.58);
      if (Math.hypot(resolved.x - tryX, resolved.z - tryZ) > 0.08) {
        const newAngle = Math.atan2(this.holoDir.x, this.holoDir.z) + Math.PI * 0.65;
        this.holoDir = { x: Math.sin(newAngle), z: Math.cos(newAngle) };
      }
      this.holoPos.x = resolved.x;
      this.holoPos.z = resolved.z;

      this.holoWalkPhase += dt * 15;
      const swing = Math.sin(this.holoWalkPhase);
      this.holoRig.root.position.set(this.holoPos.x, 0, this.holoPos.z);
      this.holoRig.root.rotation.y = Math.atan2(this.holoDir.x, this.holoDir.z);
      this.holoRig.leftLeg.rotation.x = swing * 0.75;
      this.holoRig.rightLeg.rotation.x = -swing * 0.75;
      this.holoRig.leftArm.rotation.x = -swing * 0.55;
      this.holoRig.rightArm.rotation.x = swing * 0.55;
      const pulse = 1 + Math.sin(this.elapsedClock * 8) * 0.16;
      this.holoRig.ring.scale.set(pulse, pulse, 1);

      if (this.holoTimer <= 0) {
        this.spawnBurst(this.holoPos.x, 1.0, this.holoPos.z, 0x38bdf8, 12);
        this.clearHoloEffect();
      }
    }

    // 1. Movement Input (Camera-Relative when player orbits with Mouse)
    let rawX = this.touchMoveX;
    let rawZ = this.touchMoveZ;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) rawZ -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) rawZ += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) rawX -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) rawX += 1;

    const rawLen = Math.hypot(rawX, rawZ);
    if (rawLen > 1) {
      rawX /= rawLen;
      rawZ /= rawLen;
    }

    const cosCam = Math.cos(this.camYaw);
    const sinCam = Math.sin(this.camYaw);
    const inputX = rawX * cosCam + rawZ * sinCam;
    const inputZ = -rawX * sinCam + rawZ * cosCam;
    const inputLen = Math.hypot(inputX, inputZ);

    const isSneaking =
      this.keys.has('ShiftLeft') ||
      this.keys.has('ShiftRight') ||
      this.keys.has('KeyC') ||
      this.touchSneakToggle;

    const wantsDash = (this.keys.has('Space') || this.touchDashHeld) && inputLen > 0.15 && !isSneaking;
    const isDashing = (wantsDash && this.stamina > 8) || (this.turboTimer > 0 && inputLen > 0.15);

    if (this.turboTimer > 0 && inputLen > 0.15) {
      this.turboSparkAccum += dt;
      if (this.turboSparkAccum > 0.06) {
        this.turboSparkAccum = 0;
        this.spawnBurst(this.playerX, 0.25, this.playerZ, 0x34d399, 2, true);
      }
    } else if (isDashing) {
      this.stamina = Math.max(0, this.stamina - 36 * dt);
      this.dustAccum += dt;
      if (this.dustAccum > 0.08) {
        this.dustAccum = 0;
        this.spawnBurst(this.playerX, 0.15, this.playerZ, 0xe2e8f0, 2, true);
      }
    } else {
      this.stamina = Math.min(100, this.stamina + (inputLen < 0.1 ? 28 : 16) * dt);
    }

    // 2. Move Thief
    const turboMult = this.turboTimer > 0 ? 1.55 : 1.0;
    const moveSpeed =
      (isDashing ? 12.6 : isSneaking ? 5.0 : 8.6) * this.playerSpeedMultiplier * turboMult;
    if (inputLen > 0.05) {
      const nextX = this.playerX + inputX * moveSpeed * dt;
      const nextZ = this.playerZ + inputZ * moveSpeed * dt;
      const resolved = this.resolveCircleWalls(nextX, nextZ, 0.56);
      this.playerX = resolved.x;
      this.playerZ = resolved.z;

      const targetYaw = Math.atan2(inputX, inputZ);
      this.playerYaw = lerpAngle(this.playerYaw, targetYaw, Math.min(1, dt * 13));

      this.walkPhase += dt * (isDashing ? 16 : isSneaking ? 6.5 : 10.5);
      this.stepTimer += dt;
      const stepInterval = isDashing ? 0.22 : isSneaking ? 0.48 : 0.33;
      if (this.stepTimer >= stepInterval) {
        this.stepTimer = 0;
        soundEngine.playStep(isSneaking);
      }
    }

    // 2b. Detect Smooth Room-to-Room Transitions
    const detectedRoom: 1 | 2 | 3 =
      this.playerX >= 33.5 ? 3 : this.playerZ <= -this.room1HalfD - 15.5 ? 2 : 1;
    if (detectedRoom !== this.currentRoomId) {
      this.currentRoomId = detectedRoom;
      const roomObj = this.rooms.find((r) => r.id === detectedRoom);
      if (roomObj) {
        this.triggerRoomTransition(`ENTERING ${roomObj.name.toUpperCase()}`);
        soundEngine.playChallengeStep();
      }
    }

    // 3. Hiding Spots
    this.nearHidingSpot = false;
    for (let i = 0; i < this.currentLevel.hidingSpots.length; i++) {
      const spot = this.currentLevel.hidingSpots[i];
      if (Math.hypot(this.playerX - spot.x, this.playerZ - spot.z) <= spot.radius) {
        this.nearHidingSpot = true;
        break;
      }
    }
    if (!this.nearHidingSpot) this.manualHideToggle = false;

    const wasHidden = this.isHidden;
    this.isHidden =
      this.smokeTimer > 0 ||
      (this.nearHidingSpot && (isSneaking || this.manualHideToggle || inputLen < 0.08));
    if (this.isHidden && !wasHidden) soundEngine.playHideToggle(true);

    // 4. Animate Thief Rig
    if (this.thiefRig) {
      this.thiefRig.root.position.set(this.playerX, 0, this.playerZ);
      this.thiefRig.root.rotation.y = this.playerYaw;

      const targetScaleY = this.isHidden ? 0.62 : isSneaking ? 0.82 : 1.0;
      this.thiefRig.bodyGroup.scale.y = THREE.MathUtils.damp(
        this.thiefRig.bodyGroup.scale.y,
        targetScaleY,
        12,
        dt
      );

      const swing = inputLen > 0.05 ? Math.sin(this.walkPhase) : 0;
      this.thiefRig.leftLeg.rotation.x = swing * (isDashing ? 0.78 : 0.55);
      this.thiefRig.rightLeg.rotation.x = -swing * (isDashing ? 0.78 : 0.55);
      this.thiefRig.leftArm.rotation.x = -swing * 0.5;
      this.thiefRig.rightArm.rotation.x = swing * 0.5;
      this.thiefRig.bodyGroup.rotation.x = THREE.MathUtils.damp(
        this.thiefRig.bodyGroup.rotation.x,
        isDashing ? 0.24 : isSneaking ? 0.16 : 0,
        10,
        dt
      );
      const sackGrowth = 1 + Math.min(0.42, this.lootCollectedCount * 0.05);
      this.thiefRig.lootSack.scale.set(0.95 * sackGrowth, 1.18 * sackGrowth, 0.82 * sackGrowth);
      this.thiefRig.disguiseGroup.visible = this.disguiseTimer > 0;

      const ringMat = this.thiefRig.ring.material as THREE.MeshBasicMaterial;
      if (this.disguiseTimer > 0) {
        ringMat.color.setHex(0xfacc15);
        ringMat.opacity = 0.76;
      } else if (this.isHidden) {
        ringMat.color.setHex(0x10b981);
        ringMat.opacity = 0.72;
      } else if (this.alertPhase === 'alert') {
        ringMat.color.setHex(0xef4444);
        ringMat.opacity = 0.7;
      } else {
        ringMat.color.setHex(0xf5b82e);
        ringMat.opacity = 0.42;
      }
    }

    // 5. Security Terminals Auto-Hack
    this.nearTerminalLabel = null;
    this.currentHackProgress = 0;
    const actionBoost = this.keys.has('KeyE') || this.touchActionHeld ? 2.2 : 1.0;

    for (let i = 0; i < this.terminals.length; i++) {
      const term = this.terminals[i];
      if (term.hacked) continue;
      if (Math.hypot(this.playerX - term.def.x, this.playerZ - term.def.z) < 2.0) {
        this.nearTerminalLabel = term.def.label;
        term.progress = Math.min(1, term.progress + dt * 1.15 * actionBoost);
        this.currentHackProgress = term.progress;
        if (term.progress >= 1) {
          term.hacked = true;
          term.rig.screenMat.color.setHex(0x10b981);
          term.rig.screenMat.emissive.setHex(0x10b981);
          (term.rig.ring.material as THREE.MeshBasicMaterial).color.setHex(0x10b981);
          soundEngine.playHackComplete();
          this.spawnBurst(term.def.x, 1.5, term.def.z, 0x34d399, 14);
          this.showBanner(`${term.def.label} hacked! Linked lasers & cameras disabled.`, 2.8);

          this.lasers.forEach((l) => {
            if (l.def.terminalId === term.id) l.disabled = true;
          });
          this.cameras.forEach((c) => {
            if (c.def.terminalId === term.id) c.disabled = true;
          });
          this.checkSequentialProgression();
        }
      } else {
        term.progress = Math.max(0, term.progress - dt * 0.6);
      }
    }

    // 5b. Repeatable Police Deception Job Stations
    this.nearTrickStation = null;
    for (let i = 0; i < this.trickStations.length; i++) {
      const st = this.trickStations[i];
      if (st.cooldown > 0) st.cooldown = Math.max(0, st.cooldown - dt);
      const isReady = st.cooldown <= 0;
      st.rig.topSpinner.rotation.y += (isReady ? 2.4 : 0.45) * dt;
      st.rig.topSpinner.position.y =
        (st.kind === 'fake_call' ? 2.52 : 2.48) + Math.sin(this.elapsedClock * 3.4 + i) * 0.1;
      st.rig.beaconMat.emissiveIntensity = isReady
        ? 1.35 + Math.sin(this.elapsedClock * 5 + i) * 0.3
        : 0.15;
      st.rig.ringMat.opacity = isReady ? 0.58 + Math.sin(this.elapsedClock * 4 + i) * 0.14 : 0.16;

      if (Math.hypot(this.playerX - st.x, this.playerZ - st.z) < 2.25) {
        if (isReady) {
          st.progress = Math.min(1, st.progress + dt * 1.35 * actionBoost);
          this.nearTrickStation = {
            label: st.label,
            kind: st.kind,
            progress: st.progress,
            ready: true,
            cooldownSec: 0,
          };
          if (st.progress >= 1) {
            st.progress = 0;
            st.cooldown = 14.0;
            st.timesUsed += 1;
            this.tricksCompleted += 1;
            soundEngine.playTrickComplete(st.kind);

            const wasChased =
              this.alertPhase !== 'clear' || this.guards.some((g) => g.state === 'chase');

            if (st.kind === 'fake_call') {
              this.clearFakeCallEffect();
              const farRawX = this.playerX >= 0 ? -this.currentLevel.width * 0.32 : this.currentLevel.width * 0.32;
              const farRawZ = this.playerZ >= 0 ? -this.currentLevel.depth * 0.3 : this.currentLevel.depth * 0.25;
              const safeFar = this.resolveCircleWalls(farRawX, farRawZ, 1.2);
              const beaconRig = createFakeCallBeaconModel();
              beaconRig.root.position.set(safeFar.x, 0, safeFar.z);
              this.levelGroup.add(beaconRig.root);
              this.fakeCallRig = beaconRig;
              this.fakeCallPos = { x: safeFar.x, z: safeFar.z };
              this.fakeCallTimer = 8.5;

              let luredCount = 0;
              this.guards.forEach((g) => {
                if (g.stunTimer > 0) return;
                if (g.roomId === st.roomId || g.state === 'chase') {
                  g.state = 'suspicious';
                  g.targetX = safeFar.x;
                  g.targetZ = safeFar.z;
                  g.distractedByCurrentLure = true;
                  luredCount += 1;
                }
              });

              this.alertPhase = 'clear';
              this.suspicion = 0;
              this.alertCooldown = 0;
              soundEngine.setMusicMode('stealth');
              this.spawnBurst(st.x, 1.8, st.z, 0xf43f5e, 14);
              this.spawnBurst(safeFar.x, 1.5, safeFar.z, 0xfde047, 18);

              if (wasChased) this.creditPoliceEvade('False Tip Call shook off chasing police!');
              this.creditPoliceDistraction(
                Math.max(1, Math.min(2, luredCount)),
                st.timesUsed > 1
                  ? `Fooled police AGAIN with False Tip Call (${luredCount} lured)!`
                  : `False Tip Call fooled ${luredCount} police officer${luredCount !== 1 ? 's' : ''}!`
              );
            } else {
              this.disguiseTimer = 9.5;
              this.alertPhase = 'clear';
              this.suspicion = 0;
              this.alertCooldown = 0;
              this.guards.forEach((g) => {
                g.fooledByDisguiseCooldown = 0;
                if (g.state === 'chase' || g.state === 'suspicious') g.state = 'patrol';
              });
              soundEngine.setMusicMode('stealth');
              this.spawnBurst(this.playerX, 1.6, this.playerZ, 0xfacc15, 16);

              if (wasChased) this.creditPoliceEvade('Cover Job Disguise tricked chasing police!');
              this.creditPoliceDistraction(
                1,
                st.timesUsed > 1
                  ? 'COVER JOB DISGUISE AGAIN! Walk past police for 9.5s!'
                  : 'COVER JOB DISGUISE ACTIVE (9.5s)! Police think you work here!'
              );
            }
          }
        } else {
          st.progress = 0;
          this.nearTrickStation = {
            label: st.label,
            kind: st.kind,
            progress: 0,
            ready: false,
            cooldownSec: Math.ceil(st.cooldown),
          };
        }
      } else {
        st.progress = Math.max(0, st.progress - dt * 0.8);
      }
    }

    // 5c. Detect Nearby Insider Informant NPCs (Pay ₹50 via [B] or Button!)
    this.nearInsider = null;
    for (let i = 0; i < this.insiders.length; i++) {
      const ins = this.insiders[i];
      if (Math.hypot(this.playerX - ins.x, this.playerZ - ins.z) < 3.0) {
        this.nearInsider = {
          id: ins.id,
          x: ins.x,
          z: ins.z,
          name: ins.name,
          role: ins.role,
          cost: ins.cost,
          paid: ins.paid,
        };
        break;
      }
    }

    // 6. Collect Loot & Centerpiece Target
    for (let i = 0; i < this.loots.length; i++) {
      const item = this.loots[i];
      if (item.collected) continue;
      const grabDist = item.def.kind === 'target' ? 1.75 : 1.4;
      if (Math.hypot(this.playerX - item.def.x, this.playerZ - item.def.z) < grabDist) {
        item.collected = true;
        item.rig.spinner.visible = false;
        item.rig.ring.visible = false;
        if (item.rig.beam) item.rig.beam.visible = false;

        this.lootValue += item.def.value * this.lootMultiplier;
        this.lootCollectedCount += 1;
        const isTarget = item.def.kind === 'target';
        soundEngine.playLootPickup(isTarget);
        this.spawnBurst(
          item.def.x,
          isTarget ? 1.4 : 0.7,
          item.def.z,
          isTarget ? 0xfde047 : item.def.kind === 'coin' ? 0x22c55e : 0xf5b82e,
          isTarget ? 22 : 10
        );

        if (isTarget) {
          this.hasTarget = true;
          this.showBanner(`${this.currentLevel.targetName} SECURED! Hack the Final Escape Lock to open the exit!`, 3.6);
        }

        if (!this.hasCash && this.lootValue >= this.cashGoal) {
          this.hasCash = true;
          this.showBanner(`ROOM 1 CASH GOAL COMPLETE ($${this.lootValue.toLocaleString()})!`, 3.2);
        }

        this.checkSequentialProgression();
      }
    }

    // 6b. Collect Golden Escape Key in Room 2
    if (this.keyRig && !this.hasKey) {
      if (Math.hypot(this.playerX - this.keyPos.x, this.playerZ - this.keyPos.z) < 1.8) {
        this.hasKey = true;
        this.keyRig.spinner.visible = false;
        this.keyRig.ring.visible = false;
        this.keyRig.beam.visible = false;
        soundEngine.playKeyPickup();
        this.spawnBurst(this.keyPos.x, 1.5, this.keyPos.z, 0x22d3ee, 22);
        this.spawnBurst(this.keyPos.x, 1.8, this.keyPos.z, 0xfde047, 16);
        this.showBanner('GOLDEN ESCAPE KEY FOUND in Room 2! Finish Task 2 to unlock Room 3!', 3.6);
        this.checkSequentialProgression();
      }
    }

    // Friendly notices if bumping into locked Bulkhead Gate 1, Gate 2, or Final Escape Door
    if (this.lockedDoorNoticeCooldown > 0) this.lockedDoorNoticeCooldown -= dt;
    if (this.lockedDoorNoticeCooldown <= 0) {
      if (
        !this.room2Unlocked &&
        Math.hypot(this.playerX - this.gate1Pos.x, this.playerZ - this.gate1Pos.z) < 4.0
      ) {
        this.lockedDoorNoticeCooldown = 2.6;
        soundEngine.playLocked();
        const miss: string[] = [];
        if (!this.hasCash) miss.push(`$${Math.max(0, this.cashGoal - this.lootValue).toLocaleString()} Cash`);
        if (!this.isRoomTerminalsHacked(1)) miss.push('Hack Room 1 Security');
        if (this.evadesDone + this.distractionsDone < 1) miss.push('Evade or Distract 1 Police');
        this.showBanner(`ROOM 2 GATE LOCKED! Finish Task 1: ${miss.join(' · ')}`, 3.5);
      } else if (
        this.room2Unlocked &&
        !this.room3Unlocked &&
        Math.hypot(this.playerX - this.gate2Pos.x, this.playerZ - this.gate2Pos.z) < 4.0
      ) {
        this.lockedDoorNoticeCooldown = 2.6;
        soundEngine.playLocked();
        const miss: string[] = [];
        if (!this.hasKey) miss.push('Golden Key');
        if (!this.isRoomTerminalsHacked(2)) miss.push('Hack Room 2 Vault Panel');
        if (this.evadesDone < this.evadesRequired) miss.push(`Evade Police (${this.evadesDone}/${this.evadesRequired})`);
        if (this.distractionsDone < this.distractionsRequired) {
          miss.push(`Distract Police (${this.distractionsDone}/${this.distractionsRequired})`);
        }
        this.showBanner(`ROOM 3 GATE LOCKED! Finish Task 2: ${miss.join(' · ')}`, 3.5);
      } else if (
        this.room3Unlocked &&
        !this.doorOpen &&
        Math.hypot(this.playerX - this.escapeDoorPos.x, this.playerZ - this.escapeDoorPos.z) < 4.2
      ) {
        this.lockedDoorNoticeCooldown = 2.6;
        soundEngine.playLocked();
        const miss: string[] = [];
        if (!this.hasTarget) miss.push(`Grab ${this.currentLevel.targetName}`);
        if (!this.isRoomTerminalsHacked(3)) miss.push('Hack Final Escape Lock');
        this.showBanner(`FINAL ESCAPE DOOR LOCKED! Finish Task 3: ${miss.join(' · ')}`, 3.5);
      }
    }

    // 7. Dynamic 3D Guide Compass Arrow (Guides sequentially through Room 1 -> Corridor 1 -> Room 2 -> Corridor 2 -> Room 3 -> Far-End Escape!)
    if (this.escapeArrow) {
      let guideTargetX = this.escapeDoorPos.x;
      let guideTargetZ = this.escapeDoorPos.z;
      let guideHex = 0x34d399;
      let showArrow = true;

      if (!this.room2Unlocked) {
        const r1Term = !this.isRoomTerminalsHacked(1)
          ? this.terminals.find((t) => t.roomId === 1 && !t.hacked)
          : undefined;
        if (!this.hasCash) {
          const nextCash = this.loots.find((l) => l.roomId === 1 && !l.collected);
          if (nextCash) {
            guideTargetX = nextCash.def.x;
            guideTargetZ = nextCash.def.z;
            guideHex = 0xf5b82e;
          }
        } else if (r1Term) {
          guideTargetX = r1Term.def.x;
          guideTargetZ = r1Term.def.z;
          guideHex = 0x38bdf8;
        } else {
          guideTargetX = this.gate1Pos.x;
          guideTargetZ = this.gate1Pos.z;
          guideHex = 0xf43f5e;
        }
      } else if (this.currentRoomId === 1) {
        guideTargetX = this.gate1Pos.x;
        guideTargetZ = this.gate1Pos.z - 6;
        guideHex = 0x38bdf8;
      } else if (!this.room3Unlocked) {
        const r2Term = !this.isRoomTerminalsHacked(2)
          ? this.terminals.find((t) => t.roomId === 2 && !t.hacked)
          : undefined;
        if (!this.hasKey) {
          guideTargetX = this.keyPos.x;
          guideTargetZ = this.keyPos.z;
          guideHex = 0x22d3ee;
        } else if (r2Term) {
          guideTargetX = r2Term.def.x;
          guideTargetZ = r2Term.def.z;
          guideHex = 0x38bdf8;
        } else {
          guideTargetX = this.gate2Pos.x;
          guideTargetZ = this.gate2Pos.z;
          guideHex = 0xf5b82e;
        }
      } else if (this.currentRoomId === 2) {
        guideTargetX = this.gate2Pos.x + 6;
        guideTargetZ = this.gate2Pos.z;
        guideHex = 0xf5b82e;
      } else if (!this.doorOpen) {
        const targetItem = this.loots.find((l) => !l.collected && l.def.kind === 'target');
        const r3Term = !this.isRoomTerminalsHacked(3)
          ? this.terminals.find((t) => t.roomId === 3 && !t.hacked)
          : undefined;
        if (targetItem) {
          guideTargetX = targetItem.def.x;
          guideTargetZ = targetItem.def.z;
          guideHex = 0xfde047;
        } else if (r3Term) {
          guideTargetX = r3Term.def.x;
          guideTargetZ = r3Term.def.z;
          guideHex = 0x38bdf8;
        }
      } else {
        guideTargetX = this.currentLevel.escapeZone.x;
        guideTargetZ = this.currentLevel.escapeZone.z;
        guideHex = 0x34d399;
      }

      this.escapeArrow.visible = showArrow;
      const arrowMat = this.escapeArrow.userData.arrowMat as THREE.MeshStandardMaterial | undefined;
      if (arrowMat) {
        arrowMat.color.setHex(guideHex);
        arrowMat.emissive.setHex(guideHex);
      }
      this.escapeArrow.position.set(this.playerX, Math.sin(this.elapsedClock * 6) * 0.1, this.playerZ);
      this.escapeArrow.rotation.y = Math.atan2(
        guideTargetX - this.playerX,
        guideTargetZ - this.playerZ
      );
    }

    // 7b. Animate Bulkhead Gate 1, Bulkhead Gate 2, and Far-End Final Escape Door
    const animateBulkhead = (rig: RoomBulkheadRig | null, isOpen: boolean, angle: number): number => {
      const next = THREE.MathUtils.damp(angle, isOpen ? 1.55 : 0, 5.5, dt);
      if (rig) {
        rig.leftDoorPivot.rotation.y = next;
        rig.rightDoorPivot.rotation.y = -next;
        rig.lockMesh.visible = !isOpen;
        const hex = isOpen ? 0x10b981 : 0xf43f5e;
        rig.lightMat.color.setHex(hex);
        rig.lightMat.emissive.setHex(hex);
        rig.doorGlowMat.color.setHex(hex);
        rig.doorGlowMat.emissive.setHex(hex);
      }
      return next;
    };
    this.gate1OpenAngle = animateBulkhead(this.gate1Rig, this.room2Unlocked, this.gate1OpenAngle);
    this.gate2OpenAngle = animateBulkhead(this.gate2Rig, this.room3Unlocked, this.gate2OpenAngle);

    if (this.escapeGateRig) {
      this.doorOpenAngle = THREE.MathUtils.damp(this.doorOpenAngle, this.doorOpen ? 1.65 : 0, 5.5, dt);
      this.escapeGateRig.leftDoorPivot.rotation.y = this.doorOpenAngle;
      this.escapeGateRig.rightDoorPivot.rotation.y = -this.doorOpenAngle;
      this.escapeGateRig.lockGroup.visible = !this.doorOpen;

      const hex = this.doorOpen ? 0x10b981 : 0xf43f5e;
      this.escapeGateRig.lightMat.color.setHex(hex);
      this.escapeGateRig.lightMat.emissive.setHex(hex);
      this.escapeGateRig.doorGlowMat.color.setHex(hex);
      this.escapeGateRig.doorGlowMat.emissive.setHex(hex);
    }

    // Mission 36 Grand Final Escape Celebration Fireworks on the Far-End Terrace!
    if (this.doorOpen && this.currentLevel.id === 36) {
      this.finaleFireworkAccum += dt;
      if (this.finaleFireworkAccum > 0.65) {
        this.finaleFireworkAccum = 0;
        const fwColors = [0xfde047, 0x34d399, 0x38bdf8, 0xf472b6, 0xa855f7];
        const fx = this.currentLevel.escapeZone.x + (Math.random() - 0.5) * 14;
        const fz = this.currentLevel.escapeZone.z + (Math.random() - 0.5) * 8;
        this.spawnBurst(fx, 4.5 + Math.random() * 2.5, fz, fwColors[Math.floor(Math.random() * fwColors.length)], 16);
      }
    }

    if (this.getawayRig) {
      if (this.doorOpen) {
        this.getawayRig.padMat.color.setHex(0x10b981);
        this.getawayRig.padMat.opacity = 0.68 + Math.sin(this.elapsedClock * 5) * 0.2;
        this.getawayRig.beaconMat.opacity = 0.28 + Math.sin(this.elapsedClock * 4) * 0.09;
        this.getawayRig.headlightMat.color.setHex(0x34d399);
        this.getawayRig.headlightMat.emissive.setHex(0x10b981);
        this.getawayRig.cornerLampMat.color.setHex(0x34d399);
        this.getawayRig.cornerLampMat.emissive.setHex(0x10b981);
        this.getawayRig.cornerLampMat.emissiveIntensity = 1.8;

        // Escape North through the open Final Escape Door OR reach the Getaway Van Pad!
        const passedThroughNorthDoor =
          this.playerZ <= this.escapeDoorPos.z - 1.35 &&
          Math.abs(this.playerX - this.escapeDoorPos.x) <= this.escapeDoorPos.w * 0.55;
        const escDist = Math.hypot(
          this.playerX - this.currentLevel.escapeZone.x,
          this.playerZ - this.currentLevel.escapeZone.z
        );
        if (passedThroughNorthDoor || escDist <= this.currentLevel.escapeZone.radius) {
          this.completeMission();
          return;
        }
      } else {
        this.getawayRig.padMat.color.setHex(0xf59e0b);
        this.getawayRig.padMat.opacity = 0.42;
        this.getawayRig.beaconMat.opacity = 0.06;
        this.getawayRig.cornerLampMat.color.setHex(0xf59e0b);
        this.getawayRig.cornerLampMat.emissive.setHex(0xf59e0b);
        this.getawayRig.cornerLampMat.emissiveIntensity = 0.9;
      }
    }

    // 8. Lasers, Cameras & Police Officers AI
    this.updateAmbientWorldAnimations(dt, false);

    let seenThisFrame = false;
    let seeRate = 0;

    for (let i = 0; i < this.lasers.length; i++) {
      const las = this.lasers[i];
      if (!this.securitySystemsEnabled || this.empTimer > 0) {
        las.rig.beams.forEach((b) => (b.visible = false));
        continue;
      }
      if (las.triggerCooldown > 0) las.triggerCooldown -= dt;
      if (!las.active || las.disabled) continue;
      const dist = distPointToSegment(
        this.playerX,
        this.playerZ,
        las.def.x1,
        las.def.z1,
        las.def.x2,
        las.def.z2
      );
      if (dist < 0.5 && las.triggerCooldown <= 0) {
        las.triggerCooldown = 3.0;
        this.triggerFullAlert('LASER TRIPPED! Police are rushing in!', this.playerX, this.playerZ);
      }
    }

    for (let i = 0; i < this.cameras.length; i++) {
      const cam = this.cameras[i];
      if (cam.disabled || !this.securitySystemsEnabled || this.empTimer > 0) {
        cam.rig.visionCone.visible = false;
        continue;
      }
      cam.rig.visionCone.visible = true;
      const dx = this.playerX - cam.def.x;
      const dz = this.playerZ - cam.def.z;
      const dist = Math.hypot(dx, dz);
      let seesPlayer = false;
      const disguisedSafe = this.disguiseTimer > 0;
      if (!this.isHidden && !disguisedSafe && dist < cam.def.range * this.guardVisionMultiplier) {
        const angleToPlayer = Math.atan2(dx, dz);
        const diff = Math.abs(normalizeAngle(angleToPlayer - cam.yaw));
        const halfFov = THREE.MathUtils.degToRad(cam.def.fovDeg / 2);
        if (diff <= halfFov && this.hasLineOfSight(cam.def.x, cam.def.z, this.playerX, this.playerZ)) {
          seesPlayer = true;
          seenThisFrame = true;
          seeRate = Math.max(seeRate, isSneaking ? 65 : 105);
        }
      }
      cam.rig.visionMat.color.setHex(seesPlayer ? 0xef4444 : 0x38bdf8);
      cam.rig.visionMat.opacity = seesPlayer ? 0.4 : 0.2;
    }

    const heightenedAlert = this.hasCash || this.hasKey ? 1.07 : 1.0;

    for (let i = 0; i < this.guards.length; i++) {
      const g = this.guards[i];
      if (g.evadeCooldown > 0) g.evadeCooldown = Math.max(0, g.evadeCooldown - dt);
      if (g.fooledByDisguiseCooldown > 0) {
        g.fooledByDisguiseCooldown = Math.max(0, g.fooledByDisguiseCooldown - dt);
      }

      if (g.stunTimer > 0) {
        g.stunTimer = Math.max(0, g.stunTimer - dt);
        g.rig.visionCone.visible = false;
        g.rig.alertSprite.visible = false;
        g.rig.questionSprite.visible = false;
        g.rig.stunRing.visible = true;
        g.rig.stunRing.rotation.y += 5.5 * dt;
        g.rig.leftLeg.rotation.x = THREE.MathUtils.damp(g.rig.leftLeg.rotation.x, 0, 8, dt);
        g.rig.rightLeg.rotation.x = THREE.MathUtils.damp(g.rig.rightLeg.rotation.x, 0, 8, dt);
        g.rig.root.position.set(g.x, 0, g.z);
        continue;
      }
      g.rig.visionCone.visible = true;
      g.rig.stunRing.visible = false;

      const dxToP = this.playerX - g.x;
      const dzToP = this.playerZ - g.z;
      const distToP = Math.hypot(dxToP, dzToP);

      if (this.holoTimer > 0 && this.holoPos) {
        if (Math.hypot(g.x - this.holoPos.x, g.z - this.holoPos.z) <= 28) {
          g.state = 'suspicious';
          g.targetX = this.holoPos.x;
          g.targetZ = this.holoPos.z;
        }
      } else if (this.fakeCallTimer > 0 && this.fakeCallPos && g.state !== 'chase') {
        if (Math.hypot(g.x - this.fakeCallPos.x, g.z - this.fakeCallPos.z) <= 44) {
          g.state = 'suspicious';
          g.targetX = this.fakeCallPos.x;
          g.targetZ = this.fakeCallPos.z;
        }
      } else if (this.decoyTimer > 0 && this.decoyPos && g.state !== 'chase') {
        if (Math.hypot(g.x - this.decoyPos.x, g.z - this.decoyPos.z) <= this.decoyRadius) {
          g.state = 'suspicious';
          g.targetX = this.decoyPos.x;
          g.targetZ = this.decoyPos.z;
          if (!g.distractedByCurrentLure) {
            g.distractedByCurrentLure = true;
            this.creditPoliceDistraction(1, 'Officer lured to distraction!');
          }
        }
      }

      let canSee = false;
      const effectiveViewRange = g.def.viewRange * this.guardVisionMultiplier * heightenedAlert;
      const disguisedProtected = this.disguiseTimer > 0;
      const hiddenSafe =
        this.smokeTimer > 0 ||
        disguisedProtected ||
        (this.isHidden && !(g.state === 'chase' && distToP < 2.2));

      if (disguisedProtected && distToP < effectiveViewRange * 0.85 && g.fooledByDisguiseCooldown <= 0) {
        if (this.hasLineOfSight(g.x, g.z, this.playerX, this.playerZ)) {
          g.fooledByDisguiseCooldown = 8.0;
          soundEngine.playSuspicionPing();
          this.creditPoliceEvade('Fooled officer right in front of them with Cover Job!');
          this.creditPoliceDistraction(1, 'Officer deceived by your Cover Job Disguise!');
        }
      }

      if (!hiddenSafe && distToP < effectiveViewRange) {
        const angleToP = Math.atan2(dxToP, dzToP);
        const angleDiff = Math.abs(normalizeAngle(angleToP - g.yaw));
        const halfCone = THREE.MathUtils.degToRad((g.def.viewAngle * heightenedAlert) / 2);
        const closeBump = distToP < (isSneaking ? 1.15 : 2.1);
        if (
          (angleDiff <= halfCone || closeBump) &&
          this.hasLineOfSight(g.x, g.z, this.playerX, this.playerZ)
        ) {
          canSee = true;
          seenThisFrame = true;
          const distFactor = 1.45 - (distToP / effectiveViewRange) * 0.45;
          seeRate = Math.max(seeRate, (isSneaking ? 76 : 132) * distFactor);
        }
      }

      if (!canSee && distToP < 8.4 && g.evadeCooldown <= 0 && (inputLen > 0.08 || this.isHidden)) {
        g.evadeCooldown = 7.0;
        this.creditPoliceEvade(
          this.isHidden ? 'Hidden right past police!' : 'Slipped past watching police!'
        );
      }

      if (canSee) {
        g.targetX = this.playerX;
        g.targetZ = this.playerZ;
        if (this.alertPhase === 'alert' || this.suspicion >= 82 || distToP < 5.5) {
          g.state = 'chase';
        } else if (g.state === 'patrol') {
          g.state = 'suspicious';
          soundEngine.playSuspicionPing();
        }
      }

      let moveToX = g.targetX;
      let moveToZ = g.targetZ;
      let speed = g.def.speed;

      if (g.state === 'patrol') {
        const wp = g.def.waypoints[g.waypointIdx];
        moveToX = wp.x;
        moveToZ = wp.z;
        if (Math.hypot(moveToX - g.x, moveToZ - g.z) < 0.35) {
          if (g.pauseTimer < (g.def.pauseAtWaypoints ?? 0.7)) {
            g.pauseTimer += dt;
            speed = 0;
          } else {
            g.pauseTimer = 0;
            g.waypointIdx = (g.waypointIdx + 1) % g.def.waypoints.length;
          }
        }
      } else if (g.state === 'suspicious') {
        speed = this.holoTimer > 0 ? g.def.chaseSpeed * 0.96 : g.def.speed * 1.15;
        if (!canSee && Math.hypot(moveToX - g.x, moveToZ - g.z) < 1.15) {
          if (
            (this.decoyTimer > 0 && this.decoyPos) ||
            (this.fakeCallTimer > 0 && this.fakeCallPos) ||
            (this.holoTimer > 0 && this.holoPos)
          ) {
            speed = 0;
          } else {
            g.state = 'patrol';
          }
        }
      } else if (g.state === 'chase') {
        speed = g.def.chaseSpeed * heightenedAlert;
        if (canSee || (!hiddenSafe && distToP < 10.5)) {
          g.targetX = this.playerX;
          g.targetZ = this.playerZ;
          moveToX = this.playerX;
          moveToZ = this.playerZ;
        } else if (this.alertCooldown <= 0) {
          g.state = 'patrol';
        }
      }

      speed *= this.guardSpeedMultiplier;

      if (speed > 0.01) {
        const mdx = moveToX - g.x;
        const mdz = moveToZ - g.z;
        const mdist = Math.hypot(mdx, mdz);
        if (mdist > 0.15) {
          const step = Math.min(mdist, speed * dt);
          const resolved = this.resolveCircleWalls(
            g.x + (mdx / mdist) * step,
            g.z + (mdz / mdist) * step,
            0.56
          );
          g.x = resolved.x;
          g.z = resolved.z;

          const watchSweep =
            g.state === 'patrol' ? Math.sin(this.elapsedClock * 2.1 + i * 1.9) * 0.36 : 0;
          const desiredYaw = Math.atan2(mdx, mdz) + watchSweep;
          g.yaw = lerpAngle(g.yaw, desiredYaw, Math.min(1, dt * (g.state === 'chase' ? 12 : 7.5)));
          g.walkPhase += dt * (g.state === 'chase' ? 14.5 : 8.0);
          g.rig.leftLeg.rotation.x = Math.sin(g.walkPhase) * 0.58;
          g.rig.rightLeg.rotation.x = -Math.sin(g.walkPhase) * 0.58;
          g.rig.leftArm.rotation.x = -Math.sin(g.walkPhase) * 0.42;
        }
      } else {
        g.yaw += Math.sin(this.elapsedClock * 2.8 + i * 1.7) * 0.85 * dt;
        g.rig.leftLeg.rotation.x = THREE.MathUtils.damp(g.rig.leftLeg.rotation.x, 0, 8, dt);
        g.rig.rightLeg.rotation.x = THREE.MathUtils.damp(g.rig.rightLeg.rotation.x, 0, 8, dt);
      }

      g.rig.root.position.set(g.x, 0, g.z);
      g.rig.root.rotation.y = g.yaw;

      if (g.state === 'chase') {
        g.rig.visionMat.color.setHex(0xef4444);
        g.rig.visionMat.opacity = 0.36;
        g.rig.alertSprite.visible = true;
        g.rig.questionSprite.visible = false;
      } else if (g.state === 'suspicious') {
        g.rig.visionMat.color.setHex(0xf97316);
        g.rig.visionMat.opacity = 0.3;
        g.rig.alertSprite.visible = false;
        g.rig.questionSprite.visible = true;
      } else {
        g.rig.visionMat.color.setHex(0xfbbf24);
        g.rig.visionMat.opacity = 0.22;
        g.rig.alertSprite.visible = false;
        g.rig.questionSprite.visible = false;
      }

      const catchDist = g.state === 'chase' ? 1.15 : 0.85;
      if (distToP < catchDist && !hiddenSafe) {
        this.triggerGameOver('Caught by a patrolling police officer!');
        return;
      }
    }

    // 9. Suspicion & Alert Cooldown
    if (seenThisFrame) {
      this.suspicion = Math.min(100, this.suspicion + seeRate * dt);
      if (this.suspicion >= 100) {
        this.triggerFullAlert('POLICE ALERT! Outrun them, deploy tools, or pay an Insider!', this.playerX, this.playerZ);
      } else if (this.alertPhase === 'clear' && this.suspicion > 15) {
        this.alertPhase = 'suspicious';
      }
    } else {
      if (this.alertPhase === 'alert') {
        this.alertCooldown = Math.max(0, this.alertCooldown - dt);
        if (this.alertCooldown <= 0) {
          this.alertPhase = 'clear';
          this.suspicion = 0;
          this.guards.forEach((g) => (g.state = 'patrol'));
          soundEngine.setMusicMode('stealth');
          this.creditPoliceEvade('Escaped police chase!');
        }
      } else {
        this.suspicion = Math.max(0, this.suspicion - 36 * dt);
        if (this.suspicion < 5) this.alertPhase = 'clear';
      }
    }

    // 10. Interactive Mouse + Scroll Wheel Smooth 3D Chase Camera
    this.camYaw = THREE.MathUtils.damp(this.camYaw, this.camYawTarget, 9.5, dt);
    this.camPitch = THREE.MathUtils.damp(this.camPitch, this.camPitchTarget, 9.5, dt);
    this.camDistance = THREE.MathUtils.damp(this.camDistance, this.camDistanceTarget, 8.5, dt);
    this.mouseLookX = THREE.MathUtils.damp(
      this.mouseLookX,
      this.isDraggingCamera ? 0 : this.mouseNormX,
      5.5,
      dt
    );
    this.mouseLookY = THREE.MathUtils.damp(
      this.mouseLookY,
      this.isDraggingCamera ? 0 : this.mouseNormY,
      5.5,
      dt
    );

    const aspect = this.camera.aspect;
    const mobileZoomOut = aspect < 0.9 ? 6.5 : 0;
    const effectiveDist = this.camDistance + mobileZoomOut;

    // Combine drag orbit angle with live free-mouse look sweep
    const effectiveYaw = this.camYaw - this.mouseLookX * 0.42;
    const effectivePitch = THREE.MathUtils.clamp(
      this.camPitch - this.mouseLookY * 0.16,
      0.26,
      1.32
    );

    const horizDist = Math.cos(effectivePitch) * effectiveDist;
    const camHeight = Math.max(2.6, Math.sin(effectivePitch) * effectiveDist + 1.0);
    const sinEff = Math.sin(effectiveYaw);
    const cosEff = Math.cos(effectiveYaw);

    const lookAheadX = inputX * 1.9 + (this.mouseLookX * cosEff - this.mouseLookY * sinEff) * 1.8;
    const lookAheadZ = inputZ * 1.9 + (-this.mouseLookX * sinEff - this.mouseLookY * cosEff) * 1.8;

    _camDesired.set(
      this.playerX + sinEff * horizDist + lookAheadX * 0.45,
      camHeight,
      this.playerZ + cosEff * horizDist + lookAheadZ * 0.45
    );

    if (this.shakeIntensity > 0.005) {
      _camDesired.x += (Math.random() - 0.5) * this.shakeIntensity;
      _camDesired.z += (Math.random() - 0.5) * this.shakeIntensity;
      this.shakeIntensity = THREE.MathUtils.damp(this.shakeIntensity, 0, 7, dt);
    }

    this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, _camDesired.x, 8.0, dt);
    this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, _camDesired.y, 8.0, dt);
    this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, _camDesired.z, 8.0, dt);

    _camLookTarget.set(
      this.playerX + lookAheadX * 0.55,
      0.85,
      this.playerZ + lookAheadZ * 0.55
    );
    this.camera.lookAt(_camLookTarget);

    this.keyLight.position.set(this.playerX + 14, 28, this.playerZ + 16);
    this.keyLight.target.position.set(this.playerX, 0, this.playerZ);

    this.hudEmitAccum += dt;
    if (this.hudEmitAccum >= 0.05) {
      this.hudEmitAccum = 0;
      this.emitHud();
    }
  }

  private buildTaskSteps(): { tasks: TaskStep[]; activeTaskIndex: 0 | 1 | 2 | 3 } {
    const r1TermOk = this.isRoomTerminalsHacked(1);
    const r2TermOk = this.isRoomTerminalsHacked(2);
    const r3TermOk = this.isRoomTerminalsHacked(3);

    const t1Parts: string[] = [];
    t1Parts.push(this.hasCash ? 'Cash ✓' : `$${this.lootValue.toLocaleString()}/$${this.cashGoal.toLocaleString()}`);
    if (this.securitySystemsEnabled) t1Parts.push(r1TermOk ? 'Hack ✓' : 'Hack R1');
    t1Parts.push(this.evadesDone + this.distractionsDone >= 1 ? 'Outsmart ✓' : 'Evade/Trick 1 Police');

    const t2Parts: string[] = [];
    t2Parts.push(this.hasKey ? 'Key ✓' : 'Golden Key');
    if (this.securitySystemsEnabled) t2Parts.push(r2TermOk ? 'Vault Hack ✓' : 'Hack R2');
    t2Parts.push(`Evade ${this.evadesDone}/${this.evadesRequired}`);
    t2Parts.push(`Trick ${this.distractionsDone}/${this.distractionsRequired}`);

    const t3Parts: string[] = [];
    t3Parts.push(this.hasTarget ? 'Target ✓' : this.currentLevel.targetName);
    if (this.securitySystemsEnabled) t3Parts.push(r3TermOk ? 'Escape Lock ✓' : 'Hack Exit');

    const tasks: TaskStep[] = [
      {
        id: 1,
        roomName: 'Room 1 · Entry Wing',
        title: 'Clear Room 1 to unlock Corridor 1',
        detail: t1Parts.join(' · '),
        status: this.room2Unlocked ? 'done' : 'active',
      },
      {
        id: 2,
        roomName: 'Room 2 · Vault Annex',
        title: 'Grab Key & beat Police to unlock Room 3',
        detail: t2Parts.join(' · '),
        status: !this.room2Unlocked ? 'locked' : this.room3Unlocked ? 'done' : 'active',
      },
      {
        id: 3,
        roomName: 'Room 3 · Final Chamber',
        title: 'Steal Target & unlock Far-End Escape Door',
        detail: t3Parts.join(' · '),
        status: !this.room3Unlocked ? 'locked' : this.doorOpen ? 'done' : 'active',
      },
    ];

    const activeTaskIndex: 0 | 1 | 2 | 3 = !this.room2Unlocked
      ? 0
      : !this.room3Unlocked
      ? 1
      : !this.doorOpen
      ? 2
      : 3;

    return { tasks, activeTaskIndex };
  }

  private completeMission(): void {
    this.mode = 'ended';
    soundEngine.setMusicMode('menu');
    soundEngine.playVictory();
    this.spawnBurst(this.playerX, 1.5, this.playerZ, 0x34d399, 26);
    this.spawnBurst(this.playerX, 2.0, this.playerZ, 0xfde047, 22);

    const stealthBonus = this.timesSpotted === 0 ? 1000 : this.timesSpotted === 1 ? 350 : 0;
    const speedBonus =
      this.levelElapsedSec <= this.currentLevel.parTimeSec
        ? Math.round((this.currentLevel.parTimeSec - this.levelElapsedSec) * 18) + 400
        : 0;
    const totalScore = this.lootValue + stealthBonus + speedBonus;

    const allLoot = this.lootCollectedCount >= this.loots.length;
    const ghost = this.timesSpotted === 0;
    const fast = this.levelElapsedSec <= this.currentLevel.parTimeSec;

    let stars: 1 | 2 | 3 = 1;
    if ((allLoot && ghost) || (allLoot && fast) || (ghost && fast)) {
      stars = 3;
    } else if (allLoot || ghost || fast) {
      stars = 2;
    }

    this.callbacks.onMissionComplete({
      levelId: this.currentLevel.id,
      isFinalMission: this.currentLevel.id === 36,
      levelName: this.currentLevel.name,
      targetName: this.currentLevel.targetName,
      lootValue: this.lootValue,
      totalLootValue: this.totalLootValue,
      lootCollectedCount: this.lootCollectedCount,
      totalLootCount: this.loots.length,
      elapsedSec: Math.round(this.levelElapsedSec),
      parTimeSec: this.currentLevel.parTimeSec,
      timesSpotted: this.timesSpotted,
      stealthBonus,
      speedBonus,
      totalScore,
      rupeesEarned: WIN_REWARD_RUPEES,
      evadesDone: this.evadesDone,
      distractionsDone: this.distractionsDone,
      tricksCompleted: this.tricksCompleted,
      insidersPaid: this.insidersPaid,
      stars,
      isNewBest: false,
    });
  }

  private triggerGameOver(reason: string): void {
    this.mode = 'ended';
    this.shakeIntensity = 0.65;
    soundEngine.setMusicMode('menu');
    soundEngine.playBusted();
    this.callbacks.onGameOver({
      levelId: this.currentLevel.id,
      levelName: this.currentLevel.name,
      reason,
      lootValue: this.lootValue,
      elapsedSec: Math.round(this.levelElapsedSec),
      hasTarget: this.hasTarget,
    });
  }

  private emitHud(): void {
    const { tasks, activeTaskIndex } = this.buildTaskSteps();
    const activeRoom = this.rooms.find((r) => r.id === this.currentRoomId);
    const roomGates: RoomGateInfo[] = [
      { id: 'gate1', x: this.gate1Pos.x, z: this.gate1Pos.z, w: this.gate1Pos.w, vertical: false, open: this.room2Unlocked },
      { id: 'gate2', x: this.gate2Pos.x, z: this.gate2Pos.z, w: this.gate2Pos.w, vertical: true, open: this.room3Unlocked },
      { id: 'escape', x: this.escapeDoorPos.x, z: this.escapeDoorPos.z, w: this.escapeDoorPos.w, vertical: false, open: this.doorOpen },
    ];

    this.callbacks.onHudUpdate({
      levelId: this.currentLevel.id,
      isFinalMission: this.currentLevel.id === 36,
      walletRupees: this.walletRupees,
      currentRoomId: this.currentRoomId,
      currentRoomName: activeRoom?.name ?? `Room ${this.currentRoomId}`,
      roomTransitionBanner: this.roomTransitionBanner,
      tasks,
      activeTaskIndex,
      lootValue: this.lootValue,
      cashGoal: this.cashGoal,
      totalLootValue: this.totalLootValue,
      lootCollectedCount: this.lootCollectedCount,
      totalLootCount: this.loots.length,
      hasCash: this.hasCash,
      hasKey: this.hasKey,
      hasTarget: this.hasTarget,
      evadesDone: this.evadesDone,
      evadesRequired: this.evadesRequired,
      distractionsDone: this.distractionsDone,
      distractionsRequired: this.distractionsRequired,
      terminalsHacked: this.getTerminalsHackedCount(),
      terminalsRequired: this.securitySystemsEnabled ? this.terminalsRequired : 0,
      tricksCompleted: this.tricksCompleted,
      insidersPaid: this.insidersPaid,
      doorOpen: this.doorOpen,
      escapeReady: this.doorOpen,
      elapsedSec: Math.floor(this.levelElapsedSec),
      stamina: Math.round(this.stamina),
      suspicion: Math.round(this.suspicion),
      alertPhase: this.alertPhase,
      alertCooldown: Number(this.alertCooldown.toFixed(1)),
      isSneaking:
        this.keys.has('ShiftLeft') ||
        this.keys.has('ShiftRight') ||
        this.keys.has('KeyC') ||
        this.touchSneakToggle,
      isHidden: this.isHidden,
      isDisguised: this.disguiseTimer > 0,
      isDashing:
        ((this.keys.has('Space') || this.touchDashHeld) && this.stamina > 8) ||
        this.turboTimer > 0,
      nearHidingSpot: this.nearHidingSpot,
      nearTerminal: this.nearTerminalLabel,
      hackProgress: this.currentHackProgress,
      nearTrickStation: this.nearTrickStation,
      nearInsider: this.nearInsider,
      timesSpotted: this.timesSpotted,
      statusBanner: this.statusBanner,
      tools: { ...this.toolInventory },
      activeEffects: {
        decoySec: Number(this.decoyTimer.toFixed(1)),
        smokeSec: Number(this.smokeTimer.toFixed(1)),
        empSec: Number(this.empTimer.toFixed(1)),
        turboSec: Number(this.turboTimer.toFixed(1)),
        holoSec: Number(this.holoTimer.toFixed(1)),
        disguiseSec: Number(this.disguiseTimer.toFixed(1)),
        fakeCallSec: Number(this.fakeCallTimer.toFixed(1)),
        coinCooldownSec: Number(this.coinCooldown.toFixed(1)),
      },
      decoyPos: this.decoyPos ? { ...this.decoyPos } : null,
      holoPos: this.holoPos ? { ...this.holoPos } : null,
      fakeCallPos: this.fakeCallPos ? { ...this.fakeCallPos } : null,
      trickStations: this.trickStations.map((st) => ({
        x: st.x,
        z: st.z,
        kind: st.kind,
        ready: st.cooldown <= 0,
        cooldownSec: Math.ceil(st.cooldown),
      })),
      insiders: this.insiders.map((ins) => ({
        id: ins.id,
        x: ins.x,
        z: ins.z,
        name: ins.name,
        role: ins.role,
        cost: ins.cost,
        paid: ins.paid,
      })),
      rooms: this.rooms.map((r) => ({ ...r })),
      corridors: this.corridors.map((c) => ({ ...c })),
      roomGates,
      player: { x: this.playerX, z: this.playerZ, yaw: this.playerYaw },
      guards: this.guards.map((g) => ({
        x: g.x,
        z: g.z,
        yaw: g.yaw,
        state: g.stunTimer > 0 ? 'stunned' : g.state,
      })),
      loot: this.loots.map((l) => ({
        x: l.def.x,
        z: l.def.z,
        collected: l.collected,
        isTarget: l.def.kind === 'target',
      })),
      key: {
        x: this.keyPos.x,
        z: this.keyPos.z,
        collected: this.hasKey,
      },
      terminals: this.terminals.map((t) => ({
        x: t.def.x,
        z: t.def.z,
        hacked: t.hacked,
      })),
      escapeDoor: { ...this.escapeDoorPos },
      escape: {
        x: this.currentLevel.escapeZone.x,
        z: this.currentLevel.escapeZone.z,
        radius: this.currentLevel.escapeZone.radius,
      },
      escapeDistance: Math.max(
        0,
        Math.round(
          Math.hypot(
            this.playerX - this.escapeDoorPos.x,
            this.playerZ - this.escapeDoorPos.z
          ) - 1.5
        )
      ),
      escapeCourtyard: this.escapeCourtyard,
      mapMinX: this.mapMinX,
      mapMaxX: this.mapMaxX,
      mapMinZ: this.mapMinZ,
      mapMaxZ: this.mapMaxZ,
      mapWidth: this.mapMaxX - this.mapMinX,
      mapDepth: this.mapMaxZ - this.mapMinZ,
      walls: this.currentLevel.walls.map((w) => ({ x: w.x, z: w.z, w: w.w, d: w.d })),
    });
  }

  private tick = (): void => {
    if (this.destroyed) return;
    const now = performance.now();
    const rawDt = (now - this.lastTimeMs) / 1000;
    this.lastTimeMs = now;
    const dt = Math.min(rawDt, 0.06);

    if (this.mode !== 'paused') {
      this.elapsedClock += dt;
      this.updateParticles(dt);

      if (this.mode === 'showcase') {
        this.updateShowcase(dt);
      } else if (this.mode === 'playing') {
        this.updateGameplay(dt);
      } else if (this.mode === 'ended') {
        this.updateAmbientWorldAnimations(dt, false);
      }
    }

    this.renderer.render(this.scene, this.camera);
    this.scheduleNextFrame();
  };

  private scheduleNextFrame(): void {
    if (this.destroyed) return;
    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.destroyed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private handleResize = (): void => {
    if (this.destroyed) return;
    const width = Math.max(this.container.clientWidth, 1);
    const height = Math.max(this.container.clientHeight, 1);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2)
    );
  };

  private handleKeyDown = (e: KeyboardEvent): void => {
    if (this.mode !== 'playing') return;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
      e.preventDefault();
    }
    soundEngine.unlock();
    if (e.code === 'Space' && !this.keys.has('Space') && this.stamina > 12) {
      soundEngine.playDash();
    }
    if (e.code === 'KeyE' && !this.keys.has('KeyE') && this.nearHidingSpot) {
      this.manualHideToggle = !this.manualHideToggle;
      soundEngine.playHideToggle(this.manualHideToggle);
    }
    if (!e.repeat) {
      if (e.code === 'KeyB') this.bribeNearInsider();
      else if (e.code === 'KeyR') this.resetCameraView();
      else if (e.code === 'KeyQ') this.triggerCoinToss();
      else if (e.code === 'Digit1') this.useTool('decoy');
      else if (e.code === 'Digit2') this.useTool('smoke');
      else if (e.code === 'Digit3') this.useTool('emp');
      else if (e.code === 'Digit4') this.useTool('turbo');
      else if (e.code === 'Digit5') this.useTool('holo');
    }
    this.keys.add(e.code);
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
  };

  public resetCameraView(): void {
    this.camYawTarget = 0;
    this.camPitchTarget = 0.84;
    this.camDistanceTarget = 24.5;
    this.showBanner('Camera angle reset', 1.4);
  }

  private isInteractiveUiTarget(target: EventTarget | null): boolean {
    if (!(target instanceof Element)) return false;
    return Boolean(
      target.closest('button, a, input, select, textarea, .safe-scroll, [role="dialog"]')
    );
  }

  private handlePointerDown = (e: PointerEvent): void => {
    if (this.destroyed || this.mode !== 'playing') return;
    if (e.pointerType !== 'mouse') return;
    if (this.isInteractiveUiTarget(e.target)) return;

    // Middle-click resets camera view smoothly
    if (e.button === 1) {
      e.preventDefault();
      this.resetCameraView();
      return;
    }

    // Left or Right drag orbits camera 360° & tilts pitch
    if (e.button === 0 || e.button === 2) {
      this.isDraggingCamera = true;
      this.dragPointerId = e.pointerId;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
    }
  };

  private handlePointerMove = (e: PointerEvent): void => {
    if (this.destroyed || e.pointerType !== 'mouse') return;
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
      this.mouseNormX = THREE.MathUtils.clamp(nx, -1, 1);
      this.mouseNormY = THREE.MathUtils.clamp(ny, -1, 1);
    }

    if (this.isDraggingCamera && this.mode === 'playing') {
      const dx = e.clientX - this.lastPointerX;
      const dy = e.clientY - this.lastPointerY;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;

      this.camYawTarget -= dx * 0.0075;
      this.camPitchTarget = THREE.MathUtils.clamp(
        this.camPitchTarget + dy * 0.0055,
        0.3,
        1.28
      );
    }
  };

  private handlePointerUp = (e: PointerEvent): void => {
    if (this.dragPointerId !== null && e.pointerId !== this.dragPointerId) return;
    this.isDraggingCamera = false;
    this.dragPointerId = null;
  };

  private handleWheel = (e: WheelEvent): void => {
    if (this.destroyed || this.mode !== 'playing') return;
    if (this.isInteractiveUiTarget(e.target)) return;
    e.preventDefault();

    const delta = THREE.MathUtils.clamp(e.deltaY, -160, 160);
    const nextDist = THREE.MathUtils.clamp(
      this.camDistanceTarget + delta * 0.032,
      9.5,
      38.0
    );
    const distDiff = nextDist - this.camDistanceTarget;
    this.camDistanceTarget = nextDist;

    // Scrolling in shifts to a dynamic lower action view; scrolling out rises to tactical overview
    this.camPitchTarget = THREE.MathUtils.clamp(
      this.camPitchTarget + distDiff * 0.015,
      0.32,
      1.26
    );
  };

  private handleContextMenu = (e: MouseEvent): void => {
    if (this.mode === 'playing') {
      e.preventDefault();
    }
  };

  private handleContextLost = (e: Event): void => {
    e.preventDefault();
    this.callbacks.onWebGLContextLost?.();
  };

  private handleContextRestored = (): void => {
    this.callbacks.onWebGLContextRestored?.();
  };

  public dispose(): void {
    this.destroyed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('pointerdown', this.handlePointerDown);
    window.removeEventListener('pointermove', this.handlePointerMove);
    window.removeEventListener('pointerup', this.handlePointerUp);
    window.removeEventListener('pointercancel', this.handlePointerUp);
    window.removeEventListener('wheel', this.handleWheel);
    this.renderer.domElement.removeEventListener('contextmenu', this.handleContextMenu);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLost);
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.handleContextRestored);

    this.clearGroup(this.levelGroup);
    this.clearGroup(this.particleGroup);
    this.sparkGeo.dispose();
    this.dustGeo.dispose();
    this.envTexture?.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
