export function ZoneMascot({ color = '#C70230', zoneIndex = 0 }) {
  // Subtle expression tweak per zone
  const eyeStyle = zoneIndex === 1 ? 'sleepy' : zoneIndex === 3 ? 'happy' : 'bright';

  return (
    <div className="zone-mascot" aria-hidden="true">
      {/* Floating glasses hovering above the jar */}
      <svg
        className="mascot-glasses"
        viewBox="0 0 120 44"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <rect x="8" y="8" width="42" height="28" rx="10" fill="#FBF2E1" stroke="#1C1412" strokeWidth="4" />
        <rect x="70" y="8" width="42" height="28" rx="10" fill="#FBF2E1" stroke="#1C1412" strokeWidth="4" />
        <path d="M50 20 H70" stroke="#1C1412" strokeWidth="4" strokeLinecap="round" />
        <path d="M16 16 L24 28" stroke="#C70230" strokeWidth="2.5" strokeLinecap="round" opacity="0.5" />
        <path d="M78 16 L86 28" stroke="#C70230" strokeWidth="2.5" strokeLinecap="round" opacity="0.5" />
      </svg>

      {/* Smiling jar body recolored per zone */}
      <svg
        className="mascot-jar"
        viewBox="0 0 140 156"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Jar lid */}
        <rect x="26" y="6" width="88" height="22" rx="9" fill="#FBF2E1" stroke="#1C1412" strokeWidth="4" />
        <line x1="44" y1="12" x2="44" y2="22" stroke="#1C1412" strokeWidth="2.5" strokeLinecap="round" />
        <line x1="60" y1="12" x2="60" y2="22" stroke="#1C1412" strokeWidth="2.5" strokeLinecap="round" />
        <line x1="76" y1="12" x2="76" y2="22" stroke="#1C1412" strokeWidth="2.5" strokeLinecap="round" />
        <line x1="92" y1="12" x2="92" y2="22" stroke="#1C1412" strokeWidth="2.5" strokeLinecap="round" />

        {/* Jar glass body */}
        <rect x="14" y="28" width="112" height="120" rx="34" fill="#FBF2E1" stroke="#1C1412" strokeWidth="4" />
        {/* Colored jam / fill inside */}
        <rect x="22" y="54" width="96" height="86" rx="26" fill={color} />
        {/* Highlight */}
        <path d="M30 48 C30 40 38 38 44 38" stroke="#1C1412" strokeWidth="3" strokeLinecap="round" opacity="0.28" />

        {/* Eyes */}
        {eyeStyle === 'sleepy' ? (
          <>
            <path d="M44 82 Q52 88 60 82" stroke="#1C1412" strokeWidth="3.5" strokeLinecap="round" />
            <path d="M80 82 Q88 88 96 82" stroke="#1C1412" strokeWidth="3.5" strokeLinecap="round" />
          </>
        ) : eyeStyle === 'happy' ? (
          <>
            <path d="M44 84 Q52 74 60 84" stroke="#1C1412" strokeWidth="3.5" strokeLinecap="round" />
            <path d="M80 84 Q88 74 96 84" stroke="#1C1412" strokeWidth="3.5" strokeLinecap="round" />
          </>
        ) : (
          <>
            <circle cx="52" cy="82" r="5" fill="#1C1412" />
            <circle cx="88" cy="82" r="5" fill="#1C1412" />
          </>
        )}

        {/* Big toothy / warm smile */}
        <path
          d="M44 102 Q70 124 96 102 Z"
          fill="#FBF2E1"
          stroke="#1C1412"
          strokeWidth="3.5"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}

export function VoidProp({ type = 'jar', side = 'left', topPx = 1200 }) {
  return (
    <div
      className={`void-prop is-${side}`}
      style={{ bottom: `${topPx}px` }}
      aria-hidden="true"
    >
      {type === 'camera' && (
        <svg viewBox="0 0 110 90" fill="none" stroke="rgba(251,242,225,0.22)" strokeWidth="1.6">
          <rect x="12" y="24" width="86" height="54" rx="10" />
          <path d="M36 24 L44 12 H66 L74 24" />
          <circle cx="55" cy="51" r="16" />
          <circle cx="55" cy="51" r="7" />
        </svg>
      )}
      {type === 'stand' && (
        <svg viewBox="0 0 100 110" fill="none" stroke="rgba(251,242,225,0.22)" strokeWidth="1.6">
          <rect x="20" y="12" width="60" height="44" rx="8" />
          <line x1="50" y1="56" x2="50" y2="92" />
          <line x1="50" y1="92" x2="26" y2="104" />
          <line x1="50" y1="92" x2="74" y2="104" />
        </svg>
      )}
      {type === 'jar' && (
        <svg viewBox="0 0 90 106" fill="none" stroke="rgba(251,242,225,0.22)" strokeWidth="1.6">
          <rect x="22" y="8" width="46" height="14" rx="4" />
          <rect x="14" y="22" width="62" height="76" rx="18" />
          <circle cx="36" cy="54" r="3" fill="rgba(251,242,225,0.22)" />
          <circle cx="54" cy="54" r="3" fill="rgba(251,242,225,0.22)" />
          <path d="M34 68 Q45 78 56 68" />
        </svg>
      )}
    </div>
  );
}
