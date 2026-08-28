"use client";

import { useCallback, useEffect, useState, use } from "react";
import Link from "next/link";

type Project = { id: string; name: string };
type Invoice = {
  id: string;
  vendor: string | null;
  amount: number | null;
  currency: string | null;
  invoice_date: string | null;
  category: string | null;
  filename: string;
};
type Installment = {
  id: string;
  buyer_name: string;
  amount: number;
  due_date: string;
  paid: boolean;
};

const CATEGORY_COLORS: Record<string, string> = {
  Materials: "bg-amber-500/15 text-amber-300 border-amber-500/30",
  Labor: "bg-cyan-500/15 text-cyan-300 border-cyan-500/30",
  Marketing: "bg-pink-500/15 text-pink-300 border-pink-500/30",
  "Legal & NOC": "bg-violet-500/15 text-violet-300 border-violet-500/30",
  Equipment: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
  Utilities: "bg-blue-500/15 text-blue-300 border-blue-500/30",
  Other: "bg-neutral-500/15 text-neutral-300 border-neutral-500/30",
};

function fmt(n: number) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "PKR", maximumFractionDigits: 0 }).format(n);
}

export default function ProjectDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [project, setProject] = useState<Project | null>(null);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [installments, setInstallments] = useState<Installment[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [buyerName, setBuyerName] = useState("");
  const [buyerAmount, setBuyerAmount] = useState("");
  const [buyerDue, setBuyerDue] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    const res = await fetch(`/api/project/${id}`);
    const data = await res.json();
    setProject(data.project);
    setInvoices(data.invoices || []);
    setInstallments(data.installments || []);
    setLoading(false);
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const handleUpload = useCallback(
    async (file: File) => {
      setError(null);
      setUploading(true);
      try {
        const formData = new FormData();
        formData.append("file", file);
        formData.append("project_id", id);
        const res = await fetch("/api/extract", { method: "POST", body: formData });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Upload failed");
        await load();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Upload failed");
      } finally {
        setUploading(false);
      }
    },
    [id, load]
  );

  const addInstallment = useCallback(async () => {
    if (!buyerName.trim() || !buyerAmount || !buyerDue) return;
    await fetch("/api/installments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ project_id: id, buyer_name: buyerName, amount: Number(buyerAmount), due_date: buyerDue, paid: false }),
    });
    setBuyerName("");
    setBuyerAmount("");
    setBuyerDue("");
    load();
  }, [id, buyerName, buyerAmount, buyerDue, load]);

  const togglePaid = useCallback(
    async (installmentId: string, paid: boolean) => {
      await fetch("/api/installments", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: installmentId, paid: !paid }),
      });
      load();
    },
    [load]
  );

  const totalCost = invoices.reduce((s, i) => s + (i.amount || 0), 0);
  const totalPaid = installments.filter((i) => i.paid).reduce((s, i) => s + i.amount, 0);
  const totalOutstanding = installments.filter((i) => !i.paid).reduce((s, i) => s + i.amount, 0);

  return (
    <div className="flex-1 bg-neutral-950">
      <div className="mx-auto max-w-6xl px-6 py-10">
        <Link href="/" className="text-sm text-neutral-500 hover:text-neutral-300">
          ← All Projects
        </Link>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-neutral-100">
          {loading ? "Loading…" : project?.name}
        </h1>

        <div className="mb-8 mt-6 grid grid-cols-1 gap-4 sm:grid-cols-4">
          <StatCard label="Total Cost" value={fmt(totalCost)} />
          <StatCard label="Paid Installments" value={fmt(totalPaid)} />
          <StatCard label="Outstanding" value={fmt(totalOutstanding)} />
          <StatCard label="Profit" value={fmt(totalPaid - totalCost)} highlight={totalPaid - totalCost >= 0} />
        </div>

        {/* Invoice upload */}
        <h2 className="mb-3 text-sm font-medium uppercase tracking-wide text-neutral-500">Vendor & Contractor Invoices</h2>
        <div className="mb-6 flex flex-col items-center gap-3 rounded-2xl border-2 border-dashed border-neutral-800 bg-neutral-900/40 p-8 text-center">
          <p className="text-neutral-300">{uploading ? "Extracting data…" : "Upload an invoice PDF"}</p>
          <label className="cursor-pointer rounded-full bg-gradient-to-r from-amber-500 to-orange-500 px-5 py-2 text-sm font-medium text-white transition-opacity hover:opacity-90">
            {uploading ? "Uploading…" : "Choose File"}
            <input
              type="file"
              accept="application/pdf"
              className="hidden"
              disabled={uploading}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleUpload(file);
                e.target.value = "";
              }}
            />
          </label>
          {error && <p className="text-sm text-red-400">{error}</p>}
        </div>

        <div className="mb-10 overflow-x-auto rounded-2xl border border-neutral-800 bg-neutral-900/40">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-neutral-800 text-neutral-400">
                <th className="px-4 py-3 font-medium">Vendor</th>
                <th className="px-4 py-3 font-medium">Amount</th>
                <th className="px-4 py-3 font-medium">Date</th>
                <th className="px-4 py-3 font-medium">Category</th>
              </tr>
            </thead>
            <tbody>
              {invoices.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-6 text-center text-neutral-500">
                    No invoices uploaded yet for this project.
                  </td>
                </tr>
              ) : (
                invoices.map((inv) => (
                  <tr key={inv.id} className="border-b border-neutral-800/60 last:border-0">
                    <td className="px-4 py-3 text-neutral-200">{inv.vendor || "Unknown"}</td>
                    <td className="px-4 py-3 text-neutral-200">
                      {inv.amount !== null ? fmt(inv.amount) : "—"}
                    </td>
                    <td className="px-4 py-3 text-neutral-400">{inv.invoice_date || "—"}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-block rounded-full border px-2.5 py-0.5 text-xs ${
                          CATEGORY_COLORS[inv.category || "Other"] || CATEGORY_COLORS.Other
                        }`}
                      >
                        {inv.category || "Other"}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Client installments */}
        <h2 className="mb-3 text-sm font-medium uppercase tracking-wide text-neutral-500">Client Installments</h2>
        <div className="mb-4 flex flex-wrap gap-2">
          <input
            value={buyerName}
            onChange={(e) => setBuyerName(e.target.value)}
            placeholder="Buyer name"
            className="flex-1 min-w-[160px] rounded-xl border border-neutral-800 bg-neutral-900/60 px-3 py-2 text-sm text-neutral-100 placeholder:text-neutral-500 focus:border-amber-500 focus:outline-none"
          />
          <input
            value={buyerAmount}
            onChange={(e) => setBuyerAmount(e.target.value)}
            placeholder="Amount"
            type="number"
            className="w-32 rounded-xl border border-neutral-800 bg-neutral-900/60 px-3 py-2 text-sm text-neutral-100 placeholder:text-neutral-500 focus:border-amber-500 focus:outline-none"
          />
          <input
            value={buyerDue}
            onChange={(e) => setBuyerDue(e.target.value)}
            type="date"
            className="rounded-xl border border-neutral-800 bg-neutral-900/60 px-3 py-2 text-sm text-neutral-100 focus:border-amber-500 focus:outline-none"
          />
          <button
            onClick={addInstallment}
            className="rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-4 py-2 text-sm font-medium text-white transition-opacity hover:opacity-90"
          >
            Add
          </button>
        </div>

        <div className="overflow-x-auto rounded-2xl border border-neutral-800 bg-neutral-900/40">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-neutral-800 text-neutral-400">
                <th className="px-4 py-3 font-medium">Buyer</th>
                <th className="px-4 py-3 font-medium">Amount</th>
                <th className="px-4 py-3 font-medium">Due Date</th>
                <th className="px-4 py-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {installments.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-6 text-center text-neutral-500">
                    No installments tracked yet for this project.
                  </td>
                </tr>
              ) : (
                installments.map((inst) => (
                  <tr key={inst.id} className="border-b border-neutral-800/60 last:border-0">
                    <td className="px-4 py-3 text-neutral-200">{inst.buyer_name}</td>
                    <td className="px-4 py-3 text-neutral-200">{fmt(inst.amount)}</td>
                    <td className="px-4 py-3 text-neutral-400">{inst.due_date}</td>
                    <td className="px-4 py-3">
                      <button
                        onClick={() => togglePaid(inst.id, inst.paid)}
                        className={`rounded-full border px-2.5 py-0.5 text-xs transition-colors ${
                          inst.paid
                            ? "border-emerald-500/30 bg-emerald-500/15 text-emerald-300"
                            : "border-red-500/30 bg-red-500/15 text-red-300"
                        }`}
                      >
                        {inst.paid ? "Paid" : "Outstanding"}
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function StatCard({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <div className="rounded-2xl border border-neutral-800 bg-gradient-to-br from-neutral-900 to-neutral-900/40 p-5">
      <p className="text-sm text-neutral-500">{label}</p>
      <p className={`mt-1 text-2xl font-semibold ${highlight === false ? "text-red-400" : "text-neutral-100"}`}>{value}</p>
    </div>
  );
}
