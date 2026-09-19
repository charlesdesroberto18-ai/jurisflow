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
cp .env.example .env.local   # preencha URL e chave publishable do Supabase
npm run dev
```

Abra http://localhost:3000.

## Banco de dados (Supabase)

As migrações ficam em `supabase/migrations/` e devem ser aplicadas em ordem (SQL Editor do Supabase ou `supabase db push`):

1. `..._init.sql` — tabelas, índices, RLS, trigger de cadastro e bucket privado `documents`.
2. `..._demo_seed.sql` — função `seed_demo_data()` (dados fictícios; botão em Configurações).
3. `..._processes.sql` — dígitos do nº CNJ para busca, índices de texto, trigger de atividade do processo e correção dos dados de demonstração.
4. `..._documents.sql` — tipos de arquivo permitidos e limite de 25 MB no bucket.

### Segurança

- Multi-escritório: todo registro tem `office_id`; RLS libera acesso apenas a membros do escritório.
- Chaves estrangeiras compostas `(id, office_id)` impedem vincular registros de escritórios diferentes.
- Visitantes anônimos não têm privilégio algum nas tabelas.
- `supabase/tests/rls_isolation.sql` testa o isolamento dentro de uma transação desfeita ao final (não deixa dados).
- O navegador só recebe a URL e a chave publishable. `service_role` nunca vai para o frontend.
- Cabeçalhos de segurança em todas as respostas (anti-clickjacking, nosniff, HSTS, Permissions-Policy).
- Documentos em bucket privado; abrir/baixar só por link assinado de 60 s gerado no servidor.

## Publicação (Vercel)

Produção: https://jurisflow-vert.vercel.app (deploy automático a cada push na `main`).

1. Em **Settings → Environment Variables**: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` e `NEXT_PUBLIC_SITE_URL` (endereço de produção). Variáveis `NEXT_PUBLIC_` entram no build: após alterar, refaça o deploy.
2. No Supabase, **Authentication → URL Configuration**: adicionar `https://jurisflow-vert.vercel.app/**` em Redirect URLs.
3. `SUPABASE_SERVICE_ROLE_KEY` não é usada pelo app e não deve ser cadastrada na Vercel.

## Testes

```bash
npm test          # validações, datas, valores, CNJ/CPF/CNPJ, relatórios e redirecionamento seguro
npm run typecheck
npm run lint
```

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
2. ✅ Supabase, autenticação e banco de dados (RLS)
3. ✅ Clientes
4. ✅ Processos
5. ✅ Prazos, tarefas e agenda
6. ✅ Documentos
7. ✅ Financeiro e contratos
8. ✅ Comunicação
9. ✅ Dashboard com dados reais
10. ✅ Relatórios, refinamento visual e testes
