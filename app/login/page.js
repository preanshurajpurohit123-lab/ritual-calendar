'use client';

import { useState, useEffect, useRef, Suspense, useCallback } from 'react';
import { useSearchParams } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { getSupabaseClient } from '@/lib/supabaseClient';
import { Turnstile } from '@marsidev/react-turnstile';
import CinematicIntro from '@/components/CinematicIntro';
import OnboardingGuide, { GuideReopenButton } from '@/components/OnboardingGuide';
import RitualLogo from '@/components/RitualLogo';


// ── Root export ───────────────────────────────────────────────────────────────
export default function LoginPage() {
  return (
    <Suspense fallback={<LoginShell />}>
      <LoginExperience />
    </Suspense>
  );
}

function LoginShell() {
  return <div className="login-bg"><div className="login-sky" /></div>;
}

// ── Main experience ───────────────────────────────────────────────────────────
function LoginExperience() {
  const searchParams = useSearchParams();
  const [introState,  setIntroState]  = useState('playing');
  const [cardVisible, setCardVisible] = useState(false);
  const [showGuide,   setShowGuide]   = useState(false);
  const [mouse,       setMouse]       = useState({ x: 0, y: 0 });
  const [skyTick,     setSkyTick]     = useState(0);
  const skyRafRef  = useRef(null);
  const skyStart   = useRef(null);

  const handleIntroComplete = useCallback(() => {
    setIntroState('done');
    setTimeout(() => setCardVisible(true), 150);
  }, []);

  // Ambient sky tick
  useEffect(() => {
    if (introState !== 'done') return;
    skyStart.current = performance.now();
    function tick(now) {
      setSkyTick(now - skyStart.current);
      skyRafRef.current = requestAnimationFrame(tick);
    }
    skyRafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(skyRafRef.current);
  }, [introState]);

  // Parallax
  useEffect(() => {
    if (introState !== 'done') return;
    function onMove(e) {
      setMouse({
        x: (e.clientX / window.innerWidth  - 0.5) * 2,
        y: (e.clientY / window.innerHeight - 0.5) * 2,
      });
    }
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, [introState]);

  // Show guide after card appears (first visit only)
  useEffect(() => {
    if (!cardVisible) return;
    const t = setTimeout(() => {
      try {
        if (!localStorage.getItem('ritual_onboarding_done')) setShowGuide(true);
      } catch { setShowGuide(true); }
    }, 1800);
    return () => clearTimeout(t);
  }, [cardVisible]);

  const px = mouse.x * 7;
  const py = mouse.y * 5;

  return (
    <>
      {/* Cinematic intro */}
      {introState === 'playing' && (
        <CinematicIntro onComplete={handleIntroComplete} />
      )}

      {/* Atmospheric background */}
      <div className="login-bg" aria-hidden="true">
        <motion.div
          className="login-sky"
          animate={{ x: px * 0.35, y: py * 0.35 }}
          transition={{ type: 'spring', stiffness: 32, damping: 20 }}
        />
        <div className="login-horizon" />
        <div className="login-vignette" />
      </div>

      {/* Login stage */}
      <div className="login-stage">
        <AnimatePresence>
          {cardVisible && (
            <motion.div
              key="card"
              className="login-card"
              initial={{ opacity: 0, y: 44, scale: 0.96 }}
              animate={{ opacity: 1, y: 0,  scale: 1 }}
              transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
              style={{
                translateX: px * -0.85,
                translateY: py * -0.65,
              }}
            >
              <LoginCard searchParams={searchParams} />
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {cardVisible && (
            <motion.div
              key="guide-btn"
              className="login-guide-trigger"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 2.5, duration: 0.7 }}
            >
              <GuideReopenButton />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* First-visitor guide */}
      {showGuide && <OnboardingGuide onClose={() => setShowGuide(false)} />}
    </>
  );
}

// ── Ambient cloud canvas ──────────────────────────────────────────────────────
function AmbientClouds({ tick, px, py }) {
  const ref = useRef(null);

  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    const DPR = Math.min(window.devicePixelRatio || 1, 2);
    function resize() {
      c.width  = window.innerWidth  * DPR;
      c.height = window.innerHeight * DPR;
      c.style.width  = window.innerWidth  + 'px';
      c.style.height = window.innerHeight + 'px';
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    }
    resize();
    window.addEventListener('resize', resize);
    return () => window.removeEventListener('resize', resize);
  }, []);

  useEffect(() => {
    const c = ref.current;
    if (!c || tick === 0) return;
    const ctx = c.getContext('2d');
    const W = window.innerWidth;
    const H = window.innerHeight;
    const d = tick * 0.000038;
    ctx.clearRect(0, 0, W, H);
    [
      { bx: 0.06, y: 0.19, rw: 0.35, rh: 0.053, a: 0.13, spd: 1.0 },
      { bx: 0.44, y: 0.14, rw: 0.27, rh: 0.040, a: 0.10, spd: 0.6 },
      { bx: 0.65, y: 0.27, rw: 0.31, rh: 0.048, a: 0.11, spd: 1.1 },
      { bx: 0.20, y: 0.33, rw: 0.21, rh: 0.033, a: 0.08, spd: 0.45},
      { bx: 0.82, y: 0.21, rw: 0.17, rh: 0.029, a: 0.09, spd: 0.8 },
    ].forEach(({ bx, y, rw, rh, a, spd }) => {
      const cx = ((bx + d * spd * 0.11 + px * 0.0007) % 1.14 - 0.07) * W;
      const cy = (y + py * 0.0003) * H;
      const rx = rw * W * 0.5;
      const ry = rh * H * 0.5;
      const g  = ctx.createRadialGradient(cx, cy, 0, cx, cy, rx);
      g.addColorStop(0,   `rgba(255,242,205,${a * 1.12})`);
      g.addColorStop(0.4, `rgba(245,220,172,${a * 0.6})`);
      g.addColorStop(1,   'rgba(238,210,155,0)');
      ctx.save();
      ctx.scale(1, ry / rx);
      ctx.beginPath();
      ctx.arc(cx, cy * (rx / ry), rx, 0, Math.PI * 2);
      ctx.fillStyle = g;
      ctx.fill();
      ctx.restore();
    });
  }, [tick, px, py]);

  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
    />
  );
}

// ── Login card ────────────────────────────────────────────────────────────────
const COOLDOWN_KEY = 'ritual_otp_cooldown_until';
const COOLDOWN_DURATION = 60; // seconds

function getStoredCooldown() {
  try {
    const until = parseInt(localStorage.getItem(COOLDOWN_KEY) || '0', 10);
    const remaining = Math.ceil((until - Date.now()) / 1000);
    return remaining > 0 ? remaining : 0;
  } catch { return 0; }
}

function setStoredCooldown(seconds) {
  try {
    localStorage.setItem(COOLDOWN_KEY, String(Date.now() + seconds * 1000));
  } catch { /* ignore */ }
}

function LoginCard({ searchParams }) {
  const [email,     setEmail]     = useState('');
  const [status,    setStatus]    = useState('idle');
  const [errorMsg,  setErrorMsg]  = useState('');
  const [cooldown, setCooldown] = useState(0);
  const [captchaToken, setCaptchaToken] = useState('');
  const inputRef = useRef(null);
  const turnstileRef = useRef(null);

  useEffect(() => {
    if (searchParams?.get('error') === 'auth') {
      setStatus('error');
      setErrorMsg('That sign-in link expired or was already used. Request a new one below.');
    }
  }, [searchParams]);

  // Restore cooldown from localStorage on mount (survives page refresh)
  useEffect(() => {
    const remaining = getStoredCooldown();
    if (remaining > 0) setCooldown(remaining);
  }, []);

  useEffect(() => {
    const t = setTimeout(() => inputRef.current?.focus(), 900);
    return () => clearTimeout(t);
  }, []);

  // Cooldown countdown timer
  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => {
      setCooldown(c => {
        const next = c - 1;
        if (next <= 0) {
          try { localStorage.removeItem(COOLDOWN_KEY); } catch { /* ignore */ }
        }
        return next;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  async function handleSubmit(e) {
    e.preventDefault();
    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail) return;

    // Pre-check: if localStorage says we're still cooling down, don't even call Supabase
    const storedRemaining = getStoredCooldown();
    if (storedRemaining > 0 || cooldown > 0) {
      const wait = Math.max(storedRemaining, cooldown);
      setCooldown(wait);
      setStatus('error');
      setErrorMsg(`A sign-in link was already sent. Please wait ${wait}s before requesting another.`);
      return;
    }

    if (!captchaToken) {
      setStatus('error');
      setErrorMsg('Please complete the security verification first.');
      return;
    }

    setStatus('sending');
    setErrorMsg('');
    const supabase = getSupabaseClient();
    try {
      const { error } = await supabase.auth.signInWithOtp({
        email: normalizedEmail,
        options: {
          emailRedirectTo:
            typeof window !== 'undefined'
              ? `${window.location.origin}/auth/callback?next=/calendar`
              : undefined,
          captchaToken,
        },
      });
      if (error) {
        setStatus('error');
        if (error.message?.toLowerCase().includes('rate limit')) {
          setCooldown(COOLDOWN_DURATION);
          setStoredCooldown(COOLDOWN_DURATION);
          setErrorMsg('Email rate limit reached. Please check your inbox — a link may already be on its way. You can retry in 60s.');
        } else {
          setErrorMsg(error.message);
        }
      } else {
        setStatus('sent');
        setCooldown(COOLDOWN_DURATION);
        setStoredCooldown(COOLDOWN_DURATION);
      }
    } catch (err) {
      setStatus('error');
      setErrorMsg(err.message || 'An unexpected error occurred.');
    } finally {
      // Clear token and reset Turnstile widget after request
      setCaptchaToken('');
      turnstileRef.current?.reset();
    }
  }


  return (
    <>
      {/* Logo */}
      <motion.div
        className="lc-logo"
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.15, duration: 0.55, ease: 'easeOut' }}
      >
        <RitualLogo size={175} variant="full" />
      </motion.div>

      <div className="lc-divider" />

      {/* Form / sent state */}
      <AnimatePresence mode="wait">
        {status === 'sent' ? (
          <motion.div
            key="sent"
            className="lc-sent"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.38 }}
          >
            <span className="lc-sent-icon" aria-hidden="true">✉</span>
            <p>
              A magic link is on its way to <strong>{email}</strong>.
              Check your inbox and click it to enter Ritual.
            </p>
          </motion.div>
        ) : (
          <motion.form
            key="form"
            className="lc-form"
            onSubmit={handleSubmit}
            noValidate
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ delay: 0.38, duration: 0.48 }}
          >
            <label htmlFor="lc-email" className="lc-label">
              Email address
            </label>
            <input
              ref={inputRef}
              id="lc-email"
              type="email"
              required
              autoComplete="email"
              placeholder="you@example.com"
              value={email}
              onChange={e => setEmail(e.target.value)}
              disabled={status === 'sending'}
              className="lc-input"
            />

            <AnimatePresence>
              {status === 'error' && (
                <motion.p
                  className="lc-error"
                  role="alert"
                  initial={{ opacity: 0, height: 0, marginTop: 0 }}
                  animate={{ opacity: 1, height: 'auto', marginTop: 4 }}
                  exit={{ opacity: 0, height: 0, marginTop: 0 }}
                  transition={{ duration: 0.22 }}
                >
                  {errorMsg}
                </motion.p>
              )}
            </AnimatePresence>

            <div className="lc-turnstile-container" style={{ display: 'flex', justifyContent: 'center', margin: '12px 0 6px' }}>
              <Turnstile
                ref={turnstileRef}
                siteKey={process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || '0x4AAAAAAEby6gaZRWXl3W0k'}
                onSuccess={(token) => setCaptchaToken(token)}
                onExpire={() => setCaptchaToken('')}
                onError={() => setCaptchaToken('')}
              />
            </div>

            <button
              type="submit"
              disabled={status === 'sending' || cooldown > 0}
              className="lc-btn"
            >
              <span className="lc-btn-inner">
                <span className="lc-btn-front">
                  {status === 'sending'
                    ? 'Sending link...'
                    : cooldown > 0
                    ? `Wait ${cooldown}s`
                    : 'Send sign-in link'}
                </span>
                <span className="lc-btn-back" aria-hidden="true">
                  {status === 'sending'
                    ? 'Sending link...'
                    : cooldown > 0
                    ? `Wait ${cooldown}s`
                    : 'Send sign-in link'}
                </span>
              </span>
            </button>

            <p className="lc-hint">
              No password needed — we email you a secure magic link.
            </p>

            {process.env.NEXT_PUBLIC_DEV_BYPASS === 'true' && (
              <button
                type="button"
                onClick={() => window.location.href = '/calendar'}
                className="lc-btn"
                style={{
                  marginTop: 10,
                  background: 'linear-gradient(135deg, #4a7c59, #6b9e7a)',
                  border: 'none',
                  cursor: 'pointer',
                  fontSize: '0.78rem',
                  letterSpacing: '0.04em',
                }}
              >
                <span className="lc-btn-inner">
                  <span className="lc-btn-front">⚡ Skip to Calendar (Dev)</span>
                  <span className="lc-btn-back" aria-hidden="true">⚡ Skip to Calendar (Dev)</span>
                </span>
              </button>
            )}
          </motion.form>
        )}
      </AnimatePresence>
    </>
  );
}
