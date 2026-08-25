'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const STORAGE_KEY = 'ritual_onboarding_done';

const STEPS = [
  {
    id: 'welcome',
    title: 'Welcome to Ritual',
    icon: '✦',
    body: 'Ritual is a monthly routine tracker designed to help you build consistency — quietly, intentionally, and without overwhelm. Take a moment to learn how it works.',
  },
  {
    id: 'login',
    title: 'Sign In',
    icon: '◎',
    body: 'Enter your email address and we\'ll send you a magic sign-in link — no password required. Click the link in your email to open your personal Ritual.',
  },
  {
    id: 'calendar',
    title: 'Your Calendar',
    icon: '▦',
    body: 'The calendar shows your entire month at a glance. Each day holds your habits, reminders, and notes. Tap any day to open it and start tracking.',
  },
  {
    id: 'habits',
    title: 'Daily Habits',
    icon: '○',
    body: 'Add habits you want to maintain — reading, exercise, meditation, anything. Check them off each day. A progress ring on each calendar cell shows how you\'re doing.',
  },
  {
    id: 'notes',
    title: 'Activity Log',
    icon: '✎',
    body: 'Each day has a free-form activity log where you can write anything — what you did, how you felt, what you\'re proud of. Notes save automatically as you type.',
  },
  {
    id: 'physical',
    title: 'The Paper Page',
    icon: '⬡',
    body: 'Your home screen is a physical paper page you can drag and lift. It shows today\'s date. Tap "Calendar" to open the monthly view whenever you\'re ready.',
  },
];

export default function OnboardingGuide({ onClose }) {
  const [step, setStep]       = useState(0);
  const [visible, setVisible] = useState(false);
  const [exiting, setExiting] = useState(false);

  // Only show on first visit — check localStorage
  useEffect(() => {
    try {
      if (!localStorage.getItem(STORAGE_KEY)) {
        setVisible(true);
      }
    } catch {
      // localStorage blocked (private mode etc.) — show anyway
      setVisible(true);
    }
  }, []);

  const finish = useCallback(() => {
    try { localStorage.setItem(STORAGE_KEY, '1'); } catch { /* ignore */ }
    setExiting(true);
    setTimeout(() => {
      setVisible(false);
      onClose?.();
    }, 400);
  }, [onClose]);

  const skip = finish;

  const next = useCallback(() => {
    if (step < STEPS.length - 1) {
      setStep(s => s + 1);
    } else {
      finish();
    }
  }, [step, finish]);

  if (!visible) return null;

  const current = STEPS[step];
  const isLast  = step === STEPS.length - 1;

  return (
    <AnimatePresence>
      {!exiting && (
        <>
          {/* Backdrop */}
          <motion.div
            key="ob-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35 }}
            onClick={skip}
            style={styles.backdrop}
            aria-hidden="true"
          />

          {/* Guide card */}
          <motion.div
            key="ob-card"
            role="dialog"
            aria-modal="true"
            aria-label="Welcome to Ritual — getting started guide"
            initial={{ opacity: 0, y: 28, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.97 }}
            transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
            style={styles.card}
          >
            {/* Progress dots */}
            <div style={styles.dots} aria-label={`Step ${step + 1} of ${STEPS.length}`}>
              {STEPS.map((s, i) => (
                <button
                  key={s.id}
                  onClick={() => setStep(i)}
                  aria-label={`Go to step ${i + 1}: ${s.title}`}
                  style={{
                    ...styles.dot,
                    background: i === step
                      ? '#b5652b'
                      : i < step
                        ? 'rgba(181,101,43,0.45)'
                        : 'rgba(181,101,43,0.15)',
                    transform: i === step ? 'scale(1.35)' : 'scale(1)',
                  }}
                />
              ))}
            </div>

            {/* Ritual Emblem Header */}
            <div style={{ marginBottom: 16 }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/logo-emblem-clean.png"
                alt=""
                width={56}
                height={56}
                style={{ display: 'block', objectFit: 'contain' }}
              />
            </div>

            {/* Icon */}
            <AnimatePresence mode="wait">
              <motion.div
                key={`icon-${step}`}
                initial={{ opacity: 0, scale: 0.7 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.7 }}
                transition={{ duration: 0.28, ease: 'easeOut' }}
                style={styles.iconWrap}
                aria-hidden="true"
              >
                {current.icon}
              </motion.div>
            </AnimatePresence>

            {/* Text */}
            <AnimatePresence mode="wait">
              <motion.div
                key={`text-${step}`}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.30, ease: 'easeOut' }}
                style={styles.textBlock}
              >
                <h2 style={styles.title}>{current.title}</h2>
                <p  style={styles.body}>{current.body}</p>
              </motion.div>
            </AnimatePresence>

            {/* Step counter */}
            <p style={styles.counter} aria-live="polite">
              {step + 1} / {STEPS.length}
            </p>

            {/* Actions */}
            <div style={styles.actions}>
              <button
                onClick={skip}
                style={styles.skipBtn}
                aria-label="Skip the guide"
              >
                Skip guide
              </button>

              <button
                onClick={next}
                style={styles.nextBtn}
                onMouseEnter={e => { e.currentTarget.style.background = '#9e4f1f'; }}
                onMouseLeave={e => { e.currentTarget.style.background = '#b5652b'; }}
              >
                {isLast ? 'Start using Ritual' : 'Next →'}
              </button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

/**
 * Small trigger button — lets returning users re-open the guide.
 * Render this anywhere in the app (e.g. login page footer).
 */
export function GuideReopenButton() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        onClick={() => setOpen(true)}
        style={styles.reopenBtn}
        aria-label="Open getting started guide"
      >
        ? Guide
      </button>
      {open && <OnboardingGuide onClose={() => setOpen(false)} />}
    </>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────
const styles = {
  backdrop: {
    position: 'fixed',
    inset: 0,
    zIndex: 200,
    background: 'rgba(20,12,5,0.52)',
    backdropFilter: 'blur(2px)',
    WebkitBackdropFilter: 'blur(2px)',
    cursor: 'pointer',
  },

  card: {
    position: 'fixed',
    zIndex: 201,
    top:  '50%',
    left: '50%',
    transform: 'translate(-50%, -50%)',
    width: 'min(460px, calc(100vw - 40px))',
    background: 'rgba(238, 230, 212, 0.96)',
    backgroundImage: 'linear-gradient(rgba(238, 230, 212, 0.85), rgba(238, 230, 212, 0.85)), url("/paper-texture.png")',
    backgroundRepeat: 'repeat',
    backgroundSize: '520px 520px',
    backgroundBlendMode: 'normal',
    backdropFilter: 'blur(16px)',
    WebkitBackdropFilter: 'blur(16px)',
    border: '1.5px solid rgba(200, 90, 43, 0.28)',
    borderRadius: 22,
    padding: '34px 32px 28px',
    boxShadow: '0 28px 72px rgba(45, 30, 15, 0.28), 0 1px 0 rgba(255, 255, 255, 0.6) inset',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: 0,
    fontFamily: "'Inter', sans-serif",
  },

  dots: {
    display: 'flex',
    gap: 7,
    marginBottom: 22,
    alignItems: 'center',
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: '50%',
    border: 'none',
    cursor: 'pointer',
    padding: 0,
    transition: 'background 0.2s, transform 0.2s',
  },

  iconWrap: {
    fontSize: 34,
    color: '#b5652b',
    lineHeight: 1,
    marginBottom: 16,
    filter: 'drop-shadow(0 2px 8px rgba(181,101,43,0.35))',
    fontFamily: "'Fraunces', serif",
  },

  textBlock: {
    textAlign: 'center',
    marginBottom: 10,
  },
  title: {
    fontFamily: "'Fraunces', serif",
    fontWeight: 500,
    fontSize: 22,
    color: '#3c2814',
    margin: '0 0 12px',
    letterSpacing: '0.01em',
  },
  body: {
    fontSize: 14,
    color: '#5c3d1e',
    lineHeight: 1.7,
    margin: 0,
    maxWidth: 340,
  },

  counter: {
    fontSize: 11,
    color: 'rgba(125,90,53,0.55)',
    letterSpacing: '0.1em',
    margin: '14px 0 0',
    fontVariantNumeric: 'tabular-nums',
  },

  actions: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    marginTop: 24,
    gap: 12,
  },
  skipBtn: {
    background: 'transparent',
    border: 'none',
    color: 'rgba(125,90,53,0.65)',
    fontSize: 13,
    cursor: 'pointer',
    padding: '8px 4px',
    fontFamily: 'inherit',
    textDecoration: 'underline',
    textUnderlineOffset: 3,
    letterSpacing: '0.02em',
  },
  nextBtn: {
    background: '#b5652b',
    color: '#fdf8ec',
    border: 'none',
    borderRadius: 10,
    padding: '10px 22px',
    fontSize: 13.5,
    fontWeight: 600,
    cursor: 'pointer',
    fontFamily: 'inherit',
    letterSpacing: '0.02em',
    transition: 'background 0.15s',
    boxShadow: '0 2px 12px rgba(181,101,43,0.35)',
  },

  reopenBtn: {
    background: 'transparent',
    border: '1px solid rgba(181,101,43,0.30)',
    color: 'rgba(125,90,53,0.70)',
    borderRadius: 999,
    padding: '5px 13px',
    fontSize: 12,
    cursor: 'pointer',
    fontFamily: "'Inter', sans-serif",
    letterSpacing: '0.04em',
    transition: 'border-color 0.15s, color 0.15s',
  },
};
