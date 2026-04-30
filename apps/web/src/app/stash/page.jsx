import { useState, useEffect, useRef } from 'react';
import { Plus, X, Star, Share2, Package, ImagePlus, Mic, MicOff, Loader } from 'lucide-react';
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

export default function StashPage() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ name: '', brand: '', category: '', rating: 0, review: '', image_url: '' });
  const [hoveredRating, setHoveredRating] = useState(0);
  const [imagePreview, setImagePreview] = useState(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const imageInputRef = useRef(null);

  // Voice transcription
  const [recordingField, setRecordingField] = useState(null); // which field is recording
  const [transcribingField, setTranscribingField] = useState(null);
  const [modelState, setModelState] = useState('idle'); // idle | loading | ready
  const [downloadProgress, setDownloadProgress] = useState({});
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const workerRef = useRef(null);

  useEffect(() => {
    fetch('/api/products')
      .then(r => r.ok ? r.json() : null)
      .then(d => d?.products ? setProducts(d.products) : setProducts([]))
      .catch(() => setProducts([]))
      .finally(() => setLoading(false));
  }, []);

  const getWorker = () => {
    if (!workerRef.current) {
      workerRef.current = new Worker(
        new URL('../../workers/whisper.worker.js', import.meta.url),
        { type: 'module' }
      );
    }
    return workerRef.current;
  };

  const ensureModelLoaded = () => new Promise((resolve, reject) => {
    if (modelState === 'ready') { resolve(); return; }
    setModelState('loading');
    const worker = getWorker();
    const handler = (e) => {
      const { type, progress, message } = e.data;
      if (type === 'progress' && progress?.status === 'progress' && progress?.file) {
        setDownloadProgress(prev => ({ ...prev, [progress.file]: Math.round(progress.progress ?? 0) }));
      }
      if (type === 'ready') {
        setModelState('ready');
        setDownloadProgress({});
        worker.removeEventListener('message', handler);
        resolve();
      }
      if (type === 'error') {
        setModelState('idle');
        worker.removeEventListener('message', handler);
        reject(new Error(message));
      }
    };
    worker.addEventListener('message', handler);
    worker.postMessage({ type: 'load' });
  });

  const transcribeAudio = (float32Audio) => new Promise((resolve, reject) => {
    const worker = getWorker();
    const handler = (e) => {
      if (e.data.type === 'result') { worker.removeEventListener('message', handler); resolve(e.data.text); }
      if (e.data.type === 'error')  { worker.removeEventListener('message', handler); reject(new Error(e.data.message)); }
    };
    worker.addEventListener('message', handler);
    worker.postMessage({ type: 'transcribe', audio: float32Audio }, [float32Audio.buffer]);
  });

  const toggleRecordField = async (fieldName) => {
    // Stop if already recording this field
    if (recordingField === fieldName) {
      mediaRecorderRef.current?.stop();
      setRecordingField(null);
      return;
    }
    // Stop any other recording first
    if (recordingField) {
      mediaRecorderRef.current?.stop();
      setRecordingField(null);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioChunksRef.current = [];
      const mimeType = MediaRecorder.isTypeSupported('audio/webm') ? 'audio/webm' : 'audio/ogg';
      const recorder = new MediaRecorder(stream, { mimeType });
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (e) => { if (e.data.size > 0) audioChunksRef.current.push(e.data); };
      recorder.onstop = async () => {
        stream.getTracks().forEach(t => t.stop());
        setTranscribingField(fieldName);
        try {
          const blob = new Blob(audioChunksRef.current, { type: mimeType });
          await ensureModelLoaded();
          const arrayBuffer = await blob.arrayBuffer();
          const audioCtx = new AudioContext({ sampleRate: 16000 });
          const decoded = await audioCtx.decodeAudioData(arrayBuffer);
          const text = await transcribeAudio(decoded.getChannelData(0));
          if (text) setForm(f => ({ ...f, [fieldName]: f[fieldName] ? `${f[fieldName]} ${text}` : text }));
        } catch (err) {
          console.error('Transcription error:', err);
        } finally {
          setTranscribingField(null);
        }
      };
      recorder.start();
      setRecordingField(fieldName);
    } catch (err) {
      console.error('Mic error:', err);
    }
  };

  const handleImagePick = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      setImagePreview(ev.target.result);
      setForm(f => ({ ...f, image_url: ev.target.result }));
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const addProduct = async () => {
    if (!form.name.trim()) return;
    const res = await fetch('/api/products', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    });
    if (res.ok) {
      const { product } = await res.json();
      setProducts(prev => [product, ...prev]);
      setForm({ name: '', brand: '', category: '', rating: 0, review: '', image_url: '' });
      setImagePreview(null);
      setShowModal(false);
    }
  };

  const deleteProduct = async (id) => {
    await fetch(`/api/products/${id}`, { method: 'DELETE' });
    setProducts(prev => prev.filter(p => p.id !== id));
  };

  const shareProduct = async (product) => {
    const res = await fetch('/api/shares', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ product_id: product.id }),
    });
  };

  return (
    <NavLayout>
      <div className="fade-in" style={{ maxWidth: 980 }}>
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', marginBottom: 22 }}>
          <div>
            <h1 className="serif page-title" style={{ fontSize: 38, fontWeight: 600, letterSpacing: '-0.02em', margin: 0 }}>My Stash</h1>
            <p style={{ color: 'var(--ink-mute)', marginTop: 8, marginBottom: 0, fontSize: 14 }}>
              {products.length} product{products.length !== 1 ? 's' : ''} tracked
            </p>
          </div>
          <button onClick={() => setShowModal(true)} className="btn-cream" style={{ padding: '11px 20px', fontSize: 13 }}>
            <Plus size={14} strokeWidth={2} /> Add product
          </button>
        </div>

        {/* Grid */}
        {loading ? (
          <div style={{ textAlign: 'center', color: 'var(--ink-faint)', padding: 60 }}>Loading…</div>
        ) : products.length === 0 ? (
          <div className="gn-card" style={{ textAlign: 'center', padding: '60px 24px', maxWidth: 400 }}>
            <Package size={40} color="rgba(254,242,236,0.2)" strokeWidth={1.5} style={{ marginBottom: 14 }} />
            <div style={{ fontSize: 15, fontWeight: 600, color: 'var(--ink-mute)', marginBottom: 6 }}>Your stash is empty</div>
            <div style={{ fontSize: 13, color: 'var(--ink-faint)', marginBottom: 20 }}>Add your first product to start tracking</div>
            <button onClick={() => setShowModal(true)} className="btn-cream" style={{ padding: '10px 24px', fontSize: 13 }}>
              Add First Product
            </button>
          </div>
        ) : (
          <div className="grid-stash" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16 }}>
            {products.map(p => (
              <ProductCard key={p.id} product={p} onDelete={deleteProduct} onShare={shareProduct} />
            ))}
          </div>
        )}
      </div>

      {/* Add Product Modal */}
      {showModal && (
        <div style={{
          position: 'fixed', inset: 0, backgroundColor: 'rgba(73,22,36,0.88)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100, padding: 24,
        }} onClick={() => { setShowModal(false); setImagePreview(null); }}>
          <div style={{ ...card, width: '100%', maxWidth: 440, maxHeight: '90vh', overflowY: 'auto' }} onClick={e => e.stopPropagation()}>
            <div style={{ fontSize: 18, fontWeight: 700, marginBottom: 20 }}>Add Product</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>

              {/* Image upload */}
              <input ref={imageInputRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={handleImagePick} />
              <div
                onClick={() => imageInputRef.current?.click()}
                style={{
                  width: '100%', height: 140, borderRadius: 14, cursor: 'pointer',
                  border: '2.5px dashed rgba(247,209,215,0.25)',
                  backgroundColor: 'rgba(0,0,0,0.15)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  overflow: 'hidden', position: 'relative',
                  transition: 'border-color 0.2s',
                }}
                onMouseEnter={e => e.currentTarget.style.borderColor = 'rgba(247,209,215,0.5)'}
                onMouseLeave={e => e.currentTarget.style.borderColor = 'rgba(247,209,215,0.25)'}
              >
                {imagePreview ? (
                  <>
                    <img src={imagePreview} alt="product" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    <button
                      onClick={e => { e.stopPropagation(); setImagePreview(null); setForm(f => ({ ...f, image_url: '' })); }}
                      style={{
                        position: 'absolute', top: 8, right: 8,
                        width: 24, height: 24, borderRadius: 12,
                        backgroundColor: 'rgba(73,22,36,0.85)', border: 'none',
                        color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center',
                        cursor: 'pointer',
                      }}
                    >
                      <X size={12} strokeWidth={3} />
                    </button>
                  </>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
                    <ImagePlus size={28} color="rgba(247,209,215,0.4)" strokeWidth={1.5} />
                    <span style={{ fontSize: 12, color: 'rgba(247,209,215,0.5)', fontFamily: 'Inter, sans-serif' }}>Upload product photo</span>
                  </div>
                )}
              </div>

              {/* Model download progress */}
              {modelState === 'loading' && (
                <div style={{
                  backgroundColor: 'rgba(0,0,0,0.2)', border: '2px solid rgba(247,209,215,0.15)',
                  borderRadius: 12, padding: '10px 12px', display: 'flex', flexDirection: 'column', gap: 6,
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, fontWeight: 600, color: 'rgba(247,209,215,0.7)' }}>
                    <Mic size={12} /> Downloading Whisper — first time only (~500 MB)
                  </div>
                  {Object.entries(downloadProgress).map(([file, pct]) => (
                    <div key={file} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span style={{ fontSize: 10, color: 'rgba(255,255,255,0.3)', width: 100, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {file.split('/').pop()}
                      </span>
                      <div style={{ flex: 1, height: 3, backgroundColor: 'rgba(255,255,255,0.08)', borderRadius: 99, overflow: 'hidden' }}>
                        <div style={{ width: `${pct}%`, height: '100%', backgroundColor: '#F7D1D7', borderRadius: 99, transition: 'width 0.3s' }} />
                      </div>
                      <span style={{ fontSize: 10, color: 'rgba(247,209,215,0.5)', width: 28, textAlign: 'right' }}>{pct}%</span>
                    </div>
                  ))}
                </div>
              )}

              <VoiceInput
                placeholder="Product name *"
                value={form.name}
                onChange={v => setForm(f => ({ ...f, name: v }))}
                field="name"
                recordingField={recordingField}
                transcribingField={transcribingField}
                onMic={toggleRecordField}
              />
              <VoiceInput
                placeholder="Brand"
                value={form.brand}
                onChange={v => setForm(f => ({ ...f, brand: v }))}
                field="brand"
                recordingField={recordingField}
                transcribingField={transcribingField}
                onMic={toggleRecordField}
              />
              <VoiceInput
                placeholder="Category (e.g. Serum, Moisturiser)"
                value={form.category}
                onChange={v => setForm(f => ({ ...f, category: v }))}
                field="category"
                recordingField={recordingField}
                transcribingField={transcribingField}
                onMic={toggleRecordField}
              />

              {/* Star rating */}
              <div>
                <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.4)', marginBottom: 8, letterSpacing: '0.5px' }}>RATING</div>
                <div style={{ display: 'flex', gap: 8 }}>
                  {[1,2,3,4,5].map(n => (
                    <button key={n}
                      onClick={() => setForm(f => ({ ...f, rating: n }))}
                      onMouseEnter={() => setHoveredRating(n)}
                      onMouseLeave={() => setHoveredRating(0)}
                      style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 2 }}
                    >
                      <Star size={24}
                        fill={n <= (hoveredRating || form.rating) ? '#F7D1D7' : 'transparent'}
                        color="#F7D1D7" strokeWidth={2}
                      />
                    </button>
                  ))}
                </div>
              </div>

              <VoiceInput
                placeholder="Review / notes (optional)"
                value={form.review}
                onChange={v => setForm(f => ({ ...f, review: v }))}
                field="review"
                recordingField={recordingField}
                transcribingField={transcribingField}
                onMic={toggleRecordField}
                multiline
              />

              <div style={{ display: 'flex', gap: 10, marginTop: 4 }}>
                <button onClick={addProduct} style={{
                  flex: 1, padding: '12px', borderRadius: 999, border: 'none', cursor: 'pointer',
                  backgroundColor: '#F7D1D7', color: '#491624',
                  fontFamily: 'Inter, sans-serif', fontWeight: 600, fontSize: 14,
                }}>Add Product</button>
                <button onClick={() => { setShowModal(false); setImagePreview(null); }} style={{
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

function VoiceInput({ placeholder, value, onChange, field, recordingField, transcribingField, onMic, multiline }) {
  const isRecording = recordingField === field;
  const isTranscribing = transcribingField === field;

  const sharedStyle = {
    ...inputStyle,
    flex: 1,
    ...(multiline ? { resize: 'none' } : {}),
    borderColor: isRecording ? 'rgba(220,38,38,0.6)' : 'rgba(255,255,255,0.1)',
    transition: 'border-color 0.2s',
  };

  return (
    <div style={{ display: 'flex', gap: 8, alignItems: multiline ? 'flex-start' : 'center' }}>
      {multiline ? (
        <textarea
          placeholder={placeholder}
          value={value}
          onChange={e => onChange(e.target.value)}
          rows={3}
          style={sharedStyle}
        />
      ) : (
        <input
          placeholder={placeholder}
          value={value}
          onChange={e => onChange(e.target.value)}
          style={sharedStyle}
        />
      )}
      <button
        type="button"
        onClick={() => onMic(field)}
        title={isRecording ? 'Stop recording' : 'Dictate'}
        style={{
          width: 40, height: 40, borderRadius: 20, flexShrink: 0,
          border: `2px solid ${isRecording ? 'rgba(220,38,38,0.6)' : 'rgba(247,209,215,0.2)'}`,
          backgroundColor: isRecording ? 'rgba(220,38,38,0.15)' : 'rgba(247,209,215,0.07)',
          color: isRecording ? '#f87171' : 'rgba(247,209,215,0.55)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          cursor: 'pointer',
          animation: isRecording ? 'micPulse 1.2s ease-in-out infinite' : 'none',
          marginTop: multiline ? 0 : 0,
        }}
      >
        {isTranscribing
          ? <Loader size={15} strokeWidth={2} style={{ animation: 'spin 1s linear infinite' }} />
          : isRecording
            ? <MicOff size={15} strokeWidth={2} />
            : <Mic size={15} strokeWidth={2} />
        }
      </button>
      <style>{`
        @keyframes micPulse {
          0%, 100% { box-shadow: 0 0 0 0 rgba(220,38,38,0.3); }
          50%       { box-shadow: 0 0 0 5px rgba(220,38,38,0); }
        }
        @keyframes spin {
          from { transform: rotate(0deg); }
          to   { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}

// Assign a muted pastel swatch color based on category
function swatchColor(category) {
  const c = (category || '').toLowerCase();
  if (c.includes('cleanser') || c.includes('wash'))  return '#f7e1d3';
  if (c.includes('essence') || c.includes('toner'))  return '#ecd5e3';
  if (c.includes('serum'))                           return '#dfe7d8';
  if (c.includes('oil'))                             return '#f6e6c7';
  if (c.includes('spf') || c.includes('sunscreen'))  return '#fde9c0';
  if (c.includes('treatment') || c.includes('retinol') || c.includes('retinal')) return '#e9c8c8';
  if (c.includes('moistur'))                         return '#e3dff0';
  if (c.includes('mask'))                            return '#d8e8e4';
  return '#f0e4d8';
}

function ProductCard({ product: p, onDelete, onShare }) {
  const shade = swatchColor(p.category);
  return (
    <div className="product-card">
      {/* Swatch */}
      <div className="product-swatch" style={{
        background: `linear-gradient(135deg, ${shade}, ${shade}cc)`,
        minHeight: 120,
      }}>
        {p.image_url && (
          <img src={p.image_url} alt={p.name} style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: 14 }} />
        )}
        {/* Category tag */}
        {p.category && (
          <div style={{
            position: 'absolute', top: 10, left: 10,
            background: 'rgba(42,6,16,0.6)',
            border: '1px solid transparent',
            borderRadius: 999,
            padding: '3px 9px',
            fontSize: 9,
            fontFamily: "'Geist Mono',monospace",
            letterSpacing: '0.12em',
            textTransform: 'uppercase',
            color: 'var(--ink)',
          }}>{p.category}</div>
        )}
      </div>

      {/* Info */}
      <div>
        {p.brand && <div className="eyebrow" style={{ marginBottom: 4, fontSize: 9 }}>{p.brand}</div>}
        <div className="serif" style={{ fontSize: 16, fontWeight: 600, lineHeight: 1.2, marginBottom: 4 }}>{p.name}</div>

        {p.rating > 0 && (
          <div style={{ display: 'flex', gap: 3, marginBottom: 6 }}>
            {[1,2,3,4,5].map(n => (
              <Star key={n} size={11} fill={n <= p.rating ? 'var(--cream)' : 'transparent'} color="var(--cream)" strokeWidth={2} />
            ))}
          </div>
        )}

        {p.review && (
          <div style={{
            fontSize: 11, color: 'var(--ink-mute)', lineHeight: 1.5,
            display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden',
          }}>{p.review}</div>
        )}
      </div>

      {/* Actions */}
      <div style={{ display: 'flex', gap: 8, marginTop: 'auto' }}>
        <button onClick={() => onShare(p)} className="btn-ghost" style={{ flex: 1, padding: '7px 12px', fontSize: 12, justifyContent: 'center' }}>
          <Share2 size={12} strokeWidth={2} /> Share
        </button>
        <button onClick={() => onDelete(p.id)} style={{
          width: 34, height: 34, borderRadius: 999, cursor: 'pointer',
          background: 'rgba(255,255,255,0.04)',
          border: '1px solid var(--line-strong)',
          display: 'grid', placeItems: 'center',
          color: 'var(--ink-faint)',
        }}>
          <X size={13} strokeWidth={2} />
        </button>
      </div>
    </div>
  );
}
