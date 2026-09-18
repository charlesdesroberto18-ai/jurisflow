// Tipos das entidades e rótulos exibidos na interface.
import type { BadgeTone } from "@/components/ui/badge";

export type ClientType = "pf" | "pj";
export type ClientStatus = "ativo" | "inativo";

export type Client = {
  id: string;
  name: string;
  type: ClientType;
  document: string | null;
  birth_date: string | null;
  phone: string | null;
  whatsapp: string | null;
  email: string | null;
  address: string | null;
  city: string | null;
  state: string | null;
  zip_code: string | null;
  notes: string | null;
  status: ClientStatus;
  created_at: string;
  updated_at: string;
};

export const clientTypeLabel: Record<ClientType, string> = { pf: "Pessoa física", pj: "Pessoa jurídica" };
export const clientStatusLabel: Record<ClientStatus, string> = { ativo: "Ativo", inativo: "Inativo" };
export const clientStatusTone: Record<ClientStatus, BadgeTone> = { ativo: "success", inativo: "neutral" };

export type ProcessStatus = "ativo" | "suspenso" | "arquivado" | "encerrado";
export const processStatusLabel: Record<ProcessStatus, string> = {
  ativo: "Ativo",
  suspenso: "Suspenso",
  arquivado: "Arquivado",
  encerrado: "Encerrado",
};
export const processStatusTone: Record<ProcessStatus, BadgeTone> = {
  ativo: "brand",
  suspenso: "warning",
  arquivado: "neutral",
  encerrado: "neutral",
};

export type ContractStatus = "rascunho" | "ativo" | "encerrado" | "cancelado";
export const contractStatusLabel: Record<ContractStatus, string> = {
  rascunho: "Rascunho",
  ativo: "Ativo",
  encerrado: "Encerrado",
  cancelado: "Cancelado",
};
export const contractStatusTone: Record<ContractStatus, BadgeTone> = {
  rascunho: "neutral",
  ativo: "success",
  encerrado: "neutral",
  cancelado: "danger",
};

export type TransactionKind = "honorario" | "parcela" | "recebimento" | "despesa";
export type TransactionStatus = "pendente" | "pago" | "cancelado";
export const transactionKindLabel: Record<TransactionKind, string> = {
  honorario: "Honorário",
  parcela: "Parcela",
  recebimento: "Recebimento",
  despesa: "Despesa",
};

export type Channel = "whatsapp" | "ligacao" | "email" | "reuniao" | "outro";
export const channelLabel: Record<Channel, string> = {
  whatsapp: "WhatsApp",
  ligacao: "Ligação",
  email: "E-mail",
  reuniao: "Reunião",
  outro: "Outro",
};

/** Data de hoje (AAAA-MM-DD) no fuso de Brasília — base para "vencido" e "atrasado". */
export function todayInBrazil() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date());
}

/** Situação efetiva de um lançamento: pendente com vencimento passado = atrasado. */
export function transactionSituation(status: TransactionStatus, dueDate: string): { label: string; tone: BadgeTone } {
  if (status === "pago") return { label: "Pago", tone: "success" };
  if (status === "cancelado") return { label: "Cancelado", tone: "neutral" };
  return dueDate < todayInBrazil() ? { label: "Atrasado", tone: "danger" } : { label: "Pendente", tone: "warning" };
}

export type Process = {
  id: string;
  client_id: string;
  number: string | null;
  opposing_party: string | null;
  court: string | null;
  court_division: string | null;
  district: string | null;
  practice_area: string | null;
  action_type: string | null;
  status: ProcessStatus;
  filed_at: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
};

export type Priority = "baixa" | "media" | "alta" | "urgente";
export const priorityLabel: Record<Priority, string> = { baixa: "Baixa", media: "Média", alta: "Alta", urgente: "Urgente" };
export const priorityTone: Record<Priority, BadgeTone> = { baixa: "neutral", media: "info", alta: "warning", urgente: "danger" };

/** Situação efetiva de um prazo: pendente com data passada = vencido; vence hoje ou em breve = alerta. */
export function deadlineSituation(status: "pendente" | "concluido", dueDate: string): { label: string; tone: BadgeTone } {
  if (status === "concluido") return { label: "Concluído", tone: "success" };
  const today = todayInBrazil();
  if (dueDate < today) return { label: "Vencido", tone: "danger" };
  if (dueDate === today) return { label: "Vence hoje", tone: "danger" };
  const days = Math.round((Date.parse(dueDate) - Date.parse(today)) / 86_400_000);
  if (days <= 3) return { label: `Em ${days} dia${days > 1 ? "s" : ""}`, tone: "warning" };
  return { label: "Pendente", tone: "neutral" };
}

export type AppointmentKind = "audiencia" | "reuniao" | "compromisso" | "outro";
export const appointmentKindLabel: Record<AppointmentKind, string> = {
  audiencia: "Audiência",
  reuniao: "Reunião",
  compromisso: "Compromisso",
  outro: "Outro",
};
export type AppointmentStatus = "agendado" | "realizado" | "cancelado";
export const appointmentStatusLabel: Record<AppointmentStatus, string> = {
  agendado: "Agendado",
  realizado: "Realizado",
  cancelado: "Cancelado",
};

export type TaskStatus = "pendente" | "em_andamento" | "concluida";
export const taskStatusLabel: Record<TaskStatus, string> = {
  pendente: "Pendente",
  em_andamento: "Em andamento",
  concluida: "Concluída",
};
export const taskStatusTone: Record<TaskStatus, BadgeTone> = { pendente: "neutral", em_andamento: "info", concluida: "success" };
