import { pipeline, env } from '@xenova/transformers';

// Only load from Hugging Face CDN, not local
env.allowLocalModels = false;

let transcriber = null;

self.addEventListener('message', async (e) => {
  const { type, audio } = e.data;

  if (type === 'load') {
    try {
      transcriber = await pipeline(
        'automatic-speech-recognition',
        'Xenova/whisper-small',
        {
          progress_callback: (progress) => {
            self.postMessage({ type: 'progress', progress });
          },
        }
      );
      self.postMessage({ type: 'ready' });
    } catch (err) {
      self.postMessage({ type: 'error', message: err.message });
    }
  }

  if (type === 'transcribe') {
    try {
      const result = await transcriber(audio, {
        language: 'english',
        task: 'transcribe',
        chunk_length_s: 30,
      });
      self.postMessage({ type: 'result', text: result.text?.trim() || '' });
    } catch (err) {
      self.postMessage({ type: 'error', message: err.message });
    }
  }
});
