-- =====================================================================
-- Teste de isolamento entre escritórios (RLS).
-- Roda inteiro dentro de um bloco que termina com RAISE EXCEPTION:
-- tudo é desfeito (rollback) e o relatório aparece como mensagem de erro.
-- Nenhum usuário ou dado de teste permanece no banco.
-- Uso: colar no SQL Editor do Supabase e executar.
-- =====================================================================
do $$
declare
  a uuid := gen_random_uuid();
  b uuid := gen_random_uuid();
  office_a uuid; office_b uuid;
  client_a uuid; process_a uuid;
  n int;
  report text := '';
  failures int := 0;

  procedure_ok boolean;
begin
  -- Usuários temporários (o trigger cria perfil + escritório para cada um).
  insert into auth.users (id, instance_id, aud, role, email, raw_user_meta_data, created_at, updated_at)
  values
    (a, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'rls-a@teste.invalid', '{"full_name":"Usuário A"}', now(), now()),
    (b, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'rls-b@teste.invalid', '{"full_name":"Usuário B"}', now(), now());
  select office_id into office_a from public.office_members where user_id = a;
  select office_id into office_b from public.office_members where user_id = b;
  report := report || format(E'\n[%s] trigger criou escritórios distintos', case when office_a is not null and office_b is not null and office_a <> office_b then 'OK' else 'FALHA' end);

  -- ---------- Como usuário A ----------
  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';

  insert into public.clients (name, type) values ('Cliente de A', 'pf') returning id into client_a;
  select count(*) into n from public.clients where id = client_a and office_id = office_a;
  report := report || format(E'\n[%s] A cria cliente e office_id é preenchido automaticamente', case when n = 1 then 'OK' else 'FALHA' end);

  insert into public.processes (client_id, number) values (client_a, '0000001-00.2026.8.26.0100') returning id into process_a;
  report := report || E'\n[OK] A cria processo vinculado ao próprio cliente';

  -- ---------- Como usuário B ----------
  execute 'reset role';
  perform set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';

  select count(*) into n from public.clients;
  report := report || format(E'\n[%s] B não vê clientes de A (visíveis: %s)', case when n = 0 then 'OK' else 'FALHA' end, n);

  select count(*) into n from public.processes;
  report := report || format(E'\n[%s] B não vê processos de A (visíveis: %s)', case when n = 0 then 'OK' else 'FALHA' end, n);

  select count(*) into n from public.offices;
  report := report || format(E'\n[%s] B vê apenas o próprio escritório (visíveis: %s)', case when n = 1 then 'OK' else 'FALHA' end, n);

  update public.clients set name = 'invadido' where id = client_a;
  get diagnostics n = row_count;
  report := report || format(E'\n[%s] B não consegue editar cliente de A (linhas: %s)', case when n = 0 then 'OK' else 'FALHA' end, n);

  delete from public.clients where id = client_a;
  get diagnostics n = row_count;
  report := report || format(E'\n[%s] B não consegue excluir cliente de A (linhas: %s)', case when n = 0 then 'OK' else 'FALHA' end, n);

  procedure_ok := false;
  begin
    insert into public.clients (office_id, name) values (office_a, 'Injetado por B');
  exception when insufficient_privilege or check_violation then procedure_ok := true;
  end;
  report := report || format(E'\n[%s] B não consegue inserir no escritório de A', case when procedure_ok then 'OK' else 'FALHA' end);

  procedure_ok := false;
  begin
    insert into public.processes (client_id, number) values (client_a, 'X');
  exception when foreign_key_violation or insufficient_privilege then procedure_ok := true;
  end;
  report := report || format(E'\n[%s] B não consegue vincular processo ao cliente de A (FK composta)', case when procedure_ok then 'OK' else 'FALHA' end);

  procedure_ok := false;
  begin
    insert into storage.objects (bucket_id, name, owner) values ('documents', office_a::text || '/invasao.pdf', b);
  exception when insufficient_privilege or check_violation then procedure_ok := true;
  end;
  report := report || format(E'\n[%s] B não consegue enviar arquivo para a pasta de A no Storage', case when procedure_ok then 'OK' else 'FALHA' end);

  perform public.seed_demo_data();
  select count(*) into n from public.clients;
  report := report || format(E'\n[%s] seed_demo_data cria dados só no escritório de B (clientes: %s)', case when n = 6 then 'OK' else 'FALHA' end, n);

  select count(*) into n from public.deadlines where status = 'pendente' and due_date < current_date;
  report := report || format(E'\n[%s] demo tem prazo vencido para exibir alerta (vencidos: %s)', case when n >= 1 then 'OK' else 'FALHA' end, n);

  -- ---------- De volta como A ----------
  execute 'reset role';
  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  select count(*) into n from public.clients;
  report := report || format(E'\n[%s] A continua vendo só o próprio cliente (visíveis: %s)', case when n = 1 then 'OK' else 'FALHA' end, n);

  -- ---------- Visitante anônimo ----------
  execute 'reset role';
  perform set_config('request.jwt.claims', '{"role":"anon"}', true);
  execute 'set local role anon';
  procedure_ok := false;
  begin
    select count(*) into n from public.clients;
  exception when insufficient_privilege then procedure_ok := true;
  end;
  report := report || format(E'\n[%s] visitante anônimo não acessa clientes', case when procedure_ok then 'OK' else 'FALHA' end);
  execute 'reset role';

  failures := (length(report) - length(replace(report, '[FALHA]', ''))) / length('[FALHA]');
  raise exception 'RESULTADO RLS (% falha(s)) — transação desfeita:%', failures, report;
end;
$$;
