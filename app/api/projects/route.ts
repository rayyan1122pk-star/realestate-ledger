import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";

export async function GET() {
  const { data: projects, error } = await supabase.from("projects").select("*").order("created_at", { ascending: false });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const { data: invoices } = await supabase.from("ledger_invoices").select("project_id, amount");
  const { data: installments } = await supabase.from("installments").select("project_id, amount, paid");

  const result = (projects || []).map((p) => {
    const cost = (invoices || []).filter((i) => i.project_id === p.id).reduce((s, i) => s + (i.amount || 0), 0);
    const revenue = (installments || [])
      .filter((i) => i.project_id === p.id && i.paid)
      .reduce((s, i) => s + (i.amount || 0), 0);
    const outstanding = (installments || [])
      .filter((i) => i.project_id === p.id && !i.paid)
      .reduce((s, i) => s + (i.amount || 0), 0);
    return { ...p, cost, revenue, outstanding, profit: revenue - cost };
  });

  return NextResponse.json({ projects: result });
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { data, error } = await supabase.from("projects").insert({ name: body.name }).select().single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ project: data });
}
