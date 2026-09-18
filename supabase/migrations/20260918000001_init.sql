-- =====================================================================
-- JurisFlow — schema inicial
-- Multi-escritório: todo dado pertence a um escritório (office_id) e o
-- acesso é garantido por Row Level Security (RLS) para membros do escritório.
-- =====================================================================

create extension if not exists pg_trgm with schema extensions;

-- ---------------------------------------------------------------------
-- Funções utilitárias
-- ---------------------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------
-- Escritórios, membros e perfis
-- ---------------------------------------------------------------------

create table public.offices (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 120),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.office_members (
  office_id uuid not null references public.offices (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null default 'member' check (role in ('owner', 'admin', 'member')),
  created_at timestamptz not null default now(),
  primary key (office_id, user_id)
);
create index office_members_user_idx on public.office_members (user_id);

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '' check (char_length(full_name) <= 120),
  email text,
  phone text check (char_length(phone) <= 30),
  oab_number text check (char_length(oab_number) <= 30),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Escritórios do usuário logado. SECURITY DEFINER evita recursão de RLS
-- ao ser usada nas políticas de office_members.
create or replace function public.user_office_ids()
returns setof uuid
language sql
stable
security definer
set search_path = ''
as $$
  select office_id from public.office_members where user_id = auth.uid();
$$;

-- Escritório padrão do usuário, usado como valor default de office_id nos inserts.
create or replace function public.current_office_id()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select office_id from public.office_members
  where user_id = auth.uid()
  order by created_at
  limit 1;
$$;

revoke all on function public.user_office_ids() from public, anon;
revoke all on function public.current_office_id() from public, anon;
grant execute on function public.user_office_ids() to authenticated;
grant execute on function public.current_office_id() to authenticated;

-- Novo cadastro: cria perfil, escritório e vínculo como proprietário.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_office_id uuid;
  v_name text := left(coalesce(nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''), split_part(new.email, '@', 1)), 120);
  v_office text := left(coalesce(nullif(trim(new.raw_user_meta_data ->> 'office_name'), ''), 'Escritório de ' || v_name), 120);
begin
  insert into public.profiles (id, full_name, email) values (new.id, v_name, new.email);
  insert into public.offices (name) values (v_office) returning id into v_office_id;
  insert into public.office_members (office_id, user_id, role) values (v_office_id, new.id, 'owner');
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------
-- Clientes
-- ---------------------------------------------------------------------

create table public.clients (
  id uuid primary key default gen_random_uuid(),
  office_id uuid not null default public.current_office_id() references public.offices (id) on delete cascade,
  name text not null check (char_length(name) between 2 and 160),
  type text not null default 'pf' check (type in ('pf', 'pj')),
  document text check (document ~ '^([0-9]{11}|[0-9]{14})$'), -- CPF (11) ou CNPJ (14), só dígitos
  birth_date date,
  phone text check (char_length(phone) <= 30),
  whatsapp text check (char_length(whatsapp) <= 30),
  email text check (char_length(email) <= 160),
  address text check (char_length(address) <= 300),
  city text check (char_length(city) <= 100),
  state text check (state ~ '^[A-Z]{2}$'),
  zip_code text check (zip_code ~ '^[0-9]{8}$'),
  notes text check (char_length(notes) <= 5000),
  status text not null default 'ativo' check (status in ('ativo', 'inativo')),
  created_by uuid default auth.uid() references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, office_id)
);
create unique index clients_office_document_key on public.clients (office_id, document) where document is not null;
create index clients_office_name_idx on public.clients (office_id, name);
create index clients_name_trgm_idx on public.clients using gin (name extensions.gin_trgm_ops);
create index clients_office_status_idx on public.clients (office_id, status);

-- ---------------------------------------------------------------------
-- Processos e movimentações
-- ---------------------------------------------------------------------

create table public.processes (
  id uuid primary key default gen_random_uuid(),
  office_id uuid not null default public.current_office_id() references public.offices (id) on delete cascade,
  client_id uuid not null,
  number text check (char_length(number) <= 40), -- nº CNJ: 0000000-00.0000.0.00.0000
  opposing_party text check (char_length(opposing_party) <= 200),
  court text check (char_length(court) <= 120),          -- tribunal
  court_division text check (char_length(court_division) <= 120), -- vara
  district text check (char_length(district) <= 120),     -- comarca
  practice_area text check (char_length(practice_area) <= 80),
  action_type text check (char_length(action_type) <= 120),
  status text not null default 'ativo' check (status in ('ativo', 'suspenso', 'arquivado', 'encerrado')),
  filed_at date,
  notes text check (char_length(notes) <= 5000),
  created_by uuid default auth.uid() references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, office_id),
  -- Chave composta: o cliente precisa ser do mesmo escritório.
  foreign key (client_id, office_id) references public.clients (id, office_id) on delete restrict
);
create unique index processes_office_number_key on public.processes (office_id, number) where number is not null;
create index processes_client_idx on public.processes (client_id);
create index processes_office_status_idx on public.processes (office_id, status);
create index processes_office_area_idx on public.processes (office_id, practice_area);
create index processes_office_updated_idx on public.processes (office_id, updated_at desc);
create index processes_number_trgm_idx on public.processes using gin (number extensions.gin_trgm_ops);

create table public.process_movements (
  id uuid primary key default gen_random_uuid(),
  office_id uuid not null default public.current_office_id() references public.offices (id) on delete cascade,
  process_id uuid not null,
  occurred_on date not null default current_date,
  description text not null check (char_length(description) between 1 and 5000),
  created_by uuid default auth.uid() references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (process_id, office_id) references public.processes (id, office_id) on delete cascade
);
create index process_movements_process_idx on public.process_movements (process_id, occurred_on desc);

-- ---------------------------------------------------------------------
-- Contratos (antes de documentos e financeiro, que referenciam contratos)
-- ---------------------------------------------------------------------

create table public.contracts (
  id uuid primary key default gen_random_uuid(),
  office_id uuid not null default public.current_office_id() references public.offices (id) on delete cascade,
  client_id uuid not null,
  process_id uuid,
  type text not null check (char_length(type) between 2 and 120),
  start_date date not null,
  end_date date,
  amount numeric(12, 2) check (amount >= 0),
  payment_method text check (char_length(payment_method) <= 120),
  status text not null default 'ativo' check (status in ('rascunho', 'ativo', 'encerrado', 'cancelado')),
  notes text check (char_length(notes) <= 5000),
  created_by uuid default auth.uid() references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, office_id),
  check (end_date is null or end_date >= start_date),
  foreign key (client_id, office_id) references public.clients (id, office_id) on delete restrict,
  foreign key (process_id, office_id) references public.processes (id, office_id) on delete set null (process_id)
);
create index contracts_client_idx on public.contracts (client_id);
create index contracts_office_status_idx on public.contracts (office_id, status);

-- ---------------------------------------------------------------------
-- Prazos
-- ---------------------------------------------------------------------

create table public.deadlines (
  id uuid primary key default gen_random_uuid(),
  office_id uuid not null default public.current_office_id() references public.offices (id) on delete cascade,
  process_id uuid,
  title text not null check (char_length(title) between 2 and 200),
  description text check (char_length(description) <= 5000),
  due_date date not null,
  priority text not null default 'media' check (priority in ('baixa', 'media', 'alta', 'urgente')),
  -- "Vencido" é derivado: status pendente com due_date anterior a hoje.
  status text not null default 'pendente' check (status in ('pendente', 'concluido')),
  completed_at timestamptz,
  created_by uuid default auth.uid() references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (process_id, office_id) references public.processes (id, office_id) on delete cascade
);
create index deadlines_office_status_due_idx on public.deadlines (office_id, status, due_date);
create index deadlines_process_idx on public.deadlines (process_id);

-- ---------------------------------------------------------------------
-- Agenda (audiências, reuniões, compromissos, outros)
-- ---------------------------------------------------------------------

create table public.appointments (
  id uuid primary key default gen_random_uuid(),
  office_id uuid not null default public.current_office_id() references public.offices (id) on delete cascade,
  kind text not null default 'compromisso' check (kind in ('audiencia', 'reuniao', 'compromisso', 'outro')),
  title text not null check (char_length(title) between 2 and 200),
  starts_at timestamptz not null,
  ends_at timestamptz,
  all_day boolean not null default false,
  location text check (char_length(location) <= 300),
  client_id uuid,
  process_id uuid,
  status text not null default 'agendado' check (status in ('agendado', 'realizado', 'cancelado')),
  notes text check (char_length(notes) <= 5000),
  created_by uuid default auth.uid() references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_at is null or ends_at >= starts_at),
  foreign key (client_id, office_id) references public.clients (id, office_id) on delete set null (client_id),
  foreign key (process_id, office_id) references public.processes (id, office_id) on delete set null (process_id)
);
create index appointments_office_starts_idx on public.appointments (office_id, starts_at);
create index appointments_process_idx on public.appointments (process_id);
create index appointments_client_idx on public.appointments (client_id);

-- Audiências são compromissos do tipo "audiencia"; a view evita duplicar dados.
create view public.hearings with (security_invoker = true) as
  select * from public.appointments where kind = 'audiencia';

-- ---------------------------------------------------------------------
-- Tarefas
-- ---------------------------------------------------------------------

create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  office_id uuid not null default public.current_office_id() references public.offices (id) on delete cascade,
  title text not null check (char_length(title) between 2 and 200),
  description text check (char_length(description) <= 5000),
  client_id uuid,
  process_id uuid,
  due_date date,
  priority text not null default 'media' check (priority in ('baixa', 'media', 'alta', 'urgente')),
  status text not null default 'pendente' check (status in ('pendente', 'em_andamento', 'concluida')),
  completed_at timestamptz,
  created_by uuid default auth.uid() references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (client_id, office_id) references public.clients (id, office_id) on delete set null (client_id),
  foreign key (process_id, office_id) references public.processes (id, office_id) on delete set null (process_id)
);
create index tasks_office_status_due_idx on public.tasks (office_id, status, due_date);
create index tasks_client_idx on public.tasks (client_id);
create index tasks_process_idx on public.tasks (process_id);

-- ---------------------------------------------------------------------
-- Documentos (metadados; o arquivo fica no Supabase Storage)
-- ---------------------------------------------------------------------

create table public.documents (
  id uuid primary key default gen_random_uuid(),
  office_id uuid not null default public.current_office_id() references public.offices (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 255),
  category text check (char_length(category) <= 80),
  storage_path text not null unique, -- <office_id>/<uuid>-<arquivo>
  mime_type text check (char_length(mime_type) <= 120),
  size_bytes bigint check (size_bytes >= 0),
  client_id uuid,
  process_id uuid,
  contract_id uuid,
  uploaded_by uuid default auth.uid() references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (split_part(storage_path, '/', 1) = office_id::text),
  foreign key (client_id, office_id) references public.clients (id, office_id) on delete set null (client_id),
  foreign key (process_id, office_id) references public.processes (id, office_id) on delete set null (process_id),
  foreign key (contract_id, office_id) references public.contracts (id, office_id) on delete set null (contract_id)
);
create index documents_office_created_idx on public.documents (office_id, created_at desc);
create index documents_client_idx on public.documents (client_id);
create index documents_process_idx on public.documents (process_id);
create index documents_contract_idx on public.documents (contract_id);
create index documents_office_category_idx on public.documents (office_id, category);

-- ---------------------------------------------------------------------
-- Financeiro
-- ---------------------------------------------------------------------

create table public.financial_transactions (
  id uuid primary key default gen_random_uuid(),
  office_id uuid not null default public.current_office_id() references public.offices (id) on delete cascade,
  kind text not null check (kind in ('honorario', 'parcela', 'recebimento', 'despesa')),
  description text not null check (char_length(description) between 2 and 200),
  amount numeric(12, 2) not null check (amount > 0),
  due_date date not null,
  paid_on date,
  -- "Atrasado" é derivado: status pendente com due_date anterior a hoje.
  status text not null default 'pendente' check (status in ('pendente', 'pago', 'cancelado')),
  installment_number smallint check (installment_number > 0),
  installment_total smallint check (installment_total > 0),
  client_id uuid,
  process_id uuid,
  contract_id uuid,
  notes text check (char_length(notes) <= 2000),
  created_by uuid default auth.uid() references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (status <> 'pago' or paid_on is not null),
  check (installment_number is null or installment_total is null or installment_number <= installment_total),
  foreign key (client_id, office_id) references public.clients (id, office_id) on delete set null (client_id),
  foreign key (process_id, office_id) references public.processes (id, office_id) on delete set null (process_id),
  foreign key (contract_id, office_id) references public.contracts (id, office_id) on delete set null (contract_id)
);
create index financial_office_status_due_idx on public.financial_transactions (office_id, status, due_date);
create index financial_office_kind_idx on public.financial_transactions (office_id, kind);
create index financial_client_idx on public.financial_transactions (client_id);
create index financial_contract_idx on public.financial_transactions (contract_id);

-- ---------------------------------------------------------------------
-- Comunicação (histórico de atendimento)
-- ---------------------------------------------------------------------

create table public.communications (
  id uuid primary key default gen_random_uuid(),
  office_id uuid not null default public.current_office_id() references public.offices (id) on delete cascade,
  client_id uuid not null,
  process_id uuid,
  channel text not null check (channel in ('whatsapp', 'ligacao', 'email', 'reuniao', 'outro')),
  occurred_at timestamptz not null default now(),
  subject text not null check (char_length(subject) between 2 and 200),
  description text check (char_length(description) <= 5000),
  created_by uuid default auth.uid() references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (client_id, office_id) references public.clients (id, office_id) on delete cascade,
  foreign key (process_id, office_id) references public.processes (id, office_id) on delete set null (process_id)
);
create index communications_client_idx on public.communications (client_id, occurred_at desc);
create index communications_office_occurred_idx on public.communications (office_id, occurred_at desc);

-- ---------------------------------------------------------------------
-- updated_at automático
-- ---------------------------------------------------------------------

do $$
declare t text;
begin
  foreach t in array array[
    'offices', 'profiles', 'clients', 'processes', 'process_movements', 'contracts', 'deadlines',
    'appointments', 'tasks', 'documents', 'financial_transactions', 'communications'
  ] loop
    execute format('create trigger set_updated_at before update on public.%I for each row execute function public.set_updated_at()', t);
  end loop;
end;
$$;

-- ---------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------

alter table public.offices enable row level security;
alter table public.office_members enable row level security;
alter table public.profiles enable row level security;

create policy "membros veem o escritório" on public.offices
  for select to authenticated using (id in (select public.user_office_ids()));
create policy "proprietário/admin editam o escritório" on public.offices
  for update to authenticated
  using (exists (select 1 from public.office_members m where m.office_id = offices.id and m.user_id = (select auth.uid()) and m.role in ('owner', 'admin')))
  with check (exists (select 1 from public.office_members m where m.office_id = offices.id and m.user_id = (select auth.uid()) and m.role in ('owner', 'admin')));

create policy "membros veem a equipe" on public.office_members
  for select to authenticated using (office_id in (select public.user_office_ids()));

create policy "ver o próprio perfil e o da equipe" on public.profiles
  for select to authenticated
  using (
    id = (select auth.uid())
    or id in (select m.user_id from public.office_members m where m.office_id in (select public.user_office_ids()))
  );
create policy "editar o próprio perfil" on public.profiles
  for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- Tabelas de dados: CRUD completo apenas dentro dos escritórios do usuário.
do $$
declare t text;
begin
  foreach t in array array[
    'clients', 'processes', 'process_movements', 'contracts', 'deadlines', 'appointments',
    'tasks', 'documents', 'financial_transactions', 'communications'
  ] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy "membros acessam" on public.%I for all to authenticated
      using (office_id in (select public.user_office_ids()))
      with check (office_id in (select public.user_office_ids()))', t);
  end loop;
end;
$$;

-- Defesa em profundidade: visitantes não autenticados não têm acesso algum.
revoke all on all tables in schema public from anon;
revoke all on all sequences in schema public from anon;
alter default privileges in schema public revoke all on tables from anon;
alter default privileges in schema public revoke all on sequences from anon;
alter default privileges in schema public revoke execute on functions from anon;

-- ---------------------------------------------------------------------
-- Storage: bucket privado de documentos, pasta raiz = office_id
-- ---------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit)
values ('documents', 'documents', false, 26214400) -- 25 MB
on conflict (id) do nothing;

create policy "membros leem arquivos do escritório" on storage.objects
  for select to authenticated
  using (bucket_id = 'documents' and (storage.foldername(name))[1] in (select o::text from public.user_office_ids() as o));
create policy "membros enviam arquivos ao escritório" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'documents' and (storage.foldername(name))[1] in (select o::text from public.user_office_ids() as o));
create policy "membros excluem arquivos do escritório" on storage.objects
  for delete to authenticated
  using (bucket_id = 'documents' and (storage.foldername(name))[1] in (select o::text from public.user_office_ids() as o));
