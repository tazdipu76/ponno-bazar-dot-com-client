"use client";
import { useEffect, useState } from "react";
import AdminShell from "@/components/AdminShell";
import { StatusBadge } from "@/components/DashboardShell";
import { Button } from "@/components/ui/button";
import { apiFetch, formatBDT, type PaymentRecord } from "@/lib/api";
export default function AdminTransactionsPage() {
  const [txs, setTxs] = useState<PaymentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const load = () => {
    setLoading(true);
    apiFetch<{ transactions: PaymentRecord[] }>("/api/admin/transactions")
      .then((d) => {
        setTxs(d.transactions);
        setError("");
      })
      .catch((e) =>
        setError(
          e instanceof Error ? e.message : "Failed to load transactions",
        ),
      )
      .finally(() => setLoading(false));
  };
  useEffect(load, []); // eslint-disable-line
  return (
    <AdminShell title="Transaction Management">
      {error ? (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-destructive/40 bg-destructive/10 p-4 text-destructive">
          <span className="flex-1">{error}</span>
          <Button size="sm" variant="outline" onClick={load} disabled={loading}>
            Retry
          </Button>
        </div>
      ) : loading && txs.length === 0 ? (
        <p className="text-muted-foreground">Loading transactions…</p>
      ) : !txs.length ? (
        <p className="rounded-2xl border border-dashed bg-card p-8 text-center text-muted-foreground">
          No payment transactions yet.
        </p>
      ) : (
        <div className="space-y-2">
          {txs.map((t) => (
            <article
              key={t._id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border bg-card p-4"
            >
              <span>
                <span className="block font-bold">
                  {formatBDT(t.amount)} · {t.method}
                </span>
                <span className="text-sm text-muted-foreground break-all">
                  Tx {t.transactionId} · Order {String(t.orderId).slice(-8)} ·
                  Buyer {t.buyer || "—"}
                </span>
              </span>
              <StatusBadge status={t.status} />
            </article>
          ))}
        </div>
      )}
    </AdminShell>
  );
}
