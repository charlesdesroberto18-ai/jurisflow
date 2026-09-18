import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowLeft, CheckSquare, FileText, Gavel, Hourglass, Pencil } from "lucide-react";
import { DeleteButton } from "@/components/forms/delete-button";
import { Badge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/states";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { Tabs } from "@/components/ui/tabs";
import { getProcess, getProcessRelations } from "@/lib/data/processes";
import {
  appointmentStatusLabel,
  deadlineSituation,
  priorityLabel,
  priorityTone,
  processStatusLabel,
  processStatusTone,
  taskStatusLabel,
  taskStatusTone,
  todayInBrazil,
  type AppointmentStatus,
  type Priority,
  type TaskStatus,
} from "@/lib/domain";
import { formatBytes, formatDate, formatDateTime } from "@/lib/format";
import { deleteProcessAction } from "../actions";
import { MovementsPanel } from "./movements-panel";

export async function generateMetadata({ params }: PageProps<"/processos/[id]">): Promise<Metadata> {
  const { id } = await params;
  const p = await getProcess(id);
  return { title: p.number ?? p.action_type ?? "Processo" };
}

const TABS = ["informacoes", "movimentacoes", "prazos", "audiencias", "tarefas", "documentos"] as const;
type Tab = (typeof TABS)[number];

function InfoRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5 px-5 py-3 sm:flex-row sm:gap-4">
      <dt className="w-40 shrink-0 text-sm text-ink-3">{label}</dt>
      <dd className="min-w-0 text-sm break-words text-ink">{children || "—"}</dd>
    </div>
  );
}

function ComingSoon({ module, phase }: { module: string; phase: number }) {
  return <p className="px-5 pb-6 text-center text-sm text-ink-3">O cadastro chega com o módulo {module} (fase {phase}).</p>;
}

export default async function ProcessPage({ params, searchParams }: PageProps<"/processos/[id]">) {
  const { id } = await params;
  const { aba } = await searchParams;
  const tab: Tab = TABS.includes(aba as Tab) ? (aba as Tab) : "informacoes";

  const [process, rel] = await Promise.all([getProcess(id), getProcessRelations(id)]);
  const base = `/processos/${process.id}`;
  const today = todayInBrazil();
  const openDeadlines = rel.deadlines.filter((d) => d.status === "pendente");
  const overdue = openDeadlines.filter((d) => d.due_date < today).length;

  const tabs = [
    { key: "informacoes", label: "Informações" },
    { key: "movimentacoes", label: "Movimentações", count: rel.movements.length },
    { key: "prazos", label: "Prazos", count: openDeadlines.length },
    { key: "audiencias", label: "Audiências", count: rel.hearings.length },
    { key: "tarefas", label: "Tarefas", count: rel.tasks.filter((t) => t.status !== "concluida").length },
    { key: "documentos", label: "Documentos", count: rel.documents.length },
  ].map((t) => ({ ...t, href: t.key === "informacoes" ? base : `${base}?aba=${t.key}` }));

  const nextHearing = rel.hearings
    .filter((h) => h.status === "agendado" && h.starts_at >= new Date().toISOString())
    .sort((a, b) => a.starts_at.localeCompare(b.starts_at))[0];

  return (
    <>
      <Link href="/processos" className="mb-4 inline-flex items-center gap-1.5 text-sm text-ink-3 hover:text-ink">
        <ArrowLeft className="size-4" aria-hidden />
        Processos
      </Link>

      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h1 className="font-mono text-xl font-medium tracking-[-0.01em] break-all sm:text-2xl">{process.number ?? "Processo sem número"}</h1>
          <p className="mt-1 text-ink-2">
            {process.client ? (
              <Link href={`/clientes/${process.client.id}`} className="font-medium text-ink hover:text-brand hover:underline">
                {process.client.name}
              </Link>
            ) : (
              "Cliente removido"
            )}
            {process.opposing_party && <span className="text-ink-3"> x {process.opposing_party}</span>}
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-ink-2">
            <Badge tone={processStatusTone[process.status]}>{processStatusLabel[process.status]}</Badge>
            {process.practice_area && <Badge>{process.practice_area}</Badge>}
            {overdue > 0 && <Badge tone="danger">{overdue === 1 ? "1 prazo vencido" : `${overdue} prazos vencidos`}</Badge>}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href={`${base}/editar`} className={buttonClasses("secondary")}>
            <Pencil className="size-4" aria-hidden />
            Editar
          </Link>
          <DeleteButton
            action={deleteProcessAction.bind(null, process.id)}
            title="Excluir processo?"
            description="Movimentações e prazos do processo serão excluídos definitivamente. Audiências, tarefas, documentos e lançamentos financeiros continuam existindo, sem vínculo com o processo."
            confirmLabel="Excluir processo"
          />
        </div>
      </div>

      <Tabs items={tabs} active={tab} label="Seções do processo" />

      <div className="mt-6">
        {tab === "informacoes" && (
          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader title="Dados do processo" />
              <dl className="divide-y divide-line">
                <InfoRow label="Tipo de ação">{process.action_type}</InfoRow>
                <InfoRow label="Área">{process.practice_area}</InfoRow>
                <InfoRow label="Parte contrária">{process.opposing_party}</InfoRow>
                <InfoRow label="Data de entrada">{process.filed_at && formatDate(process.filed_at)}</InfoRow>
              </dl>
            </Card>
            <Card>
              <CardHeader title="Juízo" />
              <dl className="divide-y divide-line">
                <InfoRow label="Tribunal">{process.court}</InfoRow>
                <InfoRow label="Vara">{process.court_division}</InfoRow>
                <InfoRow label="Comarca">{process.district}</InfoRow>
                <InfoRow label="Próxima audiência">
                  {nextHearing && (
                    <Link href={`${base}?aba=audiencias`} className="text-brand hover:underline">
                      {formatDateTime(nextHearing.starts_at)}
                    </Link>
                  )}
                </InfoRow>
              </dl>
            </Card>
            <Card className="lg:col-span-2">
              <CardHeader title="Observações" />
              <p className="px-5 py-4 text-sm whitespace-pre-line text-ink-2">{process.notes || "Nenhuma observação."}</p>
            </Card>
            {rel.movements[0] && (
              <Card className="lg:col-span-2">
                <CardHeader
                  title="Última movimentação"
                  action={
                    <Link href={`${base}?aba=movimentacoes`} className="text-sm font-medium text-brand hover:underline">
                      Ver todas
                    </Link>
                  }
                />
                <div className="grid gap-1 px-5 py-4 sm:grid-cols-[110px_1fr] sm:gap-4">
                  <span className="tabular text-sm text-ink-3">{formatDate(rel.movements[0].occurred_on)}</span>
                  <p className="text-sm whitespace-pre-line">{rel.movements[0].description}</p>
                </div>
              </Card>
            )}
          </div>
        )}

        {tab === "movimentacoes" && <MovementsPanel processId={process.id} movements={rel.movements} />}

        {tab === "prazos" && (
          <Card>
            {rel.deadlines.length === 0 ? (
              <>
                <EmptyState icon={Hourglass} title="Nenhum prazo neste processo" />
                <ComingSoon module="Prazos" phase={5} />
              </>
            ) : (
              <Table>
                <THead>
                  <tr>
                    <TH>Prazo</TH>
                    <TH>Data</TH>
                    <TH>Prioridade</TH>
                    <TH>Situação</TH>
                  </tr>
                </THead>
                <TBody>
                  {rel.deadlines.map((d) => {
                    const s = deadlineSituation(d.status as "pendente" | "concluido", d.due_date);
                    return (
                      <TR key={d.id}>
                        <TD className={d.status === "concluido" ? "text-ink-3 line-through" : "font-medium"}>{d.title}</TD>
                        <TD className="tabular whitespace-nowrap text-ink-2">{formatDate(d.due_date)}</TD>
                        <TD>
                          <Badge tone={priorityTone[d.priority as Priority]}>{priorityLabel[d.priority as Priority]}</Badge>
                        </TD>
                        <TD>
                          <Badge tone={s.tone}>{s.label}</Badge>
                        </TD>
                      </TR>
                    );
                  })}
                </TBody>
              </Table>
            )}
          </Card>
        )}

        {tab === "audiencias" && (
          <Card>
            {rel.hearings.length === 0 ? (
              <>
                <EmptyState icon={Gavel} title="Nenhuma audiência neste processo" />
                <ComingSoon module="Agenda" phase={5} />
              </>
            ) : (
              <Table>
                <THead>
                  <tr>
                    <TH>Audiência</TH>
                    <TH>Data e hora</TH>
                    <TH>Local</TH>
                    <TH>Situação</TH>
                  </tr>
                </THead>
                <TBody>
                  {rel.hearings.map((h) => (
                    <TR key={h.id}>
                      <TD className="font-medium">{h.title}</TD>
                      <TD className="tabular whitespace-nowrap text-ink-2">{formatDateTime(h.starts_at)}</TD>
                      <TD className="text-ink-2">{h.location ?? "—"}</TD>
                      <TD>
                        <Badge tone={h.status === "agendado" ? "info" : "neutral"}>
                          {appointmentStatusLabel[h.status as AppointmentStatus]}
                        </Badge>
                      </TD>
                    </TR>
                  ))}
                </TBody>
              </Table>
            )}
          </Card>
        )}

        {tab === "tarefas" && (
          <Card>
            {rel.tasks.length === 0 ? (
              <>
                <EmptyState icon={CheckSquare} title="Nenhuma tarefa neste processo" />
                <ComingSoon module="Tarefas" phase={5} />
              </>
            ) : (
              <Table>
                <THead>
                  <tr>
                    <TH>Tarefa</TH>
                    <TH>Prazo</TH>
                    <TH>Prioridade</TH>
                    <TH>Status</TH>
                  </tr>
                </THead>
                <TBody>
                  {rel.tasks.map((t) => {
                    const late = t.status !== "concluida" && t.due_date && t.due_date < today;
                    return (
                      <TR key={t.id}>
                        <TD className={t.status === "concluida" ? "text-ink-3 line-through" : "font-medium"}>{t.title}</TD>
                        <TD className={`tabular whitespace-nowrap ${late ? "font-medium text-danger" : "text-ink-2"}`}>
                          {t.due_date ? formatDate(t.due_date) : "—"}
                          {late && " (atrasada)"}
                        </TD>
                        <TD>
                          <Badge tone={priorityTone[t.priority as Priority]}>{priorityLabel[t.priority as Priority]}</Badge>
                        </TD>
                        <TD>
                          <Badge tone={taskStatusTone[t.status as TaskStatus]}>{taskStatusLabel[t.status as TaskStatus]}</Badge>
                        </TD>
                      </TR>
                    );
                  })}
                </TBody>
              </Table>
            )}
          </Card>
        )}

        {tab === "documentos" && (
          <Card>
            {rel.documents.length === 0 ? (
              <>
                <EmptyState icon={FileText} title="Nenhum documento neste processo" />
                <ComingSoon module="Documentos" phase={6} />
              </>
            ) : (
              <Table>
                <THead>
                  <tr>
                    <TH>Arquivo</TH>
                    <TH>Categoria</TH>
                    <TH>Tamanho</TH>
                    <TH>Enviado em</TH>
                  </tr>
                </THead>
                <TBody>
                  {rel.documents.map((d) => (
                    <TR key={d.id}>
                      <TD className="font-medium">{d.name}</TD>
                      <TD className="text-ink-2">{d.category ?? "—"}</TD>
                      <TD className="tabular text-ink-2">{formatBytes(d.size_bytes)}</TD>
                      <TD className="tabular text-ink-2">{formatDate(d.created_at)}</TD>
                    </TR>
                  ))}
                </TBody>
              </Table>
            )}
          </Card>
        )}
      </div>
    </>
  );
}
