"use client";

import { Mail, MapPin, Phone, Store } from "lucide-react";
import Link from "next/link";
import {
  FaFacebookF,
  FaInstagram,
  FaXTwitter,
  FaYoutube,
} from "react-icons/fa6";

export default function Footer() {
  const year = new Date().getFullYear();
  return (
    <footer className="border-t bg-card">
      <div className="mx-auto grid w-full max-w-7xl gap-10 px-4 py-12 sm:grid-cols-2 sm:px-6 lg:grid-cols-5 lg:px-8">
        <div>
          <Link
            href="/"
            className="flex items-center gap-2 text-xl font-extrabold"
          >
            <span className="bg-brand-gradient flex h-9 w-9 items-center justify-center rounded-full text-white">
              <Store className="h-5 w-5" />
            </span>
            Ponno<span className="text-primary">-Bazar.com</span>
          </Link>
          <p className="mt-3 text-sm text-muted-foreground">
            A community buy &amp; sell marketplace. Verified sellers, moderated
            listings, secure payments.
          </p>
          <div className="mt-4 flex gap-2">
            {[
              {
                Icon: FaFacebookF,
                label: "Facebook",
                href: "https://facebook.com",
              },
              { Icon: FaXTwitter, label: "X (Twitter)", href: "https://x.com" },
              {
                Icon: FaInstagram,
                label: "Instagram",
                href: "https://instagram.com",
              },
              {
                Icon: FaYoutube,
                label: "YouTube",
                href: "https://youtube.com",
              },
            ].map(({ Icon, label, href }) => (
              <a
                key={label}
                href={href}
                target="_blank"
                rel="noreferrer"
                aria-label={label}
                className="flex h-9 w-9 items-center justify-center rounded-full border hover:bg-muted hover:text-primary"
              >
                <Icon className="h-4 w-4" />
              </a>
            ))}
          </div>
        </div>
        <div>
          <h3 className="font-bold">Explore</h3>
          <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
            <li>
              <Link href="/" className="hover:text-primary">
                Home
              </Link>
            </li>
            <li>
              <Link href="/listings" className="hover:text-primary">
                Browse Listings
              </Link>
            </li>
            <li>
              <Link href="/categories" className="hover:text-primary">
                Categories
              </Link>
            </li>
            <li>
              <Link href="/about" className="hover:text-primary">
                About Us
              </Link>
            </li>
            <li>
              <Link href="/contact" className="hover:text-primary">
                Contact
              </Link>
            </li>
          </ul>
        </div>
        <div>
          <h3 className="font-bold">Account</h3>
          <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
            <li>
              <Link href="/signup" className="hover:text-primary">
                Sign Up
              </Link>
            </li>
            <li>
              <Link href="/login" className="hover:text-primary">
                Sign In
              </Link>
            </li>
            <li>
              <Link href="/become-seller" className="hover:text-primary">
                Become a Seller
              </Link>
            </li>
            <li>
              <Link href="/dashboard/user" className="hover:text-primary">
                Buyer Dashboard
              </Link>
            </li>
            <li>
              <Link href="/dashboard/seller" className="hover:text-primary">
                Seller Dashboard
              </Link>
            </li>
          </ul>
        </div>
        <div>
          <h3 className="font-bold">Company</h3>
          <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
            <li>
              <Link href="/about" className="hover:text-primary">
                About Us
              </Link>
            </li>
            <li>
              <Link href="/contact" className="hover:text-primary">
                Contact
              </Link>
            </li>
            <li>
              <Link href="/terms" className="hover:text-primary">
                Terms of Use
              </Link>
            </li>
            <li>
              <span>Buy &amp; sell responsibly; listings are moderated.</span>
            </li>
          </ul>
        </div>
        <div>
          <h3 className="font-bold">Contact</h3>
          <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
            <li className="flex items-center gap-2">
              <MapPin className="h-4 w-4 shrink-0" /> Dhaka, Bangladesh
            </li>
            <li className="flex items-center gap-2">
              <Phone className="h-4 w-4 shrink-0" /> +880 1234-567890
            </li>
            <li className="flex items-center gap-2">
              <Mail className="h-4 w-4 shrink-0" /> support@ponno-bazar.example
            </li>
          </ul>
          <p className="mt-4 text-sm font-semibold">Newsletter</p>
          <form
            className="mt-2 flex gap-2"
            onSubmit={(e) => e.preventDefault()}
          >
            <input
              type="email"
              required
              placeholder="Email for deals"
              className="h-9 min-w-0 flex-1 rounded-lg border bg-background px-3 text-sm"
            />
            <button
              type="submit"
              className="h-9 rounded-lg bg-primary px-3 text-sm font-semibold text-primary-foreground"
            >
              Join
            </button>
          </form>
        </div>
      </div>
      <div className="border-t py-4 text-center text-sm text-muted-foreground">
        © {year} Ponno-Bazar.com. All rights reserved.
      </div>
    </footer>
  );
}
