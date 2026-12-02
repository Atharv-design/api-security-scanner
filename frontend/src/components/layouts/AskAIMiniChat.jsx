import { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import { Brain, X, Send, Trash2, Loader2 } from "lucide-react";
import api from "../../services/api";

const STARTER_QUESTIONS = [
  "What is BOLA in APIs and how to prevent it?",
  "How do I secure JWT authentication?",
  "Explain OWASP API Top 10 briefly",
];

const MODEL_OPTIONS = [
  { value: "auto::", provider: "auto", model: "", label: "Auto (Best Available)" },
  { value: "openrouter::openrouter/free", provider: "openrouter", model: "openrouter/free", label: "OpenRouter Auto" },
  { value: "openrouter::nvidia/nemotron-nano-9b-v2:free", provider: "openrouter", model: "nvidia/nemotron-nano-9b-v2:free", label: "Nemotron Nano 9B v2" },
  { value: "openrouter::poolside/laguna-xs-2.1:free", provider: "openrouter", model: "poolside/laguna-xs-2.1:free", label: "Laguna XS 2.1" },
  { value: "freellmapi::auto", provider: "freellmapi", model: "auto", label: "FreeLLMAPI Auto" },
  { value: "groq::llama-3.3-70b-versatile", provider: "groq", model: "llama-3.3-70b-versatile", label: "Llama 3.3 70B" },
  { value: "groq::llama-3.1-8b-instant", provider: "groq", model: "llama-3.1-8b-instant", label: "Llama 3.1 8B Instant" },
  { value: "gemini::gemini-2.5-flash", provider: "gemini", model: "gemini-2.5-flash", label: "Gemini 2.5 Flash" },
  { value: "gemini::gemini-2.0-flash", provider: "gemini", model: "gemini-2.0-flash", label: "Gemini 2.0 Flash" },
  { value: "openai::gpt-4o-mini", provider: "openai", model: "gpt-4o-mini", label: "GPT-4o Mini" },
  { value: "claude::claude-3-5-sonnet-20241022", provider: "claude", model: "claude-3-5-sonnet-20241022", label: "Claude 3.5 Sonnet" },
  { value: "deepseek::deepseek-chat", provider: "deepseek", model: "deepseek-chat", label: "DeepSeek Chat" },
  { value: "mistral::open-mistral-7b", provider: "mistral", model: "open-mistral-7b", label: "Mistral 7B" },
  { value: "together::meta-llama/Llama-3-8b-chat-hf", provider: "together", model: "meta-llama/Llama-3-8b-chat-hf", label: "Llama 3 8B" },
  { value: "cohere::command-r", provider: "cohere", model: "command-r", label: "Command R" },
  { value: "pollinations::qwen", provider: "pollinations", model: "qwen", label: "Qwen" },
];

export default function AskAIMiniChat({ open, onClose }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [selectedModel, setSelectedModel] = useState("auto::");
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 80);
    }
  }, [open]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, loading]);

  if (!open) return null;

  const sendMessage = async (textOverride = null) => {
    const query = (textOverride !== null ? textOverride : input).trim();
    if (!query || loading) return;

    const userMsg = { id: `u-${Date.now()}`, role: "user", content: query };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    if (textOverride === null) setInput("");
    setLoading(true);

    try {
      const selectedOpt = MODEL_OPTIONS.find((m) => m.value === selectedModel) || MODEL_OPTIONS[0];
      const res = await api.post("/copilot/ask", {
        message: query,
        provider: selectedOpt.provider,
        model: selectedOpt.model,
        history: messages.slice(-8).map((m) => ({
          role: m.role,
          content: m.content,
        })),
      });

      const reply = res.data?.reply || "No response received.";

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: "assistant",
          content: reply,
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: "assistant",
          content:
            err.response?.data?.message ||
            "Could not reach the AI service right now. Please try again.",
          isError: true,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  return createPortal(
    <div
      onClick={onClose}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 99990,
        backgroundColor: "rgba(0, 0, 0, 0.55)",
        backdropFilter: "blur(8px)",
        WebkitBackdropFilter: "blur(8px)",
        display: "flex",
        alignItems: "flex-start",
        justifyContent: "flex-end",
        padding: "76px 20px 20px",
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: "400px",
          maxWidth: "calc(100vw - 24px)",
          height: "520px",
          maxHeight: "calc(100vh - 96px)",
          display: "flex",
          flexDirection: "column",
          background:
            "linear-gradient(165deg, rgba(22, 3, 36, 0.96) 0%, rgba(0, 0, 0, 0.96) 100%)",
          backdropFilter: "blur(18px)",
          WebkitBackdropFilter: "blur(18px)",
          border: "1px solid rgba(188, 111, 241, 0.35)",
          borderRadius: "20px",
          boxShadow:
            "0 24px 64px rgba(0, 0, 0, 0.85), 0 0 36px rgba(137, 44, 220, 0.25)",
          overflow: "hidden",
          fontFamily: "var(--font-ui, 'Inter', sans-serif)",
        }}
      >
      {/* Header */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "14px 16px",
          borderBottom: "1px solid rgba(188, 111, 241, 0.18)",
          background: "rgba(82, 5, 123, 0.22)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <div
            style={{
              width: "32px",
              height: "32px",
              borderRadius: "10px",
              background: "linear-gradient(135deg, #52057B, #892CDC)",
              border: "1px solid rgba(188, 111, 241, 0.45)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Brain size={17} color="#FFFFFF" />
          </div>
          <div>
            <div style={{ fontSize: "14px", fontWeight: 800, color: "#FFFFFF" }}>
              Ask AI
            </div>
            <div style={{ fontSize: "11px", color: "#BC6FF1" }}>
              AI Security Assistant
            </div>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
          <select
            aria-label="Select AI Model"
            value={selectedModel}
            onChange={(e) => setSelectedModel(e.target.value)}
            style={{
              background: "rgba(0, 0, 0, 0.7)",
              border: "1px solid rgba(188, 111, 241, 0.3)",
              color: "#E2E8F0",
              borderRadius: "8px",
              padding: "4px 8px",
              fontSize: "11px",
              fontWeight: 700,
              outline: "none",
              cursor: "pointer",
              maxWidth: "124px",
            }}
          >
            {MODEL_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value} style={{ background: "#0A0212", color: "#FFFFFF" }}>
                {opt.label}
              </option>
            ))}
          </select>

          {messages.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setMessages([]);
              }}
              title="Clear chat"
              style={{
                background: "rgba(255,255,255,0.04)",
                border: "1px solid rgba(188, 111, 241, 0.22)",
                color: "#94A3B8",
                borderRadius: "8px",
                padding: "6px",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Trash2 size={14} />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            title="Close Ask AI"
            style={{
              background: "rgba(255,255,255,0.04)",
              border: "1px solid rgba(188, 111, 241, 0.22)",
              color: "#E2E8F0",
              borderRadius: "8px",
              padding: "6px",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <X size={15} />
          </button>
        </div>
      </div>

      {/* Messages */}
      <div
        ref={scrollRef}
        style={{
          flex: 1,
          overflowY: "auto",
          padding: "14px",
          display: "flex",
          flexDirection: "column",
          gap: "10px",
        }}
      >
        {messages.length === 0 ? (
          <div
            style={{
              margin: "auto 0",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              textAlign: "center",
              gap: "12px",
              padding: "12px",
            }}
          >
            <Brain size={32} color="#BC6FF1" />
            <div>
              <div style={{ color: "#FFFFFF", fontSize: "14px", fontWeight: 700 }}>
                Ask anything
              </div>
              <div style={{ color: "#94A3B8", fontSize: "12px", marginTop: "4px" }}>
                Security questions, code fixes, or general queries — backed by automatic multi-LLM fallback.
              </div>
            </div>
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "6px",
                width: "100%",
                marginTop: "4px",
              }}
            >
              {STARTER_QUESTIONS.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => sendMessage(q)}
                  style={{
                    textAlign: "left",
                    padding: "8px 12px",
                    borderRadius: "10px",
                    background: "rgba(82, 5, 123, 0.2)",
                    border: "1px solid rgba(188, 111, 241, 0.22)",
                    color: "#E2E8F0",
                    fontSize: "12px",
                    cursor: "pointer",
                  }}
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((msg) => {
            const isUser = msg.role === "user";
            return (
              <div
                key={msg.id}
                style={{
                  alignSelf: isUser ? "flex-end" : "flex-start",
                  maxWidth: "86%",
                  padding: "10px 13px",
                  borderRadius: isUser
                    ? "14px 14px 4px 14px"
                    : "14px 14px 14px 4px",
                  background: isUser
                    ? "linear-gradient(135deg, #52057B, #892CDC)"
                    : "rgba(255, 255, 255, 0.05)",
                  border: isUser
                    ? "1px solid rgba(188, 111, 241, 0.45)"
                    : "1px solid rgba(188, 111, 241, 0.16)",
                  color: msg.isError ? "#FCA5A5" : "#F8FAFC",
                  fontSize: "12.5px",
                  lineHeight: "1.55",
                  whiteSpace: "pre-wrap",
                  wordBreak: "break-word",
                }}
              >
                {msg.content}
              </div>
            );
          })
        )}

        {loading && (
          <div
            style={{
              alignSelf: "flex-start",
              display: "flex",
              alignItems: "center",
              gap: "8px",
              padding: "9px 12px",
              borderRadius: "12px",
              background: "rgba(255, 255, 255, 0.04)",
              border: "1px solid rgba(188, 111, 241, 0.16)",
              color: "#BC6FF1",
              fontSize: "12px",
            }}
          >
            <Loader2 size={14} className="animate-spin" />
            Thinking...
          </div>
        )}
      </div>

      {/* Input */}
      <div
        style={{
          padding: "12px",
          borderTop: "1px solid rgba(188, 111, 241, 0.18)",
          background: "rgba(0, 0, 0, 0.45)",
          display: "flex",
          alignItems: "flex-end",
          gap: "8px",
        }}
      >
        <textarea
          ref={inputRef}
          rows={1}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Ask any question..."
          style={{
            flex: 1,
            resize: "none",
            background: "rgba(255, 255, 255, 0.04)",
            border: "1px solid rgba(188, 111, 241, 0.25)",
            borderRadius: "12px",
            padding: "9px 12px",
            color: "#FFFFFF",
            fontSize: "12.5px",
            outline: "none",
            maxHeight: "90px",
          }}
        />
        <button
          type="button"
          onClick={() => sendMessage()}
          disabled={loading || !input.trim()}
          style={{
            width: "38px",
            height: "38px",
            borderRadius: "12px",
            background:
              loading || !input.trim()
                ? "rgba(82, 5, 123, 0.35)"
                : "linear-gradient(135deg, #52057B, #892CDC, #BC6FF1)",
            border: "1px solid rgba(188, 111, 241, 0.4)",
            color: "#FFFFFF",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            cursor: loading || !input.trim() ? "not-allowed" : "pointer",
            flexShrink: 0,
          }}
        >
          <Send size={15} />
        </button>
      </div>
      </div>
    </div>,
    document.body,
  );
}
