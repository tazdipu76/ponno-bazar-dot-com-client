import { Loader2 } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";
import LoginForm from "@/components/auth/loginForm";

export const metadata: Metadata = {
  title: "Ponno-Bazar.com | Login",
  description:
    "Sign in to Ponno-Bazar.com to buy, sell, track orders, and manage your marketplace account.",
};

const LoginPage = () => {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
};

export default LoginPage;
