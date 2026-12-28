import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { ensureMongoConnected } from "@/lib/mongo";
import ListingDetailClient from "./ListingDetailClient";

export default async function ListingDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  await ensureMongoConnected().catch(() => undefined);
  const session = await auth.api
    .getSession({ headers: await headers() })
    .catch(() => null);
  const user = session?.user as
    | { id?: string; name?: string; role?: string; isBlocked?: boolean }
    | undefined;
  return (
    <ListingDetailClient
      id={id}
      initialUser={
        user && !user.isBlocked
          ? { id: user.id, name: user.name, role: user.role }
          : null
      }
    />
  );
}
