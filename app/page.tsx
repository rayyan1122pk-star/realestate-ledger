"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";

type ProjectSummary = {
  id: string;
  name: string;
  cost: number;
  revenue: number;
  outstanding: number;
  profit: number;
};

function fmt(n: number) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "PKR", maximumFractionDigits: 0 }).format(n);
}

export default function Home() {
  const [projects, setProjects] = useState<ProjectSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [newName, setNewName] = useState("");
  const [creating, setCreating] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const res = await fetch("/api/projects");
    const data = await res.json();
    setProjects(data.projects || []);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const createProject = useCallback(async () => {
    if (!newName.trim()) return;
    setCreating(true);
    await fetch("/api/projects", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: newName.trim() }),
    });
    setNewName("");
    setCreating(false);
    load();
  }, [newName, load]);

  const totalProfit = projects.reduce((s, p) => s + p.profit, 0);
  const totalOutstanding = projects.reduce((s, p) => s + p.outstanding, 0);

  return (
    <div className="flex-1 bg-neutral-950">
      <div className="mx-auto max-w-6xl px-6 py-10">
        <header className="mb-8">
          <div className="flex items-center gap-2 text-sm text-neutral-400">
            <span className="inline-block h-2 w-2 rounded-full bg-emerald-400" />
            Live demo
          </div>
          <h1 className="text-3xl font-semibold tracking-tight bg-gradient-to-r from-amber-300 via-orange-200 to-white bg-clip-text text-transparent">
            PropertyLedger
          </h1>
          <p className="max-w-xl text-neutral-400">
            Track vendor and contractor invoices per project, and client installment payments, automatically.
          </p>
        </header>

        <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <StatCard label="Active Projects" value={projects.length.toString()} />
          <StatCard label="Total Profit (Paid)" value={fmt(totalProfit)} />
          <StatCard label="Outstanding Installments" value={fmt(totalOutstanding)} />
        </div>

        <div className="mb-6 flex gap-2">
          <input
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="New project name, e.g. Bahria Town Sector C"
            className="flex-1 rounded-xl border border-neutral-800 bg-neutral-900/60 px-4 py-2.5 text-sm text-neutral-100 placeholder:text-neutral-500 focus:border-amber-500 focus:outline-none"
          />
          <button
            onClick={createProject}
            disabled={creating}
            className="rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-5 py-2.5 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            {creating ? "Adding…" : "Add Project"}
          </button>
        </div>

        <div className="overflow-x-auto rounded-2xl border border-neutral-800 bg-neutral-900/40">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-neutral-800 text-neutral-400">
                <th className="px-4 py-3 font-medium">Project</th>
                <th className="px-4 py-3 font-medium">Cost</th>
                <th className="px-4 py-3 font-medium">Revenue (Paid)</th>
                <th className="px-4 py-3 font-medium">Outstanding</th>
                <th className="px-4 py-3 font-medium">Profit</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-neutral-500">
                    Loading…
                  </td>
                </tr>
              ) : projects.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-neutral-500">
                    No projects yet, add one above to get started.
                  </td>
                </tr>
              ) : (
                projects.map((p) => (
                  <tr key={p.id} className="border-b border-neutral-800/60 last:border-0 hover:bg-neutral-900/60">
                    <td className="px-4 py-3">
                      <Link href={`/project/${p.id}`} className="font-medium text-amber-300 hover:underline">
                        {p.name}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-neutral-300">{fmt(p.cost)}</td>
                    <td className="px-4 py-3 text-neutral-300">{fmt(p.revenue)}</td>
                    <td className="px-4 py-3 text-neutral-400">{fmt(p.outstanding)}</td>
                    <td className={`px-4 py-3 font-medium ${p.profit >= 0 ? "text-emerald-400" : "text-red-400"}`}>
                      {fmt(p.profit)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <footer className="mt-10 text-center text-sm text-neutral-600">
          Built by{" "}
          <a href="https://ascenta-agency.vercel.app" className="text-neutral-400 hover:text-neutral-200">
            Ascenta
          </a>
          , web development and AI automation agency
        </footer>
      </div>
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-neutral-800 bg-gradient-to-br from-neutral-900 to-neutral-900/40 p-5">
      <p className="text-sm text-neutral-500">{label}</p>
      <p className="mt-1 text-2xl font-semibold text-neutral-100">{value}</p>
    </div>
  );
}
