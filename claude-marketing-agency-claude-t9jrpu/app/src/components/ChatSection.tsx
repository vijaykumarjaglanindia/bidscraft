import { useEffect, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import { api, ApiError } from "../api";
import type { ChatMessage } from "../types";
import { renderMarkdown } from "../lib/markdown";
import { Card, Notice, SectionHead } from "./ui";
import styles from "./ChatSection.module.css";

export function ChatSection({
  clientId,
  clientName,
}: {
  clientId: number;
  clientName: string;
}) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  // Reset the conversation when switching clients.
  useEffect(() => {
    setMessages([]);
    setDraft("");
    setError(null);
  }, [clientId]);

  // Keep the transcript pinned to the latest turn.
  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, sending]);

  async function send() {
    const text = draft.trim();
    if (!text || sending) return;

    const history = messages;
    const next: ChatMessage[] = [...history, { role: "user", content: text }];
    setMessages(next);
    setDraft("");
    setError(null);
    setSending(true);
    try {
      const { reply } = await api.chat(clientId, text, history);
      setMessages((prev) => [...prev, { role: "assistant", content: reply }]);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : String(err));
    } finally {
      setSending(false);
    }
  }

  function onKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void send();
    }
  }

  return (
    <Card>
      <SectionHead
        eyebrow="Assistant"
        title="Chat with your account"
        hint={`Ask about ${clientName}'s performance, reports, and next steps.`}
      />

      <div className={styles.transcript} ref={scrollRef}>
        {messages.length === 0 && !sending ? (
          <div className={styles.empty}>
            Start a conversation — ask what changed this week, what to prioritize,
            or for a plain-English summary of a report.
          </div>
        ) : (
          messages.map((m, i) => (
            <div
              key={i}
              className={`${styles.turn} ${
                m.role === "user" ? styles.user : styles.assistant
              }`}
            >
              <span
                className={`${styles.avatar} ${
                  m.role === "user" ? styles.avatarUser : styles.avatarBot
                }`}
                aria-hidden="true"
              >
                {m.role === "user" ? "You" : "AI"}
              </span>
              <div className={styles.bubble}>
                {m.role === "assistant" ? (
                  <div className={styles.md}>{renderMarkdown(m.content)}</div>
                ) : (
                  m.content
                )}
              </div>
            </div>
          ))
        )}
        {sending ? (
          <div className={`${styles.turn} ${styles.assistant}`}>
            <span
              className={`${styles.avatar} ${styles.avatarBot}`}
              aria-hidden="true"
            >
              AI
            </span>
            <div className={`${styles.bubble} ${styles.thinking}`}>
              <span className={styles.dot} />
              <span className={styles.dot} />
              <span className={styles.dot} />
              <span className={styles.thinkingLabel}>thinking…</span>
            </div>
          </div>
        ) : null}
      </div>

      {error ? (
        <div style={{ margin: "12px 0" }}>
          <Notice kind="error">{error}</Notice>
        </div>
      ) : null}

      <div className={styles.composer}>
        <textarea
          className={styles.input}
          value={draft}
          rows={2}
          placeholder="Type a message…  (Enter to send, Shift+Enter for a new line)"
          disabled={sending}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={onKeyDown}
          aria-label="Chat message"
        />
        <button
          type="button"
          className="primary"
          disabled={sending || !draft.trim()}
          onClick={() => void send()}
        >
          {sending ? "Sending…" : "Send"}
        </button>
      </div>
    </Card>
  );
}
