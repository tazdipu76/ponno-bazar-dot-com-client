"use client";
import { Bot, Send, X } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { apiFetch, formatBDT } from "@/lib/api";

interface Rec {
  id: string;
  title: string;
  price: number;
  condition?: string;
  location?: string;
}
export default function AiAssistant() {
  const [open, setOpen] = useState(false);
  const [msg, setMsg] = useState("");
  const [loading, setLoading] = useState(false);
  const [reply, setReply] = useState(
    "Hi! Tell me what you need — e.g. “used iPhone under 30000 BDT in Dhaka”. I only recommend real Ponno-Bazar listings.",
  );
  const [recs, setRecs] = useState<Rec[]>([]);

  const send = async () => {
    if (!msg.trim()) return;
    setLoading(true);
    try {
      const data = await apiFetch<{ reply: string; recommendations: Rec[] }>(
        "/api/ai/chat",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ message: msg }),
        },
        false,
      );
      setReply(data.reply || "Here are matching listings.");
      setRecs(data.recommendations || []);
    } catch {
      setReply(
        "Assistant is unavailable right now. Please browse listings directly — only real approved listings are shown there.",
      );
      setRecs([]);
    } finally {
      setLoading(false);
    }
  };
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="fixed bottom-5 right-5 z-50 inline-flex items-center gap-2 rounded-full bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground shadow-xl hover:opacity-90"
        aria-label="Open Ponno-Bazar Assistant"
      >
        <Bot className="h-5 w-5" /> Ponno-Bazar Assistant
      </button>
      {open && (
        <div className="fixed bottom-20 right-5 z-50 flex h-[480px] w-[calc(100vw-2.5rem)] max-w-sm flex-col overflow-hidden rounded-2xl border bg-card shadow-2xl">
          <div className="flex items-center justify-between border-b px-4 py-3">
            <p className="font-bold">Ponno-Bazar Assistant</p>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close assistant"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="flex-1 space-y-3 overflow-y-auto p-4 text-sm">
            <p className="rounded-xl bg-muted p-3 whitespace-pre-wrap">
              {reply}
            </p>
            {recs.map((r) => (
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
              className="h-10 flex-1 rounded-lg border bg-background px-3 text-sm"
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
