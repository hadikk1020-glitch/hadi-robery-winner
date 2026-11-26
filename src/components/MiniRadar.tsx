import { HudSnapshot } from '../game/types';

interface MiniRadarProps {
  hud: HudSnapshot;
}

export function MiniRadar({ hud }: MiniRadarProps) {
  const pad = 5;
  const viewW = 152;
  const viewH = 156;
  const innerW = viewW - pad * 2;
  const innerH = viewH - pad * 2;

  const toX = (wx: number) => pad + ((wx - hud.mapMinX) / hud.mapWidth) * innerW;
  const toY = (wz: number) => pad + ((wz - hud.mapMinZ) / hud.mapDepth) * innerH;
  const scaleW = (w: number) => (w / hud.mapWidth) * innerW;
  const scaleH = (d: number) => (d / hud.mapDepth) * innerH;

  const px = toX(hud.player.x);
  const py = toY(hud.player.z);
  const playerDeg = (hud.player.yaw * 180) / Math.PI;
  const escX = toX(hud.escape.x);
  const escY = toY(hud.escape.z);
  const keyX = toX(hud.key.x);
  const keyY = toY(hud.key.z);

  const radarStatus = hud.doorOpen
    ? `EXIT OPEN · ${hud.escapeDistance}m`
    : hud.activeTaskIndex === 0
    ? 'Task 1 · Room 1'
    : hud.activeTaskIndex === 1
    ? 'Task 2 · Room 2'
    : 'Task 3 · Room 3';

  return (
    <div
      className="rounded-xl border border-cyan-400/35 bg-[#0B1328]/92 p-1.5 shadow-[0_8px_20px_rgba(0,0,0,0.45)]"
      aria-label="Multi-Room Stealth Radar Map"
    >
      <svg
        width={viewW}
        height={viewH}
        viewBox={`0 0 ${viewW} ${viewH}`}
        className="block rounded-lg bg-[#0D1529]"
      >
        {/* Connected 3 Rooms Background Zones */}
        {hud.rooms.map((room) => (
          <g key={`room-${room.id}`}>
            <rect
              x={toX(room.x - room.w / 2)}
              y={toY(room.z - room.d / 2)}
              width={scaleW(room.w)}
              height={scaleH(room.d)}
              fill={
                hud.currentRoomId === room.id
                  ? 'rgba(56, 189, 248, 0.2)'
                  : room.unlocked
                  ? 'rgba(30, 41, 59, 0.65)'
                  : 'rgba(15, 23, 42, 0.5)'
              }
              stroke={hud.currentRoomId === room.id ? '#38BDF8' : '#334155'}
              strokeWidth={1}
              rx={2}
            />
            <text
              x={toX(room.x)}
              y={toY(room.z) + 3}
              textAnchor="middle"
              fontSize="8"
              fontWeight="900"
              fill={hud.currentRoomId === room.id ? 'rgba(186,230,253,0.75)' : 'rgba(148,163,184,0.35)'}
            >
              R{room.id}
            </text>
          </g>
        ))}

        {/* Connected Travel Corridors */}
        {hud.corridors.map((c, idx) => (
          <rect
            key={`corr-${idx}`}
            x={toX(c.x - c.w / 2)}
            y={toY(c.z - c.d / 2)}
            width={Math.max(2, scaleW(c.w))}
            height={Math.max(2, scaleH(c.d))}
            fill="rgba(34, 211, 238, 0.16)"
            stroke="rgba(56, 189, 248, 0.4)"
            strokeWidth={0.7}
            rx={1}
          />
        ))}

        {/* Far-End Escape Extraction Terrace */}
        <rect
          x={toX(hud.escapeCourtyard.x - hud.escapeCourtyard.w / 2)}
          y={toY(hud.escapeCourtyard.z - hud.escapeCourtyard.d / 2)}
          width={scaleW(hud.escapeCourtyard.w)}
          height={scaleH(hud.escapeCourtyard.d)}
          fill={hud.doorOpen ? 'rgba(16, 185, 129, 0.28)' : 'rgba(16, 185, 129, 0.1)'}
          stroke={hud.doorOpen ? '#34D399' : '#1E3A3A'}
          strokeWidth={1}
          strokeDasharray="3 2"
          rx={2}
        />

        {/* Walls */}
        {hud.walls.map((w, idx) => (
          <rect
            key={idx}
            x={toX(w.x - w.w / 2)}
            y={toY(w.z - w.d / 2)}
            width={Math.max(1.2, scaleW(w.w))}
            height={Math.max(1.2, scaleH(w.d))}
            fill="#475569"
            rx={0.5}
          />
        ))}

        {/* Room Bulkhead Gates & Final Escape Door */}
        {hud.roomGates.map((gate) => {
          const gx = toX(gate.x);
          const gy = toY(gate.z);
          const spanW = Math.max(7, gate.vertical ? 3.2 : scaleW(gate.w));
          const spanH = Math.max(3.2, gate.vertical ? Math.max(7, scaleH(gate.w)) : 3.2);
          return (
            <rect
              key={gate.id}
              x={gx - spanW / 2}
              y={gy - spanH / 2}
              width={spanW}
              height={spanH}
              fill={gate.open ? '#10B981' : '#F43F5E'}
              stroke="#FFFFFF"
              strokeWidth={0.65}
              rx={1}
            />
          );
        })}

        {/* Far-End Escape Extraction Pad */}
        <circle
          cx={escX}
          cy={escY}
          r={Math.max(5, scaleW(hud.escape.radius))}
          fill={hud.doorOpen ? 'rgba(16, 185, 129, 0.46)' : 'rgba(245, 184, 46, 0.22)'}
          stroke={hud.doorOpen ? '#34D399' : '#F5B82E'}
          strokeWidth={1.4}
        />
        <text
          x={escX}
          y={escY - 6}
          textAnchor="middle"
          fontSize="6.2"
          fontWeight="900"
          fill={hud.doorOpen ? '#6EE7B7' : '#FCD34D'}
        >
          EXIT
        </text>

        {/* Security Terminals */}
        {hud.terminals.map((t, idx) => (
          <rect
            key={`t-${idx}`}
            x={toX(t.x) - 2.2}
            y={toY(t.z) - 2.2}
            width={4.4}
            height={4.4}
            fill={t.hacked ? '#10B981' : '#38BDF8'}
            rx={0.8}
          />
        ))}

        {/* Remaining Loot & Room 3 Final Target */}
        {hud.loot.map(
          (l, idx) =>
            !l.collected && (
              <circle
                key={`l-${idx}`}
                cx={toX(l.x)}
                cy={toY(l.z)}
                r={l.isTarget ? 3.8 : 1.9}
                fill={l.isTarget ? '#FDE047' : '#22C55E'}
                stroke={l.isTarget ? '#FFFFFF' : 'none'}
                strokeWidth={l.isTarget ? 1.1 : 0}
              />
            )
        )}

        {/* Golden Escape Key Marker (Room 2) */}
        {!hud.key.collected && (
          <g transform={`translate(${keyX}, ${keyY})`}>
            <polygon
              points="0,-4.4 4.4,0 0,4.4 -4.4,0"
              fill="#22D3EE"
              stroke="#FDE047"
              strokeWidth={1.2}
            />
            <text
              x={0}
              y={1.8}
              textAnchor="middle"
              fontSize="5.5"
              fontWeight="900"
              fill="#0B1120"
            >
              K
            </text>
          </g>
        )}

        {/* Repeatable Police Deception Job Stations */}
        {hud.trickStations.map((st, idx) => (
          <g
            key={`trick-${idx}`}
            transform={`translate(${toX(st.x)}, ${toY(st.z)})`}
            opacity={st.ready ? 1 : 0.42}
          >
            <circle
              r={3.5}
              fill={st.kind === 'fake_call' ? '#EC4899' : '#FACC15'}
              stroke="#0B1120"
              strokeWidth={0.9}
            />
            <text
              x={0}
              y={1.8}
              textAnchor="middle"
              fontSize="5"
              fontWeight="900"
              fill="#0B1120"
            >
              {st.kind === 'fake_call' ? 'P' : 'D'}
            </text>
          </g>
        ))}

        {/* Interactive Insider Informant NPCs (Pay ₹50) */}
        {hud.insiders.map((ins) => (
          <g
            key={ins.id}
            transform={`translate(${toX(ins.x)}, ${toY(ins.z)})`}
            opacity={ins.paid ? 0.5 : 1}
          >
            <circle
              r={3.8}
              fill={ins.paid ? '#10B981' : '#F59E0B'}
              stroke="#FFFFFF"
              strokeWidth={0.8}
            />
            <text
              x={0}
              y={1.9}
              textAnchor="middle"
              fontSize="5.6"
              fontWeight="900"
              fill="#0B1120"
            >
              ₹
            </text>
          </g>
        ))}

        {/* Active Lures / Hologram Clone / False Tip Beacon */}
        {hud.decoyPos && (
          <g transform={`translate(${toX(hud.decoyPos.x)}, ${toY(hud.decoyPos.z)})`}>
            <circle r={6} fill="rgba(34, 211, 238, 0.25)" stroke="#22D3EE" strokeWidth={1} />
            <circle r={2.2} fill="#FDE047" />
          </g>
        )}
        {hud.fakeCallPos && (
          <g transform={`translate(${toX(hud.fakeCallPos.x)}, ${toY(hud.fakeCallPos.z)})`}>
            <circle r={7} fill="rgba(236, 72, 153, 0.26)" stroke="#F43F5E" strokeWidth={1.2} />
            <circle r={2.4} fill="#F43F5E" />
          </g>
        )}
        {hud.holoPos && (
          <g transform={`translate(${toX(hud.holoPos.x)}, ${toY(hud.holoPos.z)})`}>
            <circle r={5.8} fill="rgba(99, 102, 241, 0.28)" stroke="#818CF8" strokeWidth={1.2} />
            <polygon points="0,-3 3,0 0,3 -3,0" fill="#38BDF8" />
          </g>
        )}

        {/* Police Officers */}
        {hud.guards.map((g, idx) => {
          const gx = toX(g.x);
          const gy = toY(g.z);
          const yaw = g.yaw ?? 0;
          const coneLen = 8.5;
          const a1 = yaw - 0.42;
          const a2 = yaw + 0.42;
          const x1 = gx + Math.sin(a1) * coneLen;
          const y1 = gy + Math.cos(a1) * coneLen;
          const x2 = gx + Math.sin(a2) * coneLen;
          const y2 = gy + Math.cos(a2) * coneLen;
          const color =
            g.state === 'stunned'
              ? '#22D3EE'
              : g.state === 'chase'
              ? '#EF4444'
              : g.state === 'suspicious'
              ? '#F97316'
              : '#60A5FA';
          return (
            <g key={`g-${idx}`}>
              {g.state !== 'stunned' && (
                <polygon
                  points={`${gx},${gy} ${x1},${y1} ${x2},${y2}`}
                  fill={color}
                  fillOpacity={0.28}
                />
              )}
              <circle cx={gx} cy={gy} r={2.4} fill={color} stroke="#0B1120" strokeWidth={0.8} />
            </g>
          );
        })}

        {/* Player Thief Marker */}
        <g transform={`translate(${px}, ${py}) rotate(${-playerDeg + 180})`}>
          <polygon
            points="0,-4.4 3.2,3.4 0,1.6 -3.2,3.4"
            fill={hud.isDisguised ? '#FACC15' : hud.isHidden ? '#10B981' : '#FFFFFF'}
            stroke="#0B1120"
            strokeWidth={0.9}
          />
        </g>
      </svg>
      <div className="mt-1 flex items-center justify-between px-1 text-[10px] font-semibold text-slate-300">
        <span>Room {hud.currentRoomId}/3</span>
        <span className={hud.doorOpen ? 'text-emerald-300 font-bold' : 'text-cyan-300'}>
          {radarStatus}
        </span>
      </div>
    </div>
  );
}
