import "server-only";
import type { Channel } from "@/lib/domain";
import { sanitizeSearch } from "@/lib/search";
import { createClient } from "@/lib/supabase/server";

const UUID = /^[0-9a-f-]{36}$/i;

export type CommunicationItem = {
  id: string;
  channel: Channel;
  occurred_at: string;
  subject: string;
  description: string | null;
  client: { id: string; name: string } | null;
  process: { id: string; number: string | null } | null;
};

export async function listCommunications({ clientId, channel, q }: { clientId?: string; channel?: Channel; q?: string }) {
  const supabase = await createClient();
  let query = supabase
    .from("communications")
    .select("id, channel, occurred_at, subject, description, client:clients(id, name), process:processes(id, number)")
    .order("occurred_at", { ascending: false })
    .limit(300);

  if (clientId && UUID.test(clientId)) query = query.eq("client_id", clientId);
  if (channel) query = query.eq("channel", channel);
  const term = q ? sanitizeSearch(q) : "";
  if (term) query = query.or(`subject.ilike."*${term}*",description.ilike."*${term}*"`);

  const { data, error } = await query;
  if (error) throw new Error("Falha ao carregar o histórico de atendimento.");
  return (data ?? []) as unknown as CommunicationItem[];
}
