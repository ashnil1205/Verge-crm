
"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { createClient } from "@/lib/supabase-client";

type Transaction = {
  id: string;
  type: string;
  client_id: string | null;
  amount: number;
  category: string | null;
  description: string | null;
  transaction_date: string;
  payment_status: string | null;
  notes: string | null;
};

type Client = {
  id: string;
  company_name: string;
};

type MonthlyFinancial = {
  id: string;
  month_start: string;
  income_received: number;
  expenses_total: number;
  notes: string | null;
};

type MonthlyTotal = {
  month: string;
  label: string;
  income: number;
  expenses: number;
};

const today = new Date();
const currentMonth = `${today.getFullYear()}-${String(
  today.getMonth() + 1
).padStart(2, "0")}`;

const emptyForm = {
  type: "income",
  client_id: "",
  amount: "",
  category: "",
  description: "",
  transaction_date: new Date().toISOString().slice(0, 10),
payment_status: "Completed",
  notes: "",
};

const emptyMonthlyForm = {
  month: currentMonth,
  income_received: "",
  expenses_total: "",
  notes: "",
};

const inputClass =
  "w-full rounded-xl border border-white/10 bg-[#1b1b1b] px-4 py-3 text-sm text-white outline-none focus:border-[#D8FF43]";

export default function FinancesPage() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [monthlyRecords, setMonthlyRecords] = useState<MonthlyFinancial[]>([]);
  const [clients, setClients] = useState<Client[]>([]);

  const [form, setForm] = useState(emptyForm);
  const [monthlyForm, setMonthlyForm] = useState(emptyMonthlyForm);

  const [showForm, setShowForm] = useState(false);
  const [showMonthlyForm, setShowMonthlyForm] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingMonthlyId, setEditingMonthlyId] = useState<string | null>(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [selectedYear, setSelectedYear] = useState("all");

  async function loadData() {
    const supabase = createClient();

    const [transactionResult, clientResult, monthlyResult] = await Promise.all([
      supabase
        .from("transactions")
        .select("*")
        .order("transaction_date", { ascending: false }),
      supabase
        .from("clients")
        .select("id, company_name")
        .order("company_name"),
      supabase
        .from("monthly_financials")
        .select("*")
        .order("month_start", { ascending: false }),
    ]);

    if (transactionResult.error) setMessage(transactionResult.error.message);
    else setTransactions(transactionResult.data || []);

    if (clientResult.error) setMessage(clientResult.error.message);
    else setClients(clientResult.data || []);

    if (monthlyResult.error) setMessage(monthlyResult.error.message);
    else setMonthlyRecords(monthlyResult.data || []);

    setLoading(false);
  }

  useEffect(() => {
    loadData();
  }, []);

  function money(value: number) {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(value || 0);
  }

  function formatMonth(value: string) {
    return new Date(`${value}-01T12:00:00`).toLocaleDateString("en-IN", {
      month: "short",
      year: "numeric",
    });
  }

  function clientName(id: string | null) {
    return clients.find((client) => client.id === id)?.company_name || "—";
  }

  function updateField(key: string, value: string) {
    setForm((previous) => ({ ...previous, [key]: value }));
  }

  function updateMonthlyField(key: string, value: string) {
    setMonthlyForm((previous) => ({ ...previous, [key]: value }));
  }

  // Individual transaction form
  function editTransaction(item: Transaction) {
    setEditingId(item.id);
    setForm({
      type: item.type,
      client_id: item.client_id || "",
      amount: String(item.amount),
      category: item.category || "",
      description: item.description || "",
      transaction_date: item.transaction_date,
payment_status: (item.payment_status || "paid").toLowerCase(),
      notes: item.notes || "",
    });
    setShowForm(true);
    setShowMonthlyForm(false);
    setMessage("");
  }

  async function saveTransaction(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage("");

    const supabase = createClient();

    const payload = {
      ...form,
      client_id: form.client_id || null,
      amount: Number(form.amount),
      category: form.category || null,
      description: form.description || null,
      notes: form.notes || null,
    };

    const result = editingId
      ? await supabase.from("transactions").update(payload).eq("id", editingId)
      : await supabase.from("transactions").insert(payload);

    if (result.error) {
      setMessage(result.error.message);
    } else {
      setMessage("Transaction saved successfully.");
      setForm(emptyForm);
      setEditingId(null);
      setShowForm(false);
      await loadData();
    }

    setSaving(false);
  }

  async function deleteTransaction(id: string) {
    if (!confirm("Are you sure you want to delete this transaction?")) return;

    const supabase = createClient();
    const { error } = await supabase.from("transactions").delete().eq("id", id);

    if (error) setMessage(error.message);
    else {
      setMessage("Transaction deleted.");
      await loadData();
    }
  }

  // Historical monthly summary form
  function editMonthlyRecord(item: MonthlyFinancial) {
    setEditingMonthlyId(item.id);
    setMonthlyForm({
      month: item.month_start.slice(0, 7),
      income_received: String(item.income_received),
      expenses_total: String(item.expenses_total),
      notes: item.notes || "",
    });
    setShowMonthlyForm(true);
    setShowForm(false);
    setMessage("");
  }

  async function saveMonthlyRecord(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage("");

    const supabase = createClient();

    const payload = {
      month_start: `${monthlyForm.month}-01`,
      income_received: Number(monthlyForm.income_received || 0),
      expenses_total: Number(monthlyForm.expenses_total || 0),
      notes: monthlyForm.notes || null,
      updated_at: new Date().toISOString(),
    };

    const result = await supabase
      .from("monthly_financials")
      .upsert(payload, { onConflict: "month_start" });

    if (result.error) {
      setMessage(result.error.message);
    } else {
      setMessage("Monthly financial summary saved.");
      setMonthlyForm(emptyMonthlyForm);
      setEditingMonthlyId(null);
      setShowMonthlyForm(false);
      await loadData();
    }

    setSaving(false);
  }

  async function deleteMonthlyRecord(id: string) {
    if (!confirm("Delete this monthly summary?")) return;

    const supabase = createClient();
    const { error } = await supabase
      .from("monthly_financials")
      .delete()
      .eq("id", id);

    if (error) setMessage(error.message);
    else {
      setMessage("Monthly summary deleted.");
      await loadData();
    }
  }

  // Calculate individual transaction totals by month.
  const transactionMonthTotals = useMemo(() => {
    const totals: Record<string, { income: number; expenses: number }> = {};

    transactions.forEach((item) => {
      const month = item.transaction_date.slice(0, 7);

      if (!totals[month]) {
        totals[month] = { income: 0, expenses: 0 };
      }

      const type = item.type.toLowerCase();

      if (
        ["income", "revenue"].includes(type) &&
        (item.payment_status || "Completed").toLowerCase() === "completed"
      ) {
        totals[month].income += Number(item.amount);
      }

      if (["expense", "expenses"].includes(type)) {
        totals[month].expenses += Number(item.amount);
      }
    });

    return totals;
  }, [transactions]);

  // A monthly summary takes priority over individual transaction totals.
  const allMonthlyTotals = useMemo(() => {
    const months = new Set([
      ...Object.keys(transactionMonthTotals),
      ...monthlyRecords.map((item) => item.month_start.slice(0, 7)),
    ]);

    return Array.from(months)
      .sort()
      .map((month) => {
        const summary = monthlyRecords.find(
          (item) => item.month_start.slice(0, 7) === month
        );

        const transactionTotal = transactionMonthTotals[month] || {
          income: 0,
          expenses: 0,
        };

        return {
          month,
          label: formatMonth(month),
          income: summary
            ? Number(summary.income_received)
            : transactionTotal.income,
          expenses: summary
            ? Number(summary.expenses_total)
            : transactionTotal.expenses,
        };
      });
  }, [transactionMonthTotals, monthlyRecords]);

  const filteredMonthlyTotals = useMemo(() => {
    if (selectedYear === "all") return allMonthlyTotals;

    return allMonthlyTotals.filter(
      (item) => item.month.slice(0, 4) === selectedYear
    );
  }, [allMonthlyTotals, selectedYear]);

  const revenue = filteredMonthlyTotals.reduce(
    (sum, item) => sum + item.income,
    0
  );

  const expenses = filteredMonthlyTotals.reduce(
    (sum, item) => sum + item.expenses,
    0
  );

  const pending = transactions
    .filter(
      (item) =>
        ["income", "revenue"].includes(item.type.toLowerCase()) &&
        ["pending"].includes(
  (item.payment_status || "").toLowerCase()
) &&
        (selectedYear === "all" ||
          item.transaction_date.startsWith(selectedYear))
    )
    .reduce((sum, item) => sum + Number(item.amount), 0);

  const netProfit = revenue - expenses;

  const chartData = filteredMonthlyTotals.slice(-12);
  const maxChartValue = Math.max(
    1,
    ...chartData.flatMap((item) => [item.income, item.expenses])
  );

  const latestMonth = filteredMonthlyTotals.at(-1);
  const previousMonth =
    filteredMonthlyTotals.length > 1
      ? filteredMonthlyTotals[filteredMonthlyTotals.length - 2]
      : null;

  const growth =
    latestMonth && previousMonth && previousMonth.income > 0
      ? ((latestMonth.income - previousMonth.income) /
          previousMonth.income) *
        100
      : null;

  const years = Array.from(
    new Set([
      ...allMonthlyTotals.map((item) => item.month.slice(0, 4)),
      String(today.getFullYear()),
    ])
  ).sort((a, b) => b.localeCompare(a));

  const highestMonth = [...filteredMonthlyTotals].sort(
    (a, b) => b.income - a.income
  )[0];

  return (
    <main className="min-h-screen bg-[#080808] p-5 text-white md:p-10">
      <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.25em] text-[#D8FF43]">
            Business Performance
          </p>
          <h1 className="mt-2 text-4xl font-bold">
            Finances<span className="text-[#D8FF43]">.</span>
          </h1>
          <p className="mt-2 text-sm text-gray-500">
            Track your agency's income, expenses and profitability.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            onClick={() => {
              setShowMonthlyForm(!showMonthlyForm);
              setShowForm(false);
              setEditingMonthlyId(null);
              setMonthlyForm(emptyMonthlyForm);
              setMessage("");
            }}
            className="rounded-xl border border-[#D8FF43]/40 px-5 py-3 text-sm font-semibold text-[#D8FF43]"
          >
            + Monthly Summary
          </button>

          <button
            onClick={() => {
              setEditingId(null);
              setForm(emptyForm);
              setShowForm(!showForm);
              setShowMonthlyForm(false);
              setMessage("");
            }}
            className="rounded-xl bg-[#D8FF43] px-5 py-3 text-sm font-bold text-black"
          >
            + Add Transaction
          </button>
        </div>
      </header>

      {message && (
        <p className="mb-5 rounded-xl border border-white/10 bg-[#151515] p-4 text-sm text-gray-300">
          {message}
        </p>
      )}

      {/* Historical monthly summary form */}
      {showMonthlyForm && (
        <form
          onSubmit={saveMonthlyRecord}
          className="mb-8 rounded-2xl border border-[#D8FF43]/20 bg-[#111] p-6"
        >
          <h2 className="mb-2 text-xl font-semibold">
            {editingMonthlyId ? "Edit Monthly Summary" : "Add Historical Summary"}
          </h2>
          <p className="mb-6 text-sm text-gray-500">
            Enter the total income received and expenses for a particular month.
          </p>

          <div className="grid gap-4 md:grid-cols-2">
            <label className="space-y-2 text-xs text-gray-400">
              Month
              <input
                required
                type="month"
                value={monthlyForm.month}
                onChange={(e) => updateMonthlyField("month", e.target.value)}
                className={inputClass}
              />
            </label>

            <label className="space-y-2 text-xs text-gray-400">
              Total Income Received (₹)
              <input
                type="number"
                min="0"
                step="0.01"
                value={monthlyForm.income_received}
                onChange={(e) =>
                  updateMonthlyField("income_received", e.target.value)
                }
                className={inputClass}
                placeholder="e.g. 50000"
              />
            </label>

            <label className="space-y-2 text-xs text-gray-400">
              Total Expenses (₹)
              <input
                type="number"
                min="0"
                step="0.01"
                value={monthlyForm.expenses_total}
                onChange={(e) =>
                  updateMonthlyField("expenses_total", e.target.value)
                }
                className={inputClass}
                placeholder="e.g. 12000"
              />
            </label>

            <label className="space-y-2 text-xs text-gray-400 md:col-span-2">
              Notes
              <textarea
                rows={3}
                value={monthlyForm.notes}
                onChange={(e) => updateMonthlyField("notes", e.target.value)}
                className={inputClass}
                placeholder="Optional notes about this month's finances..."
              />
            </label>
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            <button
              disabled={saving}
              className="rounded-xl bg-[#D8FF43] px-6 py-3 text-sm font-bold text-black disabled:opacity-50"
            >
              {saving ? "Saving..." : "Save Monthly Summary"}
            </button>
            <button
              type="button"
              onClick={() => {
                setShowMonthlyForm(false);
                setEditingMonthlyId(null);
              }}
              className="rounded-xl border border-white/10 px-6 py-3 text-sm text-gray-400"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Individual transaction form */}
      {showForm && (
        <form
          onSubmit={saveTransaction}
          className="mb-8 rounded-2xl border border-white/10 bg-[#111] p-6"
        >
          <h2 className="mb-6 text-xl font-semibold">
            {editingId ? "Edit Transaction" : "New Transaction"}
          </h2>

          <div className="grid gap-4 md:grid-cols-2">
            <label className="space-y-2 text-xs text-gray-400">
              Transaction Type
              <select
                required
                value={form.type}
                onChange={(e) => updateField("type", e.target.value)}
                className={inputClass}
              >
                <option value="income">Income</option>
                <option value="expense">Expense</option>
              </select>
            </label>

            <label className="space-y-2 text-xs text-gray-400">
              Amount (₹)
              <input
                required
                type="number"
                min="0.01"
                step="0.01"
                value={form.amount}
                onChange={(e) => updateField("amount", e.target.value)}
                className={inputClass}
                placeholder="10000"
              />
            </label>

            <label className="space-y-2 text-xs text-gray-400">
              Client
              <select
                value={form.client_id}
                onChange={(e) => updateField("client_id", e.target.value)}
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
              Category
              <input
                value={form.category}
                onChange={(e) => updateField("category", e.target.value)}
                className={inputClass}
                placeholder="Website, Social Media, Salary..."
              />
            </label>

            <label className="space-y-2 text-xs text-gray-400">
              Transaction Date
              <input
                required
                type="date"
                value={form.transaction_date}
                onChange={(e) =>
                  updateField("transaction_date", e.target.value)
                }
                className={inputClass}
              />
            </label>

            <label className="space-y-2 text-xs text-gray-400">
              Payment Status
              <select
                value={form.payment_status}
                onChange={(e) => updateField("payment_status", e.target.value)}
                className={inputClass}
              >
                <option value="Completed">Completed</option>
<option value="Pending">Pending</option>
<option value="Partially Paid">Partially Paid</option>
              </select>
            </label>

            <label className="space-y-2 text-xs text-gray-400 md:col-span-2">
              Description
              <input
                value={form.description}
                onChange={(e) => updateField("description", e.target.value)}
                className={inputClass}
                placeholder="e.g. Monthly social media payment"
              />
            </label>

            <label className="space-y-2 text-xs text-gray-400 md:col-span-2">
              Notes
              <textarea
                rows={3}
                value={form.notes}
                onChange={(e) => updateField("notes", e.target.value)}
                className={inputClass}
                placeholder="Additional details..."
              />
            </label>
          </div>

          <div className="mt-6 flex gap-3">
            <button
              disabled={saving}
              className="rounded-xl bg-[#D8FF43] px-6 py-3 text-sm font-bold text-black disabled:opacity-50"
            >
              {saving
                ? "Saving..."
                : editingId
                  ? "Update Transaction"
                  : "Save Transaction"}
            </button>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-xl border border-white/10 px-6 py-3 text-sm text-gray-400"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Year filter */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">Financial Overview</h2>
        <select
          value={selectedYear}
          onChange={(e) => setSelectedYear(e.target.value)}
          className="rounded-xl border border-white/10 bg-[#151515] px-4 py-2 text-sm text-white outline-none"
        >
          <option value="all">All Time</option>
          {years.map((year) => (
            <option key={year} value={year}>
              {year}
            </option>
          ))}
        </select>
      </div>

      {/* Summary cards */}
      <div className="mb-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          {
            label: "Income Received",
            value: revenue,
            color: "text-[#D8FF43]",
          },
          {
            label: "Total Expenses",
            value: expenses,
            color: "text-white",
          },
          {
            label: "Pending Income",
            value: pending,
            color: "text-orange-400",
          },
          {
            label: "Net Profit",
            value: netProfit,
            color: netProfit >= 0 ? "text-[#D8FF43]" : "text-red-400",
          },
        ].map((card) => (
          <div
            key={card.label}
            className="rounded-2xl border border-white/10 bg-[#111] p-6"
          >
            <p className="text-sm text-gray-500">{card.label}</p>
            <p className={`mt-4 text-2xl font-bold ${card.color}`}>
              {loading ? "—" : money(card.value)}
            </p>
          </div>
        ))}
      </div>

      {/* Income and expenses chart */}
      <section className="mb-8 rounded-2xl border border-white/10 bg-[#111] p-6">
        <div className="mb-6">
          <h2 className="text-lg font-semibold">Income vs Expenses</h2>
          <p className="mt-1 text-xs text-gray-500">
            Monthly comparison · Last 12 available months
          </p>
        </div>

        <div className="mb-5 flex flex-wrap gap-5 text-xs text-gray-400">
          <span className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#D8FF43]" />
            Income
          </span>
          <span className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#666]" />
            Expenses
          </span>
        </div>

        {loading ? (
          <p className="py-12 text-center text-sm text-gray-500">
            Loading financial data...
          </p>
        ) : chartData.length === 0 ? (
          <p className="py-12 text-center text-sm text-gray-500">
            Add monthly summaries or transactions to see your graph.
          </p>
        ) : (
          <div className="space-y-5">
            {chartData.map((item) => (
              <div key={item.month}>
                <div className="mb-2 flex justify-between gap-3 text-xs">
                  <span className="text-gray-400">{item.label}</span>
                  <span className="text-gray-300">
                    {money(item.income)} / {money(item.expenses)}
                  </span>
                </div>
                <div className="space-y-1.5">
                  <div className="h-3 overflow-hidden rounded-full bg-white/5">
                    <div
                      className="h-full rounded-full bg-[#D8FF43]"
                      style={{
                        width: `${(item.income / maxChartValue) * 100}%`,
                      }}
                    />
                  </div>
                  <div className="h-3 overflow-hidden rounded-full bg-white/5">
                    <div
                      className="h-full rounded-full bg-[#666]"
                      style={{
                        width: `${(item.expenses / maxChartValue) * 100}%`,
                      }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Month on month insights */}
      <div className="mb-8 grid gap-4 md:grid-cols-3">
        <div className="rounded-2xl border border-white/10 bg-[#111] p-6">
          <p className="text-sm text-gray-500">Month-on-month income growth</p>
          <p
            className={`mt-4 text-2xl font-bold ${
              growth === null
                ? "text-white"
                : growth >= 0
                  ? "text-[#D8FF43]"
                  : "text-red-400"
            }`}
          >
            {growth === null
              ? "—"
              : `${growth >= 0 ? "+" : ""}${growth.toFixed(1)}%`}
          </p>
          <p className="mt-2 text-xs text-gray-600">
            Compared with the previous available month
          </p>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#111] p-6">
          <p className="text-sm text-gray-500">Highest earning month</p>
          <p className="mt-4 text-xl font-bold text-[#D8FF43]">
            {highestMonth ? highestMonth.label : "—"}
          </p>
          <p className="mt-2 text-xs text-gray-600">
            {highestMonth ? money(highestMonth.income) : "No data yet"}
          </p>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#111] p-6">
          <p className="text-sm text-gray-500">Latest month net profit</p>
          <p
            className={`mt-4 text-2xl font-bold ${
              latestMonth && latestMonth.income - latestMonth.expenses < 0
                ? "text-red-400"
                : "text-[#D8FF43]"
            }`}
          >
            {latestMonth
              ? money(latestMonth.income - latestMonth.expenses)
              : "—"}
          </p>
          <p className="mt-2 text-xs text-gray-600">
            {latestMonth ? latestMonth.label : "No data yet"}
          </p>
        </div>
      </div>

      {/* Monthly records */}
      <section className="mb-8 overflow-hidden rounded-2xl border border-white/10 bg-[#111]">
        <div className="border-b border-white/10 p-5">
          <h2 className="font-semibold">Monthly Records</h2>
          <p className="mt-1 text-xs text-gray-500">
            Historical monthly summaries and calculated monthly totals
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[700px] text-left text-sm">
            <thead className="border-b border-white/10 text-xs uppercase text-gray-500">
              <tr>
                <th className="p-5">Month</th>
                <th className="p-5">Income</th>
                <th className="p-5">Expenses</th>
                <th className="p-5">Net Profit</th>
                <th className="p-5">Record</th>
                <th className="p-5">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-gray-500">
                    Loading records...
                  </td>
                </tr>
              ) : filteredMonthlyTotals.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-gray-500">
                    No monthly records yet.
                  </td>
                </tr>
              ) : (
                [...filteredMonthlyTotals].reverse().map((item) => {
                  const summary = monthlyRecords.find(
                    (record) =>
                      record.month_start.slice(0, 7) === item.month
                  );

                  return (
                    <tr
                      key={item.month}
                      className="border-b border-white/5"
                    >
                      <td className="p-5 font-medium">{item.label}</td>
                      <td className="p-5 text-[#D8FF43]">
                        {money(item.income)}
                      </td>
                      <td className="p-5">{money(item.expenses)}</td>
                      <td className="p-5 font-semibold">
                        {money(item.income - item.expenses)}
                      </td>
                      <td className="p-5 text-xs text-gray-500">
                        {summary ? "Monthly summary" : "Transactions"}
                      </td>
                      <td className="p-5">
                        {summary ? (
                          <div className="flex gap-3">
                            <button
                              onClick={() => editMonthlyRecord(summary)}
                              className="text-xs text-[#D8FF43]"
                            >
                              Edit
                            </button>
                            <button
                              onClick={() => deleteMonthlyRecord(summary.id)}
                              className="text-xs text-red-400"
                            >
                              Delete
                            </button>
                          </div>
                        ) : (
                          <span className="text-xs text-gray-600">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Individual transactions */}
      <section className="overflow-hidden rounded-2xl border border-white/10 bg-[#111]">
        <div className="border-b border-white/10 p-5">
          <h2 className="font-semibold">Individual Transactions</h2>
          <p className="mt-1 text-xs text-gray-500">
            Detailed payments, expenses and pending amounts
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-left text-sm">
            <thead className="border-b border-white/10 text-xs uppercase tracking-wider text-gray-500">
              <tr>
                <th className="p-5">Date</th>
                <th className="p-5">Description</th>
                <th className="p-5">Client</th>
                <th className="p-5">Category</th>
                <th className="p-5">Type</th>
                <th className="p-5">Amount</th>
                <th className="p-5">Payment</th>
                <th className="p-5">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={8} className="p-8 text-center text-gray-500">
                    Loading transactions...
                  </td>
                </tr>
              ) : transactions.length === 0 ? (
                <tr>
                  <td colSpan={8} className="p-8 text-center text-gray-500">
                    No transactions recorded yet.
                  </td>
                </tr>
              ) : (
                transactions
                  .filter(
                    (item) =>
                      selectedYear === "all" ||
                      item.transaction_date.startsWith(selectedYear)
                  )
                  .map((item) => (
                    <tr
                      key={item.id}
                      className="border-b border-white/5 hover:bg-white/[0.02]"
                    >
                      <td className="p-5 text-gray-400">
                        {item.transaction_date}
                      </td>
                      <td className="p-5 font-medium">
                        {item.description || "—"}
                      </td>
                      <td className="p-5 text-gray-400">
                        {clientName(item.client_id)}
                      </td>
                      <td className="p-5 text-gray-400">
                        {item.category || "—"}
                      </td>
                      <td className="p-5 capitalize">{item.type}</td>
                      <td className="p-5 font-semibold">
                        {money(Number(item.amount))}
                      </td>
                      <td className="p-5 text-gray-400">
                        {item.payment_status || "—"}
                      </td>
                      <td className="p-5">
                        <div className="flex gap-3">
                          <button
                            onClick={() => editTransaction(item)}
                            className="text-xs text-[#D8FF43]"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => deleteTransaction(item.id)}
                            className="text-xs text-red-400"
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
