'use client';

/**
 * RitualLogo
 * ──────────
 * Uses the real logo PNG files from /public.
 *
 * REQUIRED FILES in /public:
 *   logo-emblem.png  — the circular emblem mark (white or transparent background)
 *   logo-full.png    — emblem + RITUAL + LUNKMEVEICY + MONTHLY ROUTINE TRACKER
 *
 * Props:
 *   size      — height in px (default 200)
 *   variant   — 'full' | 'mark'
 *   className — extra CSS class
 *   style     — inline style override
 */
export default function RitualLogo({
  size = 170,
  variant = 'full',
  className = '',
  style = {},
}) {
  // Bolder emblem size (0.88 ratio) with distinct scale presence
  const emblemSize = variant === 'full' ? Math.round(size * 0.88) : Math.round(size * 1.55);

  return (
    <div
      className={className}
      style={{
        display: 'inline-flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: variant === 'full' ? 10 : 0,
        userSelect: 'none',
        ...style,
      }}
      aria-label="Ritual — Lunkmeveicy Monthly Routine Tracker"
    >
      {/* Tightly cropped transparent circular emblem mark with bold presence */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/logo-emblem-clean.png"
        alt="Ritual emblem"
        width={emblemSize}
        height={emblemSize}
        style={{
          display: 'block',
          objectFit: 'contain',
          userSelect: 'none',
          pointerEvents: 'none',
          margin: '0 auto',
          filter: 'drop-shadow(0 2px 8px rgba(181, 74, 29, 0.22))',
          transform: 'scale(1.05)',
        }}
        draggable={false}
      />

      {/* Wordmark — HTML text, centered matching exact original palette */}
      {variant === 'full' && (
        <div style={{
          textAlign: 'center',
          fontFamily: "'Inter', 'Helvetica Neue', Arial, sans-serif",
          lineHeight: 1,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          width: '100%',
        }}>
          {/* RITUAL */}
          <div style={{
            fontSize: Math.round(size * 0.20),
            fontWeight: 800,
            letterSpacing: '0.22em',
            color: '#1c2847',
            lineHeight: 1.1,
          }}>
            RITUAL
          </div>

          {/* — LUNKMEVEICY — */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8,
            width: '100%',
            marginTop: Math.round(size * 0.03),
          }}>
            <span style={{ flex: 1, height: 1, background: '#c85a2b', opacity: 0.85, maxWidth: 32 }} />
            <span style={{
              fontSize: Math.round(size * 0.06),
              fontWeight: 700,
              letterSpacing: '0.22em',
              color: '#c85a2b',
              whiteSpace: 'nowrap',
            }}>
              LUNKMEVEICY
            </span>
            <span style={{ flex: 1, height: 1, background: '#c85a2b', opacity: 0.85, maxWidth: 32 }} />
          </div>

          {/* MONTHLY ROUTINE TRACKER */}
          <div style={{
            fontSize: Math.round(size * 0.048),
            fontWeight: 600,
            letterSpacing: '0.20em',
            color: '#5b6882',
            marginTop: Math.round(size * 0.02),
            whiteSpace: 'nowrap',
          }}>
            MONTHLY ROUTINE TRACKER
          </div>
        </div>
      )}
    </div>
  );
}
