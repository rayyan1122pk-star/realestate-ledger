import { createClient } from "@supabase/supabase-js";

const supabaseUrl =
  process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || "https://placeholder.supabase.co";
const supabaseKey =
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "placeholder-key";

export const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: { persistSession: false },
});

export type Project = {
  id: string;
  name: string;
  created_at: string;
};

export type LedgerInvoice = {
  id: string;
  project_id: string;
  filename: string;
  vendor: string | null;
  amount: number | null;
  currency: string | null;
  invoice_date: string | null;
  category: string | null;
  extraction_method: string;
  created_at: string;
};

export type Installment = {
  id: string;
  project_id: string;
  buyer_name: string;
  amount: number;
  due_date: string;
  paid: boolean;
  created_at: string;
};
