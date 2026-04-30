import { useState, useRef, useEffect } from 'react';
import useHandleStreamResponse from '../../utils/useHandleStreamResponse';
import NavLayout from '../../components/NavLayout';
import { ImagePlus, X, Bookmark, BookmarkCheck, Mic, MicOff, Loader } from 'lucide-react';

const SUGGESTED_PROMPTS = [
  'How do I build a morning routine?',
  'Best ingredients for dry skin?',
  'How to layer serums correctly?',
  'What causes breakouts?',
];

export default function ChatPage() {
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content: "Hi! I'm your Glow skin care concierge ✨ Ask me anything about your skin, routines, or product recommendations — I'm here to help you glow.",
    },
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [streamingContent, setStreamingContent] = useState('');
  const [pendingImages, setPendingImages] = useState([]); // [{dataUrl, mediaType, data}]
  const [thinkingIdx, setThinkingIdx] = useState(0);
  const [wishlistModal, setWishlistModal] = useState(null); // { name, notes }
  const [wishlistSaved, setWishlistSaved] = useState({}); // msgIdx -> bool
  const [wishlistSaving, setWishlistSaving] = useState(false);

  // Voice recording + local Whisper
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [modelState, setModelState] = useState('idle'); // idle | loading | ready | error
  const [downloadProgress, setDownloadProgress] = useState({}); // filename -> 0-100
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const workerRef = useRef(null);
  const messagesEndRef = useRef(null);
  const textareaRef = useRef(null);
  const fileInputRef = useRef(null);

  const THINKING_PHRASES = [
    'Thinking…',
    'Checking your skin type…',
    'Consulting the ingredients…',
    'Looking into your stash…',
    'Formulating advice…',
    'Analyzing…',
    'Reading the label…',
  ];

  useEffect(() => {
    if (!isLoading) { setThinkingIdx(0); return; }
    const interval = setInterval(() => {
      setThinkingIdx(i => (i + 1) % THINKING_PHRASES.length);
    }, 2000);
    return () => clearInterval(interval);
  }, [isLoading]);

  const handleStreamResponse = useHandleStreamResponse({
    onChunk: (content) => setStreamingContent(content),
    onFinish: (content) => {
      setMessages((prev) => [...prev, { role: 'assistant', content }]);
      setStreamingContent('');
      setIsLoading(false);
    },
  });

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, streamingContent]);

  const handleImageUpload = (e) => {
    const files = Array.from(e.target.files || []);
    files.forEach((file) => {
      if (!file.type.startsWith('image/')) return;
      const reader = new FileReader();
      reader.onload = (ev) => {
        const dataUrl = ev.target.result;
        // Extract base64 data (strip data:image/jpeg;base64, prefix)
        const base64 = dataUrl.split(',')[1];
        setPendingImages((prev) => [
          ...prev,
          { dataUrl, data: base64, mediaType: file.type },
        ]);
      };
      reader.readAsDataURL(file);
    });
    // Reset input so same file can be re-uploaded
    e.target.value = '';
  };

  const removeImage = (idx) => {
    setPendingImages((prev) => prev.filter((_, i) => i !== idx));
  };

  const sendMessage = async (text) => {
    const trimmed = text.trim();
    if ((!trimmed && pendingImages.length === 0) || isLoading) return;

    const userMessage = { role: 'user', content: trimmed || '(image attached)' };
    const imagesToSend = pendingImages.map(({ data, mediaType }) => ({ data, mediaType }));

    // Show user message with any image previews
    setMessages((prev) => [
      ...prev,
      { ...userMessage, images: pendingImages.map((i) => i.dataUrl) },
    ]);
    setPendingImages([]);
    setInput('');
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
    setIsLoading(true);

    try {
      const response = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: [...messages, userMessage],
          stream: true,
          images: imagesToSend,
        }),
      });
      await handleStreamResponse(response);
    } catch (err) {
      console.error('Chat error:', err);
      setIsLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    sendMessage(input);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage(input);
    }
  };

  const autoResize = () => {
    const el = textareaRef.current;
    if (el) {
      el.style.height = 'auto';
      el.style.height = Math.min(el.scrollHeight, 120) + 'px';
    }
  };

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
      if (type === 'progress') {
        // progress: { status, name, file, loaded, total, progress }
        if (progress.status === 'progress' && progress.file) {
          setDownloadProgress(prev => ({
            ...prev,
            [progress.file]: Math.round(progress.progress ?? 0),
          }));
        }
      }
      if (type === 'ready') {
        setModelState('ready');
        setDownloadProgress({});
        worker.removeEventListener('message', handler);
        resolve();
      }
      if (type === 'error') {
        setModelState('error');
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
      const { type, text, message } = e.data;
      if (type === 'result') {
        worker.removeEventListener('message', handler);
        resolve(text);
      }
      if (type === 'error') {
        worker.removeEventListener('message', handler);
        reject(new Error(message));
      }
    };

    worker.addEventListener('message', handler);
    worker.postMessage({ type: 'transcribe', audio: float32Audio }, [float32Audio.buffer]);
  });

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioChunksRef.current = [];
      const mimeType = MediaRecorder.isTypeSupported('audio/webm') ? 'audio/webm' : 'audio/ogg';
      const mediaRecorder = new MediaRecorder(stream, { mimeType });
      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data);
      };

      mediaRecorder.onstop = async () => {
        stream.getTracks().forEach(t => t.stop());
        const audioBlob = new Blob(audioChunksRef.current, { type: mimeType });
        setIsTranscribing(true);
        try {
          // Load model if needed
          await ensureModelLoaded();

          // Decode + resample to 16 kHz mono Float32Array (what Whisper expects)
          const arrayBuffer = await audioBlob.arrayBuffer();
          const audioContext = new AudioContext({ sampleRate: 16000 });
          const decoded = await audioContext.decodeAudioData(arrayBuffer);
          const float32 = decoded.getChannelData(0);

          const text = await transcribeAudio(float32);
          if (text) {
            setInput(prev => prev ? `${prev} ${text}` : text);
            setTimeout(() => {
              if (textareaRef.current) {
                textareaRef.current.style.height = 'auto';
                textareaRef.current.style.height = Math.min(textareaRef.current.scrollHeight, 120) + 'px';
              }
            }, 0);
          }
        } catch (err) {
          console.error('Transcription error:', err);
        } finally {
          setIsTranscribing(false);
        }
      };

      mediaRecorder.start();
      setIsRecording(true);
    } catch (err) {
      console.error('Mic access denied:', err);
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const toggleRecording = () => {
    if (isRecording) stopRecording();
    else startRecording();
  };

  const openWishlistModal = (msgIdx, content) => {
    // Pre-fill name with first line of the message (often a product name)
    const firstLine = content.split('\n').find(l => l.trim()) || '';
    const name = firstLine.replace(/^[#*\-•\d.]+\s*/, '').slice(0, 80);
    setWishlistModal({ msgIdx, name, notes: '' });
  };

  const saveToWishlist = async () => {
    if (!wishlistModal?.name?.trim()) return;
    setWishlistSaving(true);
    try {
      const res = await fetch('/api/wishlist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: wishlistModal.name,
          notes: wishlistModal.notes,
          source: 'concierge',
        }),
      });
      if (res.ok) {
        setWishlistSaved(prev => ({ ...prev, [wishlistModal.msgIdx]: true }));
        setWishlistModal(null);
      }
    } finally {
      setWishlistSaving(false);
    }
  };

  const isFirstMessage = messages.length === 1;
  const canSend = (input.trim() || pendingImages.length > 0) && !isLoading;

  return (
    <NavLayout>
    <div className="chat-root" style={{ height: '100vh' }}>
      {/* Header */}
      <header className="chat-header">
        <div className="chat-header-avatar">✨</div>
        <div>
          <div className="chat-header-title">Skin Concierge</div>
          <div className="chat-header-subtitle">Your personal glow guide</div>
        </div>
      </header>

      {/* Messages */}
      <main className="chat-messages">
        {messages.map((msg, i) => (
          <div
            key={i}
            className={`bubble-row ${msg.role === 'user' ? 'bubble-row--user' : 'bubble-row--ai'}`}
          >
            {msg.role === 'assistant' && (
              <div className="bubble-avatar">✨</div>
            )}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxWidth: 'min(75%, 540px)' }}>
              <div className={`bubble ${msg.role === 'user' ? 'bubble--user' : 'bubble--ai'}`} style={{ maxWidth: '100%' }}>
                {msg.images && msg.images.length > 0 && (
                  <div className="bubble-images">
                    {msg.images.map((src, j) => (
                      <img key={j} src={src} alt="uploaded skin photo" className="bubble-image" />
                    ))}
                  </div>
                )}
                {msg.content && msg.content !== '(image attached)' && msg.content}
              </div>
              {msg.role === 'assistant' && i > 0 && (
                <button
                  className="save-wishlist-btn"
                  onClick={() => wishlistSaved[i] ? null : openWishlistModal(i, msg.content)}
                  title={wishlistSaved[i] ? 'Saved to wishlist' : 'Save to wishlist'}
                >
                  {wishlistSaved[i]
                    ? <><BookmarkCheck size={13} strokeWidth={2.5} /> Saved to wishlist</>
                    : <><Bookmark size={13} strokeWidth={2.5} /> Save to wishlist</>
                  }
                </button>
              )}
            </div>
          </div>
        ))}

        {/* Streaming bubble */}
        {isLoading && streamingContent && (
          <div className="bubble-row bubble-row--ai">
            <div className="bubble-avatar">✨</div>
            <div className="bubble bubble--ai">{streamingContent}</div>
          </div>
        )}

        {/* Thinking bubble */}
        {isLoading && !streamingContent && (
          <div className="bubble-row bubble-row--ai">
            <div className="bubble-avatar">✨</div>
            <div className="bubble bubble--ai bubble--thinking">
              <span className="thinking-text">{THINKING_PHRASES[thinkingIdx]}</span>
              <span className="dot dot--1" />
              <span className="dot dot--2" />
              <span className="dot dot--3" />
            </div>
          </div>
        )}

        {/* Suggested prompts — only before any user message */}
        {isFirstMessage && !isLoading && (
          <div className="suggestions">
            {SUGGESTED_PROMPTS.map((p) => (
              <button
                key={p}
                className="suggestion-chip"
                onClick={() => sendMessage(p)}
              >
                {p}
              </button>
            ))}
          </div>
        )}

        <div ref={messagesEndRef} />
      </main>

      {/* Input */}
      <footer className="chat-footer">
        {/* Model loading indicator */}
        {modelState === 'loading' && (
          <div className="model-loading">
            <div className="model-loading-header">
              <Mic size={13} strokeWidth={2.5} />
              <span>Downloading Whisper Small — first time only (~500 MB)</span>
            </div>
            {Object.entries(downloadProgress).map(([file, pct]) => (
              <div key={file} className="model-file-row">
                <span className="model-file-name">{file.split('/').pop()}</span>
                <div className="model-bar-track">
                  <div className="model-bar-fill" style={{ width: `${pct}%` }} />
                </div>
                <span className="model-pct">{pct}%</span>
              </div>
            ))}
            {Object.keys(downloadProgress).length === 0 && (
              <div className="model-file-row">
                <span className="model-file-name">Initialising…</span>
                <div className="model-bar-track"><div className="model-bar-fill model-bar-indeterminate" /></div>
              </div>
            )}
          </div>
        )}

        {/* Pending image previews */}
        {pendingImages.length > 0 && (
          <div className="pending-images">
            {pendingImages.map((img, i) => (
              <div key={i} className="pending-image-wrap">
                <img src={img.dataUrl} alt="skin photo" className="pending-image" />
                <button className="pending-image-remove" onClick={() => removeImage(i)}>
                  <X size={10} strokeWidth={3} />
                </button>
              </div>
            ))}
          </div>
        )}
        <form className="chat-form" onSubmit={handleSubmit}>
          <button
            type="button"
            className="upload-btn"
            onClick={() => fileInputRef.current?.click()}
            title="Upload skin photo"
          >
            <ImagePlus size={18} strokeWidth={2} />
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            style={{ display: 'none' }}
            onChange={handleImageUpload}
          />

          {/* Mic button */}
          <button
            type="button"
            className={`upload-btn mic-btn ${isRecording ? 'mic-btn--recording' : ''}`}
            onClick={toggleRecording}
            disabled={isTranscribing}
            title={isRecording ? 'Stop recording' : 'Speak to AI'}
          >
            {isTranscribing
              ? <Loader size={18} strokeWidth={2} className="spin" />
              : isRecording
                ? <MicOff size={18} strokeWidth={2} />
                : <Mic size={18} strokeWidth={2} />
            }
          </button>

          <textarea
            ref={textareaRef}
            className="chat-input"
            value={input}
            rows={1}
            placeholder="Ask about your skin or upload a photo..."
            onChange={(e) => {
              setInput(e.target.value);
              autoResize();
            }}
            onKeyDown={handleKeyDown}
          />
          <button
            type="submit"
            className={`send-btn ${canSend ? 'send-btn--active' : ''}`}
            disabled={!canSend}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <line x1="12" y1="19" x2="12" y2="5" />
              <polyline points="5 12 12 5 19 12" />
            </svg>
          </button>
        </form>
        <p className="chat-footer-label">POWERED BY CLAUDE AI</p>
      </footer>

      {/* Save to Wishlist Modal */}
      {wishlistModal && (
        <div style={{
          position: 'fixed', inset: 0, backgroundColor: 'rgba(73,22,36,0.88)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 200, padding: 24,
        }} onClick={() => setWishlistModal(null)}>
          <div style={{
            backgroundColor: '#5D1C2E',
            border: '2.5px solid rgba(255,255,255,0.07)',
            borderRadius: 20, padding: '24px 22px',
            width: '100%', maxWidth: 400,
            fontFamily: 'Inter, sans-serif',
          }} onClick={e => e.stopPropagation()}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 18 }}>
              <Bookmark size={18} color="#F7D1D7" strokeWidth={2} />
              <div style={{ fontSize: 17, fontWeight: 700, color: '#fff' }}>Save to Wishlist</div>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <input
                placeholder="Product name *"
                value={wishlistModal.name}
                onChange={e => setWishlistModal(m => ({ ...m, name: e.target.value }))}
                autoFocus
                style={{
                  width: '100%', boxSizing: 'border-box',
                  backgroundColor: 'rgba(0,0,0,0.25)',
                  border: '2.5px solid rgba(255,255,255,0.1)',
                  borderRadius: 14, padding: '11px 14px',
                  color: '#fff', fontSize: 14, fontFamily: 'Inter, sans-serif', outline: 'none',
                }}
              />
              <textarea
                placeholder="Notes (e.g. ingredients, where to buy)"
                value={wishlistModal.notes}
                onChange={e => setWishlistModal(m => ({ ...m, notes: e.target.value }))}
                rows={3}
                style={{
                  width: '100%', boxSizing: 'border-box',
                  backgroundColor: 'rgba(0,0,0,0.25)',
                  border: '2.5px solid rgba(255,255,255,0.1)',
                  borderRadius: 14, padding: '11px 14px',
                  color: '#fff', fontSize: 14, fontFamily: 'Inter, sans-serif',
                  outline: 'none', resize: 'none',
                }}
              />
              <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
                <button
                  onClick={saveToWishlist}
                  disabled={wishlistSaving || !wishlistModal.name.trim()}
                  style={{
                    flex: 1, padding: '11px', borderRadius: 999, border: 'none',
                    cursor: wishlistSaving ? 'not-allowed' : 'pointer',
                    backgroundColor: '#F7D1D7', color: '#491624',
                    fontFamily: 'Inter, sans-serif', fontWeight: 600, fontSize: 14,
                    opacity: wishlistModal.name.trim() ? 1 : 0.5,
                  }}
                >{wishlistSaving ? 'Saving…' : 'Save'}</button>
                <button
                  onClick={() => setWishlistModal(null)}
                  style={{
                    flex: 1, padding: '11px', borderRadius: 999, cursor: 'pointer',
                    backgroundColor: 'transparent', border: '2.5px solid rgba(255,255,255,0.1)',
                    color: 'rgba(255,255,255,0.5)', fontFamily: 'Inter, sans-serif', fontSize: 14,
                  }}
                >Cancel</button>
              </div>
            </div>
          </div>
        </div>
      )}

      <style>{`
        .chat-root { height: 100vh; }
        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

        .chat-root {
          background-color: #491624;
          height: 100%;
          display: flex;
          flex-direction: column;
          font-family: 'Inter', sans-serif;
          color: #ffffff;
          overflow: hidden;
        }

        /* Header */
        .chat-header {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 20px 20px 16px;
          background-color: rgba(58, 17, 28, 0.95);
          border-bottom: 2.5px solid rgba(255,255,255,0.08);
          flex-shrink: 0;
        }
        .chat-header-avatar {
          width: 44px;
          height: 44px;
          border-radius: 22px;
          background-color: rgba(247,209,215,0.12);
          border: 2.5px solid rgba(247,209,215,0.25);
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 20px;
          flex-shrink: 0;
        }
        .chat-header-title {
          font-size: 18px;
          font-weight: 600;
          color: #ffffff;
        }
        .chat-header-subtitle {
          font-size: 12px;
          color: rgba(247,209,215,0.7);
          font-weight: 500;
          letter-spacing: 0.3px;
          margin-top: 2px;
        }

        /* Messages */
        .chat-messages {
          flex: 1;
          overflow-y: auto;
          padding: 20px;
          display: flex;
          flex-direction: column;
          gap: 14px;
          scrollbar-width: none;
        }
        .chat-messages::-webkit-scrollbar { display: none; }

        .bubble-row {
          display: flex;
          align-items: flex-end;
          gap: 10px;
        }
        .bubble-row--user { justify-content: flex-end; }
        .bubble-row--ai  { justify-content: flex-start; }

        .bubble-avatar {
          width: 32px;
          height: 32px;
          border-radius: 16px;
          background-color: rgba(247,209,215,0.1);
          border: 2.5px solid rgba(247,209,215,0.2);
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 14px;
          flex-shrink: 0;
        }

        .bubble {
          max-width: min(75%, 540px);
          padding: 14px 16px;
          border-radius: 16px;
          font-size: 14px;
          line-height: 1.6;
          white-space: pre-wrap;
          word-break: break-word;
        }
        .bubble--ai {
          background-color: rgba(255,255,255,0.07);
          border: 2.5px solid rgba(255,255,255,0.05);
          border-bottom-left-radius: 4px;
          color: #ffffff;
        }
        .bubble--user {
          background-color: rgba(247,209,215,0.18);
          border: 2.5px solid rgba(247,209,215,0.12);
          border-bottom-right-radius: 4px;
          color: #ffffff;
        }

        /* Thinking bubble */
        .bubble--thinking {
          display: flex;
          align-items: center;
          gap: 6px;
          padding: 13px 18px;
        }
        .thinking-text {
          font-size: 13px;
          color: rgba(247,209,215,0.55);
          font-style: italic;
          margin-right: 4px;
          animation: fadePhrase 0.4s ease;
        }
        @keyframes fadePhrase {
          from { opacity: 0; transform: translateY(3px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        .dot {
          width: 7px;
          height: 7px;
          border-radius: 50%;
          background-color: #F7D1D7;
          display: inline-block;
          animation: dotPulse 1.2s ease-in-out infinite;
        }
        .dot--1 { animation-delay: 0s; }
        .dot--2 { animation-delay: 0.2s; }
        .dot--3 { animation-delay: 0.4s; }
        @keyframes dotPulse {
          0%, 100% { opacity: 0.3; transform: scale(0.8); }
          50%       { opacity: 1;   transform: scale(1.1); }
        }

        /* Suggested prompts */
        .suggestions {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
          margin-top: 4px;
          padding-left: 42px;
        }
        .suggestion-chip {
          background-color: rgba(247,209,215,0.08);
          border: 2.5px solid rgba(247,209,215,0.2);
          border-radius: 999px;
          color: rgba(247,209,215,0.9);
          font-size: 13px;
          font-weight: 500;
          font-family: 'Inter', sans-serif;
          padding: 8px 16px;
          cursor: pointer;
          transition: background-color 0.2s, border-color 0.2s;
        }
        .suggestion-chip:hover {
          background-color: rgba(247,209,215,0.15);
          border-color: rgba(247,209,215,0.4);
        }

        /* Footer */
        .chat-footer {
          padding: 14px 20px 24px;
          border-top: 2.5px solid rgba(255,255,255,0.06);
          flex-shrink: 0;
          background-color: rgba(58,17,28,0.6);
        }
        .chat-form {
          display: flex;
          align-items: flex-end;
          gap: 10px;
        }
        .chat-input {
          flex: 1;
          background-color: rgba(0,0,0,0.25);
          border: 2.5px solid rgba(255,255,255,0.1);
          border-radius: 24px;
          padding: 13px 20px;
          color: #ffffff;
          font-size: 14px;
          font-family: 'Inter', sans-serif;
          resize: none;
          outline: none;
          max-height: 120px;
          line-height: 1.5;
          transition: border-color 0.2s;
        }
        .chat-input::placeholder { color: rgba(255,255,255,0.35); }
        .chat-input:focus { border-color: rgba(247,209,215,0.4); }

        .send-btn {
          width: 48px;
          height: 48px;
          border-radius: 24px;
          border: none;
          flex-shrink: 0;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: default;
          transition: background-color 0.2s, color 0.2s;
          background-color: rgba(247,209,215,0.15);
          color: rgba(255,255,255,0.25);
        }
        .send-btn--active {
          background-color: #F7D1D7;
          color: #491624;
          cursor: pointer;
        }
        .send-btn--active:hover {
          background-color: #f0c0ca;
        }

        .chat-footer-label {
          text-align: center;
          margin-top: 10px;
          font-size: 10px;
          color: rgba(255,255,255,0.25);
          letter-spacing: 1px;
          font-weight: 500;
        }

        /* Save to wishlist button */
        .save-wishlist-btn {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          background: none;
          border: 1.5px solid rgba(247,209,215,0.15);
          border-radius: 999px;
          color: rgba(247,209,215,0.45);
          font-size: 11px;
          font-family: 'Inter', sans-serif;
          font-weight: 500;
          padding: 4px 10px;
          cursor: pointer;
          transition: all 0.2s;
          align-self: flex-start;
        }
        .save-wishlist-btn:hover {
          border-color: rgba(247,209,215,0.35);
          color: rgba(247,209,215,0.8);
          background-color: rgba(247,209,215,0.06);
        }

        /* Image upload button */
        .upload-btn {
          width: 44px;
          height: 44px;
          border-radius: 22px;
          border: 2.5px solid rgba(247,209,215,0.2);
          background-color: rgba(247,209,215,0.07);
          color: rgba(247,209,215,0.6);
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          flex-shrink: 0;
          transition: background-color 0.2s, border-color 0.2s;
        }
        .upload-btn:hover {
          background-color: rgba(247,209,215,0.14);
          border-color: rgba(247,209,215,0.4);
          color: rgba(247,209,215,0.9);
        }

        /* Model download progress */
        .model-loading {
          margin-bottom: 10px;
          padding: 10px 14px;
          background-color: rgba(0,0,0,0.2);
          border: 2px solid rgba(247,209,215,0.15);
          border-radius: 14px;
          display: flex;
          flex-direction: column;
          gap: 8px;
        }
        .model-loading-header {
          display: flex;
          align-items: center;
          gap: 6px;
          font-size: 12px;
          font-weight: 600;
          color: rgba(247,209,215,0.7);
        }
        .model-file-row {
          display: flex;
          align-items: center;
          gap: 8px;
        }
        .model-file-name {
          font-size: 11px;
          color: rgba(255,255,255,0.35);
          width: 120px;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
          flex-shrink: 0;
        }
        .model-bar-track {
          flex: 1;
          height: 4px;
          background-color: rgba(255,255,255,0.08);
          border-radius: 99px;
          overflow: hidden;
        }
        .model-bar-fill {
          height: 100%;
          background-color: #F7D1D7;
          border-radius: 99px;
          transition: width 0.3s ease;
        }
        .model-bar-indeterminate {
          width: 40% !important;
          animation: indeterminate 1.4s ease-in-out infinite;
        }
        @keyframes indeterminate {
          0%   { transform: translateX(-100%); }
          100% { transform: translateX(350%); }
        }
        .model-pct {
          font-size: 10px;
          color: rgba(247,209,215,0.5);
          width: 30px;
          text-align: right;
          flex-shrink: 0;
        }

        /* Mic button */
        .mic-btn--recording {
          background-color: rgba(220, 38, 38, 0.2) !important;
          border-color: rgba(220, 38, 38, 0.6) !important;
          color: #f87171 !important;
          animation: micPulse 1.2s ease-in-out infinite;
        }
        @keyframes micPulse {
          0%, 100% { box-shadow: 0 0 0 0 rgba(220, 38, 38, 0.3); }
          50%       { box-shadow: 0 0 0 6px rgba(220, 38, 38, 0); }
        }
        .spin {
          animation: spin 1s linear infinite;
        }
        @keyframes spin {
          from { transform: rotate(0deg); }
          to   { transform: rotate(360deg); }
        }

        /* Pending images row */
        .pending-images {
          display: flex;
          gap: 8px;
          padding: 8px 0 10px;
          flex-wrap: wrap;
        }
        .pending-image-wrap {
          position: relative;
          width: 64px;
          height: 64px;
          border-radius: 12px;
          overflow: hidden;
          border: 2.5px solid rgba(247,209,215,0.3);
          flex-shrink: 0;
        }
        .pending-image {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }
        .pending-image-remove {
          position: absolute;
          top: 3px;
          right: 3px;
          width: 18px;
          height: 18px;
          border-radius: 9px;
          background-color: rgba(73,22,36,0.85);
          border: none;
          color: #fff;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          padding: 0;
        }

        /* Images inside bubbles */
        .bubble-images {
          display: flex;
          flex-direction: column;
          gap: 6px;
          margin-bottom: 8px;
        }
        .bubble-image {
          width: 100%;
          max-width: 220px;
          border-radius: 10px;
          object-fit: cover;
        }

        @media (max-width: 768px) {
          /* On mobile, main-content has top padding for the nav bar — reset it for chat */
          .main-content { padding: 0 !important; }
          .chat-root { height: calc(100vh - 56px) !important; margin-top: 56px; }
          .chat-header { padding: 12px 14px 10px !important; }
          .chat-messages { padding: 12px 14px !important; }
          .chat-footer { padding: 8px 14px 12px !important; }
          .suggestions { margin-left: 0 !important; }
          .bubble { max-width: 85vw; }
        }
      `}</style>
    </div>
    </NavLayout>
  );
}
