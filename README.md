# JurisFlow

Plataforma de gestão para advogados e pequenos escritórios: clientes, processos, prazos, agenda, tarefas, documentos, financeiro, contratos, comunicação e relatórios.

## Stack

- Next.js 16 (App Router) + React 19 + TypeScript
- Tailwind CSS 4
- Supabase (Postgres, Auth, Storage, Row Level Security) — a partir da fase 2
- Deploy na Vercel

## Rodando localmente

```bash
npm install
npm run dev
```

Abra http://localhost:3000.

## Estrutura

```
src/
  app/
    (app)/            área logada (sidebar + topbar)
      dashboard/ clientes/ processos/ agenda/ prazos/ tarefas/
      documentos/ financeiro/ contratos/ comunicacao/ relatorios/ configuracoes/
      busca/
  components/
    layout/           AppShell, Sidebar, Topbar, navegação
    ui/               Button, Field/Input/Select/Textarea/DateInput, Modal, ConfirmDialog,
                      Table, Badge, Card, Popover, Empty/Loading/Error states, PageHeader
  lib/                utilitários (cn, formatação pt-BR)
```

## Roadmap

1. ✅ Arquitetura, layout e navegação
2. Supabase, autenticação e banco de dados (RLS)
3. Clientes
4. Processos
5. Prazos, tarefas e agenda
6. Documentos
7. Financeiro e contratos
8. Comunicação
9. Dashboard com dados reais
10. Relatórios, refinamento visual e testes
