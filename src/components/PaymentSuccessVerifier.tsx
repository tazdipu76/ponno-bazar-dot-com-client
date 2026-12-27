"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";

interface PaymentSuccessVerifierProps {
  sessionId: string | null;
}

export default function PaymentSuccessVerifier({
  sessionId,
}: PaymentSuccessVerifierProps) {
  const [status, setStatus] = useState<"verifying" | "success" | "error">(
    sessionId ? "verifying" : "error",
  );
  const [message, setMessage] = useState(
    sessionId
      ? ""
      : "Missing Checkout Session ID. Payment could not be verified.",
  );

  useEffect(() => {
    if (!sessionId) return;

    let cancelled = false;

    const verify = async () => {
      try {
        await apiFetch("/api/payments/verify", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ sessionId }),
        });
        if (!cancelled) {
          setStatus("success");
          setMessage(
            "Payment confirmed — your order is confirmed and visible in My Orders.",
          );
        }
      } catch (err) {
        if (!cancelled) {
          setStatus("error");
          setMessage(
            err instanceof Error
              ? err.message
              : "Payment could not be verified. Your order was not marked paid.",
          );
        }
      }
    };

    void verify();
    return () => {
      cancelled = true;
    };
  }, [sessionId]);

  return (
    <div className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center p-6 text-center">
      {status === "verifying" && (
        <>
          <h1 className="text-xl font-bold">Verifying your payment…</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Please wait while we confirm your checkout session with Stripe.
          </p>
        </>
      )}

      {status === "success" && (
        <>
          <h1 className="text-2xl font-bold text-green-600">
            Payment Successful
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">{message}</p>
          <Link
            href="/dashboard/user/orders"
            className="mt-6 rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-90"
          >
            Go to My Orders
          </Link>
        </>
      )}

      {status === "error" && (
        <>
          <h1 className="text-2xl font-bold text-destructive">
            Verification Failed
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">{message}</p>
          <Link
            href="/dashboard/user/orders"
            className="mt-6 rounded-lg border px-5 py-2.5 text-sm font-semibold hover:bg-muted"
          >
            Back to My Orders
          </Link>
        </>
      )}
    </div>
  );
}
