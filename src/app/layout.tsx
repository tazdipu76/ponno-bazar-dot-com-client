import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Toaster } from "react-hot-toast";

import "./globals.css";
import AiAssistant from "@/components/AiAssistant";
import Footer from "@/components/shared/footer/Footer";
import Navbar from "@/components/shared/header/Navbar";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Ponno-Bazar.com — Community Buy & Sell Marketplace",
  description:
    "Ponno-Bazar.com is a community marketplace to buy and sell products from verified sellers across Bangladesh, with secure Stripe payments.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="flex min-h-full flex-col bg-background text-foreground">
        <Navbar />
        <main className="flex-1">{children}</main>
        <Footer />
        <AiAssistant />
        <Toaster
          position="top-right"
          containerStyle={{ maxWidth: "min(24rem, calc(100vw - 2rem))" }}
          toastOptions={{ duration: 3500 }}
        />
      </body>
    </html>
  );
}
