"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ExternalLink, Pencil, Plus, Trash2, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/toast";
import { formatDuration, formatINR } from "@/lib/utils";

export interface AdminServiceItem {
  id: string;
  name: string;
  slug: string;
  categoryId: string;
  categoryName: string;
  pricingModel: "fixed" | "starting_from" | "inspection" | "quotation";
  basePriceMinor: number;
  maxPriceMinor: number | null;
  durationMinutes: number;
  shortDescription: string | null;
  description: string | null;
  inclusions: string[];
  exclusions: string[];
  imageUrl: string | null;
  isActive: boolean;
  isFeatured: boolean;
  ratingCount: number;
  packages: number;
}

export interface CategoryOption {
  id: string;
  name: string;
}

const pricingLabel: Record<string, string> = {
  fixed: "Fixed price",
  starting_from: "Starting from",
  inspection: "Inspection based",
  quotation: "On quotation",
};

export function ServicesManager({
  services,
  categories,
  totalCount,
}: {
  services: AdminServiceItem[];
  categories: CategoryOption[];
  totalCount: number;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [editing, setEditing] = React.useState<AdminServiceItem | null>(null);
  const [creating, setCreating] = React.useState(false);

  const [name, setName] = React.useState("");
  const [categoryId, setCategoryId] = React.useState(categories[0]?.id ?? "");
  const [pricingModel, setPricingModel] =
    React.useState<AdminServiceItem["pricingModel"]>("fixed");
  const [priceRupees, setPriceRupees] = React.useState("499");
  const [maxPriceRupees, setMaxPriceRupees] = React.useState("");
  const [durationMinutes, setDurationMinutes] = React.useState("60");
  const [shortDescription, setShortDescription] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [inclusionsText, setInclusionsText] = React.useState("");
  const [exclusionsText, setExclusionsText] = React.useState("");
  const [imageUrl, setImageUrl] = React.useState("");
  const [isActive, setIsActive] = React.useState(true);
  const [isFeatured, setIsFeatured] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const [deletingId, setDeletingId] = React.useState<string | null>(null);

  function openCreate() {
    setEditing(null);
    setCreating(true);
    setName("");
    setCategoryId(categories[0]?.id ?? "");
    setPricingModel("fixed");
    setPriceRupees("499");
    setMaxPriceRupees("");
    setDurationMinutes("60");
    setShortDescription("");
    setDescription("");
    setInclusionsText("");
    setExclusionsText("");
    setImageUrl("/images/services/photo-1581578731548-c64695cc6952.jpg");
    setIsActive(true);
    setIsFeatured(false);
  }

  function openEdit(service: AdminServiceItem) {
    setCreating(false);
    setEditing(service);
    setName(service.name);
    setCategoryId(service.categoryId);
    setPricingModel(service.pricingModel);
    setPriceRupees(String(Math.round(service.basePriceMinor / 100)));
    setMaxPriceRupees(
      service.maxPriceMinor ? String(Math.round(service.maxPriceMinor / 100)) : "",
    );
    setDurationMinutes(String(service.durationMinutes));
    setShortDescription(service.shortDescription ?? "");
    setDescription(service.description ?? "");
    setInclusionsText((service.inclusions ?? []).join("\n"));
    setExclusionsText((service.exclusions ?? []).join("\n"));
    setImageUrl(service.imageUrl ?? "");
    setIsActive(service.isActive);
    setIsFeatured(service.isFeatured);
  }

  function closeForm() {
    setCreating(false);
    setEditing(null);
  }

  async function handleDelete(service: AdminServiceItem) {
    if (!window.confirm(`Remove "${service.name}" permanently?`)) {
      return;
    }
    setDeletingId(service.id);
    try {
      const res = await fetch(`/api/admin/services/${service.id}`, {
        method: "DELETE",
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        toast({
          title: "Could not remove service",
          description: data.error ?? "Unable to remove service.",
          tone: "error",
        });
        return;
      }
      if (editing?.id === service.id) {
        closeForm();
      }
      toast({
        title: "Service removed",
        description: `${service.name} has been deleted.`,
        tone: "success",
      });
      router.refresh();
    } finally {
      setDeletingId(null);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        name,
        categoryId,
        pricingModel,
        basePriceMinor: Math.max(0, Math.round(Number(priceRupees || 0) * 100)),
        maxPriceMinor: maxPriceRupees.trim()
          ? Math.max(0, Math.round(Number(maxPriceRupees) * 100))
          : null,
        durationMinutes: Math.max(15, Number(durationMinutes || 60)),
        shortDescription,
        description,
        inclusions: inclusionsText
          .split("\n")
          .map((s) => s.trim())
          .filter(Boolean),
        exclusions: exclusionsText
          .split("\n")
          .map((s) => s.trim())
          .filter(Boolean),
        imageUrl,
        isActive,
        isFeatured,
      };

      const url = editing
        ? `/api/admin/services/${editing.id}`
        : "/api/admin/services";
      const method = editing ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        toast({
          title: data.error ?? "Unable to save service",
          tone: "error",
        });
        return;
      }

      toast({
        title: editing ? "Service updated" : "Service added",
        tone: "success",
      });
      closeForm();
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[0.875rem] text-ink-500">
          {services.length} of {totalCount} services. Add new services or edit
          pricing, descriptions, and visibility.
        </p>
        <Button type="button" onClick={openCreate}>
          <Plus className="size-4" />
          Add service
        </Button>
      </div>

      {creating || editing ? (
        <form
          onSubmit={handleSubmit}
          className="rounded-[var(--radius-lg)] border border-brand-200 bg-white p-5 sm:p-6 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-heading text-[1.0625rem] font-bold text-ink-900">
              {editing ? `Edit: ${editing.name}` : "Add new service"}
            </h2>
            <button
              type="button"
              onClick={closeForm}
              className="rounded p-1 text-ink-400 hover:bg-canvas-2 hover:text-ink-700"
              aria-label="Close form"
            >
              <X className="size-4" />
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div className="space-y-1">
              <label className="block text-[0.8125rem] font-medium text-ink-700">
                Service name
              </label>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>

            <div className="space-y-1">
              <label className="block text-[0.8125rem] font-medium text-ink-700">
                Category
              </label>
              <Select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="h-10 text-[0.875rem]"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </Select>
            </div>

            <div className="space-y-1">
              <label className="block text-[0.8125rem] font-medium text-ink-700">
                Pricing model
              </label>
              <Select
                value={pricingModel}
                onChange={(e) =>
                  setPricingModel(
                    e.target.value as AdminServiceItem["pricingModel"],
                  )
                }
                className="h-10 text-[0.875rem]"
              >
                <option value="fixed">Fixed price</option>
                <option value="starting_from">Starting from</option>
                <option value="inspection">Inspection based</option>
                <option value="quotation">On quotation</option>
              </Select>
            </div>

            <div className="space-y-1">
              <label className="block text-[0.8125rem] font-medium text-ink-700">
                Base price (₹)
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
                Max price (₹, optional)
              </label>
              <Input
                type="number"
                min={0}
                value={maxPriceRupees}
                onChange={(e) => setMaxPriceRupees(e.target.value)}
                placeholder="Optional upper range"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-[0.8125rem] font-medium text-ink-700">
                Duration (minutes)
              </label>
              <Input
                type="number"
                min={15}
                max={1440}
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(e.target.value)}
                required
              />
            </div>

            <div className="space-y-1">
              <label className="block text-[0.8125rem] font-medium text-ink-700">
                Image URL
              </label>
              <Input
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="/images/services/photo-..."
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="block text-[0.8125rem] font-medium text-ink-700">
              Short description
            </label>
            <Input
              value={shortDescription}
              onChange={(e) => setShortDescription(e.target.value)}
              placeholder="One-line summary shown on service cards"
            />
          </div>

          <div className="space-y-1">
            <label className="block text-[0.8125rem] font-medium text-ink-700">
              Full description
            </label>
            <Textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1">
              <label className="block text-[0.8125rem] font-medium text-ink-700">
                What is included (one per line)
              </label>
              <Textarea
                rows={3}
                value={inclusionsText}
                onChange={(e) => setInclusionsText(e.target.value)}
                placeholder="Inspection & diagnosis&#10;Standard tools & cleanup"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-[0.8125rem] font-medium text-ink-700">
                What is excluded (one per line)
              </label>
              <Textarea
                rows={3}
                value={exclusionsText}
                onChange={(e) => setExclusionsText(e.target.value)}
                placeholder="Spare parts cost&#10;Major civil work"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-6">
            <label className="flex items-center gap-2 text-[0.875rem] text-ink-800">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
              />
              Active (visible on site)
            </label>
            <label className="flex items-center gap-2 text-[0.875rem] text-ink-800">
              <input
                type="checkbox"
                checked={isFeatured}
                onChange={(e) => setIsFeatured(e.target.checked)}
              />
              Featured on homepage
            </label>
          </div>

          <div className="flex items-center gap-3">
            <Button type="submit" disabled={saving}>
              {saving
                ? "Saving..."
                : editing
                  ? "Save changes"
                  : "Create service"}
            </Button>
            <Button type="button" variant="secondary" onClick={closeForm}>
              Cancel
            </Button>
          </div>
        </form>
      ) : null}

      <div className="overflow-hidden rounded-[var(--radius-lg)] border border-line bg-white">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[56rem] text-left">
            <thead>
              <tr className="border-b border-line bg-canvas-2">
                <th className="px-4 py-3 text-[0.75rem] font-bold uppercase tracking-[0.06em] text-ink-500">
                  Service
                </th>
                <th className="px-4 py-3 text-[0.75rem] font-bold uppercase tracking-[0.06em] text-ink-500">
                  Category
                </th>
                <th className="px-4 py-3 text-[0.75rem] font-bold uppercase tracking-[0.06em] text-ink-500">
                  Pricing
                </th>
                <th className="px-4 py-3 text-right text-[0.75rem] font-bold uppercase tracking-[0.06em] text-ink-500">
                  From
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
              {services.map((service) => (
                <tr
                  key={service.id}
                  className="transition-colors duration-150 hover:bg-canvas-2/60"
                >
                  <td className="px-4 py-3.5 align-top">
                    <p className="text-[0.875rem] font-semibold text-ink-900">
                      {service.name}
                    </p>
                    <p className="text-[0.75rem] text-ink-400">
                      {service.ratingCount > 0
                        ? `${service.ratingCount} ratings`
                        : "No ratings yet"}
                    </p>
                  </td>
                  <td className="px-4 py-3.5 align-top text-[0.875rem] text-ink-600">
                    {service.categoryName}
                  </td>
                  <td className="px-4 py-3.5 align-top text-[0.8125rem] text-ink-600">
                    {pricingLabel[service.pricingModel] ?? service.pricingModel}
                  </td>
                  <td className="px-4 py-3.5 align-top text-right text-[0.875rem] font-semibold text-ink-900 tabular">
                    {formatINR(service.basePriceMinor)}
                  </td>
                  <td className="px-4 py-3.5 align-top text-right text-[0.8125rem] text-ink-600 tabular">
                    {formatDuration(service.durationMinutes)}
                  </td>
                  <td className="px-4 py-3.5 align-top">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge
                        variant={service.isActive ? "success" : "neutral"}
                        size="sm"
                      >
                        {service.isActive ? "Active" : "Disabled"}
                      </Badge>
                      {service.isFeatured ? (
                        <Badge variant="brand" size="sm">
                          Featured
                        </Badge>
                      ) : null}
                    </div>
                  </td>
                  <td className="px-4 py-3.5 align-top text-right">
                    <div className="inline-flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => openEdit(service)}
                        className="inline-flex items-center gap-1 text-[0.8125rem] font-semibold text-brand-700 hover:text-brand-800"
                      >
                        <Pencil className="size-3.5" />
                        Edit
                      </button>
                      <button
                        type="button"
                        disabled={deletingId === service.id}
                        onClick={() => void handleDelete(service)}
                        className="inline-flex items-center gap-1 text-[0.8125rem] font-semibold text-danger-600 hover:text-danger-700 disabled:opacity-50"
                      >
                        <Trash2 className="size-3.5" />
                        {deletingId === service.id ? "Removing..." : "Remove"}
                      </button>
                      <Link
                        href={`/services/${service.slug}`}
                        target="_blank"
                        className="inline-flex items-center gap-1 text-[0.8125rem] font-medium text-ink-500 hover:text-ink-800"
                      >
                        View
                        <ExternalLink className="size-3" />
                      </Link>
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
