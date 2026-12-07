"use client";

type Client = {
  id: string;
  company_name: string;
  status: string;
};

import { useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase-client";

type Row = Record<string, any>;
type ClientReport = {
  id: string;
  company_name: string;
  status: string;
  projectCount: number;
  income: number | null;
  activeProjects: number;
};

const money = (value: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value || 0);

const getYear = (date?: string | null) =>
  date ? new Date(`${date.slice(0, 10)}T00:00:00`).getFullYear() : null;

const monthKey = (date?: string | null) =>
  date ? date.slice(0, 7) : "";

const monthLabel = (month: number) =>
  new Date(2025, month, 1).toLocaleString("en-IN", { month: "short" });

function isCompleted(value?: string | null) {
  return (value || "").toLowerCase() === "completed";
}

function isPosted(value?: string | null) {
  return (value || "").toLowerCase() === "posted";
}

function isOverdue(date?: string | null, status?: string | null) {
  if (!date || isCompleted(status) || isPosted(status)) return false;
  return date < new Date().toISOString().slice(0, 10);
}

export default function ReportsPage() {
  const supabase = createClient();

  const [clients, setClients] = useState<Client[]>([]);
  const [projects, setProjects] = useState<Row[]>([]);
  const [transactions, setTransactions] = useState<Row[]>([]);
  const [monthly, setMonthly] = useState<Row[]>([]);
  const [posts, setPosts] = useState<Row[]>([]);
  const [tasks, setTasks] = useState<Row[]>([]);
  const [followUps, setFollowUps] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [year, setYear] = useState("All");

  useEffect(() => {
    loadReports();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function loadReports() {
    setLoading(true);
    setError("");

    const results = await Promise.all([
      supabase.from("clients").select("*"),
      supabase.from("projects").select("*"),
      supabase.from("transactions").select("*"),
      supabase.from("monthly_financials").select("*"),
      supabase.from("content_posts").select("*"),
      supabase.from("tasks").select("*"),
      supabase.from("follow_ups").select("*"),
    ]);

    const errors = results
      .filter((result) => result.error)
      .map((result) => result.error!.message);

    if (errors.length) setError(errors.join(" | "));

    setClients(results[0].data || []);
    setProjects(results[1].data || []);
    setTransactions(results[2].data || []);
    setMonthly(results[3].data || []);
    setPosts(results[4].data || []);
    setTasks(results[5].data || []);
    setFollowUps(results[6].data || []);

    setLoading(false);
  }

  const years = useMemo(() => {
    const dates = [
      ...transactions.map((item) => item.transaction_date),
      ...monthly.map((item) => item.month_start),
      ...projects.flatMap((item) => [item.start_date, item.deadline]),
      ...posts.map((item) => item.scheduled_date),
      ...tasks.map((item) => item.due_date),
      ...followUps.map((item) => item.follow_up_date),
    ];

    const available = Array.from(
      new Set(dates.map(getYear).filter(Boolean))
    ).sort((a, b) => Number(b) - Number(a));

    return available.map(String);
  }, [transactions, monthly, projects, posts, tasks, followUps]);

  const filteredTransactions = useMemo(
    () =>
      transactions.filter(
        (item) =>
          year === "All" || String(getYear(item.transaction_date)) === year
      ),
    [transactions, year]
  );

  const filteredMonthly = useMemo(
    () =>
      monthly.filter(
        (item) =>
          year === "All" || String(getYear(item.month_start)) === year
      ),
    [monthly, year]
  );

  const filteredPosts = useMemo(
    () =>
      posts.filter(
        (item) =>
          year === "All" || String(getYear(item.scheduled_date)) === year
      ),
    [posts, year]
  );

  const filteredTasks = useMemo(
    () =>
      tasks.filter(
        (item) =>
          year === "All" || String(getYear(item.due_date)) === year
      ),
    [tasks, year]
  );

  const filteredFollowUps = useMemo(
    () =>
      followUps.filter(
        (item) =>
          year === "All" || String(getYear(item.follow_up_date)) === year
      ),
    [followUps, year]
  );

  // Monthly historical summaries take precedence over individual
  // transactions for the same month to avoid double-counting.
  const financial = useMemo(() => {
    const summaryMonths = new Set(
      filteredMonthly.map((item) => monthKey(item.month_start))
    );

    const incomeByMonth: Record<string, number> = {};
    const expensesByMonth: Record<string, number> = {};

    filteredMonthly.forEach((item) => {
      const key = monthKey(item.month_start);
      incomeByMonth[key] = Number(item.income_received) || 0;
      expensesByMonth[key] = Number(item.expenses_total) || 0;
    });

    filteredTransactions.forEach((item) => {
      const key = monthKey(item.transaction_date);
      if (!key || summaryMonths.has(key)) return;

      const amount = Number(item.amount) || 0;
      const type = (item.type || "").toLowerCase();
      const status = item.payment_status;

      if (status !== "Completed") return;

      if (type === "income") {
        incomeByMonth[key] = (incomeByMonth[key] || 0) + amount;
      } else if (type === "spending") {
        expensesByMonth[key] = (expensesByMonth[key] || 0) + amount;
      }
    });

    const keys = Array.from(
      new Set([
        ...Object.keys(incomeByMonth),
        ...Object.keys(expensesByMonth),
      ])
    ).sort();

    const months = keys.map((key) => ({
      key,
      label: new Date(`${key}-01T00:00:00`).toLocaleDateString("en-IN", {
        month: "short",
        year: "2-digit",
      }),
      income: incomeByMonth[key] || 0,
      expenses: expensesByMonth[key] || 0,
    }));

    const income = months.reduce((sum, item) => sum + item.income, 0);
    const expenses = months.reduce((sum, item) => sum + item.expenses, 0);

    const unsettled = filteredTransactions.filter(
      (item) =>
        item.type === "Income" &&
        ["Pending", "Partially Paid"].includes(item.payment_status)
    );

    return {
      months,
      income,
      expenses,
      profit: income - expenses,
      unsettledAmount: unsettled.reduce(
        (sum, item) => sum + (Number(item.amount) || 0),
        0
      ),
      unsettledCount: unsettled.length,
    };
  }, [filteredTransactions, filteredMonthly]);

  const clientReports: ClientReport[] = useMemo(
    () =>
      clients
  .map((client) => {
          const clientProjects = projects.filter(
            (project) => project.client_id === client.id
          );

          const clientTransactions = filteredTransactions.filter(
            (item) => item.client_id === client.id
          );

          const hasSummary = filteredMonthly.some((summary) => {
            const key = monthKey(summary.month_start);
            return filteredTransactions.some(
              (transaction) =>
                transaction.client_id === client.id &&
                monthKey(transaction.transaction_date) === key
            );
          });

          const income = hasSummary
            ? null
            : clientTransactions
                .filter(
                  (item) =>
                    item.type === "Income" &&
                    item.payment_status === "Completed"
                )
                .reduce((sum, item) => sum + (Number(item.amount) || 0), 0);

          return {
            ...client,
            projectCount: clientProjects.length,
            income,
            activeProjects: clientProjects.filter(
              (item) => !isCompleted(item.status)
            ).length,
          };
        })
        .sort((a, b) => b.projectCount - a.projectCount),
    [clients, projects, filteredTransactions, filteredMonthly]
  );

  const projectStats = useMemo(() => {
    const completed = projects.filter((item) =>
      isCompleted(item.status)
    ).length;

    const overdue = projects.filter(
      (item) =>
        isOverdue(item.deadline, item.status) &&
        !isCompleted(item.status)
    ).length;

    return {
      total: projects.length,
      completed,
      ongoing: projects.length - completed,
      overdue,
    };
  }, [projects]);

  const taskStats = useMemo(() => ({
    total: filteredTasks.length,
    completed: filteredTasks.filter((item) =>
      isCompleted(item.status)
    ).length,
    overdue: filteredTasks.filter((item) =>
      isOverdue(item.due_date, item.status)
    ).length,
    pending: filteredTasks.filter(
      (item) => !isCompleted(item.status)
    ).length,
  }), [filteredTasks]);

  const followUpStats = useMemo(() => ({
    total: filteredFollowUps.length,
    completed: filteredFollowUps.filter(
      (item) => item.status === "Completed"
    ).length,
    pending: filteredFollowUps.filter(
      (item) => item.status === "Pending"
    ).length,
    overdue: filteredFollowUps.filter(
      (item) =>
        isOverdue(item.follow_up_date, item.status) &&
        item.status === "Pending"
    ).length,
    cancelled: filteredFollowUps.filter(
      (item) => item.status === "Cancelled"
    ).length,
  }), [filteredFollowUps]);

  const postStats = useMemo(() => {
    const count = (status: string) =>
      filteredPosts.filter((item) => item.status === status).length;

    const platforms = ["Instagram", "LinkedIn", "Facebook", "YouTube", "Other"];

    return {
      total: filteredPosts.length,
      posted: count("Posted"),
      scheduled: count("Scheduled"),
      drafts: count("Draft") + count("Idea"),
      platformCounts: platforms.map((platform) => ({
        name: platform,
        count: filteredPosts.filter((item) => item.platform === platform).length,
      })),
    };
  }, [filteredPosts]);

  const maxChartValue = Math.max(
    1,
    ...financial.months.flatMap((item) => [item.income, item.expenses])
  );

  const cardClass = "rounded-2xl border border-white/10 bg-[#111] p-5";
  const muted = "text-sm text-gray-500";

  function MetricCard({
    label,
    value,
    detail,
    color = "text-white",
  }: {
    label: string;
    value: string;
    detail?: string;
    color?: string;
  }) {
    return (
      <div className={cardClass}>
        <p className={muted}>{label}</p>
        <p className={`mt-3 text-2xl font-bold ${color}`}>{value}</p>
        {detail && <p className="mt-2 text-xs text-gray-600">{detail}</p>}
      </div>
    );
  }

  function SectionTitle({
    title,
    description,
  }: {
    title: string;
    description: string;
  }) {
    return (
      <div className="mb-5">
        <h2 className="text-xl font-bold">{title}</h2>
        <p className="mt-1 text-sm text-gray-500">{description}</p>
      </div>
    );
  }

  if (loading) {
    return (
      <main className="min-h-screen bg-[#080808] p-10 text-white">
        <p className="text-gray-400">Loading reports...</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen space-y-10 bg-[#080808] p-6 text-white md:p-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.3em] text-[#D8FF43]">
            Workspace / Analytics
          </p>
          <h1 className="text-4xl font-black tracking-tight">
            Reports<span className="text-[#D8FF43]">.</span>
          </h1>
          <p className="mt-2 text-sm text-gray-500">
            A complete overview of Verge's performance.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <select
            value={year}
            onChange={(e) => setYear(e.target.value)}
            className="rounded-xl border border-white/10 bg-[#171717] px-4 py-3 text-sm text-white outline-none focus:border-[#D8FF43]"
          >
            <option value="All">All Years</option>
            {years.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>

          <button
            onClick={loadReports}
            className="rounded-xl border border-white/10 px-4 py-3 text-sm text-gray-300 hover:border-[#D8FF43] hover:text-[#D8FF43]"
          >
            ↻ Refresh
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">
          Some report data could not be loaded: {error}
        </div>
      )}

      <section>
        <SectionTitle
          title="Financial Overview"
          description="Income and expenses based on recorded financial entries."
        />

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <MetricCard
            label="Total Income Received"
            value={money(financial.income)}
            color="text-[#D8FF43]"
          />
          <MetricCard
            label="Total Expenses"
            value={money(financial.expenses)}
            color="text-red-400"
          />
          <MetricCard
            label="Net Profit"
            value={money(financial.profit)}
            color={financial.profit >= 0 ? "text-emerald-400" : "text-red-400"}
          />
          <MetricCard
            label="Unsettled Income Entries"
            value={money(financial.unsettledAmount)}
            detail={`${financial.unsettledCount} pending or partially paid entries; amount is the recorded transaction value, not necessarily the remaining balance`}
            color="text-orange-400"
          />
        </div>
      </section>

      <section className={cardClass}>
        <SectionTitle
          title="Monthly Financial Trends"
          description="Monthly income received compared with expenses. Historical monthly summaries take precedence over individual transactions for the same month."
        />

        {financial.months.length === 0 ? (
          <p className="py-10 text-center text-sm text-gray-500">
            No financial records found for this period.
          </p>
        ) : (
          <>
            <div className="mb-6 flex flex-wrap gap-5 text-xs text-gray-400">
              <span><span className="mr-2 inline-block h-2 w-2 rounded-full bg-[#D8FF43]" />Income</span>
              <span><span className="mr-2 inline-block h-2 w-2 rounded-full bg-blue-400" />Expenses</span>
            </div>

            <div className="flex h-64 items-end gap-2 overflow-x-auto border-b border-white/10 pb-2">
              {financial.months.map((item) => (
                <div
                  key={item.key}
                  className="flex h-full min-w-[48px] flex-1 flex-col items-center justify-end gap-2"
                  title={`${item.label}: Income ${money(item.income)}, Expenses ${money(item.expenses)}`}
                >
                  <div className="flex h-[85%] w-full items-end justify-center gap-1">
                    <div
                      className="w-3/10 max-w-6 rounded-t bg-[#D8FF43]"
                      style={{
                        height: `${Math.max(2, (item.income / maxChartValue) * 100)}%`,
                      }}
                    />
                    <div
                      className="w-3/10 max-w-6 rounded-t bg-blue-400"
                      style={{
                        height: `${Math.max(2, (item.expenses / maxChartValue) * 100)}%`,
                      }}
                    />
                  </div>
                  <span className="whitespace-nowrap text-[10px] text-gray-500">
                    {item.label}
                  </span>
                </div>
              ))}
            </div>

            <div className="mt-5 overflow-x-auto">
              <table className="w-full min-w-[500px] text-left text-xs">
                <thead className="text-gray-500">
                  <tr>
                    <th className="py-3">Month</th>
                    <th className="py-3">Income</th>
                    <th className="py-3">Expenses</th>
                    <th className="py-3">Net</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {financial.months.map((item) => (
                    <tr key={item.key}>
                      <td className="py-3 text-gray-300">{item.label}</td>
                      <td className="py-3 text-[#D8FF43]">{money(item.income)}</td>
                      <td className="py-3 text-blue-400">{money(item.expenses)}</td>
                      <td className={`py-3 ${item.income - item.expenses >= 0 ? "text-emerald-400" : "text-red-400"}`}>
                        {money(item.income - item.expenses)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>

      <section>
        <SectionTitle
          title="Client Performance"
          description="Projects and recorded income associated with each client."
        />

        <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#111]">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] text-left text-sm">
              <thead className="border-b border-white/10 text-xs uppercase text-gray-500">
                <tr>
                  <th className="px-5 py-4">Client</th>
                  <th className="px-5 py-4">Status</th>
                  <th className="px-5 py-4">Projects</th>
                  <th className="px-5 py-4">Active Projects</th>
                  <th className="px-5 py-4">Recorded Income</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {clientReports.map((client) => (
                  <tr key={client.id}>
                    <td className="px-5 py-4 font-semibold">{client.company_name}</td>
                    <td className="px-5 py-4 text-gray-400">{client.status}</td>
                    <td className="px-5 py-4">{client.projectCount}</td>
                    <td className="px-5 py-4">{client.activeProjects}</td>
                    <td className="px-5 py-4 text-[#D8FF43]">
                      {client.income === null ? "See financial summary" : money(client.income)}
                    </td>
                  </tr>
                ))}
                {clientReports.length === 0 && (
                  <tr><td colSpan={5} className="px-5 py-8 text-center text-gray-500">No clients found.</td></tr>
                )}
              </tbody>
            </table>
          </div>
          <p className="border-t border-white/5 px-5 py-3 text-xs text-gray-600">
            Client income excludes months represented by company-wide historical summaries, because those summaries cannot be attributed to individual clients.
          </p>
        </div>
      </section>

      <section>
        <SectionTitle
          title="Project Performance"
          description="Overall project delivery and deadlines."
        />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <MetricCard label="Total Projects" value={String(projectStats.total)} />
          <MetricCard label="Completed Projects" value={String(projectStats.completed)} color="text-emerald-400" />
          <MetricCard label="Ongoing / Other" value={String(projectStats.ongoing)} color="text-blue-400" />
          <MetricCard label="Past Deadline" value={String(projectStats.overdue)} color="text-red-400" />
        </div>
      </section>

      <section>
        <SectionTitle
          title="Content Performance"
          description="Content production across clients and social platforms."
        />
        <div className="mb-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <MetricCard label="Total Posts" value={String(postStats.total)} />
          <MetricCard label="Published" value={String(postStats.posted)} color="text-emerald-400" />
          <MetricCard label="Scheduled" value={String(postStats.scheduled)} color="text-blue-400" />
          <MetricCard label="Ideas & Drafts" value={String(postStats.drafts)} color="text-orange-400" />
        </div>

        <div className={cardClass}>
          <h3 className="mb-5 font-semibold">Platform Distribution</h3>
          <div className="space-y-5">
            {postStats.platformCounts.map((item) => (
              <div key={item.name}>
                <div className="mb-2 flex justify-between text-sm">
                  <span className="text-gray-300">{item.name}</span>
                  <span className="text-gray-500">{item.count} posts</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-white/5">
                  <div
                    className="h-full rounded-full bg-[#D8FF43]"
                    style={{
                      width: `${postStats.total ? (item.count / postStats.total) * 100 : 0}%`,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section>
        <SectionTitle
          title="Tasks & Follow-ups"
          description="Workload, completion and overdue activity."
        />
        <div className="mb-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <MetricCard label="Total Tasks" value={String(taskStats.total)} />
          <MetricCard label="Completed Tasks" value={String(taskStats.completed)} color="text-emerald-400" />
          <MetricCard label="Pending Tasks" value={String(taskStats.pending)} color="text-blue-400" />
          <MetricCard label="Overdue Tasks" value={String(taskStats.overdue)} color="text-red-400" />
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <MetricCard label="Total Follow-ups" value={String(followUpStats.total)} />
          <MetricCard label="Completed" value={String(followUpStats.completed)} color="text-emerald-400" />
          <MetricCard label="Pending" value={String(followUpStats.pending)} color="text-blue-400" />
          <MetricCard label="Overdue" value={String(followUpStats.overdue)} color="text-red-400" />
        </div>
        <p className="mt-3 text-xs text-gray-600">
          Cancelled follow-ups: {followUpStats.cancelled}
        </p>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-6">
        <p className="text-xs text-gray-600">
          Reports are calculated from records currently stored in Verge CRM.
        </p>
        <button
          onClick={loadReports}
          className="rounded-xl bg-[#D8FF43] px-5 py-3 text-sm font-bold text-black hover:bg-[#c8ef35]"
        >
          Refresh Reports ↻
        </button>
      </div>
    </main>
  );
}
