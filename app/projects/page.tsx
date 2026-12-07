
"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase-client";

type Client = {
  id: string;
  company_name: string;
};

type Project = {
  id: string;
  client_id: string;
  name: string;
  description: string | null;
  project_value: number;
  status: string;
  start_date: string | null;
  deadline: string | null;
};

const emptyForm = {
  client_id: "",
  name: "",
  description: "",
  project_value: "",
  status: "Not Started",
  start_date: "",
  deadline: "",
};

const inputClass =
  "w-full rounded-xl border border-white/10 bg-[#1b1b1b] px-4 py-3 text-sm text-white outline-none focus:border-[#D8FF43]";

export default function ProjectsPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  async function loadData() {
    const supabase = createClient();

    const [projectResult, clientResult] = await Promise.all([
      supabase.from("projects").select("*").order("created_at", { ascending: false }),
      supabase.from("clients").select("id, company_name").order("company_name"),
    ]);

    if (projectResult.error) setMessage(projectResult.error.message);
    if (clientResult.error) setMessage(clientResult.error.message);

    setProjects(projectResult.data || []);
    setClients(clientResult.data || []);
    setLoading(false);
  }

  useEffect(() => {
    loadData();
  }, []);

  function updateField(key: string, value: string) {
    setForm((previous) => ({ ...previous, [key]: value }));
  }

  function editProject(project: Project) {
    setEditingId(project.id);
    setForm({
      client_id: project.client_id,
      name: project.name,
      description: project.description || "",
      project_value: String(project.project_value ?? ""),
      status: project.status,
      start_date: project.start_date || "",
      deadline: project.deadline || "",
    });
    setShowForm(true);
    setMessage("");
  }

  async function saveProject(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage("");

    const supabase = createClient();

    const payload = {
      ...form,
      project_value: Number(form.project_value) || 0,
      start_date: form.start_date || null,
      deadline: form.deadline || null,
    };

    const result = editingId
      ? await supabase.from("projects").update(payload).eq("id", editingId)
      : await supabase.from("projects").insert(payload);

    if (result.error) {
      setMessage(result.error.message);
    } else {
      setForm(emptyForm);
      setEditingId(null);
      setShowForm(false);
      setMessage("Project saved successfully.");
      await loadData();
    }

    setSaving(false);
  }

  async function deleteProject(id: string) {
    if (!confirm("Delete this project? Its linked tasks may also be deleted.")) return;

    const supabase = createClient();
    const { error } = await supabase.from("projects").delete().eq("id", id);

    if (error) setMessage(error.message);
    else {
      setMessage("Project deleted.");
      await loadData();
    }
  }

  function clientName(id: string) {
    return clients.find((client) => client.id === id)?.company_name || "Unknown client";
  }

  function money(value: number) {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(Number(value) || 0);
  }

  const activeProjects = projects.filter(
    (project) => ["in progress", "active"].includes(project.status.toLowerCase())
  ).length;

  const totalValue = projects.reduce(
    (sum, project) => sum + (Number(project.project_value) || 0), 0
  );

  return (
<main className="min-h-screen bg-[#080808] text-white">      

      <section className="min-w-0 p-5 md:p-10">
        <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-[0.25em] text-[#D8FF43]">Workspace</p>
            <h1 className="mt-2 text-4xl font-bold">
              Projects<span className="text-[#D8FF43]">.</span>
            </h1>
            <p className="mt-2 text-sm text-gray-500">
              Manage projects, deliverables and deadlines.
            </p>
          </div>

          <button
            onClick={() => {
              setEditingId(null);
              setForm(emptyForm);
              setShowForm(!showForm);
              setMessage("");
            }}
            className="rounded-xl bg-[#D8FF43] px-5 py-3 text-sm font-bold text-black">
            + Add Project
          </button>
        </header>

        {message && (
          <p className="mb-5 rounded-xl border border-white/10 bg-[#151515] p-4 text-sm text-gray-300">
            {message}
          </p>
        )}

        {showForm && (
          <form onSubmit={saveProject} className="mb-8 rounded-2xl border border-white/10 bg-[#111] p-6">
            <h2 className="mb-6 text-xl font-semibold">
              {editingId ? "Edit Project" : "New Project"}
            </h2>

            <div className="grid gap-4 md:grid-cols-2">
              <label className="space-y-2 text-xs text-gray-400">
                Client
                <select
                  required
                  value={form.client_id}
                  onChange={(e) => updateField("client_id", e.target.value)}
                  className={inputClass}
                >
                  <option value="">Select a client</option>
                  {clients.map((client) => (
                    <option key={client.id} value={client.id}>
                      {client.company_name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-2 text-xs text-gray-400">
                Project Name
                <input required value={form.name}
                  onChange={(e) => updateField("name", e.target.value)}
                  className={inputClass} placeholder="e.g. Website Development" />
              </label>

              <label className="space-y-2 text-xs text-gray-400">
                Project Value (₹)
                <input type="number" min="0" value={form.project_value}
                  onChange={(e) => updateField("project_value", e.target.value)}
                  className={inputClass} placeholder="50000" />
              </label>

              <label className="space-y-2 text-xs text-gray-400">
                Status
                <select value={form.status}
                  onChange={(e) => updateField("status", e.target.value)}
                  className={inputClass}>
                  <option>Not Started</option>
                  <option>In Progress</option>
                  <option>On Hold</option>
                  <option>Completed</option>
                  <option>Cancelled</option>
                </select>
              </label>

              <label className="space-y-2 text-xs text-gray-400">
                Start Date
                <input type="date" value={form.start_date}
                  onChange={(e) => updateField("start_date", e.target.value)}
                  className={inputClass} />
              </label>

              <label className="space-y-2 text-xs text-gray-400">
                Deadline
                <input type="date" value={form.deadline}
                  onChange={(e) => updateField("deadline", e.target.value)}
                  className={inputClass} />
              </label>

              <label className="space-y-2 text-xs text-gray-400 md:col-span-2">
                Description
                <textarea rows={3} value={form.description}
                  onChange={(e) => updateField("description", e.target.value)}
                  className={inputClass} placeholder="Project details and deliverables..." />
              </label>
            </div>

            <div className="mt-6 flex gap-3">
              <button disabled={saving || clients.length === 0}
                className="rounded-xl bg-[#D8FF43] px-6 py-3 text-sm font-bold text-black disabled:opacity-50">
                {saving ? "Saving..." : editingId ? "Update Project" : "Save Project"}
              </button>
              <button type="button" onClick={() => setShowForm(false)}
                className="rounded-xl border border-white/10 px-6 py-3 text-sm text-gray-400">
                Cancel
              </button>
            </div>

            {clients.length === 0 && (
              <p className="mt-4 text-xs text-orange-400">
                Add a client first before creating a project.
              </p>
            )}
          </form>
        )}

        <div className="mb-6 grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-white/10 bg-[#111] p-5">
            <p className="text-sm text-gray-500">Total Projects</p>
            <p className="mt-2 text-3xl font-bold">{projects.length}</p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-[#111] p-5">
            <p className="text-sm text-gray-500">In Progress</p>
            <p className="mt-2 text-3xl font-bold text-[#D8FF43]">{activeProjects}</p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-[#111] p-5">
            <p className="text-sm text-gray-500">Total Project Value</p>
            <p className="mt-2 text-2xl font-bold">{money(totalValue)}</p>
          </div>
        </div>

        <div className="overflow-x-auto rounded-2xl border border-white/10 bg-[#111]">
          <table className="w-full min-w-[850px] text-left text-sm">
            <thead className="border-b border-white/10 text-xs uppercase tracking-wider text-gray-500">
              <tr>
                <th className="p-5">Project</th>
                <th className="p-5">Client</th>
                <th className="p-5">Value</th>
                <th className="p-5">Deadline</th>
                <th className="p-5">Status</th>
                <th className="p-5">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={6} className="p-8 text-center text-gray-500">Loading projects...</td></tr>
              ) : projects.length === 0 ? (
                <tr><td colSpan={6} className="p-8 text-center text-gray-500">No projects created yet.</td></tr>
              ) : projects.map((project) => (
                <tr key={project.id} className="border-b border-white/5 hover:bg-white/[0.02]">
                  <td className="p-5">
                    <p className="font-semibold">{project.name}</p>
                    <p className="mt-1 text-xs text-gray-500">{project.description}</p>
                  </td>
                  <td className="p-5 text-gray-400">{clientName(project.client_id)}</td>
                  <td className="p-5">{money(project.project_value)}</td>
                  <td className="p-5 text-gray-400">{project.deadline || "—"}</td>
                  <td className="p-5">
                    <span className="rounded-full bg-[#D8FF43]/10 px-3 py-1 text-xs text-[#D8FF43]">
                      {project.status}
                    </span>
                  </td>
                  <td className="p-5">
                    <div className="flex gap-3">
                      <button onClick={() => editProject(project)} className="text-xs text-[#D8FF43]">Edit</button>
                      <button onClick={() => deleteProject(project.id)} className="text-xs text-red-400">Delete</button>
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
