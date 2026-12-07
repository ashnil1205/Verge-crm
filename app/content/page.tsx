
"use client";

import { useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase-client";

type Client = {
  id: string;
  company_name: string;
};

type ContentPost = {
  id: string;
  client_id: string;
  platform: string;
  post_type: string;
  title: string;
  caption: string | null;
  scheduled_date: string | null;
  scheduled_time: string | null;
  status: string;
  notes: string | null;
};

const platforms = ["Instagram", "LinkedIn", "Facebook", "YouTube", "Other"];
const postTypes = ["Static", "Carousel", "Reel", "Story", "Video", "Other"];
const statuses = [
  "Idea",
  "Draft",
  "Design in Progress",
  "Ready",
  "Scheduled",
  "Posted",
];

const emptyForm = {
  client_id: "",
  platform: "Instagram",
  post_type: "Static",
  title: "",
  caption: "",
  scheduled_date: "",
  scheduled_time: "",
  status: "Idea",
  notes: "",
};

export default function ContentPage() {
  const supabase = createClient();

  const [clients, setClients] = useState<Client[]>([]);
  const [posts, setPosts] = useState<ContentPost[]>([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [clientFilter, setClientFilter] = useState("All");
  const [platformFilter, setPlatformFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function loadData() {
    setLoading(true);
    setError("");

    const [clientResult, postResult] = await Promise.all([
      supabase
        .from("clients")
        .select("id, company_name")
        .order("company_name"),
      supabase
        .from("content_posts")
        .select(
          "id, client_id, platform, post_type, title, caption, scheduled_date, scheduled_time, status, notes"
        )
        .order("scheduled_date", { ascending: true }),
    ]);

    if (clientResult.error) {
      setError(clientResult.error.message);
    } else {
      setClients(clientResult.data || []);
    }

    if (postResult.error) {
      setError(postResult.error.message);
    } else {
      setPosts(postResult.data || []);
    }

    setLoading(false);
  }

  function updateForm(field: string, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  function openNewForm() {
    setEditingId(null);
    setForm({
      ...emptyForm,
      client_id: clients[0]?.id || "",
    });
    setError("");
    setShowForm(true);
  }

  function openEditForm(post: ContentPost) {
    setEditingId(post.id);
    setForm({
      client_id: post.client_id,
      platform: post.platform,
      post_type: post.post_type,
      title: post.title || "",
      caption: post.caption || "",
      scheduled_date: post.scheduled_date || "",
      scheduled_time: post.scheduled_time?.slice(0, 5) || "",
      status: post.status,
      notes: post.notes || "",
    });
    setError("");
    setShowForm(true);
  }

  function closeForm() {
    setShowForm(false);
    setEditingId(null);
    setForm(emptyForm);
    setError("");
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!form.client_id) {
      setError("Please select a client.");
      return;
    }

    if (!form.title.trim()) {
      setError("Please enter a post title.");
      return;
    }

    setSaving(true);
    setError("");

    const payload = {
      client_id: form.client_id,
      platform: form.platform,
      post_type: form.post_type,
      title: form.title.trim(),
      caption: form.caption.trim() || null,
      scheduled_date: form.scheduled_date || null,
      scheduled_time: form.scheduled_time || null,
      status: form.status,
      notes: form.notes.trim() || null,
    };

    const result = editingId
      ? await supabase
          .from("content_posts")
          .update(payload)
          .eq("id", editingId)
      : await supabase.from("content_posts").insert([payload]);

    if (result.error) {
      setError(result.error.message);
      setSaving(false);
      return;
    }

    await loadData();
    setSaving(false);
    closeForm();
  }

  async function deletePost(id: string) {
    if (!window.confirm("Are you sure you want to delete this post?")) return;

    const { error } = await supabase
      .from("content_posts")
      .delete()
      .eq("id", id);

    if (error) {
      setError(error.message);
      return;
    }

    setPosts((current) => current.filter((post) => post.id !== id));
  }

  async function updateStatus(id: string, status: string) {
    const { error } = await supabase
      .from("content_posts")
      .update({ status })
      .eq("id", id);

    if (error) {
      setError(error.message);
      return;
    }

    setPosts((current) =>
      current.map((post) => (post.id === id ? { ...post, status } : post))
    );
  }

  const filteredPosts = useMemo(() => {
    return posts.filter((post) => {
      const clientName =
        clients.find((client) => client.id === post.client_id)?.company_name ||
        "";

      const matchesSearch =
        post.title.toLowerCase().includes(search.toLowerCase()) ||
        clientName.toLowerCase().includes(search.toLowerCase()) ||
        (post.caption || "").toLowerCase().includes(search.toLowerCase());

      return (
        matchesSearch &&
        (clientFilter === "All" || post.client_id === clientFilter) &&
        (platformFilter === "All" || post.platform === platformFilter) &&
        (statusFilter === "All" || post.status === statusFilter)
      );
    });
  }, [posts, clients, search, clientFilter, platformFilter, statusFilter]);

  const counts = {
    total: posts.length,
    ideas: posts.filter((post) => post.status === "Idea").length,
    scheduled: posts.filter((post) => post.status === "Scheduled").length,
    posted: posts.filter((post) => post.status === "Posted").length,
  };

  function clientName(clientId: string) {
    return (
      clients.find((client) => client.id === clientId)?.company_name ||
      "Unknown client"
    );
  }

  function formatDate(date: string | null) {
    if (!date) return "Not scheduled";
    return new Date(`${date}T00:00:00`).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  }

  function statusStyle(status: string) {
    switch (status) {
      case "Posted":
        return "bg-emerald-400/10 text-emerald-400";
      case "Scheduled":
        return "bg-blue-400/10 text-blue-400";
      case "Ready":
        return "bg-[#D8FF43]/10 text-[#D8FF43]";
      case "Design in Progress":
        return "bg-purple-400/10 text-purple-400";
      case "Draft":
        return "bg-orange-400/10 text-orange-400";
      default:
        return "bg-white/10 text-gray-300";
    }
  }

  const inputClass =
    "w-full rounded-xl border border-white/10 bg-[#1b1b1b] px-4 py-3 text-sm text-white outline-none transition focus:border-[#D8FF43]";

  const labelClass = "mb-2 block text-xs text-gray-400";

  return (
    <main className="min-h-screen space-y-8 bg-[#080808] p-6 text-white md:p-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.3em] text-[#D8FF43]">
            Workspace
          </p>
          <h1 className="text-4xl font-black tracking-tight">
            Content Posts<span className="text-[#D8FF43]">.</span>
          </h1>
          <p className="mt-2 text-sm text-gray-500">
            Plan and manage content across all your clients.
          </p>
        </div>

        <button
          onClick={openNewForm}
          className="rounded-xl bg-[#D8FF43] px-5 py-3 text-sm font-bold text-black transition hover:bg-[#c8ef35]"
        >
          + Add Post
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">
          {error}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Total Posts", value: counts.total, color: "text-white" },
          { label: "Ideas", value: counts.ideas, color: "text-gray-300" },
          { label: "Scheduled", value: counts.scheduled, color: "text-blue-400" },
          { label: "Published", value: counts.posted, color: "text-emerald-400" },
        ].map((item) => (
          <div
            key={item.label}
            className="rounded-2xl border border-white/10 bg-[#111] p-6"
          >
            <p className="text-sm text-gray-500">{item.label}</p>
            <p className={`mt-3 text-3xl font-bold ${item.color}`}>
              {item.value}
            </p>
          </div>
        ))}
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="space-y-6 rounded-2xl border border-[#D8FF43]/40 bg-[#111] p-6"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold">
              {editingId ? "Edit Post" : "New Content Post"}
            </h2>
            <button
              type="button"
              onClick={closeForm}
              className="text-sm text-gray-500 hover:text-white"
            >
              Close ✕
            </button>
          </div>

          {clients.length === 0 && (
            <p className="rounded-lg bg-orange-500/10 p-3 text-sm text-orange-300">
              Add a client before creating a content post.
            </p>
          )}

          <div className="grid gap-5 md:grid-cols-2">
            <label>
              <span className={labelClass}>Client *</span>
              <select
                required
                value={form.client_id}
                onChange={(e) => updateForm("client_id", e.target.value)}
                className={inputClass}
              >
                <option value="">Select client</option>
                {clients.map((client) => (
                  <option key={client.id} value={client.id}>
                    {client.company_name}
                  </option>
                ))}
              </select>
            </label>

            <label>
              <span className={labelClass}>Post Title *</span>
              <input
                required
                value={form.title}
                onChange={(e) => updateForm("title", e.target.value)}
                placeholder="e.g. Introduction to the brand"
                className={inputClass}
              />
            </label>

            <label>
              <span className={labelClass}>Platform *</span>
              <select
                value={form.platform}
                onChange={(e) => updateForm("platform", e.target.value)}
                className={inputClass}
              >
                {platforms.map((platform) => (
                  <option key={platform} value={platform}>
                    {platform}
                  </option>
                ))}
              </select>
            </label>

            <label>
              <span className={labelClass}>Post Type *</span>
              <select
                value={form.post_type}
                onChange={(e) => updateForm("post_type", e.target.value)}
                className={inputClass}
              >
                {postTypes.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </label>

            <label>
              <span className={labelClass}>Scheduled Date</span>
              <input
                type="date"
                value={form.scheduled_date}
                onChange={(e) => updateForm("scheduled_date", e.target.value)}
                className={inputClass}
              />
            </label>

            <label>
              <span className={labelClass}>Scheduled Time</span>
              <input
                type="time"
                value={form.scheduled_time}
                onChange={(e) => updateForm("scheduled_time", e.target.value)}
                className={inputClass}
              />
            </label>

            <label className="md:col-span-2">
              <span className={labelClass}>Caption</span>
              <textarea
                rows={4}
                value={form.caption}
                onChange={(e) => updateForm("caption", e.target.value)}
                placeholder="Write or paste the post caption..."
                className={inputClass}
              />
            </label>

            <label>
              <span className={labelClass}>Status *</span>
              <select
                value={form.status}
                onChange={(e) => updateForm("status", e.target.value)}
                className={inputClass}
              >
                {statuses.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </label>

            <label>
              <span className={labelClass}>Notes</span>
              <input
                value={form.notes}
                onChange={(e) => updateForm("notes", e.target.value)}
                placeholder="Internal notes or instructions"
                className={inputClass}
              />
            </label>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="submit"
              disabled={saving || clients.length === 0}
              className="rounded-xl bg-[#D8FF43] px-6 py-3 text-sm font-bold text-black disabled:opacity-50"
            >
              {saving
                ? "Saving..."
                : editingId
                  ? "Update Post"
                  : "Save Post"}
            </button>
            <button
              type="button"
              onClick={closeForm}
              className="rounded-xl border border-white/10 px-6 py-3 text-sm text-gray-400 hover:text-white"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      <section className="space-y-5">
        <div>
          <h2 className="text-xl font-bold">All Content</h2>
          <p className="mt-1 text-sm text-gray-500">
            {filteredPosts.length} posts found
          </p>
        </div>

        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search posts or clients..."
            className={inputClass}
          />

          <select
            value={clientFilter}
            onChange={(e) => setClientFilter(e.target.value)}
            className={inputClass}
          >
            <option value="All">All Clients</option>
            {clients.map((client) => (
              <option key={client.id} value={client.id}>
                {client.company_name}
              </option>
            ))}
          </select>

          <select
            value={platformFilter}
            onChange={(e) => setPlatformFilter(e.target.value)}
            className={inputClass}
          >
            <option value="All">All Platforms</option>
            {platforms.map((platform) => (
              <option key={platform} value={platform}>
                {platform}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className={inputClass}
          >
            <option value="All">All Statuses</option>
            {statuses.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
        </div>

        {loading ? (
          <div className="rounded-2xl border border-white/10 bg-[#111] p-10 text-center text-gray-500">
            Loading content posts...
          </div>
        ) : filteredPosts.length === 0 ? (
          <div className="rounded-2xl border border-white/10 bg-[#111] p-12 text-center">
            <p className="text-lg font-semibold">No content posts found</p>
            <p className="mt-2 text-sm text-gray-500">
              Add your first post or change your filters.
            </p>
          </div>
        ) : (
          <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#111]">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px] text-left text-sm">
                <thead className="border-b border-white/10 bg-white/[0.03] text-xs uppercase tracking-wider text-gray-500">
                  <tr>
                    <th className="px-5 py-4">Post</th>
                    <th className="px-5 py-4">Client</th>
                    <th className="px-5 py-4">Platform</th>
                    <th className="px-5 py-4">Type</th>
                    <th className="px-5 py-4">Schedule</th>
                    <th className="px-5 py-4">Status</th>
                    <th className="px-5 py-4">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {filteredPosts.map((post) => (
                    <tr key={post.id} className="hover:bg-white/[0.02]">
                      <td className="px-5 py-4">
                        <p className="font-semibold text-white">{post.title}</p>
                        {post.caption && (
                          <p className="mt-1 max-w-xs truncate text-xs text-gray-500">
                            {post.caption}
                          </p>
                        )}
                      </td>
                      <td className="px-5 py-4 text-gray-300">
                        {clientName(post.client_id)}
                      </td>
                      <td className="px-5 py-4 text-gray-300">
                        {post.platform}
                      </td>
                      <td className="px-5 py-4 text-gray-300">
                        {post.post_type}
                      </td>
                      <td className="px-5 py-4 text-gray-400">
                        {formatDate(post.scheduled_date)}
                        {post.scheduled_time && (
                          <p className="mt-1 text-xs text-gray-600">
                            {post.scheduled_time.slice(0, 5)}
                          </p>
                        )}
                      </td>
                      <td className="px-5 py-4">
                        <select
                          value={post.status}
                          onChange={(e) =>
                            updateStatus(post.id, e.target.value)
                          }
                          className={`rounded-lg border-0 px-3 py-2 text-xs font-semibold outline-none ${statusStyle(
                            post.status
                          )}`}
                        >
                          {statuses.map((status) => (
                            <option
                              key={status}
                              value={status}
                              className="bg-[#171717] text-white"
                            >
                              {status}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex gap-3">
                          <button
                            onClick={() => openEditForm(post)}
                            className="text-xs text-[#D8FF43] hover:underline"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => deletePost(post.id)}
                            className="text-xs text-red-400 hover:underline"
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>
    </main>
  );
}
