"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { apiFetch, jsonInit } from "@/lib/api";
import { authClient } from "@/lib/auth-client";
import { prepareImageForUpload } from "@/lib/upload-imgbb";

export default function BecomeSellerPage() {
  const router = useRouter();
  const { data: session } = authClient.useSession();
  const [businessName, setBusinessName] = useState("");
  const [businessDescription, setBusinessDescription] = useState("");
  const [docFile, setDocFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [checking, setChecking] = useState(true);

  // Load the latest application: pending/approved block the form, rejected
  // reopens it (prefilled) so the user can submit a fresh application.
  useEffect(() => {
    if (!session?.user) {
      setChecking(false);
      return;
    }
    let cancelled = false;
    apiFetch<{
      application: {
        status: string;
        businessName?: string;
        businessDescription?: string;
      };
    }>("/api/users/seller-application")
      .then((d) => {
        if (cancelled) return;
        setStatus(d.application.status);
        if (d.application.status === "rejected") {
          setBusinessName(d.application.businessName ?? "");
          setBusinessDescription(d.application.businessDescription ?? "");
        }
      })
      .catch(() => {
        if (!cancelled) setStatus(null); // 404 = never applied → show form
      })
      .finally(() => {
        if (!cancelled) setChecking(false);
      });
    return () => {
      cancelled = true;
    };
  }, [session?.user]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session?.user) {
      router.push("/login?callbackUrl=/become-seller");
      return;
    }
    setLoading(true);
    try {
      let nidOrDocument = "";
      if (docFile) {
        const prepared = await prepareImageForUpload(docFile);
        const form = new FormData();
        form.append("image", prepared);
        const up = await apiFetch<{ url: string }>("/api/uploads/image", {
          method: "POST",
          body: form,
        });
        nidOrDocument = up.url;
      }
      const res = await apiFetch<{ application: { status: string } }>(
        "/api/users/seller-application",
        jsonInit("POST", { businessName, businessDescription, nidOrDocument }),
      );
      setStatus(res.application.status);
      toast.success("Seller application submitted — pending admin review.");
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : "Submission failed (you may already have an application)",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-14 sm:px-6">
      <h1 className="text-fluid-h1 font-extrabold">Become a Seller</h1>
      <p className="mt-3 text-muted-foreground">
        Existing buyers can apply here. An admin reviews your business details
        and NID/document. On approval you can publish listings; on rejection
        your buyer account stays active.
      </p>
      {checking ? (
        <p className="mt-8 text-muted-foreground">
          Checking your application status…
        </p>
      ) : status === "pending" || status === "approved" ? (
        <p className="mt-8 rounded-2xl border bg-card p-8 text-center">
          Application status: <strong className="capitalize">{status}</strong>.
          {status === "pending"
            ? " Please wait for admin review — you cannot submit another application while one is pending."
            : " You are an approved seller. You can manage listings from your seller dashboard."}
        </p>
      ) : (
        <>
          {status === "rejected" && (
            <p className="mt-8 rounded-2xl border border-destructive/40 bg-destructive/10 p-6 text-center">
              Your previous seller application was <strong>rejected</strong>.
              You can submit a new application below — it will be reviewed again
              by an admin.
            </p>
          )}
          <form
            onSubmit={submit}
            className="mt-8 space-y-4 rounded-2xl border bg-card p-6"
          >
            <div className="space-y-1.5">
              <Label htmlFor="bn">Business Name</Label>
              <Input
                id="bn"
                required
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                placeholder="e.g. Rahman Electronics"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="bd">Business Description</Label>
              <textarea
                id="bd"
                required
                rows={4}
                value={businessDescription}
                onChange={(e) => setBusinessDescription(e.target.value)}
                placeholder="What do you sell, and where?"
                className="w-full rounded-md border bg-background px-3 py-2 text-sm"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="nid">
                NID / Document Image (optional upload)
              </Label>
              <Input
                id="nid"
                type="file"
                accept="image/*"
                onChange={(e) => setDocFile(e.target.files?.[0] ?? null)}
              />
            </div>
            <Button type="submit" disabled={loading} className="w-full">
              {loading
                ? "Submitting…"
                : status === "rejected"
                  ? "Submit New Seller Application"
                  : "Submit Seller Application"}
            </Button>
          </form>
        </>
      )}
    </div>
  );
}
