"use client";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import AdminShell from "@/components/AdminShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { type AdminUser, apiFetch, jsonInit } from "@/lib/api";

export default function AdminUsersPage() {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [role, setRole] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 400);
    return () => clearTimeout(t);
  }, [search]);
  const load = () => {
    const qs = new URLSearchParams();
    if (debouncedSearch) qs.set("search", debouncedSearch);
    if (role !== "all") qs.set("role", role);
    setLoading(true);
    apiFetch<{ users: AdminUser[] }>(`/api/users/admin/list?${qs}&limit=50`)
      .then((d) => {
        setUsers(d.users);
        setError("");
      })
      .catch((e) => {
        setError(e instanceof Error ? e.message : "Failed to load users");
        toast.error(e.message);
      })
      .finally(() => setLoading(false));
  };
  useEffect(load, [role, debouncedSearch]); // eslint-disable-line
  const [_pendingBlock, setPendingBlock] = useState<AdminUser | null>(null);
  const [_blocking, _setBlocking] = useState(false);
  const block = async (u: AdminUser) => {
    try {
      await apiFetch(
        `/api/users/admin/${u._id}/block`,
        jsonInit("PATCH", { isBlocked: !u.isBlocked }),
      );
      toast.success(u.isBlocked ? "Unblocked" : "Blocked");
      load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed");
    }
  };

  const promote = async (u: AdminUser) => {
    try {
      await apiFetch(
        `/api/users/admin/${u._id}/role`,
        jsonInit("PATCH", { role: "seller" }),
      );
      toast.success("Promoted to seller (pending)");
      load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed");
    }
  };
  return (
    <AdminShell title="Users">
      <div className="flex flex-wrap gap-2">
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search name/email…"
          className="max-w-xs"
        />
        <Button variant="outline" onClick={() => setDebouncedSearch(search)}>
          Search
        </Button>
        <select
          value={role}
          onChange={(e) => setRole(e.target.value)}
          className="h-10 rounded-md border bg-background px-3 text-sm"
        >
          <option value="all">All roles</option>
          <option value="user">User</option>
          <option value="seller">Seller</option>
          <option value="admin">Admin</option>
        </select>
      </div>
      {error && (
        <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl border border-destructive/40 bg-destructive/10 p-4 text-destructive">
          <span className="flex-1">{error}</span>
          <Button size="sm" variant="outline" onClick={load} disabled={loading}>
            Retry
          </Button>
        </div>
      )}
      {loading && users.length === 0 && (
        <p className="mt-4 text-muted-foreground">Loading users…</p>
      )}
      {!loading && !error && users.length === 0 && (
        <p className="mt-4 rounded-2xl border border-dashed bg-card p-8 text-center text-muted-foreground">
          No users found.
        </p>
      )}
      <div className="mt-4 space-y-2">
        {users.map((u) => (
          <article
            key={u._id}
            className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border bg-card p-4"
          >
            <span>
              <span className="block font-bold">
                {u.name}{" "}
                <span className="text-xs capitalize text-primary">
                  ({u.role}
                  {u.sellerStatus ? ` · ${u.sellerStatus}` : ""})
                </span>
              </span>
              <span className="text-sm text-muted-foreground">{u.email}</span>
            </span>
            <span className="flex gap-2">
              {u.role === "user" && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => void promote(u)}
                >
                  Promote to Seller
                </Button>
              )}
              <Button
                size="sm"
                variant={u.isBlocked ? "outline" : "destructive"}
                disabled={_blocking}
                onClick={() =>
                  u.isBlocked ? void block(u) : setPendingBlock(u)
                }
              >
                {u.isBlocked ? "Unblock" : "Block"}
              </Button>
            </span>
          </article>
        ))}
      </div>
    </AdminShell>
  );
}
