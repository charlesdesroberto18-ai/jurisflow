import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowLeft, FileSignature, FileText, MessageCircle, MessagesSquare, Pencil, Plus, Scale, Wallet } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/states";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { Tabs } from "@/components/ui/tabs";
import { formatCep, formatDocument, formatPhone, whatsappLink } from "@/lib/br";
import { getClient, getClientRelations } from "@/lib/data/clients";
import {
  channelLabel,
  clientStatusLabel,
  clientStatusTone,
  clientTypeLabel,
  contractStatusLabel,
  contractStatusTone,
  processStatusLabel,
  processStatusTone,
  todayInBrazil,
  transactionKindLabel,
  transactionSituation,
  type Channel,
  type ContractStatus,
  type ProcessStatus,
  type TransactionKind,
  type TransactionStatus,
} from "@/lib/domain";
import { formatBytes, formatCurrency, formatDate, formatDateTime } from "@/lib/format";
import { DeleteButton } from "@/components/forms/delete-button";
import { deleteClientAction } from "../actions";

export async function generateMetadata({ params }: PageProps<"/clientes/[id]">): Promise<Metadata> {
  const { id } = await params;
  const client = await getClient(id);
  return { title: client.name };
}

const TABS = ["dados", "processos", "documentos", "contratos", "financeiro", "comunicacao"] as const;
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
  return <p className="px-5 pb-6 text-center text-sm text-ink-3">O cadastro por aqui chega com o módulo {module} (fase {phase}).</p>;
}

export default async function ClientPage({ params, searchParams }: PageProps<"/clientes/[id]">) {
  const { id } = await params;
  const { aba } = await searchParams;
  const tab: Tab = TABS.includes(aba as Tab) ? (aba as Tab) : "dados";

  const [client, rel] = await Promise.all([getClient(id), getClientRelations(id)]);
  const base = `/clientes/${client.id}`;
  const today = todayInBrazil();

  const openTx = rel.transactions.filter((t) => t.status === "pendente");
  const received = rel.transactions
    .filter((t) => t.status === "pago" && t.kind !== "despesa")
    .reduce((s, t) => s + Number(t.amount), 0);
  const receivable = openTx.filter((t) => t.kind !== "despesa").reduce((s, t) => s + Number(t.amount), 0);
  const overdue = openTx.filter((t) => t.kind !== "despesa" && t.due_date < today).reduce((s, t) => s + Number(t.amount), 0);

  const tabs = [
    { key: "dados", label: "Dados" },
    { key: "processos", label: "Processos", count: rel.processes.length },
    { key: "documentos", label: "Documentos", count: rel.documents.length },
    { key: "contratos", label: "Contratos", count: rel.contracts.length },
    { key: "financeiro", label: "Financeiro", count: rel.transactions.length },
    { key: "comunicacao", label: "Comunicação", count: rel.communications.length },
  ].map((t) => ({ ...t, href: t.key === "dados" ? base : `${base}?aba=${t.key}` }));

  return (
    <>
      <Link href="/clientes" className="mb-4 inline-flex items-center gap-1.5 text-sm text-ink-3 hover:text-ink">
        <ArrowLeft className="size-4" aria-hidden />
        Clientes
      </Link>

      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-[-0.01em] break-words">{client.name}</h1>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-ink-2">
            <Badge tone={clientStatusTone[client.status]}>{clientStatusLabel[client.status]}</Badge>
            <span>{clientTypeLabel[client.type]}</span>
            {client.document && <span className="tabular text-ink-3">{formatDocument(client.document, client.type)}</span>}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {client.whatsapp && (
            <a href={whatsappLink(client.whatsapp)} target="_blank" rel="noopener noreferrer" className={buttonClasses("secondary")}>
              <MessageCircle className="size-4" aria-hidden />
              WhatsApp
            </a>
          )}
          <Link href={`${base}/editar`} className={buttonClasses("secondary")}>
            <Pencil className="size-4" aria-hidden />
            Editar
          </Link>
          <DeleteButton
            action={deleteClientAction.bind(null, client.id)}
            title="Excluir cliente?"
            description={
              <>
                <strong className="font-medium text-ink">{client.name}</strong> e o histórico de comunicação serão excluídos
                definitivamente. Clientes com processos ou contratos não podem ser excluídos.
              </>
            }
            confirmLabel="Excluir cliente"
          />
        </div>
      </div>

      <Tabs items={tabs} active={tab} label="Seções do cliente" />

      <div className="mt-6">
        {tab === "dados" && (
          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader title="Identificação e contato" />
              <dl className="divide-y divide-line">
                <InfoRow label={client.type === "pf" ? "CPF" : "CNPJ"}>
                  {client.document && <span className="tabular">{formatDocument(client.document, client.type)}</span>}
                </InfoRow>
                {client.type === "pf" && <InfoRow label="Nascimento">{client.birth_date && formatDate(client.birth_date)}</InfoRow>}
                <InfoRow label="Telefone">{client.phone && <span className="tabular">{formatPhone(client.phone)}</span>}</InfoRow>
                <InfoRow label="WhatsApp">{client.whatsapp && <span className="tabular">{formatPhone(client.whatsapp)}</span>}</InfoRow>
                <InfoRow label="E-mail">
                  {client.email && (
                    <a href={`mailto:${client.email}`} className="text-brand hover:underline">
                      {client.email}
                    </a>
                  )}
                </InfoRow>
              </dl>
            </Card>
            <Card>
              <CardHeader title="Endereço" />
              <dl className="divide-y divide-line">
                <InfoRow label="Endereço">{client.address}</InfoRow>
                <InfoRow label="Cidade/UF">{client.city && `${client.city}${client.state ? `/${client.state}` : ""}`}</InfoRow>
                <InfoRow label="CEP">{client.zip_code && <span className="tabular">{formatCep(client.zip_code)}</span>}</InfoRow>
              </dl>
            </Card>
            <Card className="lg:col-span-2">
              <CardHeader title="Observações" />
              <p className="px-5 py-4 text-sm whitespace-pre-line text-ink-2">{client.notes || "Nenhuma observação."}</p>
            </Card>
            <p className="text-sm text-ink-3 lg:col-span-2">
              Cadastrado em {formatDateTime(client.created_at)}, última alteração em {formatDateTime(client.updated_at)}.
            </p>
          </div>
        )}

        {tab === "processos" && (
          <Card>
            <CardHeader
              title="Processos"
              action={
                <Link href={`/processos/novo?cliente=${client.id}`} className={buttonClasses("secondary", "sm")}>
                  <Plus className="size-4" aria-hidden />
                  Novo processo
                </Link>
              }
            />
            {rel.processes.length === 0 ? (
              <EmptyState icon={Scale} title="Nenhum processo deste cliente" />
            ) : (
              <Table>
                <THead>
                  <tr>
                    <TH>Número</TH>
                    <TH>Ação</TH>
                    <TH>Área</TH>
                    <TH>Tribunal</TH>
                    <TH>Status</TH>
                  </tr>
                </THead>
                <TBody>
                  {rel.processes.map((p) => (
                    <TR key={p.id} className="hover:bg-subtle">
                      <TD className="whitespace-nowrap">
                        <Link href={`/processos/${p.id}`} className="font-mono text-[13px] hover:text-brand hover:underline">
                          {p.number ?? "Sem número"}
                        </Link>
                      </TD>
                      <TD>{p.action_type ?? "—"}</TD>
                      <TD className="text-ink-2">{p.practice_area ?? "—"}</TD>
                      <TD className="text-ink-2">{p.court ?? "—"}</TD>
                      <TD>
                        <Badge tone={processStatusTone[p.status as ProcessStatus]}>{processStatusLabel[p.status as ProcessStatus]}</Badge>
                      </TD>
                    </TR>
                  ))}
                </TBody>
              </Table>
            )}
          </Card>
        )}

        {tab === "documentos" && (
          <Card>
            {rel.documents.length === 0 ? (
              <>
                <EmptyState icon={FileText} title="Nenhum documento deste cliente" />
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

        {tab === "contratos" && (
          <Card>
            {rel.contracts.length === 0 ? (
              <>
                <EmptyState icon={FileSignature} title="Nenhum contrato deste cliente" />
                <ComingSoon module="Contratos" phase={7} />
              </>
            ) : (
              <Table>
                <THead>
                  <tr>
                    <TH>Contrato</TH>
                    <TH>Vigência</TH>
                    <TH className="text-right">Valor</TH>
                    <TH>Status</TH>
                  </tr>
                </THead>
                <TBody>
                  {rel.contracts.map((k) => (
                    <TR key={k.id}>
                      <TD className="font-medium">{k.type}</TD>
                      <TD className="tabular whitespace-nowrap text-ink-2">
                        {formatDate(k.start_date)} – {k.end_date ? formatDate(k.end_date) : "sem prazo"}
                      </TD>
                      <TD className="tabular text-right whitespace-nowrap">{formatCurrency(k.amount == null ? null : Number(k.amount))}</TD>
                      <TD>
                        <Badge tone={contractStatusTone[k.status as ContractStatus]}>{contractStatusLabel[k.status as ContractStatus]}</Badge>
                      </TD>
                    </TR>
                  ))}
                </TBody>
              </Table>
            )}
          </Card>
        )}

        {tab === "financeiro" && (
          <Card>
            <dl className="grid grid-cols-1 gap-px overflow-hidden rounded-t-panel border-b border-line bg-line sm:grid-cols-3">
              {[
                ["Recebido", received, "text-ink"],
                ["A receber", receivable, "text-ink"],
                ["Em atraso", overdue, overdue > 0 ? "text-danger" : "text-ink"],
              ].map(([label, value, color]) => (
                <div key={label as string} className="bg-surface px-5 py-4">
                  <dt className="text-sm text-ink-3">{label as string}</dt>
                  <dd className={`tabular mt-1 text-xl font-semibold ${color}`}>{formatCurrency(value as number)}</dd>
                </div>
              ))}
            </dl>
            {rel.transactions.length === 0 ? (
              <>
                <EmptyState icon={Wallet} title="Nenhum lançamento deste cliente" />
                <ComingSoon module="Financeiro" phase={7} />
              </>
            ) : (
              <Table>
                <THead>
                  <tr>
                    <TH>Descrição</TH>
                    <TH>Tipo</TH>
                    <TH>Vencimento</TH>
                    <TH className="text-right">Valor</TH>
                    <TH>Situação</TH>
                  </tr>
                </THead>
                <TBody>
                  {rel.transactions.map((t) => {
                    const s = transactionSituation(t.status as TransactionStatus, t.due_date);
                    return (
                      <TR key={t.id}>
                        <TD>{t.description}</TD>
                        <TD className="text-ink-2">{transactionKindLabel[t.kind as TransactionKind]}</TD>
                        <TD className="tabular whitespace-nowrap text-ink-2">{formatDate(t.due_date)}</TD>
                        <TD className={`tabular text-right whitespace-nowrap ${t.kind === "despesa" ? "text-ink-2" : ""}`}>
                          {t.kind === "despesa" ? "− " : ""}
                          {formatCurrency(Number(t.amount))}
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

        {tab === "comunicacao" && (
          <Card>
            {rel.communications.length === 0 ? (
              <>
                <EmptyState icon={MessagesSquare} title="Nenhum contato registrado" />
                <ComingSoon module="Comunicação" phase={8} />
              </>
            ) : (
              <ol className="divide-y divide-line">
                {rel.communications.map((c) => (
                  <li key={c.id} className="px-5 py-4">
                    <div className="flex flex-wrap items-center gap-2 text-sm">
                      <Badge tone="info">{channelLabel[c.channel as Channel]}</Badge>
                      <span className="tabular text-ink-3">{formatDateTime(c.occurred_at)}</span>
                    </div>
                    <p className="mt-2 font-medium">{c.subject}</p>
                    {c.description && <p className="mt-1 text-sm whitespace-pre-line text-ink-2">{c.description}</p>}
                  </li>
                ))}
              </ol>
            )}
          </Card>
        )}
      </div>
    </>
  );
}
