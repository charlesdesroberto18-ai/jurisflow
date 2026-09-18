"use server";

import { revalidatePath } from "next/cache";
import type { FormState } from "@/lib/form-state";
import { createClient } from "@/lib/supabase/server";

export async function loadDemoData(): Promise<FormState> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("seed_demo_data");
  if (error) return { status: "error", message: "Não foi possível carregar os dados de demonstração. Tente novamente." };

  revalidatePath("/", "layout");
  const created = typeof data === "string" && data.startsWith("Dados de demonstração criados");
  return {
    status: created ? "success" : "error",
    message: created ? "Dados de demonstração carregados." : "Seu escritório já tem clientes; os dados de demonstração não foram carregados.",
  };
}
