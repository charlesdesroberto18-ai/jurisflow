-- =====================================================================
-- Fase 4 (Processos)
-- =====================================================================

-- Dígitos do número CNJ, para buscar com ou sem pontuação.
alter table public.processes
  add column number_digits text generated always as (nullif(regexp_replace(coalesce(number, ''), '\D', '', 'g'), '')) stored;
create index processes_number_digits_trgm_idx on public.processes using gin (number_digits extensions.gin_trgm_ops);
create index processes_action_type_trgm_idx on public.processes using gin (action_type extensions.gin_trgm_ops);
create index processes_opposing_party_trgm_idx on public.processes using gin (opposing_party extensions.gin_trgm_ops);

-- Nova movimentação conta como atividade no processo (ordena "processos recentes").
create or replace function public.touch_process_on_movement()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  update public.processes set updated_at = now() where id = new.process_id;
  return new;
end;
$$;

create trigger touch_process_on_movement
  after insert on public.process_movements
  for each row execute function public.touch_process_on_movement();

-- Corrige os números CNJ fictícios da demonstração: a primeira versão do seed usava
-- dígitos verificadores inválidos, que a validação do formulário (módulo 97) recusaria.
-- Atualiza apenas esses cinco números exatos. Também normaliza telefones para só dígitos.
update public.processes p
set number = fix.new_number
from (values
  ('1002345-67.2025.5.02.0031', '1002345-70.2025.5.02.0031'),
  ('1034567-12.2025.8.26.0100', '1034567-60.2025.8.26.0100'),
  ('0012345-88.2026.8.26.0114', '0012345-39.2026.8.26.0114'),
  ('1008765-43.2024.8.26.0100', '1008765-94.2024.8.26.0100'),
  ('5004321-10.2023.4.03.6126', '5004321-20.2023.4.03.6126')
) as fix(old_number, new_number)
where p.number = fix.old_number;

-- Telefones: o app grava só dígitos (a busca depende disso).
update public.clients
set phone = nullif(regexp_replace(phone, '\D', '', 'g'), ''),
    whatsapp = nullif(regexp_replace(whatsapp, '\D', '', 'g'), '')
where phone ~ '\D' or whatsapp ~ '\D';
