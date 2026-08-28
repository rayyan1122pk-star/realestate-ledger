import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { data, error } = await supabase
    .from("installments")
    .insert({
      project_id: body.project_id,
      buyer_name: body.buyer_name,
      amount: body.amount,
      due_date: body.due_date,
      paid: !!body.paid,
    })
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ installment: data });
}

export async function PATCH(req: NextRequest) {
  const body = await req.json();
  const { data, error } = await supabase
    .from("installments")
    .update({ paid: body.paid })
    .eq("id", body.id)
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ installment: data });
}
