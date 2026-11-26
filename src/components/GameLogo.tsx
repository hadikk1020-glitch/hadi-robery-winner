import { useState } from 'react';
import { ShieldAlert } from 'lucide-react';
import { GAME_ICON_URL } from '../game/levels';

interface GameLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showSubtitle?: boolean;
  align?: 'left' | 'center';
}

export function GameLogo({
  size = 'lg',
  showSubtitle = true,
  align = 'center',
}: GameLogoProps) {
  const [imgError, setImgError] = useState(false);

  const iconSizes = {
    sm: 'w-9 h-9 rounded-lg',
    md: 'w-14 h-14 rounded-xl',
    lg: 'w-20 h-20 sm:w-24 sm:h-24 rounded-2xl',
  };

  const titleSizes = {
    sm: 'text-base sm:text-lg tracking-tight',
    md: 'text-2xl sm:text-3xl tracking-tight',
    lg: 'text-4xl sm:text-6xl tracking-tight leading-none',
  };

  const subtitleSizes = {
    sm: 'text-[10px] tracking-[0.16em]',
    md: 'text-xs tracking-[0.18em]',
    lg: 'text-xs sm:text-sm tracking-[0.22em]',
  };

  const isCentered = align === 'center';

  return (
    <div
      className={`flex ${
        isCentered ? 'flex-col items-center text-center' : 'flex-row items-center text-left'
      } ${size === 'sm' ? 'gap-2.5' : 'gap-4'}`}
    >
      <div
        className={`${iconSizes[size]} shrink-0 overflow-hidden border-2 border-[#F5B82E] bg-[#131C31] shadow-[0_8px_24px_rgba(0,0,0,0.45)] flex items-center justify-center`}
      >
        {!imgError ? (
          <img
            src={GAME_ICON_URL}
            alt="ROBERY WINNER official game icon"
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="w-full h-full object-cover"
          />
        ) : (
          <ShieldAlert className="w-1/2 h-1/2 text-[#F5B82E]" />
        )}
      </div>

      <div className={isCentered ? 'flex flex-col items-center' : 'flex flex-col'}>
        <div className="flex items-center gap-2">
          <span
            className={`font-display font-extrabold text-white drop-shadow-[0_3px_0_rgba(11,17,32,0.95)] ${titleSizes[size]}`}
          >
            ROBERY{' '}
            <span className="text-[#F5B82E]">WINNER</span>
          </span>
        </div>
        {showSubtitle && (
          <p
            className={`font-semibold text-slate-300 mt-1 uppercase ${subtitleSizes[size]}`}
          >
            THE ULTIMATE POLICE ESCAPE
          </p>
        )}
      </div>
    </div>
  );
}
