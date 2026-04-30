import { useState, useEffect } from 'react';
import { UserPlus, Users, Share2, X, Check, LogOut, User } from 'lucide-react';
import NavLayout from '../../components/NavLayout';

const SKIN_TYPES = ['Oily', 'Dry', 'Combination', 'Sensitive', 'Normal'];

const card = {
  background: 'linear-gradient(180deg, rgba(255,255,255,0.05), rgba(255,255,255,0.02))',
  border: '1px solid rgba(255,230,218,0.18)',
  borderRadius: 20,
  padding: '16px 18px',
};

const inputStyle = {
  width: '100%', boxSizing: 'border-box',
  backgroundColor: 'rgba(0,0,0,0.22)',
  border: '1px solid rgba(255,230,218,0.18)',
  borderRadius: 12, padding: '12px 14px',
  color: 'var(--ink)', fontSize: 14,
  fontFamily: "'Geist', sans-serif", outline: 'none',
};

export default function ProfilePage() {
  const [profile, setProfile] = useState(null);
  const [friends, setFriends] = useState([]);
  const [pendingRequests, setPendingRequests] = useState([]);
  const [sentRequests, setSentRequests] = useState([]);
  const [sharedItems, setSharedItems] = useState([]);
  const [modal, setModal] = useState(null); // 'addFriend' | 'friends' | 'shared'
  const [friendEmail, setFriendEmail] = useState('');
  const [msg, setMsg] = useState('');

  useEffect(() => {
    fetch('/api/profile')
      .then(r => r.ok ? r.json() : null)
      .then(d => d && setProfile(d))
      .catch(() => {});

    fetch('/api/friends')
      .then(r => r.ok ? r.json() : null)
      .then(d => {
        if (d) {
          setFriends(d.friends || []);
          setPendingRequests(d.pendingRequests || []);
          setSentRequests(d.sentRequests || []);
        }
      })
      .catch(() => {});

    fetch('/api/shares')
      .then(r => r.ok ? r.json() : null)
      .then(d => d?.shares && setSharedItems(d.shares))
      .catch(() => {});
  }, []);

  const sendFriendRequest = async () => {
    if (!friendEmail.trim()) return;
    const res = await fetch('/api/friends', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ friendEmail }),
    });
    const d = await res.json();
    if (res.ok) {
      setMsg('Friend request sent!');
      setFriendEmail('');
      setTimeout(() => setMsg(''), 3000);
    } else {
      setMsg(d.error || 'Failed to send request');
      setTimeout(() => setMsg(''), 3000);
    }
  };

  const handleFriendRequest = async (friendshipId, action) => {
    await fetch('/api/friends', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ friendshipId, action }),
    });
    if (action === 'accept') {
      const accepted = pendingRequests.find(r => r.friendship_id === friendshipId);
      if (accepted) {
        setFriends(prev => [...prev, { ...accepted, friend_name: accepted.requester_name, friend_email: accepted.requester_email }]);
      }
    }
    setPendingRequests(prev => prev.filter(r => r.friendship_id !== friendshipId));
  };

  const removeFriend = async (friendshipId) => {
    await fetch(`/api/friends?id=${friendshipId}`, { method: 'DELETE' });
    setFriends(prev => prev.filter(f => f.friendship_id !== friendshipId));
  };

  const initials = profile?.name ? profile.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) : '?';

  return (
    <NavLayout>
      <div className="fade-in" style={{ maxWidth: 640 }}>
        {/* Header */}
        <div style={{ marginBottom: 28 }}>
          <h1 className="serif page-title" style={{ fontSize: 38, fontWeight: 600, letterSpacing: '-0.02em', margin: 0 }}>Profile</h1>
        </div>

        {/* Avatar + info */}
        <div style={{ ...card, display: 'flex', alignItems: 'center', gap: 18, marginBottom: 12 }}>
          <div style={{
            width: 64, height: 64, borderRadius: 32, flexShrink: 0,
            backgroundColor: 'rgba(251,225,214,0.1)',
            border: '1px solid rgba(251,225,214,0.25)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 22, fontWeight: 700, color: 'var(--cream)',
            overflow: 'hidden',
          }}>
            {profile?.profile_image_url
              ? <img src={profile.profile_image_url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              : (profile?.name ? initials : <User size={26} color="var(--cream)" strokeWidth={1.8} />)
            }
          </div>
          <div>
            <div className="serif" style={{ fontSize: 20, fontWeight: 600 }}>{profile?.name || 'Your Name'}</div>
            <div style={{ fontSize: 13, color: 'var(--ink-mute)', marginTop: 3 }}>{profile?.email || 'Sign in to see your profile'}</div>
          </div>
        </div>

        {/* Skin type */}
        <div style={{ ...card, marginBottom: 12 }}>
          <div className="eyebrow" style={{ marginBottom: 12 }}>Skin Type</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {SKIN_TYPES.map(t => {
              const active = profile?.skin_type === t;
              return (
                <button
                  key={t}
                  onClick={async () => {
                    const newType = active ? null : t;
                    setProfile(prev => ({ ...prev, skin_type: newType }));
                    fetch('/api/profile', {
                      method: 'PUT',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ skin_type: newType }),
                    }).catch(() => {
                      // Rollback on failure
                      setProfile(prev => ({ ...prev, skin_type: profile?.skin_type }));
                    });
                  }}
                  className="chip"
                  style={{
                    backgroundColor: active ? 'rgba(251,225,214,0.12)' : 'transparent',
                    borderColor: active ? 'rgba(251,225,214,0.4)' : 'rgba(255,230,218,0.12)',
                    color: active ? 'var(--cream)' : 'var(--ink-faint)',
                    fontWeight: active ? 600 : 400,
                    cursor: 'pointer',
                    background: 'none',
                    fontFamily: "'Geist', sans-serif",
                  }}
                >{t}</button>
              );
            })}
          </div>
          {!profile?.skin_type && (
            <div style={{ fontSize: 12, color: 'var(--ink-faint)', marginTop: 10 }}>
              Tap to set your skin type
            </div>
          )}
        </div>

        {/* Friends & sharing */}
        <div style={{ ...card, marginBottom: 12 }}>
          <div className="eyebrow" style={{ marginBottom: 14 }}>Friends &amp; Sharing</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <ActionButton icon={UserPlus} label="Add Friend" sub="Send a friend request by email" onClick={() => setModal('addFriend')} />
            <ActionButton icon={Users}    label={`My Friends (${friends.length})`} sub={pendingRequests.length > 0 ? `${pendingRequests.length} pending request${pendingRequests.length > 1 ? 's' : ''}` : 'View and manage friends'} onClick={() => setModal('friends')} badge={pendingRequests.length} />
            <ActionButton icon={Share2}   label="Shared with Me" sub={`${sharedItems.length} item${sharedItems.length !== 1 ? 's' : ''} shared`} onClick={() => setModal('shared')} />
          </div>
        </div>

        {/* Sign out */}
        <button
          onClick={() => window.location.href = '/account/logout'}
          style={{
            display: 'flex', alignItems: 'center', gap: 10,
            width: '100%', padding: '13px 18px', borderRadius: 16,
            background: 'rgba(251,225,214,0.06)',
            border: '1px solid rgba(251,225,214,0.15)',
            cursor: 'pointer',
            color: 'var(--cream)', fontFamily: "'Geist', sans-serif",
            fontWeight: 600, fontSize: 14,
          }}
        >
          <LogOut size={15} strokeWidth={2} /> Sign Out
        </button>
      </div>

      {/* Add Friend Modal */}
      {modal === 'addFriend' && (
        <Modal title="Add Friend" onClose={() => setModal(null)}>
          <input placeholder="Friend's email address" value={friendEmail} onChange={e => setFriendEmail(e.target.value)} style={inputStyle} />
          {msg && <div style={{ fontSize: 13, color: msg.includes('sent') ? 'var(--cream)' : '#ff6b6b', marginTop: -4 }}>{msg}</div>}
          <ModalActions onConfirm={sendFriendRequest} confirmLabel="Send Request" onCancel={() => setModal(null)} />
        </Modal>
      )}

      {/* Friends Modal */}
      {modal === 'friends' && (
        <Modal title="My Friends" onClose={() => setModal(null)}>
          {pendingRequests.length > 0 && (
            <div style={{ marginBottom: 16 }}>
              <div className="eyebrow" style={{ marginBottom: 10 }}>Pending Requests</div>
              {pendingRequests.map(r => (
                <div key={r.friendship_id} style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                  <div style={avatarSmall}>{r.requester_name?.[0] || '?'}</div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--ink)' }}>{r.requester_name || r.requester_email}</div>
                    <div style={{ fontSize: 11, color: 'var(--ink-faint)' }}>{r.requester_email}</div>
                  </div>
                  <button onClick={() => handleFriendRequest(r.friendship_id, 'accept')} style={iconBtn('rgba(251,225,214,0.15)', 'var(--cream)')}><Check size={13} strokeWidth={2.5} /></button>
                  <button onClick={() => handleFriendRequest(r.friendship_id, 'decline')} style={iconBtn('rgba(255,255,255,0.06)', 'var(--ink-faint)')}><X size={13} strokeWidth={2.5} /></button>
                </div>
              ))}
              <div style={{ height: 1, backgroundColor: 'rgba(255,230,218,0.1)', margin: '14px 0' }} />
            </div>
          )}

          {sentRequests.length > 0 && (
            <div style={{ marginBottom: 16 }}>
              <div className="eyebrow" style={{ marginBottom: 10 }}>Sent Requests</div>
              {sentRequests.map(r => (
                <div key={r.friendship_id} style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                  <div style={avatarSmall}>{r.friend_name?.[0] || '?'}</div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--ink)' }}>{r.friend_name}</div>
                    <div style={{ fontSize: 11, color: 'var(--ink-faint)' }}>Pending…</div>
                  </div>
                </div>
              ))}
              <div style={{ height: 1, backgroundColor: 'rgba(255,230,218,0.1)', margin: '14px 0' }} />
            </div>
          )}

          {friends.length === 0 && pendingRequests.length === 0 ? (
            <div style={{ textAlign: 'center', color: 'var(--ink-faint)', padding: '20px 0', fontSize: 13 }}>No friends yet. Add some!</div>
          ) : (
            friends.map(f => (
              <div key={f.friendship_id} style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
                <div style={avatarSmall}>{f.friend_name?.[0] || '?'}</div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--ink)' }}>{f.friend_name}</div>
                  <div style={{ fontSize: 11, color: 'var(--ink-faint)' }}>{f.friend_email}</div>
                </div>
                <button onClick={() => removeFriend(f.friendship_id)} style={iconBtn('rgba(255,255,255,0.06)', 'var(--ink-faint)')}><X size={13} strokeWidth={2.5} /></button>
              </div>
            ))
          )}
        </Modal>
      )}

      {/* Shared with Me Modal */}
      {modal === 'shared' && (
        <Modal title="Shared with Me" onClose={() => setModal(null)}>
          {sharedItems.length === 0 ? (
            <div style={{ textAlign: 'center', color: 'var(--ink-faint)', padding: '20px 0', fontSize: 13 }}>No items shared with you yet.</div>
          ) : (
            sharedItems.map((s, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
                <div style={{ ...avatarSmall, backgroundColor: 'rgba(251,225,214,0.08)' }}>📦</div>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--ink)' }}>{s.product_name}</div>
                  <div style={{ fontSize: 11, color: 'var(--ink-faint)' }}>Shared by {s.shared_by_name} · {s.brand || 'No brand'}</div>
                </div>
              </div>
            ))
          )}
        </Modal>
      )}
    </NavLayout>
  );
}

function ActionButton({ icon: Icon, label, sub, onClick, badge }) {
  return (
    <button onClick={onClick} style={{
      display: 'flex', alignItems: 'center', gap: 14, width: '100%',
      padding: '11px 14px', borderRadius: 12, cursor: 'pointer',
      background: 'rgba(0,0,0,0.15)',
      border: '1px solid rgba(255,230,218,0.1)',
      fontFamily: "'Geist', sans-serif", textAlign: 'left', position: 'relative',
    }}>
      <div style={{
        width: 36, height: 36, borderRadius: 10, flexShrink: 0,
        backgroundColor: 'rgba(251,225,214,0.08)',
        border: '1px solid rgba(251,225,214,0.15)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        <Icon size={15} color="var(--cream)" strokeWidth={2} />
      </div>
      <div>
        <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--ink)' }}>{label}</div>
        <div style={{ fontSize: 12, color: 'var(--ink-mute)', marginTop: 1 }}>{sub}</div>
      </div>
      {badge > 0 && (
        <div style={{
          position: 'absolute', top: 10, right: 14,
          width: 20, height: 20, borderRadius: 10,
          backgroundColor: 'var(--cream)', color: 'var(--bg-1)',
          fontSize: 11, fontWeight: 700,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>{badge}</div>
      )}
    </button>
  );
}

function Modal({ title, onClose, children }) {
  return (
    <div style={{
      position: 'fixed', inset: 0, backgroundColor: 'rgba(42,6,16,0.85)',
      display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100, padding: 24,
    }} onClick={onClose}>
      <div style={{
        background: 'linear-gradient(180deg, rgba(255,255,255,0.06), rgba(255,255,255,0.02))',
        border: '1px solid rgba(255,230,218,0.18)',
        borderRadius: 20, padding: '22px', width: '100%', maxWidth: 440,
        maxHeight: '80vh', overflowY: 'auto',
      }} onClick={e => e.stopPropagation()}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
          <div style={{ fontSize: 17, fontWeight: 700, color: 'var(--ink)' }}>{title}</div>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', display: 'flex', color: 'var(--ink-faint)' }}>
            <X size={17} strokeWidth={2} />
          </button>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>{children}</div>
      </div>
    </div>
  );
}

function ModalActions({ onConfirm, confirmLabel, onCancel }) {
  return (
    <div style={{ display: 'flex', gap: 10 }}>
      <button onClick={onConfirm} style={{
        flex: 1, padding: '12px', borderRadius: 999, border: 'none', cursor: 'pointer',
        backgroundColor: 'var(--cream)', color: 'var(--bg-1)',
        fontFamily: "'Geist', sans-serif", fontWeight: 600, fontSize: 14,
      }}>{confirmLabel}</button>
      <button onClick={onCancel} style={{
        flex: 1, padding: '12px', borderRadius: 999, cursor: 'pointer',
        backgroundColor: 'transparent', border: '1px solid rgba(255,230,218,0.18)',
        color: 'var(--ink-mute)', fontFamily: "'Geist', sans-serif", fontSize: 14,
      }}>Cancel</button>
    </div>
  );
}

const avatarSmall = {
  width: 32, height: 32, borderRadius: 16, flexShrink: 0,
  backgroundColor: 'rgba(251,225,214,0.1)',
  border: '1px solid rgba(251,225,214,0.2)',
  display: 'flex', alignItems: 'center', justifyContent: 'center',
  fontSize: 13, fontWeight: 700, color: 'var(--cream)',
};

const iconBtn = (bg, color) => ({
  width: 28, height: 28, borderRadius: 14, border: 'none', cursor: 'pointer',
  backgroundColor: bg, display: 'flex', alignItems: 'center', justifyContent: 'center',
  color, flexShrink: 0,
});
