import React from 'react';

interface AbuqelemsisLogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  variant?: 'badge' | 'header' | 'hero';
  showSubtitle?: boolean;
  className?: string;
  onExploreClick?: () => void;
}

export const AbuqelemsisLogo: React.FC<AbuqelemsisLogoProps> = ({
  size = 'md',
  variant = 'badge',
  showSubtitle = true,
  className = '',
  onExploreClick
}) => {
  // Dimension mappings for circle badge
  const dimensions = {
    sm: 'w-10 h-10',
    md: 'w-16 h-16',
    lg: 'w-24 h-24',
    xl: 'w-48 h-48 sm:w-64 sm:h-64'
  };

  // SVG Badge representation matching the reference image
  const BadgeSvg = (
    <div
      className={`relative rounded-full bg-[#5d1123] text-white flex flex-col items-center justify-between p-3 sm:p-5 shadow-xl border-2 border-white/20 select-none overflow-hidden ${dimensions[size]} ${className}`}
      style={{
        background: 'radial-gradient(circle at 50% 30%, #7d1830 0%, #4a0d1b 80%, #380914 100%)',
        boxShadow: '0 10px 25px -5px rgba(74, 13, 27, 0.4), inset 0 0 15px rgba(0,0,0,0.3)'
      }}
    >
      {/* Light Bulb Glowing at Top */}
      <div className="flex flex-col items-center z-10 -mt-1 sm:-mt-2">
        <div className="w-[1px] h-3 sm:h-5 bg-white/40"></div>
        <div className="relative">
          <div className="absolute inset-0 bg-yellow-200/40 blur-md rounded-full"></div>
          <svg className="w-4 h-4 sm:w-6 sm:h-6 text-yellow-100 relative z-10" fill="currentColor" viewBox="0 0 24 24">
            <path d="M12 2C8.13 2 5 5.13 5 9c0 2.38 1.19 4.47 3 5.74V17c0 .55.45 1 1 1h6c.55 0 1-.45 1-1v-2.26c1.81-1.27 3-3.36 3-5.74 0-3.87-3.13-7-7-7zm-2 17h4v1h-4v-1zm1 2h2v1h-2v-1z" />
          </svg>
        </div>
      </div>

      {/* Center Ethiopic Calligraphy Text */}
      <div className="text-center my-auto z-10 px-1">
        <h1
          className="font-serif font-extrabold text-white tracking-wide text-xs sm:text-base md:text-xl drop-shadow-md leading-tight"
          style={{ fontFamily: "'Georgia', 'Noto Serif Ethiopic', 'Abyssinica SIL', serif" }}
        >
          አቡቀለምሲስ
        </h1>
        {showSubtitle && (
          <p className="text-[7px] sm:text-[10px] md:text-xs text-amber-100/90 font-medium tracking-tight mt-0.5 line-clamp-1">
            መጻሕፍት እና መንፈሳዊ ስጦታዎች ሱቅ
          </p>
        )}
      </div>

      {/* Bottom Gift Box with Books & Crosses */}
      <div className="z-10 -mb-1 sm:-mb-2 flex flex-col items-center">
        {/* Floating sparkles, books, and cross */}
        <div className="flex items-center gap-1.5 -mb-1 opacity-90 text-yellow-200 text-[8px] sm:text-[10px]">
          <span>✨</span>
          <svg className="w-2.5 h-2.5 sm:w-3.5 sm:h-3.5 text-white" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
            <path d="M12 2v20M2 12h20M6 6l12 12M6 18L18 6" />
          </svg>
          <svg className="w-2.5 h-2.5 sm:w-3.5 sm:h-3.5 text-amber-200" fill="currentColor" viewBox="0 0 24 24">
            <path d="M4 6H2v14c0 1.1.9 2 2 2h14v-2H4V6zm16-4H8c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm-1 9H9V9h10v2zm0-4H9V5h10v2z" />
          </svg>
          <span>✨</span>
        </div>

        {/* Gift Box Icon */}
        <svg className="w-5 h-5 sm:w-8 sm:h-8 text-white stroke-white fill-none" strokeWidth="1.8" viewBox="0 0 24 24">
          <path d="M20 12v10H4V12" />
          <path d="M2 7h20v5H2z" />
          <path d="M12 22V7" />
          <path d="M12 7H7.5a2.5 2.5 0 010-5C11 2 12 7 12 7z" />
          <path d="M12 7h4.5a2.5 2.5 0 000-5C13 2 12 7 12 7z" />
        </svg>
      </div>
    </div>
  );

  if (variant === 'badge') {
    return BadgeSvg;
  }

  if (variant === 'header') {
    return (
      <div className={`flex items-center gap-2.5 ${className}`}>
        <div
          className="w-10 h-10 rounded-full bg-[#5d1123] text-white flex flex-col items-center justify-center p-1 border border-white/20 shadow-md flex-shrink-0"
          style={{ background: 'radial-gradient(circle, #7d1830 0%, #4a0d1b 100%)' }}
        >
          <span className="text-[8px] text-yellow-200 font-bold leading-none">✨</span>
          <span className="font-serif font-black text-xs text-white leading-none my-0.5">አቡ</span>
          <span className="text-[6px] text-amber-200 leading-none">🎁</span>
        </div>
        <div>
          <div className="font-serif font-bold text-[#2d2d2d] text-base leading-tight flex items-center gap-1.5">
            <span>አቡቀለምሲስ</span>
            <span className="text-[10px] font-sans bg-[#5d1123] text-amber-200 px-1.5 py-0.2 rounded font-bold">
              Gifts
            </span>
          </div>
          <div className="text-[10px] text-[#7a7a6a] font-medium leading-none mt-0.5">
            መጻሕፍት እና መንፈሳዊ ስጦታዎች ሱቅ
          </div>
        </div>
      </div>
    );
  }

  // Hero variant matching the reference design image layout!
  return (
    <div className={`bg-[#fbf7f4] rounded-3xl p-6 md:p-10 border border-[#e8ded6] shadow-sm relative overflow-hidden flex flex-col md:flex-row items-center justify-between gap-8 ${className}`}>
      {/* Left Typography Column */}
      <div className="max-w-xl space-y-4 text-left">
        <div className="text-[10px] sm:text-xs font-bold tracking-[0.2em] text-[#8a3b2b] uppercase font-mono">
          ESTABLISHED EXCELLENCE • በጥራት የተመሰረተ
        </div>

        <div className="space-y-1">
          <h1 className="text-2xl sm:text-4xl font-serif text-[#2a1b18] font-light">
            Discover
          </h1>
          <h2
            className="text-3xl sm:text-5xl font-extrabold text-[#5d1123] tracking-tight leading-none"
            style={{ fontFamily: "'Georgia', 'Noto Serif Ethiopic', 'Abyssinica SIL', serif" }}
          >
            አቡቀለምሲስ
          </h2>
        </div>

        <div className="space-y-1.5 text-xs sm:text-sm text-[#4a3a37] font-medium pt-1">
          <p className="flex items-center gap-1.5 font-bold text-[#5d1123]">
            <span>ጥራት መለያችን</span> ✨
          </p>
          <p className="flex items-center gap-1.5">
            <span>ፍጥነት እና ታማኝነት ዘወትር የምንመሰገንበት ነው</span> 🎁
          </p>
          <p className="flex items-center gap-1.5 font-bold text-[#7d1830]">
            <span>ይመርጡናል እንጂ አይወዳደሩንም</span> ✨
          </p>
        </div>

        {onExploreClick && (
          <div className="pt-2">
            <button
              onClick={onExploreClick}
              className="bg-[#5d1123] hover:bg-[#4a0d1b] text-white px-6 py-3 rounded-full text-xs sm:text-sm font-bold shadow-md hover:shadow-lg transition flex items-center gap-2 group"
            >
              <span>Explore Collection</span>
              <span className="group-hover:translate-x-1 transition-transform">→</span>
            </button>
          </div>
        )}
      </div>

      {/* Right Circular Badge Logo */}
      <div className="flex-shrink-0 flex items-center justify-center p-2">
        <AbuqelemsisLogo size="xl" variant="badge" />
      </div>
    </div>
  );
};
