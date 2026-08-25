'use client';

import { useEffect, useRef } from 'react';

/**
 * CinematicIntro
 * ──────────────
 * Plays Video Project 4.mp4 as a fullscreen starting video.
 * When the video finishes playing (onEnded), onComplete() is triggered
 * to seamlessly open the login experience stage.
 */
export default function CinematicIntro({ onComplete }) {
  const videoRef = useRef(null);

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    v.play().catch(() => {
      // If browser prevents unmuted autoplay, fallback cleanly
      onComplete?.();
    });
  }, [onComplete]);

  return (
    <div
      aria-hidden="true"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9999,
        background: '#000',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
      }}
    >
      <video
        ref={videoRef}
        src="/Gold_moon_zooming_into_login_202608180120.mp4"
        autoPlay
        muted
        playsInline
        onEnded={onComplete}
        style={{
          width: '100vw',
          height: '100vh',
          objectFit: 'cover',
        }}
      />
    </div>
  );
}
