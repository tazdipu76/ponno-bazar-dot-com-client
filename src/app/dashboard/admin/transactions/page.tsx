"use client";
import { useEffect, useState } from "react";
import AdminShell from "@/components/AdminShell";
import { StatusBadge } from "@/components/DashboardShell";
import { apiFetch, formatBDT, type PaymentRecord } from "@/lib/api";
export default function AdminTransactionsPage() {
  const [txs, setTxs] = useState<PaymentRecord[]>([]);
  useEffect(() => {
    apiFetch<{ transactions: PaymentRecord[] }>("/api/admin/transactions")
      .then((d) => setTxs(d.transactions))
      .catch(() => {});
  }, []);
  return (
    <AdminShell title="Transaction Management">
      {!txs.length ? (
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
