"use client";
import { useState } from "react";
import toast from "react-hot-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
export default function ContactPage() {
  const [sent, setSent] = useState(false);
  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-14 sm:px-6">
      <h1 className="text-fluid-h1 font-extrabold">Contact Us</h1>
      <p className="mt-3 text-muted-foreground">
        Dhaka, Bangladesh · support@ponno-bazar.example · +880 1234-567890
      </p>
      {sent ? (
        <p className="mt-8 rounded-2xl border bg-card p-8 text-center font-semibold">
          Thanks — your message has been noted. We will reply by email soon.
        </p>
      ) : (
        <form
          className="mt-8 space-y-4 rounded-2xl border bg-card p-6"
          onSubmit={(e) => {
            e.preventDefault();
            setSent(true);
            toast.success("Message sent");
          }}
        >
          <div className="space-y-1.5">
            <Label htmlFor="n">Name</Label>
            <Input id="n" required />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="e">Email</Label>
            <Input id="e" type="email" required />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="m">Message</Label>
            <textarea
              id="m"
              required
              rows={5}
              className="w-full rounded-md border bg-background px-3 py-2 text-sm"
            />
          </div>
          <Button type="submit" className="w-full">
            Send Message
          </Button>
        </form>
      )}
    </div>
  );
}
