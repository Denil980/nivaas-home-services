"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  LayoutTemplate,
  Pencil,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/toast";

export interface HomepageSectionRow {
  id: string;
  sectionKey: string;
  title: string | null;
  subtitle: string | null;
  body: string | null;
  ctaLabel: string | null;
  ctaHref: string | null;
  displayOrder: number;
  isEnabled: boolean;
}

export function HomepageSectionsManager({
  sections,
}: {
  sections: HomepageSectionRow[];
}) {
  const router = useRouter();
  const { toast } = useToast();

  const [creating, setCreating] = React.useState(false);
  const [editing, setEditing] = React.useState<HomepageSectionRow | null>(null);
  const [sectionKey, setSectionKey] = React.useState("");
  const [title, setTitle] = React.useState("");
  const [subtitle, setSubtitle] = React.useState("");
  const [body, setBody] = React.useState("");
  const [ctaLabel, setCtaLabel] = React.useState("");
  const [ctaHref, setCtaHref] = React.useState("");
  const [displayOrder, setDisplayOrder] = React.useState("0");
  const [isEnabled, setIsEnabled] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [deletingId, setDeletingId] = React.useState<string | null>(null);

  function openCreate() {
    setEditing(null);
    setCreating(true);
    setSectionKey("");
    setTitle("");
    setSubtitle("");
    setBody("");
    setCtaLabel("");
    setCtaHref("");
    setDisplayOrder(String(sections.length));
    setIsEnabled(true);
  }

  function openEdit(s: HomepageSectionRow) {
    setCreating(false);
    setEditing(s);
    setSectionKey(s.sectionKey);
    setTitle(s.title ?? "");
    setSubtitle(s.subtitle ?? "");
    setBody(s.body ?? "");
    setCtaLabel(s.ctaLabel ?? "");
    setCtaHref(s.ctaHref ?? "");
    setDisplayOrder(String(s.displayOrder));
    setIsEnabled(s.isEnabled);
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
        ? `/api/admin/content/sections/${editing.id}`
        : "/api/admin/content/sections";
      const method = editing ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(editing ? {} : { sectionKey }),
          title,
          subtitle,
          body,
          ctaLabel,
          ctaHref,
          displayOrder: Number(displayOrder) || 0,
          isEnabled,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        toast({
          title: data.error ?? "Failed to save section",
          tone: "error",
        });
        return;
      }

      toast({
        title: editing ? "Section updated" : "Section added",
        tone: "success",
      });
      closeForm();
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(s: HomepageSectionRow) {
    if (
      !window.confirm(
        `Remove section "${s.title ?? s.sectionKey}" from Homepage?`,
      )
    ) {
      return;
    }
    setDeletingId(s.id);
    try {
      const res = await fetch(`/api/admin/content/sections/${s.id}`, {
        method: "DELETE",
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        toast({
          title: "Could not remove section",
          description: data.error ?? "Unable to remove section.",
          tone: "error",
        });
        return;
      }
      if (editing?.id === s.id) closeForm();
      toast({
        title: "Section removed",
        description: `${s.sectionKey} has been deleted.`,
        tone: "success",
      });
      router.refresh();
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-heading text-[1.125rem] font-bold text-ink-900">
            Homepage — Sections ({sections.length})
          </h2>
          <p className="mt-0.5 text-[0.875rem] text-ink-500">
            Add, edit, or remove sections displayed on the public homepage.
          </p>
        </div>

        <Button type="button" onClick={openCreate}>
          <Plus className="size-4" />
          Add section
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
                ? `Edit section: ${editing.sectionKey}`
                : "Add new homepage section"}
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

          <div className="grid gap-4 sm:grid-cols-2">
            {!editing ? (
              <div className="space-y-1">
                <label className="block text-[0.8125rem] font-medium text-ink-700">
                  Section key
                </label>
                <Input
                  value={sectionKey}
                  onChange={(e) => setSectionKey(e.target.value)}
                  placeholder="e.g. seasonal_promo"
                  required
                />
              </div>
            ) : null}

            <div className="space-y-1">
              <label className="block text-[0.8125rem] font-medium text-ink-700">
                Title
              </label>
              <Input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>

            <div className="space-y-1">
              <label className="block text-[0.8125rem] font-medium text-ink-700">
                Subtitle
              </label>
              <Input
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
              />
            </div>

            <div className="space-y-1">
              <label className="block text-[0.8125rem] font-medium text-ink-700">
                CTA label
              </label>
              <Input
                value={ctaLabel}
                onChange={(e) => setCtaLabel(e.target.value)}
              />
            </div>

            <div className="space-y-1">
              <label className="block text-[0.8125rem] font-medium text-ink-700">
                CTA link
              </label>
              <Input
                value={ctaHref}
                onChange={(e) => setCtaHref(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="block text-[0.8125rem] font-medium text-ink-700">
              Body
            </label>
            <Textarea
              rows={3}
              value={body}
              onChange={(e) => setBody(e.target.value)}
            />
          </div>

          <div className="flex flex-wrap items-center gap-6">
            <label className="flex items-center gap-2 text-[0.875rem] text-ink-800">
              <input
                type="checkbox"
                checked={isEnabled}
                onChange={(e) => setIsEnabled(e.target.checked)}
              />
              Enabled on homepage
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
                  ? "Save section"
                  : "Create section"}
            </Button>
            <Button type="button" variant="secondary" onClick={closeForm}>
              Cancel
            </Button>
          </div>
        </form>
      ) : null}

      <ul className="space-y-2">
        {sections.map((section) => (
          <li
            key={section.id}
            className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-lg)] border border-line bg-white p-4"
          >
            <div className="flex items-center gap-3 min-w-0 flex-1">
              <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-[var(--radius-sm)] bg-canvas-2 text-ink-500">
                <LayoutTemplate className="size-4" strokeWidth={1.8} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-mono text-[0.75rem] uppercase tracking-wide text-ink-400">
                  {section.sectionKey} · Order {section.displayOrder}
                </p>
                <p className="truncate text-[0.9375rem] font-semibold text-ink-900">
                  {section.title ?? "Untitled section"}
                </p>
                {section.subtitle ? (
                  <p className="truncate text-[0.8125rem] text-ink-500">
                    {section.subtitle}
                  </p>
                ) : null}
              </div>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <Badge
                variant={section.isEnabled ? "success" : "neutral"}
                size="sm"
              >
                {section.isEnabled ? "Enabled" : "Disabled"}
              </Badge>
              <button
                type="button"
                onClick={() => openEdit(section)}
                className="inline-flex items-center gap-1 text-[0.8125rem] font-semibold text-brand-700 hover:text-brand-800"
              >
                <Pencil className="size-3.5" />
                Edit
              </button>
              <button
                type="button"
                disabled={deletingId === section.id}
                onClick={() => void handleDelete(section)}
                className="inline-flex items-center gap-1 text-[0.8125rem] font-semibold text-danger-600 hover:text-danger-700 disabled:opacity-50"
              >
                <Trash2 className="size-3.5" />
                {deletingId === section.id ? "Removing..." : "Remove"}
              </button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
