import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Payment Cancelled",
};

export default function PaymentCancelPage() {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center p-6 text-center">
      <h1 className="text-2xl font-bold">Checkout Cancelled</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        No charge was made. Your order remains unpaid — you can try again
        anytime from the listing page.
      </p>
      <Link
        href="/dashboard/user/orders"
        className="mt-6 rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-90"
      >
        Back to My Orders
      </Link>
    </div>
  );
}
