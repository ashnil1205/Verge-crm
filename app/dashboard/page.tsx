"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase-client";

type Stats = {
  clients: number;
  projects: number;
  tasks: number;
  posts: number;
  revenue: number;
  expenses: number;
  pending: number;
};

type Transaction = {
  amount: number;
  type: string;
  payment_status: string | null;
  transaction_date: string;
};

type MonthlyFinancial = {
  month_start: string;
  income_received: number;
  expenses_total: number;
};

type MonthlyTotal = {
  month: string;
  income: number;
  expenses: number;
  profit: number;
};

type ActivityTask = {
  id: string;
  title: string;
  status: string | null;
  priority: string | null;
  due_date: string | null;
  updated_at: string | null;
  client_id: string | null;
  project_id: string | null;
};

type ActivityEvent = {
  id: string;
  title: string;
  event_date: string;
  start_time: string | null;
  end_time: string | null;
  client_id: string | null;
  project_id: string | null;
};

type ActivityProject = {
  id: string;
  name: string;
  deadline: string | null;
  client_id: string | null;
};

const initialStats: Stats = {
  clients: 0,
  projects: 0,
  tasks: 0,
  posts: 0,
  revenue: 0,
  expenses: 0,
  pending: 0,
};

const modules = [
  { name: "Clients", description: "Manage client relationships", icon: "◈", href: "/clients" },
  { name: "Projects", description: "Track projects and deadlines", icon: "▣", href: "/projects" },
  { name: "Calendar", description: "Meetings and schedules", icon: "▦", href: "/calendar" },
  { name: "Finances", description: "Revenue and expenses", icon: "₹", href: "/finances" },
  { name: "Content Posts", description: "Manage scheduled content", icon: "✳", href: "/content" },
  { name: "Follow-ups", description: "Keep track of client follow-ups", icon: "↗", href: "/followups" },
];

function formatCurrency(value: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value);
}

function compactCurrency(value: number) {
  return new Intl.NumberFormat("en-IN", {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(value);
}

function localDateString(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function readableDate(date: string) {
  return new Date(`${date}T12:00:00`).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
  });
}

function readableTime(time: string | null) {
  if (!time) return "";

  const [hours, minutes] = time.split(":");
  const date = new Date();

  date.setHours(Number(hours), Number(minutes || 0), 0, 0);

  return date.toLocaleTimeString("en-IN", {
    hour: "numeric",
    minute: "2-digit",
  });
}

function monthLabel(month: string) {
  return new Date(`${month}-01T12:00:00`).toLocaleDateString("en-IN", {
    month: "short",
    year: "2-digit",
  });
}

function makeLinePath(
  values: number[],
  x: (index: number) => number,
  y: (value: number) => number
) {
  return values
    .map(
      (value, index) =>
        `${index === 0 ? "M" : "L"} ${x(index)} ${y(value)}`
    )
    .join(" ");
}

function makeAreaPath(
  values: number[],
  x: (index: number) => number,
  y: (value: number) => number,
  baseline: number
) {
  if (!values.length) return "";

  return [
    `M ${x(0)} ${baseline}`,
    ...values.map((value, index) => `L ${x(index)} ${y(value)}`),
    `L ${x(values.length - 1)} ${baseline}`,
    "Z",
  ].join(" ");
}

export default function DashboardPage() {
  const [stats, setStats] = useState<Stats>(initialStats);
  const [monthlyTotals, setMonthlyTotals] = useState<MonthlyTotal[]>([]);
  const [selectedYear, setSelectedYear] = useState("all");
  const [loading, setLoading] = useState(true);

  const [activityLoading, setActivityLoading] = useState(true);
  const [activityTasks, setActivityTasks] = useState<ActivityTask[]>([]);
  const [activityEvents, setActivityEvents] = useState<ActivityEvent[]>([]);
  const [activityProjects, setActivityProjects] = useState<ActivityProject[]>([]);
  const [clientNames, setClientNames] = useState<Record<string, string>>({});
  const [projectNames, setProjectNames] = useState<Record<string, string>>({});

  useEffect(() => {
    async function loadDashboard() {
      const supabase = createClient();

      const [
        clientsResult,
        projectsResult,
        tasksResult,
        postsResult,
        transactionsResult,
        monthlyResult,
        taskDetailsResult,
        eventDetailsResult,
        projectDetailsResult,
        clientNamesResult,
      ] = await Promise.all([
        supabase.from("clients").select("id", { count: "exact", head: true }),
        supabase.from("projects").select("id", { count: "exact", head: true }),
        supabase.from("tasks").select("id", { count: "exact", head: true }),
        supabase.from("content_posts").select("id", { count: "exact", head: true }),

        supabase
          .from("transactions")
          .select("amount,type,payment_status,transaction_date"),

        supabase
          .from("monthly_financials")
          .select("month_start,income_received,expenses_total"),

        // Activity section data
        supabase
          .from("tasks")
          .select("id,title,status,priority,due_date,updated_at,client_id,project_id"),

        supabase
          .from("calendar_events")
          .select("id,title,event_date,start_time,end_time,client_id,project_id"),

        supabase
          .from("projects")
          .select("id,name,deadline,client_id"),

        supabase
          .from("clients")
          .select("id,company_name"),
      ]);

      if (clientsResult.error) console.error("Clients:", clientsResult.error);
      if (projectsResult.error) console.error("Projects:", projectsResult.error);
      if (tasksResult.error) console.error("Tasks:", tasksResult.error);
      if (postsResult.error) console.error("Posts:", postsResult.error);
      if (transactionsResult.error) console.error("Transactions:", transactionsResult.error);
      if (monthlyResult.error) console.error("Monthly finances:", monthlyResult.error);
      if (taskDetailsResult.error) console.error("Task activity:", taskDetailsResult.error);
      if (eventDetailsResult.error) console.error("Calendar activity:", eventDetailsResult.error);
      if (projectDetailsResult.error) console.error("Project deadlines:", projectDetailsResult.error);
      if (clientNamesResult.error) console.error("Client names:", clientNamesResult.error);

      const taskRows = (taskDetailsResult.data || []) as ActivityTask[];
      const eventRows = (eventDetailsResult.data || []) as ActivityEvent[];
      const projectRows = (projectDetailsResult.data || []) as ActivityProject[];

      const clientMap = Object.fromEntries(
        (clientNamesResult.data || []).map(
          (client: { id: string; company_name: string }) => [
            client.id,
            client.company_name,
          ]
        )
      ) as Record<string, string>;

      const projectMap = Object.fromEntries(
        projectRows.map((project) => [project.id, project.name])
      ) as Record<string, string>;

      setActivityTasks(taskRows);
      setActivityEvents(eventRows);
      setActivityProjects(projectRows);
      setClientNames(clientMap);
      setProjectNames(projectMap);

      // This is the important loading-state fix
      setActivityLoading(false);

      const transactions = (transactionsResult.data || []) as Transaction[];
      const summaries = (monthlyResult.data || []) as MonthlyFinancial[];

      // Calculate detailed transactions month by month.
      const transactionMonths: Record<
        string,
        { income: number; expenses: number }
      > = {};

      let pending = 0;

      for (const transaction of transactions) {
        const amount = Number(transaction.amount) || 0;
        const type = String(transaction.type).toLowerCase();
        const status = String(transaction.payment_status || "paid").toLowerCase();
        const month = transaction.transaction_date?.slice(0, 7);

        if (!month) continue;

        if (!transactionMonths[month]) {
          transactionMonths[month] = { income: 0, expenses: 0 };
        }

        if (type === "income" || type === "revenue") {
          if (status === "paid") {
            transactionMonths[month].income += amount;
          }

          if (status === "pending" || status === "unpaid") {
            pending += amount;
          }
        }

        if (type === "expense" || type === "expenses") {
          transactionMonths[month].expenses += amount;
        }
      }

      // Monthly summaries override detailed transactions for the same month.
      const allMonths = new Set([
        ...Object.keys(transactionMonths),
        ...summaries.map((item) => item.month_start.slice(0, 7)),
      ]);

      const summaryMap = new Map(
        summaries.map((item) => [item.month_start.slice(0, 7), item])
      );

      const totals: MonthlyTotal[] = Array.from(allMonths)
        .sort()
        .map((month) => {
          const summary = summaryMap.get(month);

          const transactionTotal = transactionMonths[month] || {
            income: 0,
            expenses: 0,
          };

          const income = summary
            ? Number(summary.income_received)
            : transactionTotal.income;

          const expenses = summary
            ? Number(summary.expenses_total)
            : transactionTotal.expenses;

          return {
            month,
            income,
            expenses,
            profit: income - expenses,
          };
        });

      const revenue = totals.reduce((sum, item) => sum + item.income, 0);
      const expenses = totals.reduce((sum, item) => sum + item.expenses, 0);

      setMonthlyTotals(totals);

      setStats({
        clients: clientsResult.count || 0,
        projects: projectsResult.count || 0,
        tasks: tasksResult.count || 0,
        posts: postsResult.count || 0,
        revenue,
        expenses,
        pending,
      });

      setLoading(false);
    }

    loadDashboard();
  }, []);
    const cards = [
    { label: "Total Clients", value: stats.clients, icon: "◈" },
    { label: "Active Projects", value: stats.projects, icon: "▣" },
    { label: "Total Tasks", value: stats.tasks, icon: "✓" },
    { label: "Content Posts", value: stats.posts, icon: "✳" },
  ];

  const years = Array.from(
    new Set([
      ...monthlyTotals.map((item) => item.month.slice(0, 4)),
      String(new Date().getFullYear()),
    ])
  ).sort((a, b) => b.localeCompare(a));

  const chartData =
    selectedYear === "all"
      ? monthlyTotals
      : monthlyTotals.filter((item) => item.month.startsWith(selectedYear));

  const chartWidth = Math.max(900, 130 + (chartData.length - 1) * 100);
  const chartHeight = 340;
  const left = 70;
  const right = chartWidth - 35;
  const top = 25;
  const bottom = 275;
  const plotWidth = right - left;
  const plotHeight = bottom - top;

  const minimumValue = Math.min(
    0,
    ...chartData.map((item) => item.profit)
  );

  const maximumValue = Math.max(
    1,
    ...chartData.flatMap((item) => [
      item.income,
      item.expenses,
      item.profit,
    ])
  );

  const range = maximumValue - minimumValue || 1;

  const x = (index: number) =>
    left + (index / Math.max(1, chartData.length - 1)) * plotWidth;

  const y = (value: number) =>
    bottom - ((value - minimumValue) / range) * plotHeight;

  const incomeValues = chartData.map((item) => item.income);
  const expenseValues = chartData.map((item) => item.expenses);
  const profitValues = chartData.map((item) => item.profit);

  const incomeLine = makeLinePath(incomeValues, x, y);
  const expenseLine = makeLinePath(expenseValues, x, y);
  const profitLine = makeLinePath(profitValues, x, y);

  const incomeArea = makeAreaPath(incomeValues, x, y, y(0));
  const expenseArea = makeAreaPath(expenseValues, x, y, y(0));
  const profitArea = makeAreaPath(profitValues, x, y, y(0));

  const gridValues = Array.from(
    { length: 5 },
    (_, index) => minimumValue + (range * index) / 4
  );

  const totalProfit = stats.revenue - stats.expenses;

  const latestMonth = chartData.at(-1);

  const previousMonth =
    chartData.length > 1
      ? chartData[chartData.length - 2]
      : null;

  const incomeGrowth =
    latestMonth && previousMonth && previousMonth.income !== 0
      ? ((latestMonth.income - previousMonth.income) /
          previousMonth.income) *
        100
      : null;

  return (
    <main className="min-h-screen w-full bg-[#080808] text-white">
      <section className="w-full min-w-0 p-5 md:p-10" id="overview">

        <header className="mb-10 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-[0.25em] text-[#D8FF43]">
              Overview
            </p>

            <h2 className="mt-2 text-3xl font-bold tracking-tight md:text-4xl">
              Dashboard<span className="text-[#D8FF43]">.</span>
            </h2>

            <p className="mt-2 text-sm text-gray-500">
              Here's what's happening at Verge.
            </p>
          </div>

          <div className="rounded-full border border-white/10 bg-[#141414] px-4 py-2 text-xs text-gray-400">
            <span className="mr-2 inline-block h-2 w-2 rounded-full bg-[#D8FF43]" />
            Workspace Active
          </div>
        </header>

        {/* Workspace cards */}
        <div className="mb-10 grid w-full grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {cards.map((card) => (
            <div
              key={card.label}
              className="rounded-2xl border border-white/10 bg-[#111111] p-6"
            >
              <div className="flex items-center justify-between">
                <p className="text-sm text-gray-500">{card.label}</p>
                <span className="text-xl text-[#D8FF43]">{card.icon}</span>
              </div>

              <p className="mt-5 text-4xl font-bold tracking-tight">
                {loading ? "—" : card.value}
              </p>

              <p className="mt-2 text-xs text-gray-600">
                Across your workspace
              </p>
            </div>
          ))}
        </div>

        {/* Financial overview */}
        <div className="mb-10">
          <div className="mb-5">
            <p className="text-xs uppercase tracking-[0.2em] text-gray-500">
              Business Performance
            </p>

            <h3 className="mt-2 text-xl font-semibold">
              Financial Overview
            </h3>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">

            <div className="rounded-2xl border border-white/10 bg-[#111111] p-6">
              <p className="text-sm text-gray-500">Total Income Received</p>

              <p className="mt-4 text-2xl font-bold text-[#D8FF43]">
                {loading ? "—" : formatCurrency(stats.revenue)}
              </p>
            </div>

            <div className="rounded-2xl border border-white/10 bg-[#111111] p-6">
              <p className="text-sm text-gray-500">Total Expenses</p>

              <p className="mt-4 text-2xl font-bold">
                {loading ? "—" : formatCurrency(stats.expenses)}
              </p>
            </div>

            <div className="rounded-2xl border border-white/10 bg-[#111111] p-6">
              <p className="text-sm text-gray-500">Net Profit</p>

              <p className={`mt-4 text-2xl font-bold ${
                totalProfit >= 0 ? "text-[#D8FF43]" : "text-red-400"
              }`}>
                {loading ? "—" : formatCurrency(totalProfit)}
              </p>
            </div>

            <div className="rounded-2xl border border-white/10 bg-[#111111] p-6">
              <p className="text-sm text-gray-500">Pending Income</p>

              <p className="mt-4 text-2xl font-bold text-orange-400">
                {loading ? "—" : formatCurrency(stats.pending)}
              </p>
            </div>

          </div>
        </div>

        {/* Monthly financial area chart */}
        <section className="mb-10 overflow-hidden rounded-2xl border border-white/10 bg-[#111111] p-5 md:p-7">

          <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-xs uppercase tracking-[0.2em] text-[#D8FF43]">
                Revenue Analytics
              </p>

              <h3 className="mt-2 text-xl font-semibold">
                Monthly Financial Performance
              </h3>

              <p className="mt-1 text-sm text-gray-500">
                Income, expenses and net profit over time
              </p>
            </div>

            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(e.target.value)}
              className="rounded-xl border border-white/10 bg-[#1b1b1b] px-4 py-3 text-sm text-white outline-none focus:border-[#D8FF43]"
            >
              <option value="all">All Time</option>

              {years.map((year) => (
                <option key={year} value={year}>
                  {year}
                </option>
              ))}
            </select>
          </div>

          <div className="mb-6 flex flex-wrap gap-x-6 gap-y-3 text-xs text-gray-400">
            <span className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-[#D8FF43]" />
              Income
            </span>

            <span className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-[#55A9FF]" />
              Expenses
            </span>

            <span className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-[#FF7777]" />
              Net Profit
            </span>
          </div>

          {loading ? (
            <div className="flex h-72 items-center justify-center text-sm text-gray-500">
              Loading financial data...
            </div>
          ) : chartData.length === 0 ? (
            <div className="flex h-72 items-center justify-center text-sm text-gray-500">
              Add monthly financial records to see your income graph.
            </div>
          ) : (
            <div className="w-full overflow-x-auto">
              <svg
                viewBox={`0 0 ${chartWidth} ${chartHeight}`}
                width={chartWidth}
                height={chartHeight}
                className="max-w-none"
                role="img"
                aria-label="Monthly income, expenses and net profit area chart"
              >
                <defs>
                  <linearGradient id="incomeGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#D8FF43" stopOpacity="0.35" />
                    <stop offset="100%" stopColor="#D8FF43" stopOpacity="0.02" />
                  </linearGradient>

                  <linearGradient id="expenseGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#55A9FF" stopOpacity="0.3" />
                    <stop offset="100%" stopColor="#55A9FF" stopOpacity="0.02" />
                  </linearGradient>

                  <linearGradient id="profitGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#FF7777" stopOpacity="0.22" />
                    <stop offset="100%" stopColor="#FF7777" stopOpacity="0.01" />
                  </linearGradient>
                </defs>

                {gridValues.map((value, index) => (
                  <g key={index}>
                    <line
                      x1={left}
                      x2={right}
                      y1={y(value)}
                      y2={y(value)}
                      stroke="#333333"
                      strokeDasharray="4 6"
                    />

                    <text
                      x={left - 12}
                      y={y(value) + 4}
                      textAnchor="end"
                      fill="#777777"
                      fontSize="11"
                    >
                      {compactCurrency(value)}
                    </text>
                  </g>
                ))}

                <path d={profitArea} fill="url(#profitGradient)" />
                <path d={expenseArea} fill="url(#expenseGradient)" />
                <path d={incomeArea} fill="url(#incomeGradient)" />

                <path
                  d={profitLine}
                  fill="none"
                  stroke="#FF7777"
                  strokeWidth="2.5"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />

                <path
                  d={expenseLine}
                  fill="none"
                  stroke="#55A9FF"
                  strokeWidth="2.5"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />

                <path
                  d={incomeLine}
                  fill="none"
                  stroke="#D8FF43"
                  strokeWidth="3"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />

                {chartData.map((item, index) => (
                  <g key={item.month}>
                    <line
                      x1={x(index)}
                      x2={x(index)}
                      y1={bottom}
                      y2={bottom + 5}
                      stroke="#555555"
                    />

                    <text
                      x={x(index)}
                      y={bottom + 24}
                      textAnchor="middle"
                      fill="#999999"
                      fontSize="11"
                    >
                      {monthLabel(item.month)}
                    </text>

                    <circle
                      cx={x(index)}
                      cy={y(item.income)}
                      r="4"
                      fill="#D8FF43"
                      stroke="#111111"
                      strokeWidth="2"
                    >
                      <title>
                        {`${monthLabel(item.month)} Income: ${formatCurrency(item.income)}`}
                      </title>
                    </circle>

                    <circle
                      cx={x(index)}
                      cy={y(item.expenses)}
                      r="4"
                      fill="#55A9FF"
                      stroke="#111111"
                      strokeWidth="2"
                    >
                      <title>
                        {`${monthLabel(item.month)} Expenses: ${formatCurrency(item.expenses)}`}
                      </title>
                    </circle>

                    <circle
                      cx={x(index)}
                      cy={y(item.profit)}
                      r="4"
                      fill="#FF7777"
                      stroke="#111111"
                      strokeWidth="2"
                    >
                      <title>
                        {`${monthLabel(item.month)} Net Profit: ${formatCurrency(item.profit)}`}
                      </title>
                    </circle>
                  </g>
                ))}
              </svg>
            </div>
          )}

          {latestMonth && (
            <div className="mt-5 grid gap-3 border-t border-white/10 pt-5 sm:grid-cols-2">
              <div>
                <p className="text-xs text-gray-500">
                  Latest recorded month · {monthLabel(latestMonth.month)}
                </p>

                <p className="mt-2 text-lg font-semibold text-[#D8FF43]">
                  {formatCurrency(latestMonth.income)} income
                </p>
              </div>

              <div>
                <p className="text-xs text-gray-500">
                  Month-on-month income change
                </p>

                <p className={`mt-2 text-lg font-semibold ${
                  incomeGrowth === null
                    ? "text-gray-400"
                    : incomeGrowth >= 0
                      ? "text-[#D8FF43]"
                      : "text-red-400"
                }`}>
                  {incomeGrowth === null
                    ? "Not enough data"
                    : `${incomeGrowth >= 0 ? "+" : ""}${incomeGrowth.toFixed(1)}%`}
                </p>
              </div>
            </div>
          )}
        </section>
                {/* Activity and reminders */}
        <section className="mb-10">
          <div className="mb-5">
            <p className="text-xs uppercase tracking-[0.2em] text-[#D8FF43]">
              Stay on top of work
            </p>

            <h3 className="mt-2 text-xl font-semibold">
              Activity & Reminders
            </h3>

            <p className="mt-1 text-sm text-gray-500">
              Tasks, deadlines and upcoming client commitments
            </p>
          </div>

          {(() => {
            const today = localDateString();

            const nextWeek = new Date();
            nextWeek.setDate(nextWeek.getDate() + 7);

            const nextWeekString = localDateString(nextWeek);

            const completed = (status: string | null) =>
              String(status || "").toLowerCase() === "completed";

            const todayTasks = activityTasks.filter(
              (task) =>
                task.due_date === today &&
                !completed(task.status)
            );

            const overdueTasks = activityTasks
              .filter(
                (task) =>
                  !!task.due_date &&
                  task.due_date < today &&
                  !completed(task.status)
              )
              .sort((a, b) =>
                (a.due_date || "").localeCompare(b.due_date || "")
              );

            const upcomingProjects = activityProjects
              .filter(
                (project) =>
                  !!project.deadline &&
                  project.deadline >= today &&
                  project.deadline <= nextWeekString
              )
              .sort((a, b) =>
                (a.deadline || "").localeCompare(b.deadline || "")
              );

            const upcomingEvents = activityEvents
              .filter(
                (event) =>
                  event.event_date >= today &&
                  event.event_date <= nextWeekString
              )
              .sort((a, b) => {
                const dateOrder = a.event_date.localeCompare(b.event_date);

                return (
                  dateOrder ||
                  (a.start_time || "").localeCompare(b.start_time || "")
                );
              });

            const recentlyCompleted = activityTasks
              .filter((task) => completed(task.status))
              .sort((a, b) =>
                (b.updated_at || "").localeCompare(a.updated_at || "")
              )
              .slice(0, 5);

            const taskList = (
              tasks: ActivityTask[],
              empty: string
            ) => (
              tasks.length === 0 ? (
                <p className="rounded-xl border border-white/5 bg-[#0d0d0d] px-4 py-5 text-sm text-gray-600">
                  {empty}
                </p>
              ) : (
                <div className="space-y-3">
                  {tasks.slice(0, 5).map((task) => (
                    <div
                      key={task.id}
                      className="rounded-xl border border-white/5 bg-[#0d0d0d] p-4"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <p className="text-sm font-medium text-gray-200">
                          {task.title}
                        </p>

                        <span
                          className={`rounded-full px-2.5 py-1 text-[10px] uppercase tracking-wide ${
                            task.priority?.toLowerCase() === "high"
                              ? "bg-red-500/10 text-red-400"
                              : task.priority?.toLowerCase() === "medium"
                                ? "bg-orange-500/10 text-orange-300"
                                : "bg-white/5 text-gray-500"
                          }`}
                        >
                          {task.priority || "No priority"}
                        </span>
                      </div>

                      <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-gray-600">
                        {task.due_date && (
                          <span>
                            Due {readableDate(task.due_date)}
                          </span>
                        )}

                        {task.client_id && clientNames[task.client_id] && (
                          <span>{clientNames[task.client_id]}</span>
                        )}

                        {task.project_id && projectNames[task.project_id] && (
                          <span>{projectNames[task.project_id]}</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )
            );

            return (
              <div className="grid gap-4 xl:grid-cols-2">

                {/* Today's tasks */}
                <div className="rounded-2xl border border-white/10 bg-[#111111] p-5">
                  <div className="mb-4 flex items-center justify-between">
                    <h4 className="font-semibold">Today's Tasks</h4>

                    <span className="rounded-full bg-[#D8FF43]/10 px-3 py-1 text-xs text-[#D8FF43]">
                      {todayTasks.length}
                    </span>
                  </div>

                  {activityLoading ? (
                    <p className="text-sm text-gray-600">
                      Loading tasks...
                    </p>
                  ) : (
                    taskList(
                      todayTasks,
                      "No tasks due today. You're all caught up."
                    )
                  )}
                </div>

                {/* Overdue tasks */}
                <div className="rounded-2xl border border-white/10 bg-[#111111] p-5">
                  <div className="mb-4 flex items-center justify-between">
                    <h4 className="font-semibold">Overdue Tasks</h4>

                    <span className="rounded-full bg-red-500/10 px-3 py-1 text-xs text-red-400">
                      {overdueTasks.length}
                    </span>
                  </div>

                  {activityLoading ? (
                    <p className="text-sm text-gray-600">
                      Loading tasks...
                    </p>
                  ) : (
                    taskList(
                      overdueTasks,
                      "No overdue tasks. Nice work."
                    )
                  )}
                </div>

                {/* Upcoming project deadlines */}
                <div className="rounded-2xl border border-white/10 bg-[#111111] p-5">
                  <div className="mb-4 flex items-center justify-between">
                    <h4 className="font-semibold">
                      Upcoming Project Deadlines
                    </h4>

                    <span className="rounded-full bg-blue-500/10 px-3 py-1 text-xs text-blue-300">
                      {upcomingProjects.length}
                    </span>
                  </div>

                  {activityLoading ? (
                    <p className="text-sm text-gray-600">
                      Loading deadlines...
                    </p>
                  ) : upcomingProjects.length === 0 ? (
                    <p className="rounded-xl border border-white/5 bg-[#0d0d0d] px-4 py-5 text-sm text-gray-600">
                      No project deadlines in the next 7 days.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {upcomingProjects.slice(0, 5).map((project) => (
                        <div
                          key={project.id}
                          className="rounded-xl border border-white/5 bg-[#0d0d0d] p-4"
                        >
                          <p className="text-sm font-medium text-gray-200">
                            {project.name}
                          </p>

                          <div className="mt-2 flex flex-wrap gap-x-3 text-xs text-gray-600">
                            <span>
                              Due {readableDate(project.deadline!)}
                            </span>

                            {project.client_id &&
                              clientNames[project.client_id] && (
                                <span>
                                  {clientNames[project.client_id]}
                                </span>
                              )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Upcoming calendar events */}
                <div className="rounded-2xl border border-white/10 bg-[#111111] p-5">
                  <div className="mb-4 flex items-center justify-between">
                    <h4 className="font-semibold">
                      Upcoming Calendar Events
                    </h4>

                    <span className="rounded-full bg-purple-500/10 px-3 py-1 text-xs text-purple-300">
                      {upcomingEvents.length}
                    </span>
                  </div>

                  {activityLoading ? (
                    <p className="text-sm text-gray-600">
                      Loading events...
                    </p>
                  ) : upcomingEvents.length === 0 ? (
                    <p className="rounded-xl border border-white/5 bg-[#0d0d0d] px-4 py-5 text-sm text-gray-600">
                      No calendar events in the next 7 days.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {upcomingEvents.slice(0, 5).map((event) => (
                        <div
                          key={event.id}
                          className="rounded-xl border border-white/5 bg-[#0d0d0d] p-4"
                        >
                          <p className="text-sm font-medium text-gray-200">
                            {event.title}
                          </p>

                          <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-gray-600">
                            <span>
                              {readableDate(event.event_date)}
                            </span>

                            {event.start_time && (
                              <span>
                                {readableTime(event.start_time)}
                              </span>
                            )}

                            {event.client_id &&
                              clientNames[event.client_id] && (
                                <span>
                                  {clientNames[event.client_id]}
                                </span>
                              )}

                            {event.project_id &&
                              projectNames[event.project_id] && (
                                <span>
                                  {projectNames[event.project_id]}
                                </span>
                              )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Recently completed */}
                <div className="rounded-2xl border border-white/10 bg-[#111111] p-5 xl:col-span-2">
                  <div className="mb-4 flex items-center justify-between">
                    <h4 className="font-semibold">Recently Completed</h4>

                    <span className="rounded-full bg-[#D8FF43]/10 px-3 py-1 text-xs text-[#D8FF43]">
                      {recentlyCompleted.length}
                    </span>
                  </div>

                  {activityLoading ? (
                    <p className="text-sm text-gray-600">
                      Loading completed work...
                    </p>
                  ) : recentlyCompleted.length === 0 ? (
                    <p className="rounded-xl border border-white/5 bg-[#0d0d0d] px-4 py-5 text-sm text-gray-600">
                      Completed tasks will show up here.
                    </p>
                  ) : (
                    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                      {recentlyCompleted.map((task) => (
                        <div
                          key={task.id}
                          className="rounded-xl border border-white/5 bg-[#0d0d0d] p-4"
                        >
                          <p className="text-sm font-medium text-gray-300">
                            {task.title}
                          </p>

                          <div className="mt-2 flex flex-wrap gap-x-3 text-xs text-gray-600">
                            {task.client_id &&
                              clientNames[task.client_id] && (
                                <span>
                                  {clientNames[task.client_id]}
                                </span>
                              )}

                            {task.updated_at && (
                              <span>
                                Updated{" "}
                                {readableDate(task.updated_at.slice(0, 10))}
                              </span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

              </div>
            );
          })()}
        </section>

        {/* Workspace modules */}
        <div className="mb-10">
          <p className="text-xs uppercase tracking-[0.2em] text-gray-500">
            Manage your agency
          </p>

          <h3 className="mt-2 text-xl font-semibold">
            Workspace Modules
          </h3>

          <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {modules.map((item) => (
              <a
                key={item.name}
                href={item.href}
                className="group rounded-2xl border border-white/10 bg-[#111111] p-6 transition hover:border-[#D8FF43]/50 hover:bg-[#151515]"
              >
                <div className="flex items-center justify-between">
                  <span className="text-2xl text-[#D8FF43]">
                    {item.icon}
                  </span>

                  <span className="text-gray-600 transition group-hover:translate-x-1 group-hover:text-[#D8FF43]">
                    ↗
                  </span>
                </div>

                <h4 className="mt-6 text-lg font-semibold">
                  {item.name}
                </h4>

                <p className="mt-2 text-sm text-gray-500">
                  {item.description}
                </p>
              </a>
            ))}
          </div>
        </div>

        <footer className="border-t border-white/10 py-6 text-center text-xs text-gray-600">
          VERGE INTERNAL MANAGEMENT SYSTEM · 2026
        </footer>

      </section>
    </main>
  );
}