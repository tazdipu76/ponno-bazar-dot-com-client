"use client";
import DashboardShell from "@/components/DashboardShell";
import ListingForm from "@/components/ListingForm";

const links = [
  { href: "/dashboard/seller", label: "Overview" },
  { href: "/dashboard/seller/listings", label: "My Listings" },
  { href: "/dashboard/seller/listings/create", label: "Create Listing" },
  { href: "/dashboard/seller/sales", label: "My Sales" },
  { href: "/profile", label: "Profile Settings" },
];
export default function CreateListingPage() {
  return (
    <DashboardShell
      title="Create Listing"
      subtitle="New listings start as pending and need admin approval."
      links={links}
    >
      <ListingForm mode="create" />
    </DashboardShell>
  );
}
