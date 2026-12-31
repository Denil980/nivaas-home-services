"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Pencil, Plus, Trash2, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/toast";
import { formatDuration, formatINR } from "@/lib/utils";

export interface AddonRow {
  id: string;
  serviceId: string;
  serviceName: string;
  name: string;
  description: string | null;
  priceMinor: number;
  durationMinutes: number;
  isActive: boolean;
  displayOrder: number;
}

export interface ServiceOption {
  id: string;
  name: string;
}

export function AddonsManager({
  addons,
  services,
}: {
  addons: AddonRow[];
  services: ServiceOption[];
}) {
  const router = useRouter();
  const { toast } = useToast();

  const [serviceFilter, setServiceFilter] = React.useState("all");
  const [creating, setCreating] = React.useState(false);
  const [editing, setEditing] = React.useState<AddonRow | null>(null);

  const [serviceId, setServiceId] = React.useState(services[0]?.id ?? "");
  const [name, setName] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [priceRupees, setPriceRupees] = React.useState("199");
  const [durationMinutes, setDurationMinutes] = React.useState("15");
  const [displayOrder, setDisplayOrder] = React.useState("0");
  const [isActive, setIsActive] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [deletingId, setDeletingId] = React.useState<string | null>(null);

  function openCreate() {
    setEditing(null);
    setCreating(true);
    setServiceId(
      serviceFilter !== "all" ? serviceFilter : (services[0]?.id ?? ""),
    );
    setName("");
    setDescription("");
    setPriceRupees("199");
    setDurationMinutes("15");
    setDisplayOrder("0");
    setIsActive(true);
  }

  function openEdit(addon: AddonRow) {
    setCreating(false);
    setEditing(addon);
    setServiceId(addon.serviceId);
    setName(addon.name);
    setDescription(addon.description ?? "");
    setPriceRupees(String(Math.round(addon.priceMinor / 100)));
    setDurationMinutes(String(addon.durationMinutes));
    setDisplayOrder(String(addon.displayOrder));
    setIsActive(addon.isActive);
  }

  function closeForm() {
    setCreating(false);
    setEditing(null);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        serviceId,
        name,
        description,
        priceMinor: Math.max(0, Math.round(Number(priceRupees || 0) * 100)),
        durationMinutes: Math.max(0, Number(durationMinutes || 0)),
        displayOrder: Math.max(0, Number(displayOrder || 0)),
        isActive,
      };

      const url = editing
        ? `/api/admin/addons/${editing.id}`
        : "/api/admin/addons";
      const method = editing ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        toast({
          title: data.error ?? "Failed to save add-on",
          tone: "error",
        });
        return;
      }

      toast({
        title: editing ? "Service add-on updated" : "Service add-on added",
        tone: "success",
      });
      closeForm();
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(addon: AddonRow) {
    if (!window.confirm(`Remove add-on "${addon.name}" permanently?`)) return;
    setDeletingId(addon.id);
    try {
      const res = await fetch(`/api/admin/addons/${addon.id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        toast({ title: "Could not remove add-on", tone: "error" });
        return;
      }
      if (editing?.id === addon.id) closeForm();
      toast({
        title: "Add-on removed",
        description: `${addon.name} has been deleted.`,
        tone: "success",
      });
      router.refresh();
    } finally {
      setDeletingId(null);
    }
  }

  const filtered =
    serviceFilter === "all"
      ? addons
      : addons.filter((a) => a.serviceId === serviceFilter);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-heading text-[1.125rem] font-bold text-ink-900">
            Service Add-ons ({filtered.length} of {addons.length})
          </h2>
          <p className="mt-0.5 text-[0.875rem] text-ink-500">
            Add, edit, or remove optional add-ons shown during service booking.
          </p>
        </div>
        <Button type="button" onClick={openCreate}>
          <Plus className="size-4" />
          Add service add-on
        </Button>
      </div>

      {/* Filter */}
      <div className="rounded-[var(--radius-lg)] border border-line bg-white p-4">
        <div className="w-full max-w-sm">
          <Select
            aria-label="Filter by service"
            value={serviceFilter}
            onChange={(e) => setServiceFilter(e.target.value)}
            className="h-10 text-[0.875rem]"
          >
            <option value="all">All services</option>
            {services.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </Select>
        </div>
      </div>

      {/* Create / Edit form */}
      {creating || editing ? (
        <form
          onSubmit={handleSave}
          className="rounded-[var(--radius-lg)] border border-brand-200 bg-white p-5 sm:p-6 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="font-heading text-[1rem] font-bold text-ink-900">
              {editing ? `Edit add-on: ${editing.name}` : "Add service add-on"}
            </h3>
            <button
              type="button"
              onClick={closeForm}
              className="rounded p-1 text-ink-400 hover:bg-canvas-2"
            >
              <X className="size-4" />
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-1">
              <label className="block text-[0.8125rem] font-medium text-ink-700">
                Service
              </label>
              <Select
                value={serviceId}
                onChange={(e) => setServiceId(e.target.value)}
                className="h-10 text-[0.875rem]"
              >
                {services.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </Select>
            </div>

            <div className="space-y-1">
              <label className="block text-[0.8125rem] font-medium text-ink-700">
                Add-on name
              </label>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Balcony Jet Wash"
                required
              />
            </div>

            <div className="space-y-1">
              <label className="block text-[0.8125rem] font-medium text-ink-700">
                Price (₹)
              </label>
              <Input
                type="number"
                min={0}
                value={priceRupees}
                onChange={(e) => setPriceRupees(e.target.value)}
                required
              />
            </div>

            <div className="space-y-1">
              <label className="block text-[0.8125rem] font-medium text-ink-700">
                Extra duration (min)
              </label>
              <Input
                type="number"
                min={0}
                max={600}
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="block text-[0.8125rem] font-medium text-ink-700">
              Description
            </label>
            <Textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <div className="flex flex-wrap items-center gap-6">
            <label className="flex items-center gap-2 text-[0.875rem] text-ink-800">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
              />
              Active
            </label>
            <div className="flex items-center gap-2">
              <label className="text-[0.8125rem] text-ink-700">Order:</label>
              <Input
                type="number"
                className="w-20"
                value={displayOrder}
                onChange={(e) => setDisplayOrder(e.target.value)}
              />
            </div>
          </div>

          <div className="flex gap-3">
            <Button type="submit" disabled={saving}>
              {saving
                ? "Saving..."
                : editing
                  ? "Save add-on"
                  : "Create add-on"}
            </Button>
            <Button type="button" variant="secondary" onClick={closeForm}>
              Cancel
            </Button>
          </div>
        </form>
      ) : null}

      {/* Add-ons table */}
      <div className="overflow-hidden rounded-[var(--radius-lg)] border border-line bg-white">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[50rem] text-left">
            <thead>
              <tr className="border-b border-line bg-canvas-2">
                <th className="px-4 py-3 text-[0.75rem] font-bold uppercase tracking-[0.06em] text-ink-500">
                  Add-on
                </th>
                <th className="px-4 py-3 text-[0.75rem] font-bold uppercase tracking-[0.06em] text-ink-500">
                  Service
                </th>
                <th className="px-4 py-3 text-right text-[0.75rem] font-bold uppercase tracking-[0.06em] text-ink-500">
                  Price
                </th>
                <th className="px-4 py-3 text-right text-[0.75rem] font-bold uppercase tracking-[0.06em] text-ink-500">
                  Duration
                </th>
                <th className="px-4 py-3 text-[0.75rem] font-bold uppercase tracking-[0.06em] text-ink-500">
                  Status
                </th>
                <th className="px-4 py-3 text-right text-[0.75rem] font-bold uppercase tracking-[0.06em] text-ink-500">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {filtered.map((addon) => (
                <tr key={addon.id} className="hover:bg-canvas-2/60">
                  <td className="px-4 py-3.5 align-top">
                    <p className="text-[0.875rem] font-semibold text-ink-900">
                      {addon.name}
                    </p>
                    {addon.description ? (
                      <p className="max-w-xs truncate text-[0.75rem] text-ink-400">
                        {addon.description}
                      </p>
                    ) : null}
                  </td>
                  <td className="px-4 py-3.5 align-top text-[0.875rem] text-ink-600">
                    {addon.serviceName}
                  </td>
                  <td className="px-4 py-3.5 align-top text-right text-[0.875rem] font-semibold text-ink-900 tabular">
                    {formatINR(addon.priceMinor)}
                  </td>
                  <td className="px-4 py-3.5 align-top text-right text-[0.8125rem] text-ink-600 tabular">
                    {addon.durationMinutes > 0
                      ? formatDuration(addon.durationMinutes)
                      : "—"}
                  </td>
                  <td className="px-4 py-3.5 align-top">
                    <Badge
                      variant={addon.isActive ? "success" : "neutral"}
                      size="sm"
                    >
                      {addon.isActive ? "Active" : "Disabled"}
                    </Badge>
                  </td>
                  <td className="px-4 py-3.5 align-top text-right">
                    <div className="inline-flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => openEdit(addon)}
                        className="inline-flex items-center gap-1 text-[0.8125rem] font-semibold text-brand-700 hover:text-brand-800"
                      >
                        <Pencil className="size-3.5" />
                        Edit
                      </button>
                      <button
                        type="button"
                        disabled={deletingId === addon.id}
                        onClick={() => void handleDelete(addon)}
                        className="inline-flex items-center gap-1 text-[0.8125rem] font-semibold text-danger-600 hover:text-danger-700 disabled:opacity-50"
                      >
                        <Trash2 className="size-3.5" />
                        Remove
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
