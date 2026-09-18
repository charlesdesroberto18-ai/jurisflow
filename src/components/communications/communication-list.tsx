"use client";

import Link from "next/link";
import { useState } from "react";
import { Mail, MessageCircle, MessagesSquare, Pencil, Phone, Plus, Trash2, Users, type LucideIcon } from "lucide-react";
import { DeleteButton } from "@/components/forms/delete-button";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/states";
import type { ClientOption, ProcessOption } from "@/components/schedule/options";
import { deleteCommunicationAction } from "@/lib/actions/communications";
import { cn } from "@/lib/cn";
import type { CommunicationItem } from "@/lib/data/communications";
import { isoDateInBrazil, labelLongDay, relativeDay, timeInBrazil, todayISO } from "@/lib/dates";
import { channelLabel, type Channel } from "@/lib/domain";
import { CommunicationModal, type CommunicationFormData } from "./communication-modal";

const CHANNEL_STYLE: Record<Channel, { icon: LucideIcon; className: string }> = {
  whatsapp: { icon: MessageCircle, className: "bg-success-soft text-success" },
  ligacao: { icon: Phone, className: "bg-info-soft text-info" },
  email: { icon: Mail, className: "bg-warning-soft text-warning" },
  reuniao: { icon: Users, className: "bg-brand-soft text-brand" },
  outro: { icon: MessagesSquare, className: "bg-ink/[0.06] text-ink-2" },
};

type Props = {
  communications: CommunicationItem[];
  clients: ClientOption[];
  processes: ProcessOption[];
  defaultClientId?: string;
  hideClient?: boolean;
  emptyTitle?: string;
  emptyDescription?: string;
};

/** Histórico de atendimento em linha do tempo, agrupado por dia. */
export function CommunicationList({ communications, clients, processes, defaultClientId, hideClient, emptyTitle, emptyDescription }: Props) {
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<CommunicationFormData | null>(null);
  const today = todayISO();

  const groups: { day: string; items: CommunicationItem[] }[] = [];
  for (const c of communications) {
    const day = isoDateInBrazil(c.occurred_at);
    const last = groups[groups.length - 1];
    if (last?.day === day) last.items.push(c);
    else groups.push({ day, items: [c] });
  }
  const dayTitle = (day: string) => {
    const rel = relativeDay(day, today);
    return rel === "Hoje" || rel === "Ontem" ? rel : labelLongDay(day);
  };

  return (
    <>
      <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-3">
        <p className="text-sm text-ink-3">{communications.length === 1 ? "1 atendimento" : `${communications.length} atendimentos`}</p>
        <Button size="sm" onClick={() => setCreating(true)}>
          <Plus className="size-4" aria-hidden />
          Registrar atendimento
        </Button>
      </div>

      {communications.length === 0 ? (
        <EmptyState
          icon={MessagesSquare}
          title={emptyTitle ?? "Nenhum atendimento registrado"}
          description={emptyDescription ?? "Registre conversas por WhatsApp, ligações, e-mails e reuniões para manter o histórico do cliente."}
        />
      ) : (
        groups.map((g) => (
          <section key={g.day} aria-label={dayTitle(g.day)}>
            <h3 className="border-b border-line bg-subtle px-5 py-2 text-sm font-medium text-ink-2">{dayTitle(g.day)}</h3>
            <ol className="divide-y divide-line">
              {g.items.map((c) => {
                const style = CHANNEL_STYLE[c.channel];
                const Icon = style.icon;
                return (
                  <li key={c.id} className="flex gap-3 px-5 py-4">
                    <span className={cn("grid size-9 shrink-0 place-items-center rounded-full", style.className)} title={channelLabel[c.channel]}>
                      <Icon className="size-4" aria-hidden />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="font-medium">{c.subject}</p>
                      <p className="mt-0.5 flex flex-wrap gap-x-3 text-sm text-ink-3">
                        <span>
                          {channelLabel[c.channel]}, <span className="tabular">{timeInBrazil(c.occurred_at)}</span>
                        </span>
                        {!hideClient && c.client && (
                          <Link href={`/clientes/${c.client.id}?aba=comunicacao`} className="text-ink-2 hover:text-brand hover:underline">
                            {c.client.name}
                          </Link>
                        )}
                        {c.process && (
                          <Link href={`/processos/${c.process.id}`} className="font-mono text-[13px] whitespace-nowrap text-ink-2 hover:text-brand hover:underline">
                            {c.process.number ?? "Processo"}
                          </Link>
                        )}
                      </p>
                      {c.description && <p className="mt-1.5 max-w-prose text-sm whitespace-pre-line text-ink-2">{c.description}</p>}
                    </div>
                    <div className="flex shrink-0 items-start gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label="Editar atendimento"
                        onClick={() =>
                          setEditing({
                            id: c.id,
                            client_id: c.client?.id ?? "",
                            process_id: c.process?.id ?? null,
                            channel: c.channel,
                            occurred_at: c.occurred_at,
                            subject: c.subject,
                            description: c.description,
                          })
                        }
                      >
                        <Pencil className="size-4" />
                      </Button>
                      <DeleteButton
                        action={deleteCommunicationAction.bind(null, c.id)}
                        title="Excluir atendimento?"
                        description={`O registro "${c.subject}" será excluído definitivamente.`}
                        variant="ghost"
                        size="icon"
                        label={<Trash2 className="size-4" />}
                        aria-label="Excluir atendimento"
                      />
                    </div>
                  </li>
                );
              })}
            </ol>
          </section>
        ))
      )}

      <CommunicationModal open={creating} onClose={() => setCreating(false)} clients={clients} processes={processes} defaultClientId={defaultClientId} />
      <CommunicationModal
        open={editing !== null}
        onClose={() => setEditing(null)}
        clients={clients}
        processes={processes}
        communication={editing ?? undefined}
      />
    </>
  );
}
