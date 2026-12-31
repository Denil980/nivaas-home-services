"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Plus, ShieldCheck, UserX, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import { formatDate } from "@/lib/utils";

export interface AdminUserRow {
  id: string;
  fullName: string;
  email: string | null;
  phone: string | null;
  role: string;
  isActive: boolean;
  lastLoginAt: Date | string | null;
  createdAt: Date | string;
}

const ROLE_LABELS: Record<string, string> = {
  super_admin: "Super Admin",
  admin: "Admin",
  operations: "Operations",
  support: "Support",
};

export function AdminsManager({
  admins,
  currentUserId,
  isSuperAdmin,
}: {
  admins: AdminUserRow[];
  currentUserId: string;
  isSuperAdmin: boolean;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [creating, setCreating] = React.useState(false);
  const [fullName, setFullName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [role, setRole] = React.useState<
    "admin" | "operations" | "support" | "super_admin"
  >("admin");
  const [saving, setSaving] = React.useState(false);
  const [busyId, setBusyId] = React.useState<string | null>(null);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/admin/admins", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullName, email, phone, role }),
      });
      const data = (await res.json()) as { message?: string; error?: string };
      if (!res.ok) {
        toast({
          title: "Could not add admin",
          description: data.error ?? "Unable to save admin.",
          tone: "error",
        });
        return;
      }

      toast({
        title: "Admin access saved",
        description: data.message,
        tone: "success",
      });
      setCreating(false);
      setFullName("");
      setEmail("");
      setPhone("");
      setRole("admin");
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  async function updateAdmin(
    id: string,
    payload: { role?: string; isActive?: boolean },
    successMsg: string,
  ) {
    setBusyId(id);
    try {
      const res = await fetch(`/api/admin/admins/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        toast({
          title: "Update failed",
          description: data.error ?? "Unable to update admin.",
          tone: "error",
        });
        return;
      }
      toast({ title: successMsg, tone: "success" });
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[0.875rem] text-ink-500">
          {admins.length} registered{" "}
          {admins.length === 1 ? "administrator" : "administrators"}.
          {isSuperAdmin
            ? " As a Super Admin, you can add new admins or grant admin access to existing users."
            : " Only a Super Admin can add or modify admin access."}
        </p>

        {isSuperAdmin ? (
          <Button type="button" onClick={() => setCreating((v) => !v)}>
            <Plus className="size-4" />
            Add admin
          </Button>
        ) : null}
      </div>

      {isSuperAdmin && creating ? (
        <form
          onSubmit={handleCreate}
          className="rounded-[var(--radius-lg)] border border-brand-200 bg-white p-5 sm:p-6 space-y-4"
        >
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-heading text-[1.0625rem] font-bold text-ink-900">
                Add new admin or grant admin access
              </h2>
              <p className="mt-0.5 text-[0.8125rem] text-ink-500">
                If an account already exists with this email or phone, it will
                be promoted to the selected admin role.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setCreating(false)}
              className="rounded p-1 text-ink-400 hover:bg-canvas-2 hover:text-ink-700"
              aria-label="Close form"
            >
              <X className="size-4" />
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-1">
              <label className="block text-[0.8125rem] font-medium text-ink-700">
                Full name
              </label>
              <Input
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Denil Baby"
                required
              />
            </div>

            <div className="space-y-1">
              <label className="block text-[0.8125rem] font-medium text-ink-700">
                Email address
              </label>
              <Input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="denil@nivaas.example"
                required
              />
            </div>

            <div className="space-y-1">
              <label className="block text-[0.8125rem] font-medium text-ink-700">
                Mobile (optional)
              </label>
              <Input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+919800000099"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-[0.8125rem] font-medium text-ink-700">
                Role
              </label>
              <Select
                value={role}
                onChange={(e) =>
                  setRole(
                    e.target.value as
                      | "admin"
                      | "operations"
                      | "support"
                      | "super_admin",
                  )
                }
                className="h-10 text-[0.875rem]"
              >
                <option value="admin">Admin</option>
                <option value="operations">Operations</option>
                <option value="support">Support</option>
                <option value="super_admin">Super Admin</option>
              </Select>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Button type="submit" disabled={saving}>
              <ShieldCheck className="size-4" />
              {saving ? "Saving..." : "Grant admin access"}
            </Button>
            <Button
              type="button"
              variant="secondary"
              onClick={() => setCreating(false)}
            >
              Cancel
            </Button>
          </div>
        </form>
      ) : null}

      <div className="overflow-hidden rounded-[var(--radius-lg)] border border-line bg-white">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[52rem] text-left">
            <thead>
              <tr className="border-b border-line bg-canvas-2">
                <th className="whitespace-nowrap px-5 py-2.5 text-[0.6875rem] font-bold uppercase tracking-[0.08em] text-ink-400">
                  Admin
                </th>
                <th className="whitespace-nowrap px-5 py-2.5 text-[0.6875rem] font-bold uppercase tracking-[0.08em] text-ink-400">
                  Contact
                </th>
                <th className="whitespace-nowrap px-5 py-2.5 text-[0.6875rem] font-bold uppercase tracking-[0.08em] text-ink-400">
                  Role
                </th>
                <th className="whitespace-nowrap px-5 py-2.5 text-[0.6875rem] font-bold uppercase tracking-[0.08em] text-ink-400">
                  Status
                </th>
                <th className="whitespace-nowrap px-5 py-2.5 text-right text-[0.6875rem] font-bold uppercase tracking-[0.08em] text-ink-400">
                  Joined
                </th>
                {isSuperAdmin ? (
                  <th className="whitespace-nowrap px-5 py-2.5 text-right text-[0.6875rem] font-bold uppercase tracking-[0.08em] text-ink-400">
                    Actions
                  </th>
                ) : null}
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {admins.map((admin) => {
                const isSelf = admin.id === currentUserId;
                return (
                  <tr
                    key={admin.id}
                    className="transition-colors duration-150 hover:bg-canvas-2/60"
                  >
                    <td className="px-5 py-3.5 align-middle">
                      <div className="flex items-center gap-2.5">
                        <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-brand-50 text-[0.75rem] font-bold text-brand-700">
                          {admin.fullName.charAt(0).toUpperCase()}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-[0.875rem] font-semibold text-ink-900">
                            {admin.fullName}
                            {isSelf ? (
                              <span className="ml-1.5 text-[0.75rem] font-normal text-ink-400">
                                (You)
                              </span>
                            ) : null}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 align-middle">
                      <p className="text-[0.8125rem] text-ink-700">
                        {admin.email ?? "—"}
                      </p>
                      <p className="text-[0.75rem] text-ink-400">
                        {admin.phone ?? "—"}
                      </p>
                    </td>
                    <td className="px-5 py-3.5 align-middle">
                      {isSuperAdmin && !isSelf ? (
                        <div className="w-36">
                          <Select
                            aria-label={`Role for ${admin.fullName}`}
                            value={admin.role}
                            disabled={busyId === admin.id}
                            onChange={(e) =>
                              void updateAdmin(
                                admin.id,
                                { role: e.target.value },
                                `Updated ${admin.fullName}'s role`,
                              )
                            }
                            className="h-8 rounded-[var(--radius-sm)] text-[0.8125rem]"
                          >
                            <option value="super_admin">Super Admin</option>
                            <option value="admin">Admin</option>
                            <option value="operations">Operations</option>
                            <option value="support">Support</option>
                          </Select>
                        </div>
                      ) : (
                        <Badge
                          variant={
                            admin.role === "super_admin" ? "brand" : "neutral"
                          }
                          size="sm"
                        >
                          {ROLE_LABELS[admin.role] ?? admin.role}
                        </Badge>
                      )}
                    </td>
                    <td className="px-5 py-3.5 align-middle">
                      <Badge
                        variant={admin.isActive ? "success" : "danger"}
                        size="sm"
                      >
                        {admin.isActive ? "Active" : "Inactive"}
                      </Badge>
                    </td>
                    <td className="px-5 py-3.5 align-middle text-right text-[0.8125rem] text-ink-500">
                      {formatDate(admin.createdAt)}
                    </td>
                    {isSuperAdmin ? (
                      <td className="px-5 py-3.5 align-middle text-right">
                        {isSelf ? (
                          <span className="text-[0.75rem] text-ink-400">—</span>
                        ) : (
                          <button
                            type="button"
                            disabled={busyId === admin.id}
                            onClick={() => {
                              if (
                                window.confirm(
                                  `Revoke admin access for ${admin.fullName}?`,
                                )
                              ) {
                                void updateAdmin(
                                  admin.id,
                                  { role: "customer" },
                                  `Revoked admin access for ${admin.fullName}`,
                                );
                              }
                            }}
                            className="inline-flex items-center gap-1 text-[0.8125rem] font-semibold text-danger-600 hover:text-danger-700 disabled:opacity-50"
                          >
                            <UserX className="size-3.5" />
                            Revoke
                          </button>
                        )}
                      </td>
                    ) : null}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
