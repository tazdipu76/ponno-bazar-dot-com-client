"use client";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import DashboardShell from "@/components/DashboardShell";
import ListingForm from "@/components/ListingForm";
import { apiFetch, type Listing } from "@/lib/api";

const links = [
  { href: "/dashboard/seller", label: "Overview" },
  { href: "/dashboard/seller/listings", label: "My Listings" },
  { href: "/dashboard/seller/listings/create", label: "Create Listing" },
  { href: "/dashboard/seller/sales", label: "My Sales" },
  { href: "/profile", label: "Profile Settings" },
];
export default function EditListingPage() {
  const { id } = useParams<{ id: string }>();
  const [item, setItem] = useState<Listing | null>(null);
  useEffect(() => {
    apiFetch<{ listing: Listing }>(`/api/listings/mine/${id}`)
      .then((d) => setItem(d.listing))
      .catch(() => {});
  }, [id]);
  return (
    <DashboardShell title="Edit Listing" links={links}>
      {item ? <ListingForm mode="edit" initial={item} /> : <p>Loading…</p>}
    </DashboardShell>
  );
}
