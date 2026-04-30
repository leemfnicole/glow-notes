import { useState, useCallback } from "react";
import useHandleStreamResponse from "@/utils/useHandleStreamResponse";

export function useAIChat(initialMessages = []) {
  const [messages, setMessages] = useState(initialMessages);
  const [inputText, setInputText] = useState("");
  const [streamingMessage, setStreamingMessage] = useState("");
  const [isAiLoading, setIsAiLoading] = useState(false);

  const handleFinish = useCallback((message) => {
    setMessages((prev) => [...prev, { role: "assistant", content: message }]);
    setStreamingMessage("");
    setIsAiLoading(false);
  }, []);

  const handleStreamResponse = useHandleStreamResponse({
    onChunk: setStreamingMessage,
    onFinish: handleFinish,
  });

  const sendMessage = async () => {
    if (!inputText.trim() || isAiLoading) return;

    const userMessage = { role: "user", content: inputText.trim() };
    setMessages((prev) => [...prev, userMessage]);
    setInputText("");
    setIsAiLoading(true);

    try {
      const response = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: [...messages, userMessage],
          stream: true,
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to get AI response");
      }

      handleStreamResponse(response);
    } catch (error) {
      console.error("Error sending message:", error);
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content:
            "Sorry, I'm having trouble responding right now. Please try again.",
        },
      ]);
      setIsAiLoading(false);
    }
  };

  const addMessage = (message) => {
    setMessages((prev) => [...prev, message]);
  };

  return {
    messages,
    inputText,
    setInputText,
    streamingMessage,
    isAiLoading,
    sendMessage,
    addMessage,
  };
}
