import { ToolId, ToolInventory } from './types';

export const WIN_REWARD_RUPEES = 100;
export const BRIBE_INSIDER_COST = 50;

export interface ToolDef {
  id: ToolId;
  name: string;
  shortName: string;
  price: number;
  hotkey: string;
  durationSec: number;
  accentColor: string;
  badgeClass: string;
  description: string;
  howItHelps: string;
}

export const DEFAULT_TOOLS: ToolInventory = {
  decoy: 0,
  smoke: 0,
  emp: 0,
  turbo: 0,
  holo: 0,
};

export const ADMIN_PLAYTEST_TOOLS: ToolInventory = {
  decoy: 4,
  smoke: 4,
  emp: 4,
  turbo: 4,
  holo: 4,
};

export const TOOLS_CATALOG: ToolDef[] = [
  {
    id: 'decoy',
    name: 'Boombox Noise Decoy',
    shortName: 'Decoy',
    price: 50,
    hotkey: '1',
    durationSec: 8,
    accentColor: '#22D3EE',
    badgeClass: 'border-cyan-400/50 bg-cyan-950/75 text-cyan-200',
    description:
      'Toss a pulsing 3D boombox ahead that lures every nearby police officer away from their post for 8 seconds.',
    howItHelps: 'Distracts multiple police at once & advances your Distraction Challenge!',
  },
  {
    id: 'smoke',
    name: 'Phantom Smoke Bomb',
    shortName: 'Smoke',
    price: 75,
    hotkey: '2',
    durationSec: 6.5,
    accentColor: '#C084FC',
    badgeClass: 'border-fuchsia-400/50 bg-fuchsia-950/75 text-fuchsia-200',
    description:
      'Detonate a swirling stealth smoke cloud that immediately cancels police chases and cloaks you for 6.5 seconds.',
    howItHelps: 'Instantly breaks pursuit & credits an Avoid/Distract Police escape!',
  },
  {
    id: 'emp',
    name: 'EMP Security Jammer',
    shortName: 'EMP',
    price: 100,
    hotkey: '3',
    durationSec: 6.5,
    accentColor: '#F5B82E',
    badgeClass: 'border-amber-400/50 bg-amber-950/75 text-amber-200',
    description:
      'Release an electric shockwave that stuns nearby police for 6.5s and knocks out all lasers & CCTV cameras for 9.5s.',
    howItHelps: 'Freezes pursuing officers & opens safe paths past lasers and cameras!',
  },
  {
    id: 'turbo',
    name: 'Turbo Escape Boots',
    shortName: 'Turbo',
    price: 100,
    hotkey: '4',
    durationSec: 7,
    accentColor: '#34D399',
    badgeClass: 'border-emerald-400/50 bg-emerald-950/75 text-emerald-200',
    description:
      'Supercharge your speed by 1.55x with unlimited dash stamina for 7 seconds to outrun police straight to the Escape Door.',
    howItHelps: 'Outruns even alerted officers for a clean final sprint through the door!',
  },
  {
    id: 'holo',
    name: 'Hologram Thief Clone',
    shortName: 'Clone',
    price: 75,
    hotkey: '5',
    durationSec: 7.5,
    accentColor: '#818CF8',
    badgeClass: 'border-indigo-400/60 bg-indigo-950/80 text-indigo-200',
    description:
      'Project a sprinting 3D hologram double of yourself that fools both patrolling and chasing police into hunting the fake thief!',
    howItHelps: 'Deceives chasing officers right off your trail & adds +2 Distraction credit!',
  },
];

export const TOOL_PRICE_MAP: Record<ToolId, number> = {
  decoy: 50,
  smoke: 75,
  emp: 100,
  turbo: 100,
  holo: 75,
};

export function getToolDef(id: ToolId): ToolDef {
  return TOOLS_CATALOG.find((t) => t.id === id) ?? TOOLS_CATALOG[0];
}

export function getTotalToolsOwned(inv: ToolInventory): number {
  return (inv.decoy || 0) + (inv.smoke || 0) + (inv.emp || 0) + (inv.turbo || 0) + (inv.holo || 0);
}
