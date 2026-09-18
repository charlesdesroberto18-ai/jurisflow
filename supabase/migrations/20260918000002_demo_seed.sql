-- =====================================================================
-- Dados de demonstração (fictícios). Chamada pelo próprio usuário:
--   select public.seed_demo_data();
-- Roda com as permissões do usuário (SECURITY INVOKER): o RLS continua valendo
-- e os dados vão apenas para o escritório dele. Só executa com o escritório vazio.
-- Datas relativas a hoje, para a demonstração ter sempre prazos e atrasos atuais.
-- =====================================================================

create or replace function public.seed_demo_data()
returns text
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_office uuid := public.current_office_id();
  c_ana uuid; c_roberto uuid; c_padaria uuid; c_marcos uuid; c_luiza uuid; c_transportes uuid;
  p_trab uuid; p_fam uuid; p_cons uuid; p_civ uuid; p_prev uuid;
  k_ana uuid; k_padaria uuid;
  today date := (now() at time zone 'America/Sao_Paulo')::date;
begin
  if v_office is null then
    raise exception 'Usuário sem escritório.';
  end if;
  if exists (select 1 from public.clients where office_id = v_office) then
    return 'O escritório já possui clientes; nenhum dado de demonstração foi criado.';
  end if;

  insert into public.clients (office_id, name, type, document, birth_date, phone, whatsapp, email, address, city, state, zip_code, notes)
  values (v_office, 'Ana Beatriz Moreira', 'pf', '52601815906', '1987-03-14', '(11) 3456-7812', '(11) 98765-4321', 'ana.moreira@exemplo.com.br', 'Rua das Acácias, 214, ap. 32', 'São Paulo', 'SP', '04567010', 'Prefere contato por WhatsApp no fim da tarde.')
  returning id into c_ana;
  insert into public.clients (office_id, name, type, document, birth_date, phone, whatsapp, email, address, city, state, zip_code)
  values (v_office, 'Roberto Carvalho Lima', 'pf', '08301661305', '1975-11-02', '(11) 2233-4455', '(11) 99812-3344', 'roberto.lima@exemplo.com.br', 'Av. Brigadeiro Faria Lima, 1500, sala 4', 'São Paulo', 'SP', '01452001')
  returning id into c_roberto;
  insert into public.clients (office_id, name, type, document, phone, whatsapp, email, address, city, state, zip_code, notes)
  values (v_office, 'Padaria Pão Dourado Ltda.', 'pj', '99351819000160', '(11) 4002-1188', '(11) 97777-0101', 'financeiro@paodourado.exemplo.com.br', 'Rua Voluntários da Pátria, 890', 'São Paulo', 'SP', '02010000', 'Responsável: Sr. Joaquim (sócio-administrador).')
  returning id into c_padaria;
  insert into public.clients (office_id, name, type, document, birth_date, phone, whatsapp, email, city, state)
  values (v_office, 'Marcos Vinícius Teixeira', 'pf', '18609139034', '1992-07-21', '(19) 3232-9090', '(19) 99123-4567', 'marcos.teixeira@exemplo.com.br', 'Campinas', 'SP')
  returning id into c_marcos;
  insert into public.clients (office_id, name, type, document, birth_date, phone, whatsapp, email, city, state)
  values (v_office, 'Luiza Fernandes Rocha', 'pf', '99603082430', '1968-01-30', '(11) 3021-5566', '(11) 98444-1212', 'luiza.rocha@exemplo.com.br', 'Santo André', 'SP')
  returning id into c_luiza;
  insert into public.clients (office_id, name, type, document, phone, email, city, state, status)
  values (v_office, 'Transportes Rota Sul Eireli', 'pj', '09378657000161', '(11) 4555-7070', 'contato@rotasul.exemplo.com.br', 'Guarulhos', 'SP', 'inativo')
  returning id into c_transportes;

  insert into public.processes (office_id, client_id, number, opposing_party, court, court_division, district, practice_area, action_type, status, filed_at)
  values (v_office, c_roberto, '1002345-67.2025.5.02.0031', 'Metalúrgica Horizonte S.A.', 'TRT-2', '31ª Vara do Trabalho', 'São Paulo', 'Trabalhista', 'Reclamação trabalhista', 'ativo', today - 210)
  returning id into p_trab;
  insert into public.processes (office_id, client_id, number, opposing_party, court, court_division, district, practice_area, action_type, status, filed_at)
  values (v_office, c_ana, '1034567-12.2025.8.26.0100', 'Carlos Eduardo Moreira', 'TJSP', '2ª Vara de Família e Sucessões', 'São Paulo', 'Família', 'Ação de alimentos', 'ativo', today - 95)
  returning id into p_fam;
  insert into public.processes (office_id, client_id, number, opposing_party, court, court_division, district, practice_area, action_type, status, filed_at)
  values (v_office, c_marcos, '0012345-88.2026.8.26.0114', 'Operadora Conecta Telecom S.A.', 'TJSP', '1º Juizado Especial Cível', 'Campinas', 'Consumidor', 'Indenização por danos morais', 'ativo', today - 40)
  returning id into p_cons;
  insert into public.processes (office_id, client_id, number, opposing_party, court, court_division, district, practice_area, action_type, status, filed_at)
  values (v_office, c_padaria, '1008765-43.2024.8.26.0100', 'Distribuidora Grão Fino Ltda.', 'TJSP', '15ª Vara Cível', 'São Paulo', 'Cível', 'Ação de cobrança', 'suspenso', today - 400)
  returning id into p_civ;
  insert into public.processes (office_id, client_id, number, opposing_party, court, court_division, district, practice_area, action_type, status, filed_at)
  values (v_office, c_luiza, '5004321-10.2023.4.03.6126', 'Instituto Nacional do Seguro Social', 'TRF-3', '1ª Vara Federal', 'Santo André', 'Previdenciário', 'Aposentadoria por idade', 'encerrado', today - 820)
  returning id into p_prev;

  insert into public.process_movements (office_id, process_id, occurred_on, description) values
    (v_office, p_trab, today - 210, 'Distribuição da reclamação trabalhista.'),
    (v_office, p_trab, today - 150, 'Audiência inicial realizada; sem acordo.'),
    (v_office, p_trab, today - 12, 'Juntada de laudo pericial. Prazo para manifestação aberto.'),
    (v_office, p_fam, today - 95, 'Petição inicial distribuída.'),
    (v_office, p_fam, today - 60, 'Fixados alimentos provisórios em 30% dos rendimentos do réu.'),
    (v_office, p_cons, today - 40, 'Petição inicial distribuída.'),
    (v_office, p_cons, today - 8, 'Citação da ré confirmada.'),
    (v_office, p_civ, today - 90, 'Processo suspenso por 180 dias a pedido das partes para tratativas.'),
    (v_office, p_prev, today - 30, 'Trânsito em julgado. Benefício implantado.');

  insert into public.deadlines (office_id, process_id, title, due_date, priority, status, completed_at) values
    (v_office, p_trab, 'Manifestação sobre o laudo pericial', today, 'urgente', 'pendente', null),
    (v_office, p_cons, 'Réplica à contestação', today + 3, 'alta', 'pendente', null),
    (v_office, p_fam, 'Apresentar rol de testemunhas', today + 9, 'media', 'pendente', null),
    (v_office, p_trab, 'Razões finais', today + 25, 'media', 'pendente', null),
    (v_office, p_cons, 'Emenda à inicial', today - 2, 'alta', 'pendente', null),
    (v_office, p_fam, 'Juntada de comprovantes de despesas', today - 20, 'media', 'concluido', now() - interval '21 days');

  insert into public.appointments (office_id, kind, title, starts_at, ends_at, location, client_id, process_id) values
    (v_office, 'audiencia', 'Audiência de instrução', ((today + 2) + time '14:00') at time zone 'America/Sao_Paulo', ((today + 2) + time '15:30') at time zone 'America/Sao_Paulo', 'Fórum Trabalhista Ruy Barbosa, sala 31', c_roberto, p_trab),
    (v_office, 'audiencia', 'Audiência de conciliação', ((today + 6) + time '10:00') at time zone 'America/Sao_Paulo', ((today + 6) + time '10:30') at time zone 'America/Sao_Paulo', 'Juizado Especial Cível de Campinas', c_marcos, p_cons),
    (v_office, 'reuniao', 'Reunião de alinhamento com a cliente', ((today + 1) + time '17:00') at time zone 'America/Sao_Paulo', ((today + 1) + time '18:00') at time zone 'America/Sao_Paulo', 'Escritório', c_ana, p_fam),
    (v_office, 'compromisso', 'Protocolo presencial no fórum', ((today + 4) + time '09:00') at time zone 'America/Sao_Paulo', null, 'Fórum João Mendes Júnior', null, null),
    (v_office, 'reuniao', 'Primeira consulta — revisão de contrato', ((today - 3) + time '15:00') at time zone 'America/Sao_Paulo', ((today - 3) + time '16:00') at time zone 'America/Sao_Paulo', 'Videochamada', c_padaria, null);

  insert into public.tasks (office_id, title, description, client_id, process_id, due_date, priority, status, completed_at) values
    (v_office, 'Revisar laudo pericial', 'Conferir quesitos respondidos e apontar divergências.', c_roberto, p_trab, today, 'alta', 'em_andamento', null),
    (v_office, 'Solicitar documentos de renda', 'Pedir holerites dos últimos 6 meses.', c_ana, p_fam, today - 3, 'media', 'pendente', null),
    (v_office, 'Preparar testemunhas', null, c_roberto, p_trab, today + 1, 'alta', 'pendente', null),
    (v_office, 'Enviar proposta de honorários', null, c_padaria, null, today + 5, 'baixa', 'pendente', null),
    (v_office, 'Atualizar cálculo do débito', 'Correção monetária até a data atual.', c_padaria, p_civ, today - 10, 'media', 'concluida', now() - interval '9 days');

  insert into public.contracts (office_id, client_id, process_id, type, start_date, end_date, amount, payment_method, status)
  values (v_office, c_ana, p_fam, 'Honorários contratuais — ação de alimentos', today - 100, null, 6000.00, '6 parcelas mensais via Pix', 'ativo')
  returning id into k_ana;
  insert into public.contracts (office_id, client_id, type, start_date, end_date, amount, payment_method, status)
  values (v_office, c_padaria, 'Assessoria jurídica mensal', today - 300, today + 65, 1800.00, 'Boleto mensal', 'ativo')
  returning id into k_padaria;
  insert into public.contracts (office_id, client_id, process_id, type, start_date, end_date, amount, payment_method, status)
  values (v_office, c_luiza, p_prev, 'Honorários de êxito — previdenciário', today - 830, today - 30, 9500.00, '30% dos atrasados', 'encerrado');

  insert into public.financial_transactions (office_id, kind, description, amount, due_date, paid_on, status, installment_number, installment_total, client_id, process_id, contract_id) values
    (v_office, 'parcela', 'Honorários — parcela 1/6', 1000.00, today - 95, today - 95, 'pago', 1, 6, c_ana, p_fam, k_ana),
    (v_office, 'parcela', 'Honorários — parcela 2/6', 1000.00, today - 65, today - 63, 'pago', 2, 6, c_ana, p_fam, k_ana),
    (v_office, 'parcela', 'Honorários — parcela 3/6', 1000.00, today - 35, today - 35, 'pago', 3, 6, c_ana, p_fam, k_ana),
    (v_office, 'parcela', 'Honorários — parcela 4/6', 1000.00, today - 5, null, 'pendente', 4, 6, c_ana, p_fam, k_ana),
    (v_office, 'parcela', 'Honorários — parcela 5/6', 1000.00, today + 25, null, 'pendente', 5, 6, c_ana, p_fam, k_ana),
    (v_office, 'parcela', 'Honorários — parcela 6/6', 1000.00, today + 55, null, 'pendente', 6, 6, c_ana, p_fam, k_ana),
    (v_office, 'honorario', 'Assessoria mensal', 1800.00, today - 20, today - 18, 'pago', null, null, c_padaria, null, k_padaria),
    (v_office, 'honorario', 'Assessoria mensal', 1800.00, today + 10, null, 'pendente', null, null, c_padaria, null, k_padaria),
    (v_office, 'honorario', 'Honorários iniciais — ação indenizatória', 1500.00, today - 38, today - 38, 'pago', null, null, c_marcos, p_cons, null),
    (v_office, 'recebimento', 'Honorários de êxito — previdenciário', 9500.00, today - 28, today - 26, 'pago', null, null, c_luiza, p_prev, null),
    (v_office, 'despesa', 'Custas iniciais — ação indenizatória', 312.40, today - 40, today - 40, 'pago', null, null, c_marcos, p_cons, null),
    (v_office, 'despesa', 'Honorários do assistente técnico', 1200.00, today + 7, null, 'pendente', null, null, c_roberto, p_trab, null);

  insert into public.communications (office_id, client_id, process_id, channel, occurred_at, subject, description) values
    (v_office, c_ana, p_fam, 'whatsapp', now() - interval '2 days', 'Dúvida sobre a pensão provisória', 'Cliente perguntou sobre o prazo de depósito. Orientada a guardar os comprovantes.'),
    (v_office, c_roberto, p_trab, 'ligacao', now() - interval '5 days', 'Laudo pericial', 'Explicado o resultado do laudo e os próximos passos.'),
    (v_office, c_padaria, null, 'reuniao', now() - interval '3 days', 'Revisão de contrato com fornecedor', 'Levantados pontos de risco nas cláusulas de multa e reajuste.'),
    (v_office, c_marcos, p_cons, 'email', now() - interval '8 days', 'Citação da ré', 'Enviado e-mail informando a citação e a data da audiência.');

  return 'Dados de demonstração criados.';
end;
$$;

revoke all on function public.seed_demo_data() from public, anon;
grant execute on function public.seed_demo_data() to authenticated;
