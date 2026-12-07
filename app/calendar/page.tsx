
"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase-client";

type Client = {
  id: string;
  company_name: string;
};

type Project = {
  id: string;
  name: string;
  client_id: string;
};

type CalendarEvent = {
  id: string;
  title: string;
  description: string | null;
  event_date: string;
  start_time: string | null;
  end_time: string | null;
  client_id: string | null;
  project_id: string | null;
};

type Task = {
  id: string;
  title: string;
  description: string | null;
  project_id: string | null;
  client_id: string | null;
  assigned_to: string | null;
  status: string;
  priority: string;
  due_date: string | null;
};

const inputClass =
  "w-full rounded-xl border border-white/10 bg-[#1b1b1b] px-4 py-3 text-sm text-white outline-none focus:border-[#D8FF43]";

const today = new Date();

function dateString(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

const emptyEventForm = {
  title: "",
  description: "",
  event_date: dateString(today),
  start_time: "",
  end_time: "",
  client_id: "",
  project_id: "",
};

const emptyTaskForm = {
  title: "",
  description: "",
  client_id: "",
  project_id: "",
  assigned_to: "",
  status: "To Do",
  priority: "Medium",
  due_date: dateString(today),
};

export default function CalendarPage() {
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);

  const [currentDate, setCurrentDate] = useState(
    new Date(today.getFullYear(), today.getMonth(), 1)
  );

  const [selectedDate, setSelectedDate] = useState(dateString(today));

  const [eventForm, setEventForm] = useState(emptyEventForm);
  const [taskForm, setTaskForm] = useState(emptyTaskForm);

  const [editingEventId, setEditingEventId] = useState<string | null>(null);
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);

  const [showEventForm, setShowEventForm] = useState(false);
  const [showTaskForm, setShowTaskForm] = useState(false);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  async function loadData() {
    const supabase = createClient();

    const [
      eventResult,
      taskResult,
      clientResult,
      projectResult,
    ] = await Promise.all([
      supabase.from("calendar_events").select("*").order("event_date"),
      supabase.from("tasks").select("*").order("due_date"),
      supabase.from("clients").select("id, company_name").order("company_name"),
      supabase.from("projects").select("id, name, client_id").order("name"),
    ]);

    if (eventResult.error) setMessage(eventResult.error.message);
    if (taskResult.error) setMessage(taskResult.error.message);
    if (clientResult.error) setMessage(clientResult.error.message);
    if (projectResult.error) setMessage(projectResult.error.message);

    setEvents(eventResult.data || []);
    setTasks(taskResult.data || []);
    setClients(clientResult.data || []);
    setProjects(projectResult.data || []);

    setLoading(false);
  }

  useEffect(() => {
    loadData();
  }, []);

  function updateEventField(key: string, value: string) {
    setEventForm((previous) => ({ ...previous, [key]: value }));
  }

  function updateTaskField(key: string, value: string) {
    setTaskForm((previous) => ({ ...previous, [key]: value }));
  }

  function clientName(id: string | null) {
    return clients.find((client) => client.id === id)?.company_name || "—";
  }

  function projectName(id: string | null) {
    return projects.find((project) => project.id === id)?.name || "—";
  }

  function formatTime(value: string | null) {
    if (!value) return "";
    const [hour, minute] = value.split(":");
    const date = new Date();
    date.setHours(Number(hour), Number(minute));
    return date.toLocaleTimeString("en-IN", {
      hour: "numeric",
      minute: "2-digit",
    });
  }

  // Calendar navigation
  function changeMonth(direction: number) {
    setCurrentDate(
      new Date(
        currentDate.getFullYear(),
        currentDate.getMonth() + direction,
        1
      )
    );
  }

  const monthName = currentDate.toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
  });

  const firstDay = new Date(
    currentDate.getFullYear(),
    currentDate.getMonth(),
    1
  ).getDay();

  // Convert Sunday-first to Monday-first.
  const startingOffset = (firstDay + 6) % 7;

  const daysInMonth = new Date(
    currentDate.getFullYear(),
    currentDate.getMonth() + 1,
    0
  ).getDate();

  const calendarCells = [
    ...Array.from({ length: startingOffset }, () => null),
    ...Array.from({ length: daysInMonth }, (_, index) => index + 1),
  ];

  const selectedEvents = events.filter(
    (event) => event.event_date === selectedDate
  );

  const selectedTasks = tasks.filter(
    (task) => task.due_date === selectedDate
  );

  const overdueTasks = tasks.filter(
    (task) =>
      task.due_date &&
      task.due_date < dateString(today) &&
      task.status.toLowerCase() !== "completed"
  );

  const completedTasks = tasks.filter(
    (task) => task.status.toLowerCase() === "completed"
  );

  // Event management
  function editEvent(event: CalendarEvent) {
    setEditingEventId(event.id);
    setEventForm({
      title: event.title,
      description: event.description || "",
      event_date: event.event_date,
      start_time: event.start_time?.slice(0, 5) || "",
      end_time: event.end_time?.slice(0, 5) || "",
      client_id: event.client_id || "",
      project_id: event.project_id || "",
    });
    setShowEventForm(true);
    setShowTaskForm(false);
    setMessage("");
  }

  async function saveEvent(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage("");

    const supabase = createClient();

    const payload = {
      ...eventForm,
      description: eventForm.description || null,
      start_time: eventForm.start_time || null,
      end_time: eventForm.end_time || null,
      client_id: eventForm.client_id || null,
      project_id: eventForm.project_id || null,
    };

    const result = editingEventId
      ? await supabase
          .from("calendar_events")
          .update(payload)
          .eq("id", editingEventId)
      : await supabase.from("calendar_events").insert(payload);

    if (result.error) {
      setMessage(result.error.message);
    } else {
      setSelectedDate(eventForm.event_date);
      setCurrentDate(
        new Date(
          Number(eventForm.event_date.slice(0, 4)),
          Number(eventForm.event_date.slice(5, 7)) - 1,
          1
        )
      );
      setEventForm(emptyEventForm);
      setEditingEventId(null);
      setShowEventForm(false);
      setMessage("Calendar event saved successfully.");
      await loadData();
    }

    setSaving(false);
  }

  async function deleteEvent(id: string) {
    if (!confirm("Delete this calendar event?")) return;

    const supabase = createClient();
    const { error } = await supabase
      .from("calendar_events")
      .delete()
      .eq("id", id);

    if (error) setMessage(error.message);
    else {
      setMessage("Calendar event deleted.");
      await loadData();
    }
  }

  // Task management
  function editTask(task: Task) {
    setEditingTaskId(task.id);
    setTaskForm({
      title: task.title,
      description: task.description || "",
      client_id: task.client_id || "",
      project_id: task.project_id || "",
      assigned_to: task.assigned_to || "",
      status: task.status,
      priority: task.priority,
      due_date: task.due_date || "",
    });
    setShowTaskForm(true);
    setShowEventForm(false);
    setMessage("");
  }

  async function saveTask(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage("");

    const supabase = createClient();

    const payload = {
      ...taskForm,
      description: taskForm.description || null,
      client_id: taskForm.client_id || null,
      project_id: taskForm.project_id || null,
      assigned_to: taskForm.assigned_to || null,
      due_date: taskForm.due_date || null,
    };

    const result = editingTaskId
      ? await supabase.from("tasks").update(payload).eq("id", editingTaskId)
      : await supabase.from("tasks").insert(payload);

    if (result.error) {
      setMessage(result.error.message);
    } else {
      setTaskForm(emptyTaskForm);
      setEditingTaskId(null);
      setShowTaskForm(false);
      setMessage("Task saved successfully.");
      await loadData();
    }

    setSaving(false);
  }

  async function deleteTask(id: string) {
    if (!confirm("Delete this task?")) return;

    const supabase = createClient();
    const { error } = await supabase.from("tasks").delete().eq("id", id);

    if (error) setMessage(error.message);
    else {
      setMessage("Task deleted.");
      await loadData();
    }
  }

  async function updateTaskStatus(task: Task, status: string) {
    const supabase = createClient();

    const { error } = await supabase
      .from("tasks")
      .update({ status })
      .eq("id", task.id);

    if (error) setMessage(error.message);
    else {
      setMessage("Task status updated.");
      await loadData();
    }
  }

  const priorityColor: Record<string, string> = {
    high: "text-red-400 bg-red-400/10",
    medium: "text-orange-400 bg-orange-400/10",
    low: "text-gray-400 bg-white/5",
  };

  const taskStats = [
    { label: "Total Tasks", value: tasks.length, color: "text-white" },
    {
      label: "Completed",
      value: completedTasks.length,
      color: "text-[#D8FF43]",
    },
    {
      label: "Overdue",
      value: overdueTasks.length,
      color: "text-red-400",
    },
    {
      label: "Calendar Events",
      value: events.length,
      color: "text-blue-400",
    },
  ];

  return (
    <main className="min-h-screen bg-[#080808] p-5 text-white md:p-10">
      <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.25em] text-[#D8FF43]">
            Workspace
          </p>
          <h1 className="mt-2 text-4xl font-bold">
            Calendar<span className="text-[#D8FF43]">.</span>
          </h1>
          <p className="mt-2 text-sm text-gray-500">
            Manage your agency's schedule, tasks and deadlines.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            onClick={() => {
              setEventForm({
                ...emptyEventForm,
                event_date: selectedDate,
              });
              setEditingEventId(null);
              setShowEventForm(!showEventForm);
              setShowTaskForm(false);
              setMessage("");
            }}
            className="rounded-xl border border-[#D8FF43]/40 px-5 py-3 text-sm font-semibold text-[#D8FF43]"
          >
            + Add Event
          </button>

          <button
            onClick={() => {
              setTaskForm({
                ...emptyTaskForm,
                due_date: selectedDate,
              });
              setEditingTaskId(null);
              setShowTaskForm(!showTaskForm);
              setShowEventForm(false);
              setMessage("");
            }}
            className="rounded-xl bg-[#D8FF43] px-5 py-3 text-sm font-bold text-black"
          >
            + Add Task
          </button>
        </div>
      </header>

      {message && (
        <p className="mb-5 rounded-xl border border-white/10 bg-[#151515] p-4 text-sm text-gray-300">
          {message}
        </p>
      )}

      {/* Event form */}
      {showEventForm && (
        <form
          onSubmit={saveEvent}
          className="mb-8 rounded-2xl border border-white/10 bg-[#111] p-6"
        >
          <h2 className="mb-6 text-xl font-semibold">
            {editingEventId ? "Edit Event" : "New Calendar Event"}
          </h2>

          <div className="grid gap-4 md:grid-cols-2">
            <label className="space-y-2 text-xs text-gray-400">
              Event Title
              <input
                required
                value={eventForm.title}
                onChange={(e) => updateEventField("title", e.target.value)}
                className={inputClass}
                placeholder="e.g. Client meeting"
              />
            </label>

            <label className="space-y-2 text-xs text-gray-400">
              Date
              <input
                required
                type="date"
                value={eventForm.event_date}
                onChange={(e) => updateEventField("event_date", e.target.value)}
                className={inputClass}
              />
            </label>

            <label className="space-y-2 text-xs text-gray-400">
              Start Time
              <input
                type="time"
                value={eventForm.start_time}
                onChange={(e) => updateEventField("start_time", e.target.value)}
                className={inputClass}
              />
            </label>

            <label className="space-y-2 text-xs text-gray-400">
              End Time
              <input
                type="time"
                value={eventForm.end_time}
                onChange={(e) => updateEventField("end_time", e.target.value)}
                className={inputClass}
              />
            </label>

            <label className="space-y-2 text-xs text-gray-400">
              Client
              <select
                value={eventForm.client_id}
                onChange={(e) => updateEventField("client_id", e.target.value)}
                className={inputClass}
              >
                <option value="">No client linked</option>
                {clients.map((client) => (
                  <option key={client.id} value={client.id}>
                    {client.company_name}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-2 text-xs text-gray-400">
              Project
              <select
                value={eventForm.project_id}
                onChange={(e) => updateEventField("project_id", e.target.value)}
                className={inputClass}
              >
                <option value="">No project linked</option>
                {projects.map((project) => (
                  <option key={project.id} value={project.id}>
                    {project.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-2 text-xs text-gray-400 md:col-span-2">
              Description
              <textarea
                rows={3}
                value={eventForm.description}
                onChange={(e) =>
                  updateEventField("description", e.target.value)
                }
                className={inputClass}
                placeholder="Meeting details or event notes..."
              />
            </label>
          </div>

          <div className="mt-6 flex gap-3">
            <button
              disabled={saving}
              className="rounded-xl bg-[#D8FF43] px-6 py-3 text-sm font-bold text-black disabled:opacity-50"
            >
              {saving ? "Saving..." : "Save Event"}
            </button>
            <button
              type="button"
              onClick={() => setShowEventForm(false)}
              className="rounded-xl border border-white/10 px-6 py-3 text-sm text-gray-400"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Task form */}
      {showTaskForm && (
        <form
          onSubmit={saveTask}
          className="mb-8 rounded-2xl border border-white/10 bg-[#111] p-6"
        >
          <h2 className="mb-6 text-xl font-semibold">
            {editingTaskId ? "Edit Task" : "New Task"}
          </h2>

          <div className="grid gap-4 md:grid-cols-2">
            <label className="space-y-2 text-xs text-gray-400">
              Task Title
              <input
                required
                value={taskForm.title}
                onChange={(e) => updateTaskField("title", e.target.value)}
                className={inputClass}
                placeholder="e.g. Finalise website homepage"
              />
            </label>

            <label className="space-y-2 text-xs text-gray-400">
              Due Date
              <input
                type="date"
                value={taskForm.due_date}
                onChange={(e) => updateTaskField("due_date", e.target.value)}
                className={inputClass}
              />
            </label>

            <label className="space-y-2 text-xs text-gray-400">
              Client
              <select
                value={taskForm.client_id}
                onChange={(e) => {
                  const clientId = e.target.value;
                  updateTaskField("client_id", clientId);
                  updateTaskField("project_id", "");
                }}
                className={inputClass}
              >
                <option value="">No client linked</option>
                {clients.map((client) => (
                  <option key={client.id} value={client.id}>
                    {client.company_name}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-2 text-xs text-gray-400">
              Project
              <select
                value={taskForm.project_id}
                onChange={(e) => updateTaskField("project_id", e.target.value)}
                className={inputClass}
              >
                <option value="">No project linked</option>
                {projects
                  .filter(
                    (project) =>
                      !taskForm.client_id ||
                      project.client_id === taskForm.client_id
                  )
                  .map((project) => (
                    <option key={project.id} value={project.id}>
                      {project.name}
                    </option>
                  ))}
              </select>
            </label>

            <label className="space-y-2 text-xs text-gray-400">
              Assigned To
              <input
                value={taskForm.assigned_to}
                onChange={(e) =>
                  updateTaskField("assigned_to", e.target.value)
                }
                className={inputClass}
                placeholder="Name"
              />
            </label>

            <label className="space-y-2 text-xs text-gray-400">
              Priority
              <select
                value={taskForm.priority}
                onChange={(e) => updateTaskField("priority", e.target.value)}
                className={inputClass}
              >
                <option>Low</option>
                <option>Medium</option>
                <option>High</option>
              </select>
            </label>

            <label className="space-y-2 text-xs text-gray-400">
              Status
              <select
                value={taskForm.status}
                onChange={(e) => updateTaskField("status", e.target.value)}
                className={inputClass}
              >
                <option>To Do</option>
                <option>In Progress</option>
                <option>Completed</option>
              </select>
            </label>

            <label className="space-y-2 text-xs text-gray-400 md:col-span-2">
              Description
              <textarea
                rows={3}
                value={taskForm.description}
                onChange={(e) => updateTaskField("description", e.target.value)}
                className={inputClass}
                placeholder="Task details..."
              />
            </label>
          </div>

          <div className="mt-6 flex gap-3">
            <button
              disabled={saving}
              className="rounded-xl bg-[#D8FF43] px-6 py-3 text-sm font-bold text-black disabled:opacity-50"
            >
              {saving ? "Saving..." : "Save Task"}
            </button>
            <button
              type="button"
              onClick={() => setShowTaskForm(false)}
              className="rounded-xl border border-white/10 px-6 py-3 text-sm text-gray-400"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Statistics */}
      <div className="mb-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {taskStats.map((item) => (
          <div
            key={item.label}
            className="rounded-2xl border border-white/10 bg-[#111] p-5"
          >
            <p className="text-sm text-gray-500">{item.label}</p>
            <p className={`mt-3 text-3xl font-bold ${item.color}`}>
              {loading ? "—" : item.value}
            </p>
          </div>
        ))}
      </div>

      {/* Calendar */}
      <div className="mb-8 grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        <section className="rounded-2xl border border-white/10 bg-[#111] p-5 md:p-6">
          <div className="mb-6 flex items-center justify-between gap-3">
            <div>
              <p className="text-xs uppercase tracking-[0.2em] text-[#D8FF43]">
                Schedule
              </p>
              <h2 className="mt-2 text-xl font-semibold">{monthName}</h2>
            </div>

            <div className="flex gap-2">
              <button
                onClick={() => changeMonth(-1)}
                className="rounded-lg border border-white/10 px-3 py-2 text-gray-400 hover:border-[#D8FF43]"
              >
                ←
              </button>
              <button
                onClick={() =>
                  setCurrentDate(
                    new Date(today.getFullYear(), today.getMonth(), 1)
                  )
                }
                className="rounded-lg border border-white/10 px-3 py-2 text-xs text-gray-400 hover:border-[#D8FF43]"
              >
                Today
              </button>
              <button
                onClick={() => changeMonth(1)}
                className="rounded-lg border border-white/10 px-3 py-2 text-gray-400 hover:border-[#D8FF43]"
              >
                →
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-2">
            {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map(
              (day) => (
                <div
                  key={day}
                  className="py-2 text-center text-xs text-gray-500"
                >
                  {day}
                </div>
              )
            )}

            {calendarCells.map((day, index) => {
              if (!day) {
                return <div key={`empty-${index}`} />;
              }

              const date = dateString(
                new Date(
                  currentDate.getFullYear(),
                  currentDate.getMonth(),
                  day
                )
              );

              const dayEvents = events.filter(
                (event) => event.event_date === date
              );

              const dayTasks = tasks.filter(
                (task) => task.due_date === date
              );

              const isSelected = selectedDate === date;
              const isToday = date === dateString(today);

              return (
                <button
                  key={date}
                  onClick={() => setSelectedDate(date)}
                  className={`relative flex min-h-[66px] flex-col items-center rounded-xl border p-2 transition ${
                    isSelected
                      ? "border-[#D8FF43] bg-[#D8FF43]/10"
                      : "border-white/5 bg-[#171717] hover:border-white/20"
                  }`}
                >
                  <span
                    className={`text-sm ${
                      isSelected || isToday
                        ? "font-bold text-[#D8FF43]"
                        : "text-gray-300"
                    }`}
                  >
                    {day}
                  </span>

                  <div className="mt-2 flex gap-1">
                    {dayEvents.length > 0 && (
                      <span className="h-1.5 w-1.5 rounded-full bg-[#D8FF43]" />
                    )}
                    {dayTasks.length > 0 && (
                      <span className="h-1.5 w-1.5 rounded-full bg-blue-400" />
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="mt-5 flex flex-wrap gap-5 text-xs text-gray-500">
            <span className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-[#D8FF43]" />
              Events
            </span>
            <span className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-blue-400" />
              Task deadlines
            </span>
          </div>
        </section>

        {/* Selected date agenda */}
        <section className="rounded-2xl border border-white/10 bg-[#111] p-5 md:p-6">
          <p className="text-xs uppercase tracking-[0.2em] text-[#D8FF43]">
            Daily Agenda
          </p>
          <h2 className="mt-2 text-xl font-semibold">
            {new Date(`${selectedDate}T12:00:00`).toLocaleDateString(
              "en-IN",
              { day: "numeric", month: "long", year: "numeric" }
            )}
          </h2>

          <div className="mt-6">
            <p className="mb-3 text-xs uppercase tracking-wider text-gray-500">
              Events ({selectedEvents.length})
            </p>

            {selectedEvents.length === 0 ? (
              <p className="rounded-xl border border-white/5 bg-[#171717] p-4 text-sm text-gray-600">
                No events scheduled.
              </p>
            ) : (
              <div className="space-y-3">
                {selectedEvents.map((event) => (
                  <div
                    key={event.id}
                    className="rounded-xl border border-[#D8FF43]/20 bg-[#D8FF43]/5 p-4"
                  >
                    <div className="flex justify-between gap-3">
                      <p className="font-semibold">{event.title}</p>
                      <div className="flex gap-3 text-xs">
                        <button
                          onClick={() => editEvent(event)}
                          className="text-[#D8FF43]"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => deleteEvent(event.id)}
                          className="text-red-400"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                    <p className="mt-1 text-xs text-gray-400">
                      {event.start_time
                        ? formatTime(event.start_time)
                        : "Time not set"}
                      {event.end_time
                        ? ` – ${formatTime(event.end_time)}`
                        : ""}
                    </p>
                    <p className="mt-2 text-xs text-gray-500">
                      {clientName(event.client_id)}
                      {event.project_id
                        ? ` · ${projectName(event.project_id)}`
                        : ""}
                    </p>
                    {event.description && (
                      <p className="mt-2 text-xs text-gray-400">
                        {event.description}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="mt-6">
            <p className="mb-3 text-xs uppercase tracking-wider text-gray-500">
              Tasks Due ({selectedTasks.length})
            </p>

            {selectedTasks.length === 0 ? (
              <p className="rounded-xl border border-white/5 bg-[#171717] p-4 text-sm text-gray-600">
                No tasks due.
              </p>
            ) : (
              <div className="space-y-3">
                {selectedTasks.map((task) => (
                  <div
                    key={task.id}
                    className="rounded-xl border border-white/10 bg-[#171717] p-4"
                  >
                    <div className="flex justify-between gap-3">
                      <p className="font-medium">{task.title}</p>
                      <span
                        className={`h-fit rounded-full px-2 py-1 text-[10px] ${
                          priorityColor[task.priority.toLowerCase()] ||
                          priorityColor.medium
                        }`}
                      >
                        {task.priority}
                      </span>
                    </div>
                    <p className="mt-2 text-xs text-gray-500">
                      {task.status} · {projectName(task.project_id)}
                    </p>
                    <div className="mt-3 flex gap-3 text-xs">
                      <button
                        onClick={() => editTask(task)}
                        className="text-[#D8FF43]"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => deleteTask(task.id)}
                        className="text-red-400"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>

      {/* All tasks */}
      <section className="overflow-hidden rounded-2xl border border-white/10 bg-[#111]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 p-5">
          <div>
            <h2 className="font-semibold">All Tasks</h2>
            <p className="mt-1 text-xs text-gray-500">
              Manage your agency's deliverables and work
            </p>
          </div>
          <span className="text-xs text-gray-500">
            {overdueTasks.length} overdue
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[850px] text-left text-sm">
            <thead className="border-b border-white/10 text-xs uppercase text-gray-500">
              <tr>
                <th className="p-5">Task</th>
                <th className="p-5">Client / Project</th>
                <th className="p-5">Assigned To</th>
                <th className="p-5">Due Date</th>
                <th className="p-5">Priority</th>
                <th className="p-5">Status</th>
                <th className="p-5">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-gray-500">
                    Loading tasks...
                  </td>
                </tr>
              ) : tasks.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-gray-500">
                    No tasks created yet.
                  </td>
                </tr>
              ) : (
                tasks.map((task) => {
                  const isOverdue =
                    task.due_date &&
                    task.due_date < dateString(today) &&
                    task.status.toLowerCase() !== "completed";

                  return (
                    <tr
                      key={task.id}
                      className="border-b border-white/5 hover:bg-white/[0.02]"
                    >
                      <td className="p-5">
                        <p className="font-medium">{task.title}</p>
                        {task.description && (
                          <p className="mt-1 max-w-xs truncate text-xs text-gray-500">
                            {task.description}
                          </p>
                        )}
                      </td>
                      <td className="p-5 text-gray-400">
                        {clientName(task.client_id)}
                        <p className="mt-1 text-xs text-gray-600">
                          {projectName(task.project_id)}
                        </p>
                      </td>
                      <td className="p-5 text-gray-400">
                        {task.assigned_to || "—"}
                      </td>
                      <td className={`p-5 ${isOverdue ? "text-red-400" : "text-gray-400"}`}>
                        {task.due_date || "—"}
                        {isOverdue && (
                          <p className="mt-1 text-[10px] uppercase">
                            Overdue
                          </p>
                        )}
                      </td>
                      <td className="p-5">
                        <span
                          className={`rounded-full px-3 py-1 text-xs ${
                            priorityColor[task.priority.toLowerCase()] ||
                            priorityColor.medium
                          }`}
                        >
                          {task.priority}
                        </span>
                      </td>
                      <td className="p-5">
                        <select
                          value={task.status}
                          onChange={(e) =>
                            updateTaskStatus(task, e.target.value)
                          }
                          className="rounded-lg border border-white/10 bg-[#1b1b1b] px-2 py-2 text-xs text-white outline-none"
                        >
                          <option>To Do</option>
                          <option>In Progress</option>
                          <option>Completed</option>
                        </select>
                      </td>
                      <td className="p-5">
                        <div className="flex gap-3">
                          <button
                            onClick={() => editTask(task)}
                            className="text-xs text-[#D8FF43]"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => deleteTask(task.id)}
                            className="text-xs text-red-400"
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
