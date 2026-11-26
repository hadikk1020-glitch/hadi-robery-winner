import { useState } from 'react';
import { motion } from 'motion/react';
import {
  CheckCircle2,
  CloudFog,
  Flame,
  IndianRupee,
  Radio,
  ShoppingBag,
  Sparkles,
  Users,
  X,
  Zap,
} from 'lucide-react';
import { soundEngine } from '../game/audio';
import { TOOLS_CATALOG, WIN_REWARD_RUPEES } from '../game/tools';
import { ToolId, ToolInventory } from '../game/types';

interface ToolShopModalProps {
  rupees: number;
  tools: ToolInventory;
  isAdminPlaytest?: boolean;
  onBuyTool: (toolId: ToolId) => Promise<{ ok: boolean; error?: string }>;
  onClose: () => void;
}

function ToolIcon({ id }: { id: ToolId }) {
  if (id === 'decoy') return <Radio className="h-6 w-6 text-cyan-200" />;
  if (id === 'smoke') return <CloudFog className="h-6 w-6 text-fuchsia-200" />;
  if (id === 'emp') return <Zap className="h-6 w-6 text-amber-200" />;
  if (id === 'holo') return <Users className="h-6 w-6 text-indigo-200" />;
  return <Flame className="h-6 w-6 text-emerald-200" />;
}

const CARD_STYLES: Record<ToolId, { border: string; iconBg: string; btn: string }> = {
  decoy: {
    border: 'border-cyan-400/40',
    iconBg: 'from-cyan-500/30 to-sky-600/20 border-cyan-400/50',
    btn: 'from-cyan-400 to-sky-500 text-[#071324]',
  },
  smoke: {
    border: 'border-fuchsia-400/40',
    iconBg: 'from-fuchsia-500/30 to-violet-600/20 border-fuchsia-400/50',
    btn: 'from-fuchsia-400 to-purple-500 text-[#120724]',
  },
  emp: {
    border: 'border-amber-400/40',
    iconBg: 'from-amber-500/30 to-orange-600/20 border-amber-400/50',
    btn: 'from-amber-400 to-orange-500 text-[#1C0E05]',
  },
  turbo: {
    border: 'border-emerald-400/40',
    iconBg: 'from-emerald-500/30 to-teal-600/20 border-emerald-400/50',
    btn: 'from-emerald-400 to-teal-500 text-[#051F17]',
  },
  holo: {
    border: 'border-indigo-400/50',
    iconBg: 'from-indigo-500/35 to-cyan-500/25 border-indigo-400/60',
    btn: 'from-indigo-400 to-cyan-400 text-[#071024]',
  },
};

export function ToolShopModal({
  rupees,
  tools,
  isAdminPlaytest = false,
  onBuyTool,
  onClose,
}: ToolShopModalProps) {
  const [busyId, setBusyId] = useState<ToolId | null>(null);
  const [notice, setNotice] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const handleBuy = async (toolId: ToolId, name: string, price: number) => {
    soundEngine.unlock();
    if (isAdminPlaytest) {
      soundEngine.playShopBuy();
      setNotice({ kind: 'ok', text: `Admin Playtest Mode already stocks 4x of every tool!` });
      return;
    }
    if (rupees < price) {
      soundEngine.playLocked();
      setNotice({
        kind: 'err',
        text: `Not enough rupees for ${name}! Win a level to earn +₹${WIN_REWARD_RUPEES}.`,
      });
      return;
    }
    setBusyId(toolId);
    const res = await onBuyTool(toolId);
    setBusyId(null);
    if (res.ok) {
      soundEngine.playShopBuy();
      setNotice({
        kind: 'ok',
        text: `Purchased ${name} for ₹${price}! Press key ${TOOLS_CATALOG.find((t) => t.id === toolId)?.hotkey} or tap it in-game.`,
      });
    } else {
      soundEngine.playLocked();
      setNotice({ kind: 'err', text: res.error || 'Could not complete purchase.' });
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#060B1B]/90 p-3 sm:p-5">
      <motion.div
        initial={{ opacity: 0, scale: 0.94, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.22 }}
        className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border-2 border-[#F5B82E]/70 bg-gradient-to-b from-[#131F3D] to-[#0B1226] shadow-[0_28px_70px_rgba(0,0,0,0.65)]"
      >
        <div className="h-1.5 w-full bg-gradient-to-r from-[#06B6D4] via-[#F5B82E] via-[#EC4899] to-[#10B981]" />

        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[#0D162E] px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-[#F5B82E] to-[#FB923C] text-[#0B1120] shadow-lg">
              <ShoppingBag className="h-6 w-6" />
            </div>
            <div>
              <h2 className="font-display text-xl sm:text-2xl font-extrabold text-white leading-tight">
                ROBERY WINNER · Thief Tool Shop
              </h2>
              <p className="text-xs text-cyan-300 font-medium">
                Earn ₹{WIN_REWARD_RUPEES} every time you win a game — buy tools to distract police &amp; escape!
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="flex items-center gap-1.5 rounded-xl border border-amber-400/60 bg-amber-950/60 px-3.5 py-2 shadow">
              <IndianRupee className="h-4 w-4 text-amber-300" />
              <span className="font-mono-num text-base sm:text-lg font-extrabold text-amber-300">
                ₹{rupees.toLocaleString()}
              </span>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-[#152242] text-slate-300 hover:border-white/40 hover:text-white transition-colors"
              aria-label="Close Tool Shop"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="safe-scroll flex-1 overflow-y-auto p-5 space-y-4">
          {notice && (
            <div
              className={`flex items-center gap-2.5 rounded-xl border px-4 py-2.5 text-xs sm:text-sm font-semibold ${
                notice.kind === 'ok'
                  ? 'border-emerald-400/50 bg-emerald-950/75 text-emerald-200'
                  : 'border-rose-400/50 bg-rose-950/75 text-rose-200'
              }`}
            >
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{notice.text}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {TOOLS_CATALOG.map((tool) => {
              const owned = tools[tool.id] || 0;
              const canAfford = isAdminPlaytest || rupees >= tool.price;
              const style = CARD_STYLES[tool.id];
              const isBuying = busyId === tool.id;

              return (
                <div
                  key={tool.id}
                  className={`flex flex-col rounded-2xl border ${style.border} bg-[#0F1A36] p-4 shadow-lg`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div
                        className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border bg-gradient-to-br ${style.iconBg}`}
                      >
                        <ToolIcon id={tool.id} />
                      </div>
                      <div>
                        <h3 className="font-display text-base font-extrabold text-white leading-tight">
                          {tool.name}
                        </h3>
                        <div className="mt-1 flex items-center gap-2 text-[11px] font-bold">
                          <span className="rounded-md bg-white/10 px-2 py-0.5 text-slate-200">
                            Key [{tool.hotkey}]
                          </span>
                          <span className="rounded-md bg-emerald-950/80 border border-emerald-400/40 px-2 py-0.5 text-emerald-300 font-mono-num">
                            Owned: {owned}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="font-mono-num text-base font-extrabold text-[#F5B82E] shrink-0">
                      ₹{tool.price}
                    </div>
                  </div>

                  <p className="mt-3 text-xs text-slate-300 leading-relaxed">
                    {tool.description}
                  </p>
                  <div className="mt-2 flex items-start gap-1.5 text-[11px] font-semibold text-cyan-200">
                    <Sparkles className="h-3.5 w-3.5 shrink-0 mt-0.5 text-amber-300" />
                    <span>{tool.howItHelps}</span>
                  </div>

                  <button
                    type="button"
                    disabled={isBuying || !canAfford}
                    onClick={() => handleBuy(tool.id, tool.name, tool.price)}
                    className={`mt-4 flex h-11 w-full items-center justify-center gap-2 rounded-xl font-display text-sm font-extrabold transition-all ${
                      canAfford
                        ? `bg-gradient-to-r ${style.btn} hover:brightness-110 active:scale-[0.98] shadow-md`
                        : 'border border-white/10 bg-slate-800/70 text-slate-400 cursor-not-allowed'
                    }`}
                  >
                    {isBuying
                      ? 'Purchasing...'
                      : isAdminPlaytest
                      ? 'Included in Admin Playtest'
                      : canAfford
                      ? `Buy ${tool.shortName} · ₹${tool.price}`
                      : `Need ₹${tool.price - rupees} more`}
                  </button>
                </div>
              );
            })}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="rounded-2xl border border-amber-400/35 bg-amber-950/25 px-4 py-3 text-xs text-slate-200 leading-relaxed">
              <strong className="text-amber-300">Pay People Inside the Game (₹50):</strong> Walk up to{' '}
              <strong className="text-white">Insider Informants (₹)</strong> inside Rooms 1 &amp; 2 and press{' '}
              <strong className="text-amber-200">[B]</strong> to pay ₹50 — they bribe room police &amp; shut off cameras and lasers!
            </div>
            <div className="rounded-2xl border border-cyan-400/25 bg-[#0A1226] px-4 py-3 text-xs text-slate-300 leading-relaxed">
              <strong className="text-cyan-300">Deceive Police Again &amp; Again:</strong> Use{' '}
              <strong className="text-rose-300">False Tip Phone</strong> or{' '}
              <strong className="text-amber-300">Cover Job Disguise</strong> (14s recharge), free{' '}
              <strong className="text-white">Coin Toss [Q]</strong>, or Tools (<strong className="text-white">1–5</strong>)!
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
