"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Pencil, Plus, Star, Trash2, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/toast";

export interface TestimonialRow {
  id: string;
  customerName: string;
  cityOrService: string | null;
  quote: string;
  rating: number;
  status: "draft" | "published" | "archived";
}

export function TestimonialsManager({
  items,
}: {
  items: TestimonialRow[];
}) {
  const router = useRouter();
  const { toast } = useToast();

  const [creating, setCreating] = React.useState(false);
  const [editing, setEditing] = React.useState<TestimonialRow | null>(null);
  const [customerName, setCustomerName] = React.useState("");
  const [cityOrService, setCityOrService] = React.useState("");
  const [quote, setQuote] = React.useState("");
  const [rating, setRating] = React.useState("5");
  const [status, setStatus] =
    React.useState<TestimonialRow["status"]>("published");
  const [saving, setSaving] = React.useState(false);
  const [deletingId, setDeletingId] = React.useState<string | null>(null);

  function openCreate() {
    setEditing(null);
    setCreating(true);
    setCustomerName("");
    setCityOrService("");
    setQuote("");
    setRating("5");
    setStatus("published");
  }

  function openEdit(item: TestimonialRow) {
    setCreating(false);
    setEditing(item);
    setCustomerName(item.customerName);
    setCityOrService(item.cityOrService ?? "");
    setQuote(item.quote);
    setRating(String(item.rating));
    setStatus(item.status);
  }

  function closeForm() {
    setCreating(false);
    setEditing(null);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const url = editing
        ? `/api/admin/testimonials/${editing.id}`
        : "/api/admin/testimonials";
      const method = editing ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName,
          cityOrService,
          quote,
          rating: Number(rating) || 5,
          status,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        toast({
          title: data.error ?? "Failed to save testimonial",
          tone: "error",
        });
        return;
      }

      toast({
        title: editing ? "Testimonial updated" : "Testimonial added",
        tone: "success",
      });
      closeForm();
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(item: TestimonialRow) {
    if (
      !window.confirm(
        `Remove testimonial by "${item.customerName}" permanently?`,
      )
    ) {
      return;
    }
    setDeletingId(item.id);
    try {
      const res = await fetch(`/api/admin/testimonials/${item.id}`, {
        method: "DELETE",
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        toast({
          title: "Could not remove testimonial",
          description: data.error ?? "Unable to remove testimonial.",
          tone: "error",
        });
        return;
      }
      if (editing?.id === item.id) closeForm();
      toast({
        title: "Testimonial removed",
        description: `Removed testimonial by ${item.customerName}.`,
        tone: "success",
      });
      router.refresh();
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-heading text-[1.125rem] font-bold text-ink-900">
            Testimonials ({items.length})
          </h2>
          <p className="mt-0.5 text-[0.875rem] text-ink-500">
            Add, edit, or remove customer testimonials stored in{" "}
            <code>testimonials</code>.
          </p>
        </div>
        <Button type="button" onClick={openCreate}>
          <Plus className="size-4" />
          Add testimonial
        </Button>
      </div>

      {creating || editing ? (
        <form
          onSubmit={handleSave}
          className="rounded-[var(--radius-lg)] border border-brand-200 bg-white p-5 sm:p-6 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="font-heading text-[1rem] font-bold text-ink-900">
              {editing
                ? `Edit: ${editing.customerName}`
                : "Add testimonial"}
            </h3>
            <button
              type="button"
              onClick={closeForm}
              className="rounded p-1 text-ink-400 hover:bg-canvas-2 hover:text-ink-700"
              aria-label="Close form"
            >
              <X className="size-4" />
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1">
              <label className="block text-[0.8125rem] font-medium text-ink-700">
                Customer name
              </label>
              <Input
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                required
              />
            </div>

            <div className="space-y-1">
              <label className="block text-[0.8125rem] font-medium text-ink-700">
                City / Service
              </label>
              <Input
                value={cityOrService}
                onChange={(e) => setCityOrService(e.target.value)}
                placeholder="e.g. Bengaluru · AC Repair"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <label className="block text-[0.8125rem] font-medium text-ink-700">
                  Rating
                </label>
                <Select
                  value={rating}
                  onChange={(e) => setRating(e.target.value)}
                  className="h-10 text-[0.875rem]"
                >
                  <option value="5">5 ★</option>
                  <option value="4">4 ★</option>
                  <option value="3">3 ★</option>
                  <option value="2">2 ★</option>
                  <option value="1">1 ★</option>
                </Select>
              </div>
              <div className="space-y-1">
                <label className="block text-[0.8125rem] font-medium text-ink-700">
                  Status
                </label>
                <Select
                  value={status}
                  onChange={(e) =>
                    setStatus(e.target.value as TestimonialRow["status"])
                  }
                  className="h-10 text-[0.875rem]"
                >
                  <option value="published">Published</option>
                  <option value="draft">Draft</option>
                  <option value="archived">Archived</option>
                </Select>
              </div>
            </div>
          </div>

          <div className="space-y-1">
            <label className="block text-[0.8125rem] font-medium text-ink-700">
              Testimonial quote
            </label>
            <Textarea
              rows={3}
              value={quote}
              onChange={(e) => setQuote(e.target.value)}
              required
            />
          </div>

          <div className="flex gap-3">
            <Button type="submit" disabled={saving}>
              {saving
                ? "Saving..."
                : editing
                  ? "Save changes"
                  : "Create testimonial"}
            </Button>
            <Button type="button" variant="secondary" onClick={closeForm}>
              Cancel
            </Button>
          </div>
        </form>
      ) : null}

      <ul className="space-y-2.5">
        {items.map((item) => (
          <li
            key={item.id}
            className="flex flex-wrap items-center justify-between gap-4 rounded-[var(--radius-lg)] border border-line bg-white p-4"
          >
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex items-center gap-2">
                <p className="truncate text-[0.9375rem] font-semibold text-ink-900">
                  {item.customerName}
                </p>
                <span className="inline-flex items-center gap-0.5 text-[0.75rem] font-semibold text-amber-600">
                  <Star className="size-3.5 fill-current" />
                  {item.rating}
                </span>
              </div>
              {item.cityOrService ? (
                <p className="text-[0.75rem] text-ink-400">
                  {item.cityOrService}
                </p>
              ) : null}
              <p className="line-clamp-2 text-[0.8125rem] text-ink-600">
                “{item.quote}”
              </p>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <Badge
                variant={item.status === "published" ? "success" : "neutral"}
                size="sm"
              >
                {item.status}
              </Badge>
              <button
                type="button"
                onClick={() => openEdit(item)}
                className="inline-flex items-center gap-1 text-[0.8125rem] font-semibold text-brand-700 hover:text-brand-800"
              >
                <Pencil className="size-3.5" />
                Edit
              </button>
              <button
                type="button"
                disabled={deletingId === item.id}
                onClick={() => void handleDelete(item)}
                className="inline-flex items-center gap-1 text-[0.8125rem] font-semibold text-danger-600 hover:text-danger-700 disabled:opacity-50"
              >
                <Trash2 className="size-3.5" />
                {deletingId === item.id ? "Removing..." : "Remove"}
              </button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
