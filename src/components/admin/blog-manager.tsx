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

export interface BlogPostRow {
  id: string;
  slug: string;
  title: string;
  excerpt: string | null;
  body: string;
  authorName: string;
  status: "draft" | "published" | "archived";
}

export function BlogManager({ posts }: { posts: BlogPostRow[] }) {
  const router = useRouter();
  const { toast } = useToast();

  const [creating, setCreating] = React.useState(false);
  const [editing, setEditing] = React.useState<BlogPostRow | null>(null);
  const [title, setTitle] = React.useState("");
  const [excerpt, setExcerpt] = React.useState("");
  const [body, setBody] = React.useState("");
  const [authorName, setAuthorName] = React.useState("Nivaas Editorial");
  const [status, setStatus] = React.useState<BlogPostRow["status"]>("published");
  const [saving, setSaving] = React.useState(false);
  const [deletingId, setDeletingId] = React.useState<string | null>(null);

  function openCreate() {
    setEditing(null);
    setCreating(true);
    setTitle("");
    setExcerpt("");
    setBody("");
    setAuthorName("Nivaas Editorial");
    setStatus("published");
  }

  function openEdit(post: BlogPostRow) {
    setCreating(false);
    setEditing(post);
    setTitle(post.title);
    setExcerpt(post.excerpt ?? "");
    setBody(post.body);
    setAuthorName(post.authorName);
    setStatus(post.status);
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
        ? `/api/admin/blog/${editing.id}`
        : "/api/admin/blog";
      const method = editing ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, excerpt, body, authorName, status }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        toast({ title: data.error ?? "Failed to save post", tone: "error" });
        return;
      }

      toast({
        title: editing ? "Blog post updated" : "Blog post added",
        tone: "success",
      });
      closeForm();
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(post: BlogPostRow) {
    if (!window.confirm(`Remove "${post.title}" permanently?`)) return;
    setDeletingId(post.id);
    try {
      const res = await fetch(`/api/admin/blog/${post.id}`, {
        method: "DELETE",
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        toast({
          title: "Could not remove post",
          description: data.error ?? "Unable to remove post.",
          tone: "error",
        });
        return;
      }
      if (editing?.id === post.id) closeForm();
      toast({
        title: "Blog post removed",
        description: `${post.title} has been deleted.`,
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
            Blog posts ({posts.length})
          </h2>
          <p className="mt-0.5 text-[0.875rem] text-ink-500">
            Add, edit, or remove blog articles stored in <code>blog_posts</code>.
          </p>
        </div>
        <Button type="button" onClick={openCreate}>
          <Plus className="size-4" />
          Add blog post
        </Button>
      </div>

      {creating || editing ? (
        <form
          onSubmit={handleSave}
          className="rounded-[var(--radius-lg)] border border-brand-200 bg-white p-5 sm:p-6 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="font-heading text-[1rem] font-bold text-ink-900">
              {editing ? `Edit: ${editing.title}` : "Add blog post"}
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
            <div className="space-y-1 sm:col-span-1">
              <label className="block text-[0.8125rem] font-medium text-ink-700">
                Post title
              </label>
              <Input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
            </div>

            <div className="space-y-1">
              <label className="block text-[0.8125rem] font-medium text-ink-700">
                Author
              </label>
              <Input
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
              />
            </div>

            <div className="space-y-1">
              <label className="block text-[0.8125rem] font-medium text-ink-700">
                Status
              </label>
              <Select
                value={status}
                onChange={(e) =>
                  setStatus(e.target.value as BlogPostRow["status"])
                }
                className="h-10 text-[0.875rem]"
              >
                <option value="published">Published</option>
                <option value="draft">Draft</option>
                <option value="archived">Archived</option>
              </Select>
            </div>
          </div>

          <div className="space-y-1">
            <label className="block text-[0.8125rem] font-medium text-ink-700">
              Summary / excerpt
            </label>
            <Input
              value={excerpt}
              onChange={(e) => setExcerpt(e.target.value)}
            />
          </div>

          <div className="space-y-1">
            <label className="block text-[0.8125rem] font-medium text-ink-700">
              Article content
            </label>
            <Textarea
              rows={5}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              required
            />
          </div>

          <div className="flex gap-3">
            <Button type="submit" disabled={saving}>
              {saving ? "Saving..." : editing ? "Save changes" : "Publish post"}
            </Button>
            <Button type="button" variant="secondary" onClick={closeForm}>
              Cancel
            </Button>
          </div>
        </form>
      ) : null}

      <ul className="space-y-2.5">
        {posts.map((post) => (
          <li
            key={post.id}
            className="flex flex-wrap items-center justify-between gap-4 rounded-[var(--radius-lg)] border border-line bg-white p-4"
          >
            <div className="min-w-0 flex-1">
              <p className="truncate text-[0.9375rem] font-semibold text-ink-900">
                {post.title}
              </p>
              <p className="truncate text-[0.8125rem] text-ink-500">
                {post.authorName} {post.excerpt ? `· ${post.excerpt}` : ""}
              </p>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <Badge
                variant={post.status === "published" ? "success" : "neutral"}
                size="sm"
              >
                {post.status}
              </Badge>
              <button
                type="button"
                onClick={() => openEdit(post)}
                className="inline-flex items-center gap-1 text-[0.8125rem] font-semibold text-brand-700 hover:text-brand-800"
              >
                <Pencil className="size-3.5" />
                Edit
              </button>
              <button
                type="button"
                disabled={deletingId === post.id}
                onClick={() => void handleDelete(post)}
                className="inline-flex items-center gap-1 text-[0.8125rem] font-semibold text-danger-600 hover:text-danger-700 disabled:opacity-50"
              >
                <Trash2 className="size-3.5" />
                {deletingId === post.id ? "Removing..." : "Remove"}
              </button>
              <Link
                href={`/blog/${post.slug}`}
                target="_blank"
                className="inline-flex items-center gap-1 text-[0.8125rem] font-medium text-ink-500 hover:text-ink-800"
              >
                View
                <ExternalLink className="size-3" />
              </Link>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
