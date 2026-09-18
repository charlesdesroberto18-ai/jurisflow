import {
  BarChart3,
  CalendarDays,
  CheckSquare,
  FileSignature,
  FileText,
  Hourglass,
  LayoutDashboard,
  MessagesSquare,
  Scale,
  Settings,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";

export type NavItem = { href: string; label: string; icon: LucideIcon };
export type NavGroup = { label?: string; items: NavItem[] };

/**
 * Navegação principal. Os grupos refletem como o escritório pensa o trabalho:
 * a carteira (quem e o quê), a rotina (quando) e a gestão (quanto).
 */
export const navGroups: NavGroup[] = [
  { items: [{ href: "/dashboard", label: "Dashboard", icon: LayoutDashboard }] },
  {
    label: "Carteira",
    items: [
      { href: "/clientes", label: "Clientes", icon: Users },
      { href: "/processos", label: "Processos", icon: Scale },
      { href: "/contratos", label: "Contratos", icon: FileSignature },
      { href: "/documentos", label: "Documentos", icon: FileText },
    ],
  },
  {
    label: "Rotina",
    items: [
      { href: "/agenda", label: "Agenda", icon: CalendarDays },
      { href: "/prazos", label: "Prazos", icon: Hourglass },
      { href: "/tarefas", label: "Tarefas", icon: CheckSquare },
      { href: "/comunicacao", label: "Comunicação", icon: MessagesSquare },
    ],
  },
  {
    label: "Gestão",
    items: [
      { href: "/financeiro", label: "Financeiro", icon: Wallet },
      { href: "/relatorios", label: "Relatórios", icon: BarChart3 },
    ],
  },
];

export const settingsItem: NavItem = { href: "/configuracoes", label: "Configurações", icon: Settings };

export function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}
