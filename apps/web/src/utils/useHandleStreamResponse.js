import * as React from 'react';

function useHandleStreamResponse({ onChunk, onFinish }) {
  const handleStreamResponse = React.useCallback(
    async (response) => {
      // Handle non-SSE error responses (e.g. 401, 500)
      if (!response.ok) {
        let msg = 'Something went wrong. Please try again.';
        try {
          const data = await response.json();
          if (response.status === 401) msg = 'You need to be signed in to chat.';
          else if (data?.error) msg = data.error;
        } catch {}
        onFinish(msg);
        return;
      }

      if (!response.body) { onFinish(''); return; }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let accumulatedText = '';
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) {
          onFinish(accumulatedText);
          break;
        }

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          if (!line.startsWith('data: ')) continue;
          const jsonStr = line.slice(6).trim();
          if (!jsonStr || jsonStr === '[DONE]') continue;

          try {
            const event = JSON.parse(jsonStr);

            if (
              event.type === 'content_block_delta' &&
              event.delta?.type === 'text_delta' &&
              event.delta?.text
            ) {
              accumulatedText += event.delta.text;
              onChunk(accumulatedText);
            } else if (event.type === 'message_stop') {
              onFinish(accumulatedText);
              return;
            } else if (event.type === 'error') {
              onFinish(accumulatedText || 'Sorry, something went wrong. Please try again.');
              return;
            }
          } catch {
            // Not valid JSON — skip
          }
        }
      }
    },
    [onChunk, onFinish]
  );

  const handleStreamResponseRef = React.useRef(handleStreamResponse);
  React.useEffect(() => {
    handleStreamResponseRef.current = handleStreamResponse;
  }, [handleStreamResponse]);

  return React.useCallback(
    (response) => handleStreamResponseRef.current(response),
    []
  );
}

export default useHandleStreamResponse;
