import { cn } from "@/lib/cn";
import { dayOfMonth, diffDays, todayISO } from "@/lib/dates";

const MONTHS = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

/**
 * Bloco de data de um prazo/tarefa, com cor pela urgência:
 * vencido/hoje em vermelho, até 3 dias em âmbar, concluído apagado.
 */
export function DateBlock({ date, done, className }: { date: string; done?: boolean; className?: string }) {
  const d = diffDays(todayISO(), date);
  const tone = done
    ? "border-line bg-subtle text-ink-3"
    : d <= 0
      ? "border-danger/30 bg-danger-soft text-danger"
      : d <= 3
        ? "border-warning/30 bg-warning-soft text-warning"
        : "border-line bg-surface text-ink-2";

  return (
    <div className={cn("flex w-12 shrink-0 flex-col items-center rounded-control border py-1.5 leading-none", tone, className)}>
      <span className="tabular text-lg font-semibold">{dayOfMonth(date)}</span>
      <span className="mt-1 text-[11px] font-medium">{MONTHS[Number(date.slice(5, 7)) - 1]}</span>
    </div>
  );
}
