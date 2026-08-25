import Link from 'next/link';

// #25: Match paper-texture background used by the rest of the app
export default function NotFound() {
  return (
    <div style={styles.wrap}>
      <div style={styles.card}>
        <h1 style={styles.heading}>Page not found</h1>
        <p style={styles.body}>That page doesn&apos;t exist.</p>
        <Link href="/calendar" style={styles.link}>
          Back to your calendar
        </Link>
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
    maxWidth: 360,
    width: '100%',
    textAlign: 'center',
    boxShadow: '0 4px 14px rgba(80,63,36,0.14)',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: 10,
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
    fontSize: 13.5,
    margin: 0,
  },
  link: {
    color: '#b5652b',
    fontSize: 14,
    fontWeight: 500,
    textDecoration: 'underline',
    marginTop: 4,
  },
};
