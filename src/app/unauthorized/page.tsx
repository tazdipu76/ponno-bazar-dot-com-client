import Link from "next/link";
export default function UnauthorizedPage() {
  return (
    <div className="mx-auto flex min-h-[50vh] max-w-md flex-col items-center justify-center px-4 py-16 text-center">
      <h1 className="text-6xl font-extrabold text-primary">403</h1>
      <h2 className="mt-3 text-2xl font-bold">Unauthorized Access</h2>
      <p className="mt-2 text-sm text-muted-foreground">
        You do not have permission to view this page. Sign in with the correct
        role, or return home.
      </p>
      <div className="mt-6 flex gap-3">
        <Link
          href="/"
          className="rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground"
        >
          Go Home
        </Link>
        <Link
          href="/login"
          className="rounded-lg border px-5 py-2.5 text-sm font-semibold"
        >
          Sign In
        </Link>
      </div>
    </div>
  );
}
