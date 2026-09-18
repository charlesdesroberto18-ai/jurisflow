import type { ProcessOption } from "@/lib/data/schedule";

export type ClientOption = { id: string; name: string; status?: string };
export type { ProcessOption };

/** Rótulo curto de processo para selects: nº CNJ (ou tipo de ação) e cliente. */
export function processLabel(p: ProcessOption) {
  return `${p.number ?? p.action_type ?? "Sem número"} (${p.client_name})`;
}

export function ProcessOptions({ processes }: { processes: ProcessOption[] }) {
  return (
    <>
      <option value="">Nenhum</option>
      {processes.map((p) => (
        <option key={p.id} value={p.id}>
          {processLabel(p)}
        </option>
      ))}
    </>
  );
}

export function ClientOptions({ clients }: { clients: ClientOption[] }) {
  return (
    <>
      <option value="">Nenhum</option>
      {clients.map((c) => (
        <option key={c.id} value={c.id}>
          {c.name}
          {c.status === "inativo" ? " (inativo)" : ""}
        </option>
      ))}
    </>
  );
}
