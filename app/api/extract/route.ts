import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";
import { extractHeuristic, extractWithAI } from "@/lib/extract";
import { extractPdfText } from "@/lib/pdfText";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    const projectId = formData.get("project_id") as string | null;

    if (!file) return NextResponse.json({ error: "No file uploaded" }, { status: 400 });
    if (!projectId) return NextResponse.json({ error: "No project selected" }, { status: 400 });
    if (file.type !== "application/pdf") {
      return NextResponse.json({ error: "Only PDF files are supported in this demo" }, { status: 400 });
    }
    if (file.size > 10 * 1024 * 1024) {
      return NextResponse.json({ error: "File too large (max 10MB)" }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const text = extractPdfText(buffer);

    if (!text.trim()) {
      return NextResponse.json(
        { error: "Couldn't read any text from this PDF, it may be a scanned image without OCR." },
        { status: 422 }
      );
    }

    const extracted = process.env.OPENAI_API_KEY ? await extractWithAI(text) : extractHeuristic(text);

    const { data, error } = await supabase
      .from("ledger_invoices")
      .insert({
        project_id: projectId,
        filename: file.name,
        vendor: extracted.vendor,
        amount: extracted.amount,
        currency: extracted.currency,
        invoice_date: extracted.invoice_date,
        category: extracted.category,
        raw_text: text.slice(0, 4000),
        extraction_method: extracted.extraction_method,
      })
      .select()
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ invoice: data });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
