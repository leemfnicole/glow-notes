import { useState, useEffect } from 'react';
import { Plus, X, Share2, Sun, Moon, Droplets, Sparkles, ChevronDown } from 'lucide-react';
import NavLayout from '../../components/NavLayout';

const STEP_TAGS = ['CLEANSE', 'TONE', 'SERUM', 'MOISTURISE', 'PROTECT', 'TREAT', 'APPLY', 'WASH'];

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

export default function RoutinesPage() {
  const [type, setType] = useState('morning');
  const [routines, setRoutines] = useState([]);
  const [completed, setCompleted] = useState({});
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ step_name: '', step_tag: 'APPLY', product_id: '' });
  const [loading, setLoading] = useState(true);

  // Product stash for linking
  const [stashProducts, setStashProducts] = useState([]);
  const [showProductPicker, setShowProductPicker] = useState(false);

  // AI optimize
  const [showAiModal, setShowAiModal] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiResult, setAiResult] = useState(null);
  const [aiError, setAiError] = useState(null);

  useEffect(() => {
    setLoading(true);
    const today = new Date().toISOString().split('T')[0];
    Promise.all([
      fetch(`/api/routines?type=${type}`).then(r => r.ok ? r.json() : null),
      fetch(`/api/routine-logs?type=${type}&date=${today}`).then(r => r.ok ? r.json() : null),
    ])
      .then(([routineData, logData]) => {
        setRoutines(routineData?.routines ?? []);
        setCompleted(logData?.completionMap ?? {});
      })
      .catch(() => { setRoutines([]); setCompleted({}); })
      .finally(() => setLoading(false));
  }, [type]);

  useEffect(() => {
    fetch('/api/products')
      .then(r => r.ok ? r.json() : null)
      .then(d => d?.products ? setStashProducts(d.products) : [])
      .catch(() => []);
  }, []);

  const completedCount = Object.values(completed).filter(Boolean).length;
  const total = routines.length;
  const pct = total > 0 ? Math.round((completedCount / total) * 100) : 0;

  const addStep = async () => {
    if (!form.step_name.trim()) return;
    const body = {
      routine_type: type,
      step_name: form.step_name,
      step_tag: form.step_tag,
      routine_order: routines.length,
    };
    if (form.product_id) body.product_id = form.product_id;

    const res = await fetch('/api/routines', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (res.ok) {
      const { routine } = await res.json();
      setRoutines(prev => [...prev, routine]);
      setForm({ step_name: '', step_tag: 'APPLY', product_id: '' });
      setShowModal(false);
    }
  };

  const deleteStep = async (id) => {
    await fetch(`/api/routines?id=${id}`, { method: 'DELETE' });
    setRoutines(prev => prev.filter(r => r.id !== id));
  };

  const toggleComplete = (id) => {
    const newValue = !completed[id];
    setCompleted(prev => ({ ...prev, [id]: newValue }));
    // Persist to server — fire and forget, UI is already updated optimistically
    const today = new Date().toISOString().split('T')[0];
    fetch('/api/routine-logs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ routineId: id, completed: newValue, date: today }),
    }).catch(() => {
      // Rollback on failure
      setCompleted(prev => ({ ...prev, [id]: !newValue }));
    });
  };

  const applyAiRoutine = async () => {
    if (!aiResult?.optimized_steps) return;
    // Delete all current steps
    await Promise.all(routines.map(r => fetch(`/api/routines?id=${r.id}`, { method: 'DELETE' })));

    // Re-add in new order
    const newRoutines = [];
    for (let i = 0; i < aiResult.optimized_steps.length; i++) {
      const s = aiResult.optimized_steps[i];
      const res = await fetch('/api/routines', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          routine_type: type,
          step_name: s.step_name,
          step_tag: s.step_tag,
          routine_order: i,
        }),
      });
      if (res.ok) {
        const { routine } = await res.json();
        newRoutines.push(routine);
      }
    }
    setRoutines(newRoutines);
    setCompleted({});
    setShowAiModal(false);
    setAiResult(null);
  };

  const openAiOptimize = async () => {
    setShowAiModal(true);
    setAiLoading(true);
    setAiResult(null);
    setAiError(null);
    try {
      const res = await fetch('/api/ai/routine', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ steps: routines, type }),
      });
      if (!res.ok) throw new Error('Failed');
      const data = await res.json();
      setAiResult(data);
    } catch {
      setAiError('Something went wrong. Please try again.');
    } finally {
      setAiLoading(false);
    }
  };

  const selectedProduct = stashProducts.find(p => p.id === form.product_id);

  return (
    <NavLayout>
      <div className="fade-in" style={{ maxWidth: 720 }}>
        {/* Header */}
        <h1 className="serif page-title" style={{ fontSize: 38, fontWeight: 600, letterSpacing: '-0.02em', margin: 0 }}>My Routines</h1>
        <p style={{ color: 'var(--ink-mute)', marginTop: 8, marginBottom: 22, fontSize: 14 }}>
          Track your daily steps. Tap to check off as you go.
        </p>

        {/* Tab + counter row */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 22 }}>
          <div className="gn-tabs">
            {['morning', 'night'].map(t => (
              <button key={t} onClick={() => setType(t)} className={`gn-tab ${type === t ? 'active' : ''}`}>
                {t === 'morning'
                  ? <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>
                  : <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z"/></svg>
                }
                {t.charAt(0).toUpperCase() + t.slice(1)}
              </button>
            ))}
          </div>
          <div style={{ fontFamily: "'Geist Mono',monospace", fontSize: 12, color: 'var(--ink-mute)' }}>
            {completedCount} / {total} complete
          </div>
        </div>

        {/* Steps */}
        {loading ? (
          <div style={{ textAlign: 'center', color: 'var(--ink-faint)', padding: 40 }}>Loading…</div>
        ) : routines.length === 0 ? (
          <div className="gn-card" style={{ textAlign: 'center', padding: '40px 24px' }}>
            <div style={{ fontSize: 32, marginBottom: 12 }}>{type === 'morning' ? '☀️' : '🌙'}</div>
            <div style={{ fontSize: 14, color: 'var(--ink-mute)' }}>No {type} steps yet. Add your first step!</div>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 18 }}>
            {routines.map((r, i) => {
              const done = !!completed[r.id];
              return (
                <div key={r.id} className={`step-row ${done ? 'done' : ''}`}>
                  <div style={{
                    fontFamily: "'Geist Mono',monospace",
                    width: 22, color: 'var(--ink-faint)', fontSize: 12, flexShrink: 0,
                  }}>
                    {String(i + 1).padStart(2, '0')}
                  </div>
                  {/* Check circle */}
                  <div
                    className={`step-check ${done ? 'checked' : ''}`}
                    onClick={() => toggleComplete(r.id)}
                  >
                    {done && <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="m4 12 5 5L20 6"/></svg>}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginBottom: 2 }}>
                      <span className="serif step-name" style={{ fontSize: 17, fontWeight: 600 }}>
                        {r.step_name || r.product_name}
                      </span>
                      {r.step_tag && (
                        <span style={{
                          fontFamily: "'Geist Mono',monospace",
                          fontSize: 9, color: 'var(--ink-faint)', letterSpacing: '0.12em',
                        }}>· {r.step_tag}</span>
                      )}
                    </div>
                    {r.brand && <div style={{ fontSize: 12, color: 'var(--ink-mute)' }}>{r.brand}</div>}
                    {r.product_name && r.step_name !== r.product_name && (
                      <div style={{ fontSize: 11, color: 'var(--ink-faint)', marginTop: 2 }}>
                        🧴 {r.product_name}
                      </div>
                    )}
                  </div>
                  <button onClick={() => deleteStep(r.id)} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 4, display: 'flex', color: 'var(--ink-faint)' }}>
                    <X size={15} strokeWidth={2} />
                  </button>
                </div>
                );
              })}
            </div>
        )}

        {/* Actions */}
        <div style={{ display: 'flex', gap: 10, marginTop: 4 }}>
          <button onClick={() => setShowModal(true)} className="btn-cream" style={{ padding: '11px 20px', fontSize: 13 }}>
            <Plus size={14} strokeWidth={2} /> Add step
          </button>
          <button onClick={openAiOptimize} className="btn-ghost" style={{ padding: '11px 20px', fontSize: 13 }}>
            <Sparkles size={14} strokeWidth={1.8} style={{ color: 'var(--gold)' }} /> AI Optimize
          </button>
        </div>

        {/* Tip */}
        <div className="gn-card" style={{ marginTop: 22, padding: 18, display: 'flex', gap: 12, alignItems: 'flex-start' }}>
          <svg width="16" height="16" viewBox="0 0 24 24" style={{ color: 'var(--gold)', flexShrink: 0, marginTop: 2 }}>
            <path d="M12 1.5 C 12 7 13 11 16 11.6 C 18.4 12 19.6 12 22 11.6 C 19.6 11.6 18.4 11.7 16 12.4 C 13 13 12 17 12 22.5 C 12 17 11 13 8 12.4 C 5.6 12 4.4 12 2 12 C 4.4 12 5.6 12 8 11.6 C 11 11 12 7 12 1.5 Z" fill="currentColor"/>
          </svg>
          <div style={{ fontSize: 13, lineHeight: 1.55, color: 'var(--ink-mute)' }}>
            <strong style={{ color: 'var(--ink)' }}>Tip.</strong>{' '}
            {type === 'morning'
              ? "Apply SPF as the last step. Reapply every 2 hours if you're outside."
              : 'Wait 10 min between cleansing and retinal — damp skin amplifies irritation.'}
          </div>
        </div>
      </div>

      {/* Add Step Modal */}
      {showModal && (
        <div style={{
          position: 'fixed', inset: 0, backgroundColor: 'rgba(73,22,36,0.85)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100, padding: 24,
        }} onClick={() => { setShowModal(false); setShowProductPicker(false); }}>
          <div style={{ ...card, width: '100%', maxWidth: 420 }} onClick={e => e.stopPropagation()}>
            <div style={{ fontSize: 18, fontWeight: 700, marginBottom: 20 }}>Add Step</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <input
                placeholder="Step name (e.g. Vitamin C Serum)"
                value={form.step_name}
                onChange={e => setForm(f => ({ ...f, step_name: e.target.value }))}
                style={inputStyle}
              />
              <select
                value={form.step_tag}
                onChange={e => setForm(f => ({ ...f, step_tag: e.target.value }))}
                style={{ ...inputStyle, appearance: 'none' }}
              >
                {STEP_TAGS.map(t => <option key={t} value={t}>{t}</option>)}
              </select>

              {/* Product from stash picker */}
              <div>
                <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.4)', marginBottom: 6, letterSpacing: '0.5px', textTransform: 'uppercase', fontWeight: 600 }}>
                  Link a product from your stash (optional)
                </div>
                {stashProducts.length === 0 ? (
                  <div style={{ ...inputStyle, color: 'rgba(255,255,255,0.25)', padding: '10px 16px', fontSize: 13 }}>
                    No products in stash yet
                  </div>
                ) : (
                  <div style={{ position: 'relative' }}>
                    <div
                      onClick={() => setShowProductPicker(p => !p)}
                      style={{
                        ...inputStyle, cursor: 'pointer',
                        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                      }}
                    >
                      <span style={{ color: selectedProduct ? '#fff' : 'rgba(255,255,255,0.35)' }}>
                        {selectedProduct ? `${selectedProduct.name}${selectedProduct.brand ? ` — ${selectedProduct.brand}` : ''}` : 'Select a product…'}
                      </span>
                      <ChevronDown size={16} color="rgba(255,255,255,0.3)" />
                    </div>
                    {showProductPicker && (
                      <div style={{
                        position: 'absolute', top: '100%', left: 0, right: 0, zIndex: 10,
                        backgroundColor: '#3a1120',
                        border: '2.5px solid rgba(255,255,255,0.1)',
                        borderRadius: 14, marginTop: 4,
                        maxHeight: 200, overflowY: 'auto',
                      }}>
                        <div
                          onClick={() => { setForm(f => ({ ...f, product_id: '' })); setShowProductPicker(false); }}
                          style={{ padding: '10px 16px', fontSize: 13, color: 'rgba(255,255,255,0.4)', cursor: 'pointer', borderBottom: '1px solid rgba(255,255,255,0.06)' }}
                        >
                          None
                        </div>
                        {stashProducts.map(p => (
                          <div
                            key={p.id}
                            onClick={() => {
                              setForm(f => ({ ...f, product_id: p.id, step_name: f.step_name || p.name }));
                              setShowProductPicker(false);
                            }}
                            style={{
                              padding: '10px 16px', fontSize: 13, cursor: 'pointer',
                              color: form.product_id === p.id ? '#F7D1D7' : '#fff',
                              backgroundColor: form.product_id === p.id ? 'rgba(247,209,215,0.08)' : 'transparent',
                              borderBottom: '1px solid rgba(255,255,255,0.04)',
                            }}
                          >
                            <div style={{ fontWeight: 600 }}>{p.name}</div>
                            {p.brand && <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.4)' }}>{p.brand}</div>}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div style={{ display: 'flex', gap: 10, marginTop: 4 }}>
                <button onClick={addStep} style={{
                  flex: 1, padding: '12px', borderRadius: 999, border: 'none', cursor: 'pointer',
                  backgroundColor: '#F7D1D7', color: '#491624',
                  fontFamily: 'Inter, sans-serif', fontWeight: 600, fontSize: 14,
                }}>Add Step</button>
                <button onClick={() => { setShowModal(false); setShowProductPicker(false); }} style={{
                  flex: 1, padding: '12px', borderRadius: 999, cursor: 'pointer',
                  backgroundColor: 'transparent', border: '2.5px solid rgba(255,255,255,0.1)',
                  color: 'rgba(255,255,255,0.5)', fontFamily: 'Inter, sans-serif', fontSize: 14,
                }}>Cancel</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* AI Optimize Modal */}
      {showAiModal && (
        <div style={{
          position: 'fixed', inset: 0, backgroundColor: 'rgba(73,22,36,0.9)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100, padding: 24,
        }} onClick={() => !aiLoading && setShowAiModal(false)}>
          <div style={{ ...card, width: '100%', maxWidth: 500, maxHeight: '85vh', overflowY: 'auto' }} onClick={e => e.stopPropagation()}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20 }}>
              <Sparkles size={20} color="#F7D1D7" strokeWidth={2} />
              <div style={{ fontSize: 18, fontWeight: 700 }}>AI Routine Optimizer</div>
            </div>

            {aiLoading && (
              <div style={{ textAlign: 'center', padding: '40px 0' }}>
                <div style={{ fontSize: 28, marginBottom: 12 }}>✨</div>
                <div style={{ fontSize: 14, color: 'rgba(255,255,255,0.5)' }}>Analyzing your {type} routine…</div>
              </div>
            )}

            {aiError && (
              <div style={{ color: '#fca5a5', fontSize: 14, textAlign: 'center', padding: '20px 0' }}>{aiError}</div>
            )}

            {aiResult && !aiLoading && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                {/* Summary */}
                <div style={{
                  backgroundColor: 'rgba(247,209,215,0.08)',
                  border: '1.5px solid rgba(247,209,215,0.2)',
                  borderRadius: 14, padding: '12px 14px',
                  fontSize: 13, color: 'rgba(247,209,215,0.9)', lineHeight: 1.6,
                }}>
                  {aiResult.summary}
                </div>

                {/* Optimized steps */}
                <div>
                  <div style={{ fontSize: 11, fontWeight: 600, color: 'rgba(255,255,255,0.4)', letterSpacing: '0.5px', textTransform: 'uppercase', marginBottom: 10 }}>
                    Suggested Routine
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {aiResult.optimized_steps?.map((s, i) => (
                      <div key={i} style={{
                        backgroundColor: 'rgba(0,0,0,0.2)',
                        border: '2px solid rgba(255,255,255,0.06)',
                        borderRadius: 12, padding: '10px 14px',
                      }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: s.reason ? 4 : 0 }}>
                          <div style={{
                            width: 22, height: 22, borderRadius: 11,
                            backgroundColor: 'rgba(247,209,215,0.15)',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            fontSize: 11, fontWeight: 700, color: '#F7D1D7', flexShrink: 0,
                          }}>{i + 1}</div>
                          <span style={{ fontSize: 14, fontWeight: 600, color: '#fff' }}>{s.step_name}</span>
                          <span style={{
                            fontSize: 10, fontWeight: 600, color: 'rgba(247,209,215,0.7)',
                            backgroundColor: 'rgba(247,209,215,0.1)',
                            border: '1.5px solid rgba(247,209,215,0.15)',
                            borderRadius: 999, padding: '2px 7px', letterSpacing: '0.4px',
                          }}>{s.step_tag}</span>
                        </div>
                        {s.product_suggestion && (
                          <div style={{ fontSize: 11, color: 'rgba(247,209,215,0.6)', marginLeft: 30, marginBottom: 2 }}>
                            🧴 {s.product_suggestion}
                          </div>
                        )}
                        {s.reason && (
                          <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.35)', marginLeft: 30, lineHeight: 1.5 }}>
                            {s.reason}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Tips */}
                {aiResult.tips?.length > 0 && (
                  <div>
                    <div style={{ fontSize: 11, fontWeight: 600, color: 'rgba(255,255,255,0.4)', letterSpacing: '0.5px', textTransform: 'uppercase', marginBottom: 8 }}>
                      Tips
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                      {aiResult.tips.map((tip, i) => (
                        <div key={i} style={{ fontSize: 13, color: 'rgba(255,255,255,0.6)', lineHeight: 1.5, paddingLeft: 12, borderLeft: '2px solid rgba(247,209,215,0.3)' }}>
                          {tip}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Actions */}
                <div style={{ display: 'flex', gap: 10, marginTop: 4 }}>
                  <button onClick={applyAiRoutine} style={{
                    flex: 1, padding: '12px', borderRadius: 999, border: 'none', cursor: 'pointer',
                    backgroundColor: '#F7D1D7', color: '#491624',
                    fontFamily: 'Inter, sans-serif', fontWeight: 600, fontSize: 14,
                  }}>Apply This Routine</button>
                  <button onClick={() => setShowAiModal(false)} style={{
                    flex: 1, padding: '12px', borderRadius: 999, cursor: 'pointer',
                    backgroundColor: 'transparent', border: '2.5px solid rgba(255,255,255,0.1)',
                    color: 'rgba(255,255,255,0.5)', fontFamily: 'Inter, sans-serif', fontSize: 14,
                  }}>Keep Current</button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </NavLayout>
  );
}
