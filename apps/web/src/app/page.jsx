import { useState, useEffect } from 'react';
import { Link } from 'react-router';
import NavLayout from '../components/NavLayout';

const STREAK_DAYS = ['M','T','W','T','F','S','S'];

export default function HomePage() {
  const [products, setProducts] = useState([]);
  const [streakDays, setStreakDays] = useState([]); // array of 7 booleans (Mon→Sun), true = completed
  const [streakCount, setStreakCount] = useState(0);
  const today = new Date();
  const dayStr = today.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' }).toUpperCase();
  const hour = today.getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  const todayIdx = today.getDay(); // 0 = Sun

  useEffect(() => {
    fetch('/api/products')
      .then(r => r.ok ? r.json() : null)
      .then(d => d?.products && setProducts(d.products.slice(0, 4)))
      .catch(() => {});
  }, []);

  useEffect(() => {
    // Fetch last 7 days of routine logs to compute streak
    const dates = Array.from({ length: 7 }, (_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - i);
      return d.toISOString().split('T')[0];
    }); // [today, yesterday, ..., 6 days ago]

    Promise.all(
      dates.map(date =>
        fetch(`/api/routine-logs?type=morning&date=${date}`)
          .then(r => r.ok ? r.json() : null)
          .catch(() => null)
      )
    ).then(results => {
      // A day is "done" if any step was completed
      const doneDays = results.map(r => r?.completionMap && Object.values(r.completionMap).some(Boolean));

      // Streak = consecutive done days from today backwards
      let streak = 0;
      for (const done of doneDays) {
        if (done) streak++;
        else break;
      }
      setStreakCount(streak);

      // Build Mon→Sun week view (7 booleans)
      // Map each of the 7 weekday slots to its date offset from today
      const dayOrder = [1, 2, 3, 4, 5, 6, 0]; // Mon=1 ... Sun=0 (getDay)
      const weekDone = dayOrder.map(dayOfWeek => {
        // How many days ago was this weekday?
        const diff = ((todayIdx - dayOfWeek + 7) % 7);
        return doneDays[diff] ?? false;
      });
      setStreakDays(weekDone);
    });
  }, [todayIdx]);

  return (
    <NavLayout>
      <div className="fade-in" style={{ maxWidth: 880 }}>
        {/* Date + greeting */}
        <div className="eyebrow" style={{ marginBottom: 6 }}>{dayStr}</div>
        <h1 className="serif page-title" style={{
          fontSize: 38, fontWeight: 600, lineHeight: 1.05,
          letterSpacing: '-0.02em', margin: 0,
          display: 'flex', alignItems: 'center', gap: 10,
        }}>
          {greeting}
          <SparkleIcon />
        </h1>
        <p style={{ color: 'var(--ink-mute)', marginTop: 8, marginBottom: 30, fontSize: 14 }}>
          Your skin's been showing up. Here's where it stands.
        </p>

        {/* Row 1: Glow Index + Streak */}
        <div className="grid-home-top" style={{ display: 'grid', gridTemplateColumns: '1.1fr 1.4fr', gap: 18, marginBottom: 18 }}>
          <GlowIndexCard score={78} delta={+3} />
          <StreakCard todayIdx={todayIdx} streakCount={streakCount} streakDays={streakDays} />
        </div>

        {/* Today's focus */}
        <TodaysFocusCard products={products} />

        {/* Quick access */}
        <div className="grid-home-quick" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 18 }}>
          <QuickCard to="/chat"     icon={<ChatIcon />}     title="Skin Concierge"  sub="Chat with your AI advisor" />
          <QuickCard to="/stash"    icon={<StashIcon />}    title="My Stash"        sub={products.length > 0 ? `${products.length} products tracked` : 'Track your products'} />
          <QuickCard to="/wishlist" icon={<WishlistIcon />} title="Wishlist"        sub="Products to try" />
          <QuickCard to="/profile"  icon={<FriendsIcon />}  title="Friends"         sub="Compare routines & shelves" />
        </div>

        {/* Today's tip */}
        <div className="gn-card" style={{ padding: 22, display: 'flex', gap: 16, alignItems: 'flex-start' }}>
          <div style={{
            width: 44, height: 44, borderRadius: 12,
            background: 'rgba(244,201,93,0.10)',
            border: '1px solid rgba(244,201,93,0.25)',
            display: 'grid', placeItems: 'center', flexShrink: 0,
          }}>
            <SparkleIcon size={20} />
          </div>
          <div>
            <div className="eyebrow" style={{ marginBottom: 6 }}>TODAY'S NOTE</div>
            <div className="serif" style={{ fontSize: 17, fontWeight: 500, lineHeight: 1.4, marginBottom: 4 }}>
              Apply SPF as the last step — and reapply every 2 hours if you're heading outside.
            </div>
            <div style={{ fontSize: 12, color: 'var(--ink-faint)' }}>Based on your routine log</div>
          </div>
        </div>
      </div>
    </NavLayout>
  );
}

/* ─── Glow Index card ──────────────────────────────────────── */
function GlowIndexCard({ score, delta }) {
  const r = 52;
  const C = 2 * Math.PI * r;
  const off = C - (C * score) / 100;
  return (
    <div className="gn-card" style={{ padding: 22, display: 'flex', alignItems: 'center', gap: 16 }}>
      {/* Ring */}
      <div style={{ position: 'relative', width: 120, height: 120, flexShrink: 0 }}>
        <svg width="120" height="120" viewBox="0 0 120 120">
          <circle cx="60" cy="60" r={r} className="ring-bg" strokeWidth="5" fill="none" />
          <circle cx="60" cy="60" r={r} className="ring-fg" strokeWidth="5" fill="none"
            strokeDasharray={C} strokeDashoffset={off} strokeLinecap="round"
            transform="rotate(-90 60 60)" />
        </svg>
        <div style={{
          position: 'absolute', inset: 0,
          display: 'flex', flexDirection: 'column',
          alignItems: 'center', justifyContent: 'center',
        }}>
          <div className="serif" style={{ fontSize: 34, fontWeight: 600, lineHeight: 1 }}>{score}</div>
          <div className="eyebrow" style={{ fontSize: 9, marginTop: 4 }}>GLOW INDEX</div>
        </div>
      </div>
      {/* Metrics */}
      <div style={{ flex: 1, minWidth: 0 }}>
        <div className="eyebrow" style={{ marginBottom: 6 }}>HEALTH SNAPSHOT</div>
        <div className="serif" style={{ fontSize: 17, fontWeight: 600, marginBottom: 10, lineHeight: 1.2 }}>
          Hydration's holding.
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <MetricBar label="Hydration" value={82} color="var(--cream)" />
          <MetricBar label="Barrier"   value={74} color="var(--cream-2)" />
          <MetricBar label="Calm"      value={68} color="var(--rose)" />
        </div>
        <div style={{ marginTop: 10, fontSize: 11, color: 'var(--gold)', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
          ↗ +{delta} this week
        </div>
      </div>
    </div>
  );
}

function MetricBar({ label, value, color }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
      <span style={{ width: 60, fontSize: 12, color: 'var(--ink-mute)' }}>{label}</span>
      <div style={{ flex: 1, height: 4, background: 'rgba(255,255,255,0.08)', borderRadius: 2, overflow: 'hidden' }}>
        <div style={{ width: `${value}%`, height: '100%', background: color, borderRadius: 2 }} />
      </div>
      <span style={{ fontFamily: "'Geist Mono',monospace", fontSize: 11, width: 22, textAlign: 'right', color: 'var(--ink)' }}>{value}</span>
    </div>
  );
}

/* ─── Streak card ──────────────────────────────────────────── */
function StreakCard({ todayIdx, streakCount, streakDays }) {
  const dayOrder = [1,2,3,4,5,6,0]; // Mon→Sun (getDay values)
  return (
    <div className="gn-card" style={{ padding: 22 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 }}>
        <div>
          <div className="eyebrow" style={{ marginBottom: 6 }}>DAILY STREAK</div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
            <span className="serif" style={{ fontSize: 38, fontWeight: 600, lineHeight: 1 }}>{streakCount}</span>
            <span style={{ fontSize: 14, color: 'var(--ink-mute)' }}>days</span>
          </div>
        </div>
        <div style={{
          width: 40, height: 40, borderRadius: 12,
          background: 'rgba(244,201,93,0.10)',
          border: '1px solid rgba(244,201,93,0.25)',
          display: 'grid', placeItems: 'center',
        }}>
          <FlameIcon />
        </div>
      </div>
      <div style={{ display: 'flex', gap: 6 }}>
        {STREAK_DAYS.map((d, i) => {
          const actualDay = dayOrder[i];
          const isToday = actualDay === todayIdx;
          const done = streakDays[i] ?? false;
          return (
            <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 7 }}>
              <span style={{
                fontFamily: "'Geist Mono',monospace",
                fontSize: 10, letterSpacing: '0.1em',
                color: 'var(--ink-faint)',
              }}>{d}</span>
              <div className={`day-circle ${done ? 'done' : ''} ${isToday ? 'today' : ''}`}>
                {done ? <CheckIcon size={14} /> : isToday ? <span style={{ fontSize: 9 }}>•</span> : null}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ─── Today's focus card ───────────────────────────────────── */
function TodaysFocusCard({ products }) {
  const STEPS = [
    { id: 1, tone: 'WASH',    name: 'Cleanser',   done: true },
    { id: 2, tone: 'PREP',    name: 'Essence',    done: true },
    { id: 3, tone: 'TREAT',   name: 'Serum',      done: false },
    { id: 4, tone: 'LOCK',    name: 'Moisturizer',done: false },
    { id: 5, tone: 'PROTECT', name: 'Sunscreen',  done: false },
  ];
  const doneCount = STEPS.filter(s => s.done).length;

  return (
    <div className="gn-card" style={{ padding: 22, marginBottom: 18 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
        <div>
          <div className="eyebrow" style={{ marginBottom: 4 }}>TODAY'S FOCUS</div>
          <div className="serif" style={{ fontSize: 21, fontWeight: 600 }}>
            Morning routine · {doneCount} of {STEPS.length} done
          </div>
        </div>
        <Link to="/routines" style={{ textDecoration: 'none' }}>
          <button className="btn-ghost" style={{ padding: '9px 16px', fontSize: 13 }}>
            Open →
          </button>
        </Link>
      </div>
      <div style={{ display: 'flex', gap: 6 }}>
        {STEPS.map(s => (
          <div key={s.id} style={{
            flex: 1, height: 50, borderRadius: 10,
            background: s.done ? 'var(--cream)' : 'rgba(255,255,255,0.03)',
            border: `1px solid ${s.done ? 'var(--cream)' : 'var(--line-strong)'}`,
            display: 'flex', flexDirection: 'column', justifyContent: 'center',
            padding: '6px 10px',
            color: s.done ? '#4a0a18' : 'var(--ink)',
          }}>
            <div style={{
              fontSize: 9, fontFamily: "'Geist Mono',monospace",
              textTransform: 'uppercase', letterSpacing: '0.12em',
              opacity: 0.7, marginBottom: 2,
            }}>{s.tone}</div>
            <div style={{ fontSize: 11, fontWeight: 600 }}>{s.name}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ─── Quick access card ────────────────────────────────────── */
function QuickCard({ to, icon, title, sub }) {
  return (
    <Link to={to} style={{ textDecoration: 'none' }}>
      <div
        className="gn-card"
        style={{ padding: 18, display: 'flex', alignItems: 'center', gap: 14, cursor: 'pointer', transition: 'transform .15s, border-color .15s' }}
        onMouseEnter={e => { e.currentTarget.style.borderColor = 'rgba(255,230,218,0.28)'; e.currentTarget.style.transform = 'translateY(-1px)'; }}
        onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--line-strong)'; e.currentTarget.style.transform = 'none'; }}
      >
        <div style={{
          width: 42, height: 42, borderRadius: 12,
          background: 'rgba(255,255,255,0.05)',
          border: '1px solid var(--line)',
          display: 'grid', placeItems: 'center', flexShrink: 0,
          color: 'var(--ink-mute)',
        }}>
          {icon}
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--ink)' }}>{title}</div>
          <div style={{ fontSize: 12, color: 'var(--ink-mute)', marginTop: 2 }}>{sub}</div>
        </div>
        <ChevronIcon />
      </div>
    </Link>
  );
}

/* ─── Inline icons ─────────────────────────────────────────── */
const ic = (d, extra = '') => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">{d}</svg>
);

function SparkleIcon({ size = 26 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" style={{ color: 'var(--gold)' }}>
      <path d="M12 1.5 C 12 7 13 11 16 11.6 C 18.4 12 19.6 12 22 11.6 C 19.6 11.6 18.4 11.7 16 12.4 C 13 13 12 17 12 22.5 C 12 17 11 13 8 12.4 C 5.6 12 4.4 12 2 12 C 4.4 12 5.6 12 8 11.6 C 11 11 12 7 12 1.5 Z" fill="currentColor"/>
      <circle cx="20.5" cy="4.5" r="1.5" fill="currentColor" opacity="0.8"/>
    </svg>
  );
}
function FlameIcon() {
  return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--gold)" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2s5 4 5 9a5 5 0 0 1-10 0c0-2 1-3 1-3s-1 4 2 4 2-3 2-5 0-3 0-5z"/></svg>;
}
function CheckIcon({ size = 14 }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="m4 12 5 5L20 6"/></svg>;
}
function ChevronIcon() {
  return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--ink-faint)" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="m9 6 6 6-6 6"/></svg>;
}
function ChatIcon() {
  return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12a8 8 0 0 1-11.5 7.2L4 21l1.8-5.5A8 8 0 1 1 21 12Z"/></svg>;
}
function StashIcon() {
  return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M3 7.5 12 3l9 4.5v9L12 21 3 16.5z"/><path d="m3 7.5 9 4.5 9-4.5"/><path d="M12 12v9"/></svg>;
}
function WishlistIcon() {
  return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M19 21 12 16l-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>;
}
function FriendsIcon() {
  return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><circle cx="9" cy="8" r="3.5"/><path d="M2 21a7 7 0 0 1 14 0"/><circle cx="17" cy="9" r="2.8"/><path d="M22 18a5 5 0 0 0-7-4.6"/></svg>;
}
