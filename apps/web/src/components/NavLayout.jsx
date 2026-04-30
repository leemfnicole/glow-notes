import { Link, useLocation } from 'react-router';

const NAV_ITEMS = [
  { to: '/',         label: 'Home',      icon: HomeIcon },
  { to: '/chat',     label: 'Concierge', icon: ChatIcon },
  { to: '/routines', label: 'Routines',  icon: RoutinesIcon },
  { to: '/stash',    label: 'Stash',     icon: StashIcon },
  { to: '/wishlist', label: 'Wishlist',  icon: WishlistIcon },
  { to: '/profile',  label: 'Profile',   icon: ProfileIcon },
];

export default function NavLayout({ children }) {
  const { pathname } = useLocation();

  return (
    <div className="aurora" style={{
      display: 'flex',
      height: '100vh',
      background: 'radial-gradient(1400px 900px at 70% 0%, var(--bg-3), var(--bg-1) 65%)',
      color: 'var(--ink)',
      overflow: 'hidden',
      fontFamily: "'Geist', ui-sans-serif, system-ui, sans-serif",
    }}>
      {/* Sidebar */}
      <nav style={{
        width: 240,
        flexShrink: 0,
        background: 'rgba(0,0,0,0.22)',
        borderRight: '1px solid var(--line)',
        padding: '22px 14px',
        display: 'flex',
        flexDirection: 'column',
        gap: 4,
        zIndex: 1,
        position: 'relative',
      }}>
        {/* Wordmark */}
        <div style={{ padding: '4px 8px 22px' }}>
          <Wordmark />
          <div style={{
            paddingLeft: 44,
            marginTop: 3,
            fontFamily: "'Geist Mono', monospace",
            fontSize: 9,
            letterSpacing: '0.22em',
            textTransform: 'uppercase',
            color: 'var(--ink-faint)',
          }}>
            SKIN CONCIERGE
          </div>
        </div>

        {/* Nav links */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => {
            const active = to === '/' ? pathname === '/' : pathname.startsWith(to);
            return (
              <Link
                key={to}
                to={to}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  padding: '10px 12px',
                  borderRadius: 12,
                  textDecoration: 'none',
                  fontSize: 14,
                  fontWeight: active ? 600 : 500,
                  color: active ? '#4a0a18' : 'var(--ink-mute)',
                  backgroundColor: active ? 'var(--cream)' : 'transparent',
                  transition: 'background .15s ease, color .15s ease',
                  userSelect: 'none',
                }}
                onMouseEnter={e => {
                  if (!active) {
                    e.currentTarget.style.color = 'var(--ink)';
                    e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.04)';
                  }
                }}
                onMouseLeave={e => {
                  if (!active) {
                    e.currentTarget.style.color = 'var(--ink-mute)';
                    e.currentTarget.style.backgroundColor = 'transparent';
                  }
                }}
              >
                <Icon
                  size={18}
                  stroke={active ? 2 : 1.6}
                  color={active ? '#4a0a18' : 'currentColor'}
                />
                {label}
              </Link>
            );
          })}
        </div>

        <div style={{ flex: 1 }} />

        {/* Footer */}
        <div style={{
          padding: '12px 4px 0',
          borderTop: '1px solid var(--line)',
          fontFamily: "'Geist Mono', monospace",
          fontSize: 9,
          letterSpacing: '0.18em',
          textTransform: 'uppercase',
          color: 'var(--ink-faint)',
        }}>
          POWERED BY CLAUDE
        </div>
      </nav>

      {/* Main content */}
      <main style={{
        flex: 1,
        overflowY: 'auto',
        padding: '36px 44px',
        position: 'relative',
        zIndex: 1,
      }}>
        {children}
      </main>

      <style>{`
        main::-webkit-scrollbar { width: 8px; }
        main::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.07); border-radius: 999px; }
        main::-webkit-scrollbar-track { background: transparent; }
      `}</style>
    </div>
  );
}

/* ─── Wordmark SVG ─────────────────────────────────────────── */
function Wordmark() {
  return (
    <svg width="140" height="26" viewBox="0 0 224 40" fill="none">
      <defs>
        <radialGradient id="wm-pearl" cx="0.4" cy="0.35" r="0.7">
          <stop offset="0%"  stopColor="#fff4ef"/>
          <stop offset="50%" stopColor="#fbd9d3"/>
          <stop offset="100%" stopColor="#c47a82"/>
        </radialGradient>
      </defs>
      {/* Ring */}
      <path d="M 5 21 C 4 13, 11 6, 21 5 C 30 5, 36 11, 36 20 C 36 28, 29 35, 20 35 C 11 35, 6 29, 5 21 Z"
            fill="none" stroke="rgba(255,235,224,0.45)" strokeWidth="0.9" strokeLinecap="round"/>
      {/* Pearl */}
      <ellipse cx="20" cy="20" rx="11" ry="10" fill="url(#wm-pearl)"/>
      {/* Highlight */}
      <path d="M14 15 Q 17 10 24 11" stroke="#fff8f4" strokeWidth="1.2" strokeLinecap="round" fill="none" opacity="0.85"/>
      {/* Text */}
      <text x="46" y="27" fontFamily="Fraunces, serif" fontWeight="600" fontSize="22" letterSpacing="-0.5" fill="currentColor">glow</text>
      <text x="99" y="27" fontFamily="Fraunces, serif" fontStyle="italic" fontWeight="500" fontSize="22" letterSpacing="-0.5" fill="currentColor" opacity="0.82">notes</text>
    </svg>
  );
}

/* ─── Inline icon components ───────────────────────────────── */
function SvgIcon({ size, stroke, children }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round">
      {children}
    </svg>
  );
}
function HomeIcon({ size, stroke }) {
  return <SvgIcon size={size} stroke={stroke}><path d="M3 11.5 12 4l9 7.5"/><path d="M5 10v9a1 1 0 0 0 1 1h4v-6h4v6h4a1 1 0 0 0 1-1v-9"/></SvgIcon>;
}
function ChatIcon({ size, stroke }) {
  return <SvgIcon size={size} stroke={stroke}><path d="M21 12a8 8 0 0 1-11.5 7.2L4 21l1.8-5.5A8 8 0 1 1 21 12Z"/></SvgIcon>;
}
function RoutinesIcon({ size, stroke }) {
  return <SvgIcon size={size} stroke={stroke}><path d="M8 6h12M8 12h12M8 18h12"/><circle cx="4" cy="6" r="1.5"/><circle cx="4" cy="12" r="1.5"/><circle cx="4" cy="18" r="1.5"/></SvgIcon>;
}
function StashIcon({ size, stroke }) {
  return <SvgIcon size={size} stroke={stroke}><path d="M3 7.5 12 3l9 4.5v9L12 21 3 16.5z"/><path d="m3 7.5 9 4.5 9-4.5"/><path d="M12 12v9"/></SvgIcon>;
}
function WishlistIcon({ size, stroke }) {
  return <SvgIcon size={size} stroke={stroke}><path d="M19 21 12 16l-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></SvgIcon>;
}
function ProfileIcon({ size, stroke }) {
  return <SvgIcon size={size} stroke={stroke}><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></SvgIcon>;
}
