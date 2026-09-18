import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { buttonClasses } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { SegmentedLinks } from "@/components/ui/segmented-links";
import { AgendaCalendar, type AgendaView } from "@/components/schedule/agenda-calendar";
import { listClientOptions } from "@/lib/data/clients";
import { listAgenda, listProcessOptions } from "@/lib/data/schedule";
import {
  addDays,
  addMonths,
  isISODate,
  labelLongDay,
  labelMonth,
  labelShortDay,
  monthGrid,
  todayISO,
  weekDays,
} from "@/lib/dates";

export const metadata: Metadata = { title: "Agenda" };

const VIEWS: { key: AgendaView; label: string }[] = [
  { key: "dia", label: "Dia" },
  { key: "semana", label: "Semana" },
  { key: "mes", label: "Mês" },
];

export default async function AgendaPage({ searchParams }: PageProps<"/agenda">) {
  await connection(); // "hoje" muda a cada dia
  const sp = await searchParams;
  const view: AgendaView = VIEWS.some((v) => v.key === sp.visao) ? (sp.visao as AgendaView) : "mes";
  const today = todayISO();
  const date = isISODate(sp.data) ? sp.data : today;

  const days = view === "mes" ? monthGrid(date) : view === "semana" ? weekDays(date) : [date];
  const [{ appointments, deadlines }, clients, processes] = await Promise.all([
    listAgenda(days[0], days[days.length - 1]),
    listClientOptions(),
    listProcessOptions(),
  ]);

  const step = (dir: 1 | -1) =>
    view === "mes" ? addMonths(date, dir) : view === "semana" ? addDays(date, 7 * dir) : addDays(date, dir);
  const hrefFor = (v: AgendaView, d: string) => `/agenda?visao=${v}&data=${d}`;

  const title =
    view === "mes"
      ? labelMonth(date)
      : view === "semana"
        ? `${labelShortDay(days[0])} a ${labelShortDay(days[6])}`
        : labelLongDay(date);

  return (
    <>
      <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-[-0.01em]">Agenda</h1>
          <p className="mt-1 text-ink-2">Audiências, reuniões e compromissos. Prazos aparecem tracejados.</p>
        </div>
        <SegmentedLinks label="Visualização" active={view} items={VIEWS.map((v) => ({ key: v.key, label: v.label, href: hrefFor(v.key, date) }))} />
      </div>

      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-3">
          <h2 className="text-lg font-semibold">{title}</h2>
          <div className="flex items-center gap-1">
            <Link href={hrefFor(view, step(-1))} className={buttonClasses("secondary", "sm", "size-8 px-0")} aria-label="Período anterior">
              <ChevronLeft className="size-4" />
            </Link>
            <Link href={hrefFor(view, today)} className={buttonClasses("secondary", "sm")}>
              Hoje
            </Link>
            <Link href={hrefFor(view, step(1))} className={buttonClasses("secondary", "sm", "size-8 px-0")} aria-label="Próximo período">
              <ChevronRight className="size-4" />
            </Link>
          </div>
        </div>
        <AgendaCalendar
          view={view}
          date={date}
          days={days}
          appointments={appointments}
          deadlines={deadlines}
          clients={clients}
          processes={processes}
        />
      </Card>
    </>
  );
}
