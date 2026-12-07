
"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase-client";

type Client = {
  id: string;
  company_name: string;
  contact_person: string | null;
  email: string | null;
  phone: string | null;
  website: string | null;
  service: string | null;
  project_value: number | null;
  status: string;
  notes: string | null;
};

const emptyForm = {
  company_name: "",
  contact_person: "",
  email: "",
  phone: "",
  website: "",
  service: "",
  project_value: "",
  status: "Active",
  notes: "",
};

export default function ClientsPage() {
  const [clients, setClients] = useState<Client[]>([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  async function loadClients() {
    const supabase = createClient();
    const { data, error } = await supabase
      .from("clients")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) setMessage(error.message);
    else setClients(data || []);

    setLoading(false);
  }

  useEffect(() => {
    loadClients();
  }, []);

  function updateField(key: string, value: string) {
    setForm((previous) => ({ ...previous, [key]: value }));
  }

  function editClient(client: Client) {
    setEditingId(client.id);
    setForm({
      company_name: client.company_name || "",
      contact_person: client.contact_person || "",
      email: client.email || "",
      phone: client.phone || "",
      website: client.website || "",
      service: client.service || "",
      project_value: String(client.project_value ?? ""),
      status: client.status || "Active",
      notes: client.notes || "",
    });
    setShowForm(true);
    setMessage("");
  }

  async function saveClient(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage("");

    const supabase = createClient();

    const payload = {
      ...form,
      project_value: form.project_value ? Number(form.project_value) : null,
    };

    const result = editingId
      ? await supabase.from("clients").update(payload).eq("id", editingId)
      : await supabase.from("clients").insert(payload);

    if (result.error) {
      setMessage(result.error.message);
    } else {
      setForm(emptyForm);
      setEditingId(null);
      setShowForm(false);
      await loadClients();
      setMessage("Client saved successfully.");
    }

    setSaving(false);
  }

  async function deleteClient(id: string) {
    if (!confirm("Delete this client? Their linked projects may also be deleted.")) return;

    const supabase = createClient();
    const { error } = await supabase.from("clients").delete().eq("id", id);

    if (error) setMessage(error.message);
    else {
      setMessage("Client deleted.");
      loadClients();
    }
  }

  const inputClass =
    "w-full rounded-xl border border-white/10 bg-[#1b1b1b] px-4 py-3 text-sm text-white outline-none focus:border-[#D8FF43]";

  return (
    <main className="min-h-screen bg-[#080808] text-white">
      

      <section className="min-w-0 p-5 md:p-10">
        <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-[0.25em] text-[#D8FF43]">Workspace</p>
            <h1 className="mt-2 text-4xl font-bold">Clients<span className="text-[#D8FF43]">.</span></h1>
            <p className="mt-2 text-sm text-gray-500">Manage your agency's client relationships.</p>
          </div>
          <button
            onClick={() => {
              setEditingId(null);
              setForm(emptyForm);
              setShowForm(!showForm);
              setMessage("");
            }}
            className="rounded-xl bg-[#D8FF43] px-5 py-3 text-sm font-bold text-black">
            + Add Client
          </button>
        </header>

        {message && (
          <p className="mb-5 rounded-xl border border-white/10 bg-[#151515] p-4 text-sm text-gray-300">
            {message}
          </p>
        )}

        {showForm && (
          <form onSubmit={saveClient} className="mb-8 rounded-2xl border border-white/10 bg-[#111] p-6">
            <h2 className="mb-6 text-xl font-semibold">
              {editingId ? "Edit Client" : "New Client"}
            </h2>

            <div className="grid gap-4 md:grid-cols-2">
              {[
                ["company_name", "Company Name", true],
                ["contact_person", "Contact Person", false],
                ["email", "Email Address", false],
                ["phone", "Phone Number", false],
                ["website", "Website", false],
                ["service", "Services Provided", false],
                ["project_value", "Client Value (₹)", false],
              ].map(([key, label, required]) => (
                <label key={String(key)} className="space-y-2 text-xs text-gray-400">
                  {String(label)}
                  <input
                    required={Boolean(required)}
                    type={key === "email" ? "email" : key === "project_value" ? "number" : "text"}
                    value={form[key as keyof typeof form]}
                    onChange={(e) => updateField(String(key), e.target.value)}
                    className={inputClass}
                  />
                </label>
              ))}

              <label className="space-y-2 text-xs text-gray-400">
                Status
                <select value={form.status} onChange={(e) => updateField("status", e.target.value)} className={inputClass}>
<option value="Active">Active</option>
<option value="Inactive">Inactive</option>
<option value="Potential">Potential</option>
<option value="Completed">Completed</option>
                </select>
              </label>

              <label className="space-y-2 text-xs text-gray-400 md:col-span-2">
                Notes
                <textarea value={form.notes} onChange={(e) => updateField("notes", e.target.value)} className={inputClass} rows={3} />
              </label>
            </div>

            <div className="mt-6 flex gap-3">
              <button disabled={saving} className="rounded-xl bg-[#D8FF43] px-6 py-3 text-sm font-bold text-black disabled:opacity-50">
                {saving ? "Saving..." : editingId ? "Update Client" : "Save Client"}
              </button>
              <button type="button" onClick={() => setShowForm(false)} className="rounded-xl border border-white/10 px-6 py-3 text-sm text-gray-400">
                Cancel
              </button>
            </div>
          </form>
        )}

        <div className="mb-5 grid grid-cols-2 gap-4">
          <div className="rounded-2xl border border-white/10 bg-[#111] p-5">
            <p className="text-sm text-gray-500">Total Clients</p>
            <p className="mt-2 text-3xl font-bold">{clients.length}</p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-[#111] p-5">
            <p className="text-sm text-gray-500">Active Clients</p>
            <p className="mt-2 text-3xl font-bold text-[#D8FF43]">
              {clients.filter((c) => c.status.toLowerCase() === "active").length}
            </p>
          </div>
        </div>

        <div className="overflow-x-auto rounded-2xl border border-white/10 bg-[#111]">
          <table className="w-full min-w-[750px] text-left text-sm">
            <thead className="border-b border-white/10 text-xs uppercase tracking-wider text-gray-500">
              <tr>
                <th className="p-5">Client</th>
                <th className="p-5">Contact</th>
                <th className="p-5">Service</th>
                <th className="p-5">Value</th>
                <th className="p-5">Status</th>
                <th className="p-5">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={6} className="p-8 text-center text-gray-500">Loading clients...</td></tr>
              ) : clients.length === 0 ? (
                <tr><td colSpan={6} className="p-8 text-center text-gray-500">No clients added yet.</td></tr>
              ) : clients.map((client) => (
                <tr key={client.id} className="border-b border-white/5 hover:bg-white/[0.02]">
                  <td className="p-5">
                    <p className="font-semibold">{client.company_name}</p>
                    <p className="mt-1 text-xs text-gray-500">{client.email}</p>
                  </td>
                  <td className="p-5 text-gray-400">{client.contact_person || client.phone || "—"}</td>
                  <td className="p-5 text-gray-400">{client.service || "—"}</td>
                  <td className="p-5">{client.project_value ? `₹${Number(client.project_value).toLocaleString("en-IN")}` : "—"}</td>
                  <td className="p-5">
                    <span className="rounded-full bg-[#D8FF43]/10 px-3 py-1 text-xs text-[#D8FF43]">{client.status}</span>
                  </td>
                  <td className="p-5">
                    <div className="flex gap-3">
                      <button onClick={() => editClient(client)} className="text-xs text-[#D8FF43]">Edit</button>
                      <button onClick={() => deleteClient(client.id)} className="text-xs text-red-400">Delete</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
