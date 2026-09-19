<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# JurisFlow — instruções para agentes de código

SaaS de gestão para advogados e pequenos escritórios. As 10 fases do plano original estão
implementadas e publicadas. Leia este arquivo inteiro antes de alterar qualquer coisa.

- **Pasta local:** `C:\Users\NOTE HP\Nova pasta\jurisflow` (esta pasta é a raiz do repositório)
- **Repositório:** https://github.com/charlesdesroberto18-ai/jurisflow (privado, branch `main`)
- **Produção:** https://jurisflow-vert.vercel.app
- **Idioma:** toda a interface, mensagens, comentários e commits em **português do Brasil** (com acentos).

## Cuidado: `main` publica em produção

A Vercel está ligada ao repositório: **todo push na `main` vira deploy de produção em ~1 minuto**.
Antes de enviar: `npm run lint`, `npx tsc --noEmit`, `npm test` e `npm run build` devem passar.
Para mudanças grandes, trabalhe numa branch e abra um pull request (gera um deploy de preview).

## Stack

- Next.js 16 (App Router, Server Components, Server Actions, `src/proxy.ts` no lugar do antigo middleware)
- React 19, TypeScript, Tailwind CSS 4 (tokens em `src/app/globals.css`)
- Supabase: Postgres + Auth + Storage, com Row Level Security em todas as tabelas
- zod para validação; lucide-react para ícones; sem biblioteca de componentes ou de gráficos

## Comandos

```bash
npm run dev          # http://localhost:3000
npm run lint
npx tsc --noEmit     # se reclamar de rotas, rode antes: npx next typegen
npm test             # node --test (testes em src/lib/__tests__)
npm run build
```

`.env.local` (fora do Git) precisa de `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
(modelo em `.env.example`). A `service_role` do Supabase **nunca** vai para o código do navegador nem para a Vercel.

## Estrutura

```
src/app/(auth)/          login, cadastro, recuperar/redefinir senha + actions.ts
src/app/(app)/           área logada: dashboard, clientes, processos, agenda, prazos, tarefas,
                         documentos, financeiro, contratos, comunicacao, relatorios, configuracoes, busca
src/app/auth/confirm/    destino dos links de e-mail (code ou token_hash)
src/components/ui/       Button, Field/Input/Select/DateInput, Modal, ConfirmDialog, Table, Badge,
                         Card, Tabs, FilterBar, Pagination, SegmentedLinks, Toast, estados vazio/carregando/erro
src/components/forms/    FormModal, DeleteButton, useFormAction, FormSection
src/components/{schedule,documents,finance,communications,reports,layout}/
src/lib/data/            consultas no servidor (import "server-only"), sempre pelo RLS
src/lib/actions/         Server Actions ("use server")
src/lib/validation/      schemas zod (puros, testáveis)
src/lib/                 dates.ts (fuso de Brasília), br.ts (CPF/CNPJ/CNJ/telefone), domain.ts (tipos e rótulos)
supabase/migrations/     SQL do banco, em ordem
supabase/tests/          teste de isolamento RLS (roda numa transação desfeita)
```

## Regras do projeto (não quebre)

1. **Multi-escritório:** toda tabela de dados tem `office_id` com valor padrão `current_office_id()` e
   política RLS "só membros do escritório". Não confie em filtro no código para isolar escritórios.
   Chaves estrangeiras são compostas `(id, office_id)` para impedir vínculos entre escritórios.
2. **Mutações** são Server Actions que validam com zod e devolvem `FormState`
   (`{ status, message, fieldErrors, values }`). Nunca devolva senhas em `values`.
3. **Formulários** usam `useFormAction` (não `useActionState` direto): o reset automático do React 19
   fazia os `<select>` voltarem ao valor inicial depois de um erro de validação.
4. **Datas:** o app funciona no fuso de Brasília. Use `src/lib/dates.ts` (`todayISO`, `addDays`,
   `isoDateInBrazil`...). Horários digitados são gravados com offset `-03:00` (sem horário de verão).
   "Vencido/atrasado" é calculado pela data, não gravado no banco.
5. **Busca:** passe o termo por `sanitizeSearch` antes de montar filtros `.or()` do PostgREST.
6. **Redirecionamentos** vindos da URL passam por `safeRedirectPath`.
7. **Documentos:** o navegador envia direto ao bucket privado `documents` (pasta = office_id);
   o registro é feito por `registerDocumentAction`; abrir/baixar só por link assinado de 60 s
   (`/documentos/[id]/arquivo`). Nada público.
8. **Banco:** mudanças de schema viram um novo arquivo em `supabase/migrations/` (próximo número).
   Não há CLI ligado ao projeto: o SQL é aplicado no SQL Editor do painel do Supabase.
9. **Design:** cor de marca `brand` (#1f4d43), fundo `canvas`, fonte IBM Plex; cores semânticas
   (`danger`, `warning`, `success`) só para estados. Gráficos de série única usam `bg-data` (#138a66).
   Textos em sentença, sem CAIXA ALTA; botões dizem a ação ("Salvar prazo", não "Enviar").
10. Mudanças pequenas e focadas; siga o padrão dos arquivos vizinhos; rode os testes.

## Dados de demonstração

`seed_demo_data()` (botão em Configurações) cria dados fictícios só se o escritório não tiver clientes.
Os CPF/CNPJ/nº CNJ da demo são fictícios, com dígitos verificadores válidos.

## Pendências conhecidas

- Apagar a variável `SUPABASE_SERVICE_ROLE_KEY` cadastrada na Vercel (não é usada).
- Avaliar trocar o "Site URL" do Supabase Auth de `http://localhost:3000` para o endereço de produção.
- Sem Content-Security-Policy (exigiria nonces); os demais cabeçalhos de segurança estão em `next.config.ts`.
- Sem modo escuro.
