export default function Avatar({ username, color = '#6366f1', size = 36 }) {
  const initial = username ? username.charAt(0).toUpperCase() : '?';
  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: '50%',
        background: color,
        color: '#FAF6EF',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontFamily: "'IBM Plex Mono', monospace",
        fontWeight: 600,
        fontSize: size * 0.45,
        flexShrink: 0,
        userSelect: 'none'
      }}
      aria-hidden="true"
    >
      {initial}
    </div>
  );
}
