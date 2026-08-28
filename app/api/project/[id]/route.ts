import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";

export async function GET(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;

  const { data: project, error: projErr } = await supabase.from("projects").select("*").eq("id", id).single();
  if (projErr) return NextResponse.json({ error: projErr.message }, { status: 404 });

  const { data: invoices } = await supabase
    .from("ledger_invoices")
    .select("*")
    .eq("project_id", id)
    .order("created_at", { ascending: false });

  const { data: installments } = await supabase
    .from("installments")
    .select("*")
    .eq("project_id", id)
    .order("due_date", { ascending: true });

  return NextResponse.json({ project, invoices: invoices || [], installments: installments || [] });
}
