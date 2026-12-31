"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Calendar, Pencil, Plus, Trash2, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DatePicker } from "@/components/ui/date-picker";
import { Input, Select } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";

export interface BookingSlotRow {
  id: string;
  locationId: string;
  city: string;
  slotDate: string;
  slotTime: string;
  capacity: number;
  bookedCount: number;
  isActive: boolean;
}

export interface LocationOption {
  id: string;
  city: string;
}

const WEEKDAYS = [
  { day: 1, label: "Mon" },
  { day: 2, label: "Tue" },
  { day: 3, label: "Wed" },
  { day: 4, label: "Thu" },
  { day: 5, label: "Fri" },
  { day: 6, label: "Sat" },
  { day: 0, label: "Sun" },
];

const DEFAULT_TIMES = ["09:00", "11:00", "13:00", "15:00", "17:00"];

function getDayLabel(dateStr: string) {
  const dt = new Date(`${dateStr}T00:00:00Z`);
  return dt.toLocaleDateString("en-IN", { weekday: "short", timeZone: "UTC" });
}

export function BookingSlotsManager({
  slots,
  locations,
}: {
  slots: BookingSlotRow[];
  locations: LocationOption[];
}) {
  const router = useRouter();
  const { toast } = useToast();

  const [cityFilter, setCityFilter] = React.useState("all");
  const [dateFilter, setDateFilter] = React.useState("");

  // Create/generate form
  const [creating, setCreating] = React.useState(false);
  const [locationId, setLocationId] = React.useState(locations[0]?.id ?? "");
  const [startDate, setStartDate] = React.useState(
    () => new Date().toISOString().slice(0, 10),
  );
  const [endDate, setEndDate] = React.useState(
    () => new Date().toISOString().slice(0, 10),
  );
  const [daysOfWeek, setDaysOfWeek] = React.useState<number[]>([
    1, 2, 3, 4, 5, 6, 0,
  ]);
  const [timesInput, setTimesInput] = React.useState(DEFAULT_TIMES.join(", "));
  const [capacity, setCapacity] = React.useState("4");
  const [isActive, setIsActive] = React.useState(true);
  const [saving, setSaving] = React.useState(false);

  // Edit single slot form
  const [editing, setEditing] = React.useState<BookingSlotRow | null>(null);
  const [editDate, setEditDate] = React.useState("");
  const [editTime, setEditTime] = React.useState("");
  const [editCapacity, setEditCapacity] = React.useState("4");
  const [editActive, setEditActive] = React.useState(true);
  const [deletingId, setDeletingId] = React.useState<string | null>(null);

  function toggleDay(day: number) {
    setDaysOfWeek((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day],
    );
  }

  function openEdit(slot: BookingSlotRow) {
    setCreating(false);
    setEditing(slot);
    setEditDate(slot.slotDate);
    setEditTime(slot.slotTime);
    setEditCapacity(String(slot.capacity));
    setEditActive(slot.isActive);
  }

  async function handleGenerate(e: React.FormEvent) {
    e.preventDefault();
    const slotTimes = timesInput
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    setSaving(true);
    try {
      const res = await fetch("/api/admin/booking-slots", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          locationId,
          startDate,
          endDate: endDate || startDate,
          daysOfWeek,
          slotTimes,
          capacity: Number(capacity) || 4,
          isActive,
        }),
      });
      const data = (await res.json()) as { message?: string; error?: string };
      if (!res.ok) {
        toast({
          title: "Could not save slots",
          description: data.error ?? "Invalid slot configuration.",
          tone: "error",
        });
        return;
      }

      toast({
        title: "Booking slots updated",
        description: data.message,
        tone: "success",
      });
      setCreating(false);
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  async function handleUpdateSlot(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/booking-slots/${editing.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slotDate: editDate,
          slotTime: editTime,
          capacity: Number(editCapacity) || 1,
          isActive: editActive,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        toast({
          title: "Update failed",
          description: data.error ?? "Unable to update slot.",
          tone: "error",
        });
        return;
      }

      toast({ title: "Slot updated", tone: "success" });
      setEditing(null);
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(slot: BookingSlotRow) {
    if (
      !window.confirm(
        `Remove slot ${slot.slotDate} ${slot.slotTime} (${slot.city})?`,
      )
    ) {
      return;
    }
    setDeletingId(slot.id);
    try {
      const res = await fetch(`/api/admin/booking-slots/${slot.id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        toast({ title: "Could not remove slot", tone: "error" });
        return;
      }
      if (editing?.id === slot.id) setEditing(null);
      toast({ title: "Booking slot removed", tone: "success" });
      router.refresh();
    } finally {
      setDeletingId(null);
    }
  }

  const filtered = slots.filter((s) => {
    if (cityFilter !== "all" && s.locationId !== cityFilter) return false;
    if (dateFilter && s.slotDate !== dateFilter) return false;
    return true;
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-heading text-[1.125rem] font-bold text-ink-900">
            Booking Slots ({filtered.length} of {slots.length})
          </h2>
          <p className="mt-0.5 text-[0.875rem] text-ink-500">
            Configure which dates, days of the week, and time slots are
            available for customer bookings.
          </p>
        </div>
        <Button
          type="button"
          onClick={() => {
            setEditing(null);
            setCreating((v) => !v);
          }}
        >
          <Plus className="size-4" />
          Add / Generate slots
        </Button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 rounded-[var(--radius-lg)] border border-line bg-white p-4">
        <div className="w-48">
          <Select
            aria-label="Filter by city"
            value={cityFilter}
            onChange={(e) => setCityFilter(e.target.value)}
            className="h-10 text-[0.875rem]"
          >
            <option value="all">All cities</option>
            {locations.map((loc) => (
              <option key={loc.id} value={loc.id}>
                {loc.city}
              </option>
            ))}
          </Select>
        </div>

        <div className="flex items-center gap-2">
          <div className="w-48">
            <DatePicker
              value={dateFilter}
              onValueChange={setDateFilter}
              placeholder="Filter by date"
              className="h-10"
            />
          </div>
          {dateFilter ? (
            <button
              type="button"
              onClick={() => setDateFilter("")}
              className="text-[0.8125rem] font-semibold text-brand-700 hover:underline"
            >
              Clear date
            </button>
          ) : null}
        </div>
      </div>

      {/* Add / Generate slots form */}
      {creating ? (
        <form
          onSubmit={handleGenerate}
          className="rounded-[var(--radius-lg)] border border-brand-200 bg-white p-5 sm:p-6 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="font-heading text-[1rem] font-bold text-ink-900">
              Add or generate booking slots
            </h3>
            <button
              type="button"
              onClick={() => setCreating(false)}
              className="rounded p-1 text-ink-400 hover:bg-canvas-2"
            >
              <X className="size-4" />
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-1">
              <label className="block text-[0.8125rem] font-medium text-ink-700">
                City
              </label>
              <Select
                value={locationId}
                onChange={(e) => setLocationId(e.target.value)}
                className="h-10 text-[0.875rem]"
              >
                {locations.map((loc) => (
                  <option key={loc.id} value={loc.id}>
                    {loc.city}
                  </option>
                ))}
              </Select>
            </div>

            <div className="space-y-1">
              <label className="block text-[0.8125rem] font-medium text-ink-700">
                Start date
              </label>
              <DatePicker
                value={startDate}
                onValueChange={setStartDate}
                required
                className="h-10"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-[0.8125rem] font-medium text-ink-700">
                End date
              </label>
              <DatePicker
                value={endDate}
                onValueChange={setEndDate}
                required
                className="h-10"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-[0.8125rem] font-medium text-ink-700">
                Slot capacity
              </label>
              <Input
                type="number"
                min={1}
                max={100}
                value={capacity}
                onChange={(e) => setCapacity(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-[0.8125rem] font-medium text-ink-700">
              Available days of the week
            </label>
            <div className="flex flex-wrap gap-2">
              {WEEKDAYS.map((w) => {
                const selected = daysOfWeek.includes(w.day);
                return (
                  <button
                    key={w.day}
                    type="button"
                    onClick={() => toggleDay(w.day)}
                    className={
                      selected
                        ? "rounded-[var(--radius-md)] bg-brand-700 px-3 py-1.5 text-[0.8125rem] font-semibold text-white"
                        : "rounded-[var(--radius-md)] border border-line bg-canvas-2 px-3 py-1.5 text-[0.8125rem] font-medium text-ink-600"
                    }
                  >
                    {w.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1">
            <label className="block text-[0.8125rem] font-medium text-ink-700">
              Time slots (24-hour HH:MM, comma-separated)
            </label>
            <Input
              value={timesInput}
              onChange={(e) => setTimesInput(e.target.value)}
              placeholder="09:00, 11:00, 13:00, 15:00, 17:00"
              required
            />
          </div>

          <label className="flex items-center gap-2 text-[0.875rem] text-ink-800">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
            />
            Available for booking immediately
          </label>

          <div className="flex gap-3">
            <Button type="submit" disabled={saving}>
              {saving ? "Generating..." : "Save slots"}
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

      {/* Edit single slot form */}
      {editing ? (
        <form
          onSubmit={handleUpdateSlot}
          className="rounded-[var(--radius-lg)] border border-brand-200 bg-white p-5 sm:p-6 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="font-heading text-[1rem] font-bold text-ink-900">
              Edit slot ({editing.city})
            </h3>
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="rounded p-1 text-ink-400 hover:bg-canvas-2"
            >
              <X className="size-4" />
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1">
              <label className="block text-[0.8125rem] font-medium text-ink-700">
                Date
              </label>
              <DatePicker
                value={editDate}
                onValueChange={setEditDate}
                required
                className="h-10"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-[0.8125rem] font-medium text-ink-700">
                Time (HH:MM)
              </label>
              <Input
                value={editTime}
                onChange={(e) => setEditTime(e.target.value)}
                required
              />
            </div>

            <div className="space-y-1">
              <label className="block text-[0.8125rem] font-medium text-ink-700">
                Capacity
              </label>
              <Input
                type="number"
                min={1}
                max={100}
                value={editCapacity}
                onChange={(e) => setEditCapacity(e.target.value)}
                required
              />
            </div>
          </div>

          <label className="flex items-center gap-2 text-[0.875rem] text-ink-800">
            <input
              type="checkbox"
              checked={editActive}
              onChange={(e) => setEditActive(e.target.checked)}
            />
            Active (bookable)
          </label>

          <div className="flex gap-3">
            <Button type="submit" disabled={saving}>
              {saving ? "Saving..." : "Update slot"}
            </Button>
            <Button
              type="button"
              variant="secondary"
              onClick={() => setEditing(null)}
            >
              Cancel
            </Button>
          </div>
        </form>
      ) : null}

      {/* Slots table */}
      <div className="overflow-hidden rounded-[var(--radius-lg)] border border-line bg-white">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[48rem] text-left">
            <thead>
              <tr className="border-b border-line bg-canvas-2">
                <th className="px-4 py-3 text-[0.75rem] font-bold uppercase tracking-[0.06em] text-ink-500">
                  City
                </th>
                <th className="px-4 py-3 text-[0.75rem] font-bold uppercase tracking-[0.06em] text-ink-500">
                  Date & Day
                </th>
                <th className="px-4 py-3 text-[0.75rem] font-bold uppercase tracking-[0.06em] text-ink-500">
                  Time
                </th>
                <th className="px-4 py-3 text-right text-[0.75rem] font-bold uppercase tracking-[0.06em] text-ink-500">
                  Booked / Cap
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
              {filtered.slice(0, 150).map((slot) => (
                <tr key={slot.id} className="hover:bg-canvas-2/60">
                  <td className="px-4 py-3 text-[0.875rem] font-semibold text-ink-900">
                    {slot.city}
                  </td>
                  <td className="px-4 py-3 text-[0.875rem] text-ink-700">
                    {slot.slotDate}{" "}
                    <span className="text-ink-400">
                      ({getDayLabel(slot.slotDate)})
                    </span>
                  </td>
                  <td className="px-4 py-3 font-mono text-[0.8125rem] text-ink-800">
                    {slot.slotTime}
                  </td>
                  <td className="px-4 py-3 text-right text-[0.875rem] text-ink-700 tabular">
                    {slot.bookedCount} / {slot.capacity}
                  </td>
                  <td className="px-4 py-3">
                    <Badge
                      variant={slot.isActive ? "success" : "neutral"}
                      size="sm"
                    >
                      {slot.isActive ? "Available" : "Disabled"}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => openEdit(slot)}
                        className="inline-flex items-center gap-1 text-[0.8125rem] font-semibold text-brand-700 hover:text-brand-800"
                      >
                        <Pencil className="size-3.5" />
                        Edit
                      </button>
                      <button
                        type="button"
                        disabled={deletingId === slot.id}
                        onClick={() => void handleDelete(slot)}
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
