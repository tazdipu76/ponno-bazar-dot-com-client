"use client";
import { Bot, History, Plus, RotateCcw, Send, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { apiFetch, formatBDT } from "@/lib/api";
import { authClient } from "@/lib/auth-client";

interface Rec {
  id: string;
  title: string;
  price: number;
  condition?: string;
  location?: string;
}
interface ChatMsg {
  id: string;
  role: "user" | "assistant";
  content: string;
  recommendations?: Rec[];
  failed?: boolean;
  retryable?: boolean;
  retryText?: string;
  retryClientId?: string;
}
interface ConversationMeta {
  _id: string;
  title: string;
  updatedAt?: string;
  messageCount?: number;
}

const GREETING =
  "Hi! Tell me what you need — e.g. “used iPhone under 30000 BDT in Dhaka”. I only recommend real Ponno-Bazar listings.";

function uid(): string {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export default function AiAssistant() {
  const { data: session, isPending } = authClient.useSession();
  const signedIn = Boolean(session?.user);
  const userId = (session?.user as { id?: string } | undefined)?.id;
  const [open, setOpen] = useState(false);
  const [msg, setMsg] = useState("");
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [recommendations, setRecommendations] = useState<Rec[]>([]);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [conversations, setConversations] = useState<ConversationMeta[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const loadedForRef = useRef<string | null>(null);

  // Keep the latest message in view.
  // biome-ignore lint/correctness/useExhaustiveDependencies: trigger-only deps (scroll on new messages/open)
  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, loading, open, showHistory]);

  const loadConversation = async (id: string) => {
    try {
      const d = await apiFetch<{ conversation: { messages: ChatMsg[] } }>(
        `/api/ai/conversations/${id}`,
      );
      setConversationId(id);
      setMessages(
        (d.conversation.messages || []).map((m) => ({
          id: m.id,
          role: m.role,
          content: m.content,
          recommendations: m.recommendations,
        })),
      );
      setRecommendations([]);
      setShowHistory(false);
    } catch {
      // Conversation may have been deleted; stay on current view.
    }
  };

  const loadHistory = async (): Promise<ConversationMeta[]> => {
    try {
      const d = await apiFetch<{ conversations: ConversationMeta[] }>(
        "/api/ai/conversations",
      );
      setConversations(d.conversations || []);
      return d.conversations || [];
    } catch {
      setConversations([]);
      return [];
    }
  };

  // On sign-in (or account switch): reset to the most recent saved
  // conversation so history survives refresh/logout-login. Anonymous
  // sessions keep only the in-memory list.
  // biome-ignore lint/correctness/useExhaustiveDependencies: load helpers are stable per-session; userId/signedIn are the triggers
  useEffect(() => {
    if (isPending) return;
    const key = signedIn ? String(userId || "user") : "anon";
    if (loadedForRef.current === key) return;
    loadedForRef.current = key;
    setMessages([]);
    setConversationId(null);
    setRecommendations([]);
    setShowHistory(false);
    if (signedIn) {
      void (async () => {
        const list = await loadHistory();
        if (list[0]) await loadConversation(list[0]._id);
      })();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signedIn, userId, isPending]);

  const newChat = () => {
    setMessages([]);
    setRecommendations([]);
    setConversationId(null);
    setShowHistory(false);
  };

  const sendText = async (text: string, clientId: string) => {
    setLoading(true);
    try {
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };
      if (signedIn) {
        const { data: tok } = await authClient
          .token()
          .catch(() => ({ data: null }));
        if (tok?.token) headers.Authorization = `Bearer ${tok.token}`;
      }
      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers,
        body: JSON.stringify({ message: text, conversationId, clientId }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        const errMsg = data?.error || "Assistant unavailable";
        const blocked = data?.moderation?.action === "BLOCK";
        setMessages((prev) => [
          ...prev,
          {
            id: uid(),
            role: "assistant",
            content: errMsg,
            failed: true,
            retryable: !blocked,
            retryText: text,
            retryClientId: clientId,
          },
        ]);
        return;
      }
      if (data?.conversationId) setConversationId(data.conversationId);
      const recs: Rec[] = data?.recommendations || [];
      setMessages((prev) => [
        ...prev,
        {
          id: `${clientId}#assistant`,
          role: "assistant",
          content:
            (data.reply || "Here are matching listings.") +
            (data.moderation?.action === "WARN"
              ? "\n\nNote: please keep messages respectful and appropriate."
              : ""),
          recommendations: recs,
        },
      ]);
      setRecommendations(recs);
      if (signedIn) void loadHistory();
    } catch (err) {
      const msgText = err instanceof Error ? err.message : "";
      setMessages((prev) => [
        ...prev,
        {
          id: uid(),
          role: "assistant",
          content:
            msgText && msgText !== "Failed to fetch"
              ? msgText
              : "Assistant is unavailable right now. Please check your connection and try again.",
          failed: true,
          retryable: true,
          retryText: text,
          retryClientId: clientId,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const send = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const text = msg.trim();
    if (!text || loading) return;
    const clientId = uid();
    // Optimistic append: the user's message stays visible immediately and
    // is never overwritten by loading/error state updates.
    setMessages((prev) => [
      ...prev,
      { id: clientId, role: "user", content: text },
    ]);
    setMsg("");
    await sendText(text, clientId);
  };

  const retry = (m: ChatMsg) => {
    if (!m.retryText || loading) return;
    const clientId = m.retryClientId || uid();
    setMessages((prev) => prev.filter((x) => x.id !== m.id));
    void sendText(m.retryText, clientId);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="fixed bottom-5 right-5 z-50 inline-flex max-w-[calc(100vw-2.5rem)] items-center gap-2 rounded-full bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground shadow-xl hover:opacity-90"
        aria-label="Open Ponno-Bazar Assistant"
      >
        <Bot className="h-5 w-5 shrink-0" />{" "}
        <span className="truncate">Ponno-Bazar Assistant</span>
      </button>
      {open && (
        <div className="fixed bottom-20 right-5 z-50 flex h-[min(30rem,calc(100dvh-7.5rem))] w-[min(24rem,calc(100vw-2.5rem))] flex-col overflow-hidden rounded-2xl border bg-card shadow-2xl">
          <div className="flex items-center justify-between gap-2 border-b px-4 py-3">
            <p className="min-w-0 truncate font-bold">Ponno-Bazar Assistant</p>
            <span className="flex shrink-0 items-center gap-1">
              {signedIn && (
                <>
                  <button
                    type="button"
                    aria-label="Chat history"
                    title="Chat history"
                    onClick={() => {
                      setShowHistory((v) => !v);
                      void loadHistory();
                    }}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-lg hover:bg-muted"
                  >
                    <History className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="New conversation"
                    title="New conversation"
                    onClick={newChat}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-lg hover:bg-muted"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close assistant"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg hover:bg-muted"
              >
                <X className="h-4 w-4" />
              </button>
            </span>
          </div>

          {signedIn && showHistory && (
            <div className="max-h-40 shrink-0 overflow-y-auto border-b p-2">
              {conversations.length === 0 ? (
                <p className="px-2 py-3 text-sm text-muted-foreground">
                  No saved conversations yet.
                </p>
              ) : (
                conversations.map((c) => (
                  <button
                    key={c._id}
                    type="button"
                    onClick={() => void loadConversation(c._id)}
                    className={`block w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-muted ${
                      c._id === conversationId ? "bg-muted font-semibold" : ""
                    }`}
                  >
                    <span className="block truncate">
                      {c.title || "New conversation"}
                    </span>
                    <span className="block text-xs text-muted-foreground">
                      {c.messageCount ?? 0} messages
                      {c.updatedAt
                        ? ` · ${new Date(c.updatedAt).toLocaleDateString()}`
                        : ""}
                    </span>
                  </button>
                ))
              )}
            </div>
          )}

          <div
            ref={scrollRef}
            className="flex-1 space-y-3 overflow-y-auto p-4 text-sm"
          >
            {messages.length === 0 && (
              <p className="whitespace-pre-wrap rounded-xl bg-muted p-3">
                {GREETING}
              </p>
            )}
            {messages.map((m) => (
              <div
                key={m.id}
                className={m.role === "user" ? "flex justify-end" : ""}
              >
                <div
                  className={`whitespace-pre-wrap rounded-xl p-3 ${
                    m.role === "user"
                      ? "max-w-[85%] bg-primary text-primary-foreground"
                      : m.failed
                        ? "border border-destructive/40 bg-destructive/10"
                        : "bg-muted"
                  }`}
                >
                  <p className="break-words">{m.content}</p>
                  {m.failed && m.retryable && (
                    <button
                      type="button"
                      onClick={() => retry(m)}
                      disabled={loading}
                      className="mt-2 inline-flex items-center gap-1 rounded-lg border bg-background px-2.5 py-1.5 text-xs font-medium hover:bg-muted disabled:opacity-60"
                    >
                      <RotateCcw className="h-3.5 w-3.5" /> Retry
                    </button>
                  )}
                </div>
                {m.role === "assistant" &&
                  (m.recommendations || []).map((r) => (
                    <Link
                      key={r.id}
                      href={`/listings/${r.id}`}
                      className="mt-2 block rounded-xl border p-3 hover:bg-muted"
                    >
                      <p className="font-semibold">{r.title}</p>
                      <p className="text-muted-foreground">
                        {formatBDT(r.price)}
                        {r.condition ? ` · ${r.condition}` : ""}
                        {r.location ? ` · ${r.location}` : ""}
                      </p>
                    </Link>
                  ))}
              </div>
            ))}
            {recommendations.length > 0 &&
              !messages.some((m) => (m.recommendations || []).length > 0) &&
              recommendations.map((r) => (
                <Link
                  key={r.id}
                  href={`/listings/${r.id}`}
                  className="block rounded-xl border p-3 hover:bg-muted"
                >
                  <p className="font-semibold">{r.title}</p>
                  <p className="text-muted-foreground">
                    {formatBDT(r.price)}
                    {r.condition ? ` · ${r.condition}` : ""}
                    {r.location ? ` · ${r.location}` : ""}
                  </p>
                </Link>
              ))}
            {loading && (
              <p className="rounded-xl bg-muted p-3 text-muted-foreground">
                Thinking…
              </p>
            )}
            {!signedIn && !isPending && (
              <p className="text-xs text-muted-foreground">
                Sign in to save your chat history across visits.
              </p>
            )}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void send();
            }}
            className="flex gap-2 border-t p-3"
          >
            <input
              value={msg}
              onChange={(e) => setMsg(e.target.value)}
              placeholder="I need a used phone under 30000 BDT in Dhaka"
              className="h-10 min-w-0 flex-1 rounded-lg border bg-background px-3 text-sm"
            />
            <button
              type="submit"
              disabled={loading}
              className="inline-flex h-10 items-center gap-1 rounded-lg bg-primary px-3 text-sm font-semibold text-primary-foreground disabled:opacity-60"
            >
              <Send className="h-4 w-4" />
              {loading ? "…" : "Send"}
            </button>
          </form>
        </div>
      )}
    </>
  );
}
