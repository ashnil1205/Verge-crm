
"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase-client";

type Client = {
  id: string;
  company_name: string;
};

type FollowUp = {
  id: string;
  client_id: string;
  follow_up_date: string;
  follow_up_time: string | null;
  reason: string;
  notes: string | null;
  status: string | null;
  completed_at: string | null;
};

const emptyForm = {
  client_id: "",
  follow_up_date: "",
  follow_up_time: "",
  reason: "",
  notes: "",
};

function localDate(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function displayDate(value: string) {
  return new Date(`${value}T12:00:00`).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function displayTime(value: string | null) {
  if (!value) return "";
  const [h, m] = value.split(":");
  const date = new Date();
  date.setHours(Number(h), Number(m || 0), 0, 0);
  return date.toLocaleTimeString("en-IN", {
    hour: "numeric",
    minute: "2-digit",
  });
}

export default function FollowUpsPage() {
  const [clients, setClients] = useState<Client[]>([]);
  const [followUps, setFollowUps] = useState<FollowUp[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("all");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);

  const supabase = createClient();
  const today = localDate();

  async function loadData() {
    setLoading(true);
    setError("");

    const [clientResult, followUpResult] = await Promise.all([
      supabase.from("clients").select("id,company_name").order("company_name"),
      supabase.from("follow_ups").select("*").order("follow_up_date"),
    ]);

    if (clientResult.error) {
      setError(clientResult.error.message);
    } else {
      setClients(clientResult.data || []);
    }

    if (followUpResult.error) {
      setError(followUpResult.error.message);
    } else {
      setFollowUps(followUpResult.data || []);
    }

    setLoading(false);
  }

  useEffect(() => {
    loadData();
  }, []);

  const clientName = (id: string) =>
    clients.find((client) => client.id === id)?.company_name || "Unknown client";

  const pending = followUps.filter(
    (item) => (item.status || "Pending").toLowerCase() === "Pending"
  );

  const todayItems = pending.filter(
    (item) => item.follow_up_date === today
  );

  const overdueItems = pending.filter(
    (item) => item.follow_up_date < today
  );

  const upcomingItems = pending.filter(
    (item) => item.follow_up_date > today
  );

  const completedItems = followUps.filter(
    (item) => (item.status || "").toLowerCase() === "completed"
  );

  const filteredItems = followUps
    .filter((item) => {
      const status = (item.status || "Pending").toLowerCase();

      if (filter === "today") return status === "Pending" && item.follow_up_date === today;
      if (filter === "overdue") return status === "Pending" && item.follow_up_date < today;
      if (filter === "upcoming") return status === "Pending" && item.follow_up_date > today;
      if (filter === "completed") return status === "Completed";
      if (filter === "cancelled") return status === "Cancelled";

      return true;
    })
    .sort((a, b) => {
      const dateOrder = a.follow_up_date.localeCompare(b.follow_up_date);
      return dateOrder || (a.follow_up_time || "").localeCompare(b.follow_up_time || "");
    });

  function startNew() {
    setEditingId(null);
    setForm({ ...emptyForm, follow_up_date: today });
    setShowForm(true);
    setError("");
  }

  function startEdit(item: FollowUp) {
    setEditingId(item.id);
    setForm({
      client_id: item.client_id,
      follow_up_date: item.follow_up_date,
      follow_up_time: item.follow_up_time || "",
      reason: item.reason || "",
      notes: item.notes || "",
    });
    setShowForm(true);
    setError("");
  }

  async function saveFollowUp(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaving(true);
    setError("");

    const payload = {
      client_id: form.client_id,
      follow_up_date: form.follow_up_date,
      follow_up_time: form.follow_up_time || null,
      reason: form.reason.trim(),
      notes: form.notes.trim() || null,
      status: "Pending",
    };

    const result = editingId
      ? await supabase.from("follow_ups").update(payload).eq("id", editingId)
      : await supabase.from("follow_ups").insert(payload);

    if (result.error) {
      setError(result.error.message);
      setSaving(false);
      return;
    }

    setShowForm(false);
    setEditingId(null);
    setForm(emptyForm);
    await loadData();
    setSaving(false);
  }

  async function updateStatus(id: string, status: string) {
    setError("");

    const result = await supabase
      .from("follow_ups")
      .update({
        status,
        completed_at: status === "Completed" ? new Date().toISOString() : null,
      })
      .eq("id", id);

    if (result.error) {
      setError(result.error.message);
      return;
    }

    await loadData();
  }

  async function deleteFollowUp(id: string) {
    if (!window.confirm("Delete this follow-up?")) return;

    const result = await supabase
      .from("follow_ups")
      .delete()
      .eq("id", id);

    if (result.error) {
      setError(result.error.message);
      return;
    }

    await loadData();
  }

  return (
    <main className="min-h-screen bg-[#080808] p-5 text-white md:p-10">
      <header className="mb-9 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.25em] text-[#D8FF43]">
            Client Management
          </p>
          <h1 className="mt-2 text-3xl font-bold md:text-4xl">
            Follow-ups<span className="text-[#D8FF43]">.</span>
          </h1>
          <p className="mt-2 text-sm text-gray-500">
            Never miss an important client conversation.
          </p>
        </div>

        <button
          onClick={startNew}
          className="rounded-xl bg-[#D8FF43] px-5 py-3 text-sm font-semibold text-black transition hover:bg-[#c7ee35]"
        >
          + Add Follow-up
        </button>
      </header>

      {error && (
        <div className="mb-5 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">
          {error}
        </div>
      )}

      <section className="mb-9 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Today's Follow-ups", value: todayItems.length, color: "text-[#D8FF43]" },
          { label: "Overdue", value: overdueItems.length, color: "text-red-400" },
          { label: "Upcoming", value: upcomingItems.length, color: "text-blue-400" },
          { label: "Completed", value: completedItems.length, color: "text-green-400" },
        ].map((stat) => (
          <div key={stat.label} className="rounded-2xl border border-white/10 bg-[#111111] p-6">
            <p className="text-sm text-gray-500">{stat.label}</p>
            <p className={`mt-4 text-4xl font-bold ${stat.color}`}>
              {loading ? "—" : stat.value}
            </p>
          </div>
        ))}
      </section>

      {showForm && (
        <section className="mb-8 rounded-2xl border border-[#D8FF43]/30 bg-[#111111] p-6">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="text-xl font-semibold">
              {editingId ? "Edit Follow-up" : "New Follow-up"}
            </h2>
            <button
              onClick={() => setShowForm(false)}
              className="text-sm text-gray-500 hover:text-white"
            >
              Close ✕
            </button>
          </div>

          <form onSubmit={saveFollowUp} className="grid gap-4 md:grid-cols-2">
            <label className="text-sm text-gray-400">
              Client *
              <select
                required
                value={form.client_id}
                onChange={(e) => setForm({ ...form, client_id: e.target.value })}
                className="mt-2 w-full rounded-xl border border-white/10 bg-[#1b1b1b] p-3 text-white outline-none focus:border-[#D8FF43]"
              >
                <option value="">Select client</option>
                {clients.map((client) => (
                  <option key={client.id} value={client.id}>
                    {client.company_name}
                  </option>
                ))}
              </select>
            </label>

            <label className="text-sm text-gray-400">
              Reason *
              <input
                required
                value={form.reason}
                onChange={(e) => setForm({ ...form, reason: e.target.value })}
                placeholder="e.g. Website proposal discussion"
                className="mt-2 w-full rounded-xl border border-white/10 bg-[#1b1b1b] p-3 text-white outline-none focus:border-[#D8FF43]"
              />
            </label>

            <label className="text-sm text-gray-400">
              Follow-up date *
              <input
                required
                type="date"
                value={form.follow_up_date}
                onChange={(e) => setForm({ ...form, follow_up_date: e.target.value })}
                className="mt-2 w-full rounded-xl border border-white/10 bg-[#1b1b1b] p-3 text-white outline-none focus:border-[#D8FF43]"
              />
            </label>

            <label className="text-sm text-gray-400">
              Follow-up time
              <input
                type="time"
                value={form.follow_up_time}
                onChange={(e) => setForm({ ...form, follow_up_time: e.target.value })}
                className="mt-2 w-full rounded-xl border border-white/10 bg-[#1b1b1b] p-3 text-white outline-none focus:border-[#D8FF43]"
              />
            </label>

            <label className="text-sm text-gray-400 md:col-span-2">
              Notes
              <textarea
                rows={3}
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                placeholder="Add details about this follow-up..."
                className="mt-2 w-full rounded-xl border border-white/10 bg-[#1b1b1b] p-3 text-white outline-none focus:border-[#D8FF43]"
              />
            </label>

            <div className="flex gap-3 md:col-span-2">
              <button
                disabled={saving}
                type="submit"
                className="rounded-xl bg-[#D8FF43] px-6 py-3 text-sm font-semibold text-black disabled:opacity-50"
              >
                {saving ? "Saving..." : editingId ? "Save Changes" : "Create Follow-up"}
              </button>

              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="rounded-xl border border-white/10 px-6 py-3 text-sm text-gray-300"
              >
                Cancel
              </button>
            </div>
          </form>
        </section>
      )}

      <section className="overflow-hidden rounded-2xl border border-white/10 bg-[#111111]">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 p-5">
          <div>
            <h2 className="text-lg font-semibold">Follow-up Schedule</h2>
            <p className="mt-1 text-xs text-gray-500">
              {filteredItems.length} records
            </p>
          </div>

          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="rounded-xl border border-white/10 bg-[#1b1b1b] px-4 py-2.5 text-sm text-white outline-none focus:border-[#D8FF43]"
          >
            <option value="all">All Follow-ups</option>
            <option value="today">Today</option>
            <option value="overdue">Overdue</option>
            <option value="upcoming">Upcoming</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>

        {loading ? (
          <p className="p-8 text-center text-sm text-gray-500">Loading follow-ups...</p>
        ) : filteredItems.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-lg font-medium text-gray-300">No follow-ups found</p>
            <p className="mt-2 text-sm text-gray-600">
              Add a follow-up to keep track of your client conversations.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-white/5">
            {filteredItems.map((item) => {
              const status = (item.status || "Pending").toLowerCase();
              const overdue = status === "Pending" && item.follow_up_date < today;

              return (
                <div key={item.id} className="p-5 transition hover:bg-white/[0.02]">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-3">
                        <h3 className="text-base font-semibold text-white">
                          {clientName(item.client_id)}
                        </h3>

                        <span className={`rounded-full px-3 py-1 text-[10px] font-semibold uppercase ${
                          overdue
                            ? "bg-red-500/10 text-red-400"
                            : status === "Completed"
                              ? "bg-green-500/10 text-green-400"
                              : status === "Cancelled"
                                ? "bg-white/10 text-gray-400"
                                : "bg-[#D8FF43]/10 text-[#D8FF43]"
                        }`}>
                          {overdue ? "Overdue" : status}
                        </span>
                      </div>

                      <p className="mt-2 text-sm text-gray-300">{item.reason}</p>

                      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-500">
                        <span>{displayDate(item.follow_up_date)}</span>
                        {item.follow_up_time && (
                          <span>{displayTime(item.follow_up_time)}</span>
                        )}
                      </div>

                      {item.notes && (
                        <p className="mt-3 text-sm text-gray-500">{item.notes}</p>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-3 text-sm">
                      {status === "Pending" && (
                        <button
                          onClick={() => updateStatus(item.id, "Completed")}
                          className="text-[#D8FF43] hover:underline"
                        >
                          Complete
                        </button>
                      )}

                      {status === "Pending" && (
                        <button
                          onClick={() => updateStatus(item.id, "Cancelled")}
                          className="text-gray-400 hover:underline"
                        >
                          Cancel
                        </button>
                      )}

                      <button
                        onClick={() => startEdit(item)}
                        className="text-blue-400 hover:underline"
                      >
                        Edit
                      </button>

                      <button
                        onClick={() => deleteFollowUp(item.id)}
                        className="text-red-400 hover:underline"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}
