import { useState, useEffect } from 'react';
import { Plus, X, Check, Bookmark, ShoppingBag } from 'lucide-react';
import NavLayout from '../../components/NavLayout';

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

export default function WishlistPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ name: '', brand: '', notes: '' });
  const [filter, setFilter] = useState('all'); // all | want | bought

  useEffect(() => {
    fetch('/api/wishlist')
      .then(r => r.ok ? r.json() : null)
      .then(d => d?.items ? setItems(d.items) : setItems([]))
      .catch(() => setItems([]))
      .finally(() => setLoading(false));
  }, []);

  const addItem = async () => {
    if (!form.name.trim()) return;
    const res = await fetch('/api/wishlist', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...form, source: 'manual' }),
    });
    if (res.ok) {
      const { item } = await res.json();
      setItems(prev => [item, ...prev]);
      setForm({ name: '', brand: '', notes: '' });
      setShowModal(false);
    }
  };

  const toggleBought = async (item) => {
    const res = await fetch(`/api/wishlist/${item.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ bought: !item.bought }),
    });
    if (res.ok) {
      setItems(prev => prev.map(i => i.id === item.id ? { ...i, bought: !i.bought } : i));
    }
  };

  const deleteItem = async (id) => {
    await fetch(`/api/wishlist/${id}`, { method: 'DELETE' });
    setItems(prev => prev.filter(i => i.id !== id));
  };

  const filtered = items.filter(i => {
    if (filter === 'want') return !i.bought;
    if (filter === 'bought') return i.bought;
    return true;
  });

  const wantCount = items.filter(i => !i.bought).length;
  const boughtCount = items.filter(i => i.bought).length;

  // Pastel swatch for wishlist items
  const itemShade = (name) => {
    const h = [...name].reduce((a, c) => a + c.charCodeAt(0), 0);
    const palettes = ['#f9d6a8','#f3c9c0','#f5d9c2','#dfe7d8','#ecd5e3','#e3dff0'];
    return palettes[h % palettes.length];
  };

  return (
    <NavLayout>
      <div className="fade-in" style={{ maxWidth: 880 }}>
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', marginBottom: 22 }}>
          <div>
            <h1 className="serif page-title" style={{ fontSize: 38, fontWeight: 600, letterSpacing: '-0.02em', margin: 0 }}>Wishlist</h1>
            <p style={{ color: 'var(--ink-mute)', marginTop: 8, marginBottom: 0, fontSize: 14 }}>
              {wantCount} to buy · {boughtCount} bought
            </p>
          </div>
          <button onClick={() => setShowModal(true)} className="btn-cream" style={{ padding: '11px 20px', fontSize: 13 }}>
            <Plus size={14} strokeWidth={2} /> Add item
          </button>
        </div>

        {/* Filter tabs */}
        <div className="gn-tabs" style={{ marginBottom: 22 }}>
          {[['all', 'All'], ['want', 'Want'], ['bought', 'Bought ✓']].map(([val, label]) => (
            <button key={val} onClick={() => setFilter(val)} className={`gn-tab ${filter === val ? 'active' : ''}`}>
              {label}
            </button>
          ))}
        </div>

        {/* List */}
        {loading ? (
          <div style={{ textAlign: 'center', color: 'var(--ink-faint)', padding: 60 }}>Loading…</div>
        ) : filtered.length === 0 ? (
          <div className="gn-card" style={{ textAlign: 'center', padding: '60px 24px' }}>
            <ShoppingBag size={40} color="rgba(254,242,236,0.2)" strokeWidth={1.5} style={{ marginBottom: 14 }} />
            <div style={{ fontSize: 15, fontWeight: 600, color: 'var(--ink-mute)', marginBottom: 6 }}>
              {filter === 'bought' ? 'Nothing bought yet' : 'Your wishlist is empty'}
            </div>
            {filter !== 'bought' && (
              <button onClick={() => setShowModal(true)} className="btn-cream" style={{ padding: '10px 24px', fontSize: 13, marginTop: 16 }}>
                Add First Item
              </button>
            )}
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {filtered.map(item => (
              <div key={item.id} className="step-row" style={{ opacity: item.bought ? 0.58 : 1 }}>
                {/* Color swatch */}
                <div style={{
                  width: 48, height: 48, borderRadius: 10, flexShrink: 0,
                  background: itemShade(item.name),
                  backgroundImage: 'repeating-linear-gradient(45deg, rgba(0,0,0,0.05) 0 4px, transparent 4px 8px)',
                  border: '1px solid rgba(0,0,0,0.08)',
                }} />

                {/* Info */}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
                    <span className="serif" style={{
                      fontSize: 16, fontWeight: 600,
                      textDecoration: item.bought ? 'line-through' : 'none',
                    }}>{item.name}</span>
                    {item.brand && (
                      <span style={{ fontFamily: "'Geist Mono',monospace", fontSize: 9, color: 'var(--ink-faint)', letterSpacing: '0.1em' }}>
                        · {item.brand}
                      </span>
                    )}
                  </div>
                  {item.notes && (
                    <div style={{ fontSize: 12, color: 'var(--ink-mute)', marginTop: 3 }}>{item.notes}</div>
                  )}
                  {item.source === 'concierge' && (
                    <span className="chip" style={{ marginTop: 6, fontSize: 10, padding: '3px 9px', cursor: 'default', color: 'var(--cream)', borderColor: 'rgba(251,225,214,0.2)' }}>
                      ✨ from Skin Concierge
                    </span>
                  )}
                </div>

                {/* Actions */}
                <div style={{ display: 'flex', gap: 8 }}>
                  <button onClick={() => toggleBought(item)} className="btn-ghost" style={{ padding: '7px 14px', fontSize: 12 }}>
                    {item.bought ? 'Move back' : 'Mark bought'}
                  </button>
                  <button onClick={() => deleteItem(item.id)} style={{
                    background: 'none', border: 'none', cursor: 'pointer', padding: 4,
                    color: 'var(--ink-faint)',
                  }}>
                    <X size={15} strokeWidth={2} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Add Modal */}
      {showModal && (
        <div style={{
          position: 'fixed', inset: 0, backgroundColor: 'rgba(73,22,36,0.88)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100, padding: 24,
        }} onClick={() => setShowModal(false)}>
          <div style={{ ...card, width: '100%', maxWidth: 420 }} onClick={e => e.stopPropagation()}>
            <div style={{ fontSize: 18, fontWeight: 700, marginBottom: 20 }}>Add to Wishlist</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <input
                placeholder="Product name *"
                value={form.name}
                onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                style={inputStyle}
                autoFocus
              />
              <input
                placeholder="Brand (optional)"
                value={form.brand}
                onChange={e => setForm(f => ({ ...f, brand: e.target.value }))}
                style={inputStyle}
              />
              <textarea
                placeholder="Notes, e.g. ingredients to look for (optional)"
                value={form.notes}
                onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
                rows={3}
                style={{ ...inputStyle, resize: 'none' }}
              />
              <div style={{ display: 'flex', gap: 10, marginTop: 4 }}>
                <button onClick={addItem} style={{
                  flex: 1, padding: '12px', borderRadius: 999, border: 'none', cursor: 'pointer',
                  backgroundColor: '#F7D1D7', color: '#491624',
                  fontFamily: 'Inter, sans-serif', fontWeight: 600, fontSize: 14,
                }}>Save</button>
                <button onClick={() => setShowModal(false)} style={{
                  flex: 1, padding: '12px', borderRadius: 999, cursor: 'pointer',
                  backgroundColor: 'transparent', border: '2.5px solid rgba(255,255,255,0.1)',
                  color: 'rgba(255,255,255,0.5)', fontFamily: 'Inter, sans-serif', fontSize: 14,
                }}>Cancel</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </NavLayout>
  );
}
