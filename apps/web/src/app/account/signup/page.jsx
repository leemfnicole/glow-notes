import { useState } from "react";
import useAuth from "@/utils/useAuth";

export default function SignUpPage() {
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");

  const { signUpWithCredentials } = useAuth();

  const onSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    if (!email || !password) {
      setError("Please fill in all fields");
      setLoading(false);
      return;
    }

    try {
      await signUpWithCredentials({
        email,
        password,
        name: name || undefined,
        callbackUrl: "/",
        redirect: true,
      });
    } catch (err) {
      const errorMessages = {
        EmailCreateAccount: "This email is already registered. Try signing in instead.",
        CredentialsSignin: "Something went wrong. Please try again.",
        AccessDenied: "You don't have permission to sign up.",
        Configuration: "Sign-up isn't working right now. Please try again later.",
      };
      setError(errorMessages[err.message] || "Something went wrong. Please try again.");
      setLoading(false);
    }
  };

  return (
    <div style={{
      minHeight: '100vh',
      backgroundColor: '#3d0814',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: 24,
      fontFamily: "'Geist', ui-sans-serif, system-ui, sans-serif",
    }}>
      {/* Background aurora */}
      <div style={{
        position: 'fixed', inset: 0, pointerEvents: 'none',
        background: 'radial-gradient(ellipse 70% 50% at 50% 0%, rgba(94,13,32,0.6) 0%, transparent 70%)',
      }} />

      <div style={{ width: '100%', maxWidth: 400, position: 'relative' }}>
        {/* Wordmark */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginBottom: 36, gap: 14 }}>
          <AuthWordmark />
          <div>
            <h1 style={{ fontSize: 24, fontWeight: 600, color: '#fbe1d6', margin: 0, marginBottom: 5, textAlign: 'center', fontFamily: "'Fraunces', Georgia, serif", letterSpacing: '-0.02em' }}>
              Start your glow journey
            </h1>
            <p style={{ fontSize: 13, color: 'rgba(251,225,214,0.5)', margin: 0, textAlign: 'center' }}>
              Create your Glow Notes account
            </p>
          </div>
        </div>

        {/* Card */}
        <form noValidate onSubmit={onSubmit} style={{
          background: 'linear-gradient(180deg, rgba(255,255,255,0.06), rgba(255,255,255,0.02))',
          border: '1px solid rgba(255,230,218,0.18)',
          borderRadius: 20,
          padding: '28px 24px',
          display: 'flex',
          flexDirection: 'column',
          gap: 14,
        }}>
          {/* Name */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <label style={{ fontSize: 11, fontWeight: 600, color: 'rgba(251,225,214,0.55)', letterSpacing: '0.12em', textTransform: 'uppercase', fontFamily: "'Geist Mono', monospace" }}>
              Name <span style={{ color: 'rgba(251,225,214,0.3)', fontWeight: 400, textTransform: 'none', letterSpacing: 0 }}>(optional)</span>
            </label>
            <input
              name="name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your name"
              style={inputStyle}
              onFocus={e => e.target.style.borderColor = 'rgba(251,225,214,0.45)'}
              onBlur={e => e.target.style.borderColor = 'rgba(255,230,218,0.18)'}
            />
          </div>

          {/* Email */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <label style={{ fontSize: 11, fontWeight: 600, color: 'rgba(251,225,214,0.55)', letterSpacing: '0.12em', textTransform: 'uppercase', fontFamily: "'Geist Mono', monospace" }}>
              Email
            </label>
            <input
              required
              name="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              style={inputStyle}
              onFocus={e => e.target.style.borderColor = 'rgba(251,225,214,0.45)'}
              onBlur={e => e.target.style.borderColor = 'rgba(255,230,218,0.18)'}
            />
          </div>

          {/* Password */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <label style={{ fontSize: 11, fontWeight: 600, color: 'rgba(251,225,214,0.55)', letterSpacing: '0.12em', textTransform: 'uppercase', fontFamily: "'Geist Mono', monospace" }}>
              Password
            </label>
            <input
              required
              name="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Create a password"
              style={inputStyle}
              onFocus={e => e.target.style.borderColor = 'rgba(251,225,214,0.45)'}
              onBlur={e => e.target.style.borderColor = 'rgba(255,230,218,0.18)'}
            />
          </div>

          {/* Error */}
          {error && (
            <div style={{
              backgroundColor: 'rgba(220,38,38,0.12)',
              border: '1px solid rgba(220,38,38,0.28)',
              borderRadius: 10,
              padding: '10px 13px',
              fontSize: 13,
              color: '#fca5a5',
            }}>
              {error}
            </div>
          )}

          {/* Submit */}
          <button
            type="submit"
            disabled={loading}
            style={{
              marginTop: 4,
              padding: '13px',
              borderRadius: 999,
              border: 'none',
              cursor: loading ? 'not-allowed' : 'pointer',
              backgroundColor: loading ? 'rgba(251,225,214,0.35)' : '#fbe1d6',
              color: '#4a0a18',
              fontFamily: "'Geist', sans-serif",
              fontWeight: 700,
              fontSize: 14,
              transition: 'background-color 0.15s',
            }}
            onMouseEnter={e => { if (!loading) e.target.style.backgroundColor = '#f7cfc8'; }}
            onMouseLeave={e => { if (!loading) e.target.style.backgroundColor = '#fbe1d6'; }}
          >
            {loading ? 'Creating account…' : 'Create account'}
          </button>

          {/* Sign in link */}
          <p style={{ textAlign: 'center', fontSize: 13, color: 'rgba(251,225,214,0.4)', margin: 0 }}>
            Already have an account?{' '}
            <a
              href={`/account/signin${typeof window !== 'undefined' ? window.location.search : ''}`}
              style={{ color: '#fbe1d6', fontWeight: 600, textDecoration: 'none' }}
            >
              Sign in
            </a>
          </p>
        </form>
      </div>
    </div>
  );
}

function AuthWordmark() {
  return (
    <svg width="120" height="22" viewBox="0 0 224 40" fill="none">
      <defs>
        <radialGradient id="auth-pearl2" cx="0.4" cy="0.35" r="0.7">
          <stop offset="0%"  stopColor="#fff4ef"/>
          <stop offset="50%" stopColor="#fbd9d3"/>
          <stop offset="100%" stopColor="#c47a82"/>
        </radialGradient>
      </defs>
      <path d="M 5 21 C 4 13, 11 6, 21 5 C 30 5, 36 11, 36 20 C 36 28, 29 35, 20 35 C 11 35, 6 29, 5 21 Z"
            fill="none" stroke="rgba(255,235,224,0.45)" strokeWidth="0.9" strokeLinecap="round"/>
      <ellipse cx="20" cy="20" rx="11" ry="10" fill="url(#auth-pearl2)"/>
      <path d="M14 15 Q 17 10 24 11" stroke="#fff8f4" strokeWidth="1.2" strokeLinecap="round" fill="none" opacity="0.85"/>
      <text x="46" y="27" fontFamily="Fraunces, serif" fontWeight="600" fontSize="22" letterSpacing="-0.5" fill="#fbe1d6">glow</text>
      <text x="99" y="27" fontFamily="Fraunces, serif" fontStyle="italic" fontWeight="500" fontSize="22" letterSpacing="-0.5" fill="#fbe1d6" opacity="0.82">notes</text>
    </svg>
  );
}

const inputStyle = {
  width: '100%',
  boxSizing: 'border-box',
  backgroundColor: 'rgba(0,0,0,0.22)',
  border: '1px solid rgba(255,230,218,0.18)',
  borderRadius: 12,
  padding: '11px 14px',
  color: '#fbe1d6',
  fontSize: 14,
  fontFamily: "'Geist', sans-serif",
  outline: 'none',
  transition: 'border-color 0.15s',
};
