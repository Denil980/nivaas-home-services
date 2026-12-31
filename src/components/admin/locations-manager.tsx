"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { MapPin, Pencil, Plus, Trash2, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";

export interface AreaItem {
  id: string;
  name: string;
  pinCodes: string[];
  isServiceable: boolean;
}

export interface LocationWithAreas {
  id: string;
  city: string;
  state: string;
  isActive: boolean;
  displayOrder: number;
  areas: AreaItem[];
}

export function LocationsManager({
  locations,
}: {
  locations: LocationWithAreas[];
}) {
  const router = useRouter();
  const { toast } = useToast();

  // City form state
  const [cityFormOpen, setCityFormOpen] = React.useState(false);
  const [editingCity, setEditingCity] = React.useState<LocationWithAreas | null>(
    null,
  );
  const [cityName, setCityName] = React.useState("");
  const [stateName, setStateName] = React.useState("");
  const [displayOrder, setDisplayOrder] = React.useState("0");
  const [cityActive, setCityActive] = React.useState(true);

  // Area form state
  const [areaLocationId, setAreaLocationId] = React.useState<string | null>(null);
  const [editingArea, setEditingArea] = React.useState<{
    locationId: string;
    area: AreaItem;
  } | null>(null);
  const [areaName, setAreaName] = React.useState("");
  const [pinCodesInput, setPinCodesInput] = React.useState("");
  const [areaServiceable, setAreaServiceable] = React.useState(true);

  const [saving, setSaving] = React.useState(false);
  const [busyId, setBusyId] = React.useState<string | null>(null);

  function openAddCity() {
    setEditingCity(null);
    setCityFormOpen(true);
    setCityName("");
    setStateName("");
    setDisplayOrder(String(locations.length));
    setCityActive(true);
  }

  function openEditCity(loc: LocationWithAreas) {
    setCityFormOpen(true);
    setEditingCity(loc);
    setCityName(loc.city);
    setStateName(loc.state);
    setDisplayOrder(String(loc.displayOrder));
    setCityActive(loc.isActive);
  }

  function closeCityForm() {
    setCityFormOpen(false);
    setEditingCity(null);
  }

  async function saveCity(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const url = editingCity
        ? `/api/admin/locations/${editingCity.id}`
        : "/api/admin/locations";
      const method = editingCity ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          city: cityName,
          state: stateName,
          displayOrder: Number(displayOrder) || 0,
          isActive: cityActive,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        toast({
          title: "Could not save city",
          description: data.error ?? "Invalid city details.",
          tone: "error",
        });
        return;
      }

      toast({
        title: editingCity ? "City updated" : "City added",
        tone: "success",
      });
      closeCityForm();
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  async function removeCity(loc: LocationWithAreas) {
    if (!window.confirm(`Remove "${loc.city}, ${loc.state}" permanently?`)) {
      return;
    }
    setBusyId(loc.id);
    try {
      const res = await fetch(`/api/admin/locations/${loc.id}`, {
        method: "DELETE",
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        toast({
          title: "Could not remove city",
          description: data.error ?? "Unable to remove city.",
          tone: "error",
        });
        return;
      }
      toast({
        title: "City removed",
        description: `${loc.city} has been deleted.`,
        tone: "success",
      });
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  function openAddArea(locId: string) {
    setEditingArea(null);
    setAreaLocationId(locId);
    setAreaName("");
    setPinCodesInput("");
    setAreaServiceable(true);
  }

  function openEditArea(locId: string, area: AreaItem) {
    setAreaLocationId(locId);
    setEditingArea({ locationId: locId, area });
    setAreaName(area.name);
    setPinCodesInput(area.pinCodes.join(", "));
    setAreaServiceable(area.isServiceable);
  }

  function closeAreaForm() {
    setAreaLocationId(null);
    setEditingArea(null);
  }

  async function saveArea(e: React.FormEvent) {
    e.preventDefault();
    if (!areaLocationId) return;
    const pinCodes = pinCodesInput
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    setSaving(true);
    try {
      const url = editingArea
        ? `/api/admin/areas/${editingArea.area.id}`
        : "/api/admin/areas";
      const method = editingArea ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(editingArea ? {} : { locationId: areaLocationId }),
          name: areaName,
          pinCodes,
          isServiceable: areaServiceable,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        toast({
          title: "Could not save area",
          description: data.error ?? "Invalid area details.",
          tone: "error",
        });
        return;
      }

      toast({
        title: editingArea ? "Area updated" : "Area added",
        tone: "success",
      });
      closeAreaForm();
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  async function removeArea(area: AreaItem) {
    if (!window.confirm(`Remove area "${area.name}" permanently?`)) return;
    setBusyId(area.id);
    try {
      const res = await fetch(`/api/admin/areas/${area.id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        toast({ title: "Could not remove area", tone: "error" });
        return;
      }
      if (editingArea?.area.id === area.id) closeAreaForm();
      toast({
        title: "Area removed",
        description: `${area.name} has been deleted.`,
        tone: "success",
      });
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[0.875rem] text-ink-500">
          Serviceable areas determine which PIN codes resolve to an active city.
          Add, edit, or remove cities, areas, and PIN codes.
        </p>
        <Button type="button" onClick={openAddCity}>
          <Plus className="size-4" />
          Add city
        </Button>
      </div>

      {/* Add / Edit City form */}
      {cityFormOpen ? (
        <form
          onSubmit={saveCity}
          className="rounded-[var(--radius-lg)] border border-brand-200 bg-white p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-heading text-[1rem] font-bold text-ink-900">
              {editingCity ? `Edit city: ${editingCity.city}` : "Add new city"}
            </h2>
            <button
              type="button"
              onClick={closeCityForm}
              className="rounded p-1 text-ink-400 hover:bg-canvas-2"
            >
              <X className="size-4" />
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1">
              <label className="block text-[0.8125rem] font-medium text-ink-700">
                City name
              </label>
              <Input
                value={cityName}
                onChange={(e) => setCityName(e.target.value)}
                placeholder="e.g. Kochi"
                required
              />
            </div>

            <div className="space-y-1">
              <label className="block text-[0.8125rem] font-medium text-ink-700">
                State
              </label>
              <Input
                value={stateName}
                onChange={(e) => setStateName(e.target.value)}
                placeholder="e.g. Kerala"
                required
              />
            </div>

            <div className="space-y-1">
              <label className="block text-[0.8125rem] font-medium text-ink-700">
                Display order
              </label>
              <Input
                type="number"
                min={0}
                value={displayOrder}
                onChange={(e) => setDisplayOrder(e.target.value)}
              />
            </div>
          </div>

          <label className="flex items-center gap-2 text-[0.875rem] text-ink-800">
            <input
              type="checkbox"
              checked={cityActive}
              onChange={(e) => setCityActive(e.target.checked)}
            />
            Active (visible on site)
          </label>

          <div className="flex gap-3">
            <Button type="submit" disabled={saving}>
              {saving ? "Saving..." : editingCity ? "Save city" : "Create city"}
            </Button>
            <Button type="button" variant="secondary" onClick={closeCityForm}>
              Cancel
            </Button>
          </div>
        </form>
      ) : null}

      {/* Add / Edit Area form */}
      {areaLocationId ? (
        <form
          onSubmit={saveArea}
          className="rounded-[var(--radius-lg)] border border-brand-200 bg-white p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-heading text-[1rem] font-bold text-ink-900">
              {editingArea
                ? `Edit area: ${editingArea.area.name}`
                : `Add area to ${locations.find((l) => l.id === areaLocationId)?.city ?? "city"}`}
            </h2>
            <button
              type="button"
              onClick={closeAreaForm}
              className="rounded p-1 text-ink-400 hover:bg-canvas-2"
            >
              <X className="size-4" />
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1">
              <label className="block text-[0.8125rem] font-medium text-ink-700">
                Area / Neighbourhood name
              </label>
              <Input
                value={areaName}
                onChange={(e) => setAreaName(e.target.value)}
                placeholder="e.g. Edappally"
                required
              />
            </div>

            <div className="space-y-1">
              <label className="block text-[0.8125rem] font-medium text-ink-700">
                PIN codes (6-digit, comma-separated)
              </label>
              <Input
                value={pinCodesInput}
                onChange={(e) => setPinCodesInput(e.target.value)}
                placeholder="e.g. 682024, 682025"
              />
            </div>
          </div>

          <label className="flex items-center gap-2 text-[0.875rem] text-ink-800">
            <input
              type="checkbox"
              checked={areaServiceable}
              onChange={(e) => setAreaServiceable(e.target.checked)}
            />
            Serviceable
          </label>

          <div className="flex gap-3">
            <Button type="submit" disabled={saving}>
              {saving ? "Saving..." : editingArea ? "Save area" : "Add area"}
            </Button>
            <Button type="button" variant="secondary" onClick={closeAreaForm}>
              Cancel
            </Button>
          </div>
        </form>
      ) : null}

      {locations.length ? (
        <div className="grid gap-4 lg:grid-cols-2">
          {locations.map((location) => {
            const pinCount = location.areas.reduce(
              (sum, area) => sum + area.pinCodes.length,
              0,
            );

            return (
              <article
                key={location.id}
                className="rounded-[var(--radius-lg)] border border-line bg-white p-5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-[var(--radius-sm)] bg-brand-50 text-brand-700">
                      <MapPin
                        className="size-[1.125rem]"
                        strokeWidth={1.8}
                        aria-hidden="true"
                      />
                    </span>
                    <div>
                      <h2 className="font-heading text-[1rem] font-bold text-ink-900">
                        {location.city}
                      </h2>
                      <p className="text-[0.8125rem] text-ink-500">
                        {location.state}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <Badge
                      variant={location.isActive ? "success" : "neutral"}
                      size="sm"
                    >
                      {location.isActive ? "Active" : "Disabled"}
                    </Badge>
                    <button
                      type="button"
                      onClick={() => openEditCity(location)}
                      className="inline-flex items-center gap-1 text-[0.75rem] font-semibold text-brand-700 hover:text-brand-800"
                    >
                      <Pencil className="size-3" />
                      Edit
                    </button>
                    <button
                      type="button"
                      disabled={busyId === location.id}
                      onClick={() => void removeCity(location)}
                      className="inline-flex items-center gap-1 text-[0.75rem] font-semibold text-danger-600 hover:text-danger-700 disabled:opacity-50"
                    >
                      <Trash2 className="size-3" />
                      Remove
                    </button>
                  </div>
                </div>

                <dl className="mt-4 grid grid-cols-3 gap-3 border-y border-line py-3 text-[0.8125rem]">
                  <div>
                    <dt className="text-ink-400">Areas</dt>
                    <dd className="mt-0.5 font-semibold text-ink-800 tabular">
                      {location.areas.length}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-ink-400">PIN codes</dt>
                    <dd className="mt-0.5 font-semibold text-ink-800 tabular">
                      {pinCount}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-ink-400">Order</dt>
                    <dd className="mt-0.5 font-semibold text-ink-800 tabular">
                      {location.displayOrder}
                    </dd>
                  </div>
                </dl>

                <div className="mt-3 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[0.75rem] font-semibold uppercase tracking-wider text-ink-400">
                      Serviceable areas
                    </span>
                    <button
                      type="button"
                      onClick={() => openAddArea(location.id)}
                      className="inline-flex items-center gap-1 text-[0.75rem] font-semibold text-brand-700 hover:underline"
                    >
                      <Plus className="size-3" />
                      Add area
                    </button>
                  </div>

                  {location.areas.length ? (
                    <ul className="flex flex-wrap gap-1.5">
                      {location.areas.map((area) => (
                        <li
                          key={area.id}
                          className="inline-flex items-center gap-1.5 rounded-[var(--radius-xs)] border border-line bg-canvas-2 px-2 py-1 text-[0.75rem] text-ink-700"
                        >
                          <span>{area.name}</span>
                          <span className="text-ink-400">
                            {area.pinCodes.length}
                          </span>
                          <button
                            type="button"
                            onClick={() => openEditArea(location.id, area)}
                            className="ml-0.5 text-brand-700 hover:text-brand-800"
                            aria-label={`Edit ${area.name}`}
                            title={`Edit ${area.name}`}
                          >
                            <Pencil className="size-3" />
                          </button>
                          <button
                            type="button"
                            disabled={busyId === area.id}
                            onClick={() => void removeArea(area)}
                            className="text-danger-600 hover:text-danger-700 disabled:opacity-50"
                            aria-label={`Remove ${area.name}`}
                            title={`Remove ${area.name}`}
                          >
                            <Trash2 className="size-3" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-[0.8125rem] text-ink-400">
                      No serviceable areas configured for this city.
                    </p>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="rounded-[var(--radius-lg)] border border-line bg-white">
          <EmptyState
            title="No service locations configured"
            description="Add a city and its serviceable areas to make the marketplace bookable."
          />
        </div>
      )}
    </div>
  );
}
