'use client';

// #24: Use globals.css classes so the paper-texture background is consistent
// with the rest of the app instead of a plain flat colour.
export default function Error({ error, reset }) {
  return (
    <div style={styles.wrap}>
      <div style={styles.card}>
        <h1 style={styles.heading}>Something went wrong</h1>
        <p style={styles.body}>
          {error?.message || 'An unexpected error occurred.'}
        </p>
        <button onClick={reset} style={styles.btn}>
          Try again
        </button>
      </div>
    </div>
  );
}

const styles = {
  wrap: {
    minHeight: '100vh',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    // Paper texture via CSS vars defined in globals.css
    backgroundImage:
      "linear-gradient(rgba(210,199,171,0.5),rgba(210,199,171,0.5)),url('/paper-texture.png')",
    backgroundRepeat: 'repeat,repeat',
    backgroundSize: 'auto,520px 520px',
    backgroundBlendMode: 'normal,multiply',
    backgroundColor: '#e9e1cd',
    fontFamily: "'Inter', sans-serif",
    padding: 24,
  },
  card: {
    background: '#e6dcc0',
    border: '1px solid rgba(80,63,36,0.18)',
    borderRadius: 12,
    padding: '32px 28px',
    maxWidth: 400,
    width: '100%',
    textAlign: 'center',
    boxShadow: '0 4px 14px rgba(80,63,36,0.14)',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: 12,
  },
  heading: {
    fontFamily: "'Fraunces', serif",
    fontSize: 22,
    fontWeight: 500,
    color: '#3c2814',
    margin: 0,
  },
  body: {
    color: '#8a6b46',
    fontSize: 14,
    lineHeight: 1.6,
    maxWidth: 320,
    margin: 0,
  },
  btn: {
    background: '#b5652b',
    color: '#fdf8ec',
    border: 'none',
    borderRadius: 8,
    padding: '10px 20px',
    fontSize: 14,
    cursor: 'pointer',
    fontWeight: 600,
    marginTop: 4,
  },
};
