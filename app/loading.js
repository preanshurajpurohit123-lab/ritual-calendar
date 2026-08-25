// #24: Match paper-texture background used by the rest of the app
export default function Loading() {
  return (
    <div style={styles.wrap}>
      <span style={styles.text}>Loading…</span>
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
  },
  text: {
    color: '#8a6b46',
    fontSize: 14,
  },
};
