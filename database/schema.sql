-- ============================================================================
-- SISTEMA DE CONTROLE DE FREQUÊNCIA ESCOLAR
-- Script de criação do banco de dados (PostgreSQL / Supabase)
-- Execute este arquivo no SQL Editor do seu projeto Supabase após revisar.
-- ============================================================================

-- Extensão para geração de UUIDs (já vem ativa no Supabase, mas garantimos aqui)
create extension if not exists "pgcrypto";

-- ============================================================================
-- 1. TABELA DE PERFIS (profiles)
-- Liga-se 1:1 com auth.users (gerenciada pelo Supabase Auth).
-- Perfis permitidos: 'admin', 'professor' e 'responsavel'.
-- Alunos NÃO possuem conta em auth.users nem registro em profiles.
-- ============================================================================
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  nome text not null,
  email text not null unique,
  role text not null default 'responsavel'
    check (role in ('admin', 'professor', 'responsavel')),
  ativo boolean not null default true,
  criado_em timestamptz not null default now()
);

-- ============================================================================
-- 2. TRIGGER DE CRIAÇÃO AUTOMÁTICA DE PERFIL
-- Sempre que um usuário é criado em auth.users, cria-se o perfil correspondente.
-- Por segurança, todo cadastro nasce como 'responsavel' (menor privilégio).
-- O primeiro 'admin' deve ser promovido manualmente via SQL:
--   UPDATE public.profiles SET role = 'admin' WHERE email = 'admin@escola.local';
-- ============================================================================
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, nome, email, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'nome', split_part(new.email, '@', 1)),
    new.email,
    'responsavel'
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ============================================================================
-- 3. FUNÇÕES AUXILIARES DE AUTORIZAÇÃO (SECURITY DEFINER)
-- Usadas nas políticas RLS para verificar o perfil sem causar recursão.
-- ============================================================================
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin' and ativo = true
  );
$$;

create or replace function public.is_professor()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'professor' and ativo = true
  );
$$;

create or replace function public.is_responsavel()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'responsavel' and ativo = true
  );
$$;

-- ============================================================================
-- 4. ENTIDADES ACADÊMICAS E VÍNCULOS
-- Padrão: nomes de tabelas no plural e chaves primárias como id_nome_entidade.
-- ============================================================================

-- Alunos (sem login no sistema)
create table public.alunos (
  id_aluno uuid primary key default gen_random_uuid(),
  nome text not null,
  matricula_escolar text not null unique,
  ativo boolean not null default true,
  criado_em timestamptz not null default now()
);

-- Vínculo N:N entre responsáveis (profiles) e alunos
create table public.responsaveis_alunos (
  id_responsavel_aluno uuid primary key default gen_random_uuid(),
  id_responsavel uuid not null references public.profiles(id) on delete cascade,
  id_aluno uuid not null references public.alunos(id_aluno) on delete cascade,
  parentesco text not null default 'Responsável',
  criado_em timestamptz not null default now(),
  unique (id_responsavel, id_aluno)
);

-- Turmas
create table public.turmas (
  id_turma uuid primary key default gen_random_uuid(),
  nome text not null,
  ano_letivo integer not null,
  turno text not null check (turno in ('Manhã', 'Tarde', 'Noite', 'Integral')),
  ativa boolean not null default true,
  criado_em timestamptz not null default now(),
  unique (nome, ano_letivo)
);

-- Disciplinas
create table public.disciplinas (
  id_disciplina uuid primary key default gen_random_uuid(),
  nome text not null unique,
  ativa boolean not null default true,
  criado_em timestamptz not null default now()
);

-- Oferta de turma + disciplina vinculada a um professor
-- Define aulas_previstas e percentual_max_faltas (padrão 25%) para cálculo da cota.
create table public.professores_turmas (
  id_professor_turma uuid primary key default gen_random_uuid(),
  id_professor uuid not null references public.profiles(id) on delete restrict,
  id_turma uuid not null references public.turmas(id_turma) on delete restrict,
  id_disciplina uuid not null references public.disciplinas(id_disciplina) on delete restrict,
  aulas_previstas integer not null default 80 check (aulas_previstas > 0),
  percentual_max_faltas numeric(5,2) not null default 25.00
    check (percentual_max_faltas >= 0 and percentual_max_faltas <= 100),
  ativa boolean not null default true,
  criado_em timestamptz not null default now(),
  unique (id_turma, id_disciplina)
);

-- Matrículas (vínculo N:N entre alunos e turmas)
create table public.matriculas (
  id_matricula uuid primary key default gen_random_uuid(),
  id_aluno uuid not null references public.alunos(id_aluno) on delete restrict,
  id_turma uuid not null references public.turmas(id_turma) on delete restrict,
  ativa boolean not null default true,
  criado_em timestamptz not null default now(),
  unique (id_aluno, id_turma)
);

-- ============================================================================
-- 5. CONTROLE DE AULAS, FREQUÊNCIAS, OCORRÊNCIAS E MENSAGENS
-- ============================================================================

-- Aulas realizadas (permite mais de uma aula no mesmo dia via ordem_aula)
create table public.aulas (
  id_aula uuid primary key default gen_random_uuid(),
  id_professor_turma uuid not null references public.professores_turmas(id_professor_turma) on delete restrict,
  data_aula date not null,
  ordem_aula integer not null default 1 check (ordem_aula >= 1),
  conteudo text,
  finalizada boolean not null default true,
  criado_em timestamptz not null default now(),
  unique (id_professor_turma, data_aula, ordem_aula)
);

-- Frequências (uma marcação por aluno por aula; impede duplicidade)
create table public.frequencias (
  id_frequencia uuid primary key default gen_random_uuid(),
  id_aula uuid not null references public.aulas(id_aula) on delete cascade,
  id_aluno uuid not null references public.alunos(id_aluno) on delete restrict,
  presente boolean not null,
  atualizado_em timestamptz not null default now(),
  unique (id_aula, id_aluno)
);

-- Ocorrências e advertências escolares (não alteram o cálculo de frequência)
create table public.ocorrencias (
  id_ocorrencia uuid primary key default gen_random_uuid(),
  id_aluno uuid not null references public.alunos(id_aluno) on delete restrict,
  id_professor uuid not null references public.profiles(id) on delete restrict,
  id_professor_turma uuid references public.professores_turmas(id_professor_turma) on delete set null,
  data_ocorrencia date not null default current_date,
  tipo text not null check (tipo in ('advertencia', 'observacao', 'comunicado', 'elogio')),
  titulo text not null,
  descricao text not null,
  criado_em timestamptz not null default now()
);

-- Mensagens convencionais assíncronas entre professor e responsável, contextualizadas por aluno
create table public.mensagens (
  id_mensagem uuid primary key default gen_random_uuid(),
  id_aluno uuid not null references public.alunos(id_aluno) on delete restrict,
  id_remetente uuid not null references public.profiles(id) on delete restrict,
  id_destinatario uuid not null references public.profiles(id) on delete restrict,
  conteudo text not null check (char_length(trim(conteudo)) > 0),
  lida boolean not null default false,
  enviada_em timestamptz not null default now(),
  check (id_remetente <> id_destinatario)
);

-- ============================================================================
-- 6. ROW LEVEL SECURITY (RLS) EM TODAS AS TABELAS
-- Esconder rota no React não protege o dado: quem garante segurança é o RLS!
-- ============================================================================

alter table public.profiles enable row level security;
alter table public.alunos enable row level security;
alter table public.responsaveis_alunos enable row level security;
alter table public.turmas enable row level security;
alter table public.disciplinas enable row level security;
alter table public.professores_turmas enable row level security;
alter table public.matriculas enable row level security;
alter table public.aulas enable row level security;
alter table public.frequencias enable row level security;
alter table public.ocorrencias enable row level security;
alter table public.mensagens enable row level security;

-- PROFILES:
-- Admin vê e gerencia tudo; usuário autenticado vê o próprio perfil (ou professores/responsáveis vinculados).
create policy "profiles_select_own_or_admin" on public.profiles
  for select using (
    id = auth.uid()
    or public.is_admin()
    or (
      -- Responsável pode ver nome/perfil dos professores dos seus filhos
      public.is_responsavel() and role = 'professor' and exists (
        select 1
        from public.responsaveis_alunos ra
        join public.matriculas m on m.id_aluno = ra.id_aluno and m.ativa = true
        join public.professores_turmas pt on pt.id_turma = m.id_turma and pt.ativa = true
        where ra.id_responsavel = auth.uid() and pt.id_professor = profiles.id
      )
    )
    or (
      -- Professor pode ver nome/perfil dos responsáveis dos alunos de suas turmas
      public.is_professor() and role = 'responsavel' and exists (
        select 1
        from public.professores_turmas pt
        join public.matriculas m on m.id_turma = pt.id_turma and m.ativa = true
        join public.responsaveis_alunos ra on ra.id_aluno = m.id_aluno
        where pt.id_professor = auth.uid() and pt.ativa = true and ra.id_responsavel = profiles.id
      )
    )
  );

-- Usuário comum pode atualizar apenas o próprio nome (nunca role ou ativo)
create policy "profiles_update_admin" on public.profiles
  for update using (public.is_admin());

create policy "profiles_update_self_name" on public.profiles
  for update using (id = auth.uid())
  with check (
    id = auth.uid()
    and role = (select p.role from public.profiles p where p.id = auth.uid())
    and ativo = (select p.ativo from public.profiles p where p.id = auth.uid())
  );

-- ALUNOS:
create policy "alunos_admin_all" on public.alunos
  for all using (public.is_admin()) with check (public.is_admin());

create policy "alunos_professor_select" on public.alunos
  for select using (
    public.is_professor() and exists (
      select 1 from public.matriculas m
      join public.professores_turmas pt on pt.id_turma = m.id_turma
      where m.id_aluno = alunos.id_aluno
        and m.ativa = true
        and pt.id_professor = auth.uid()
        and pt.ativa = true
    )
  );

create policy "alunos_responsavel_select" on public.alunos
  for select using (
    public.is_responsavel() and exists (
      select 1 from public.responsaveis_alunos ra
      where ra.id_aluno = alunos.id_aluno and ra.id_responsavel = auth.uid()
    )
  );

-- RESPONSAVEIS_ALUNOS:
create policy "resp_alunos_admin_all" on public.responsaveis_alunos
  for all using (public.is_admin()) with check (public.is_admin());

create policy "resp_alunos_select_own" on public.responsaveis_alunos
  for select using (
    id_responsavel = auth.uid()
    or (
      public.is_professor() and exists (
        select 1 from public.matriculas m
        join public.professores_turmas pt on pt.id_turma = m.id_turma
        where m.id_aluno = responsaveis_alunos.id_aluno
          and m.ativa = true
          and pt.id_professor = auth.uid()
          and pt.ativa = true
      )
    )
  );

-- TURMAS:
create policy "turmas_admin_all" on public.turmas
  for all using (public.is_admin()) with check (public.is_admin());

create policy "turmas_select_authenticated" on public.turmas
  for select using (
    (public.is_professor() and exists (
      select 1 from public.professores_turmas pt
      where pt.id_turma = turmas.id_turma and pt.id_professor = auth.uid() and pt.ativa = true
    ))
    or (public.is_responsavel() and exists (
      select 1 from public.matriculas m
      join public.responsaveis_alunos ra on ra.id_aluno = m.id_aluno
      where m.id_turma = turmas.id_turma and m.ativa = true and ra.id_responsavel = auth.uid()
    ))
  );

-- DISCIPLINAS:
create policy "disciplinas_admin_all" on public.disciplinas
  for all using (public.is_admin()) with check (public.is_admin());

create policy "disciplinas_select_authenticated" on public.disciplinas
  for select using (public.is_professor() or public.is_responsavel());

-- PROFESSORES_TURMAS:
create policy "prof_turmas_admin_all" on public.professores_turmas
  for all using (public.is_admin()) with check (public.is_admin());

create policy "prof_turmas_select_linked" on public.professores_turmas
  for select using (
    (public.is_professor() and id_professor = auth.uid())
    or (public.is_responsavel() and exists (
      select 1 from public.matriculas m
      join public.responsaveis_alunos ra on ra.id_aluno = m.id_aluno
      where m.id_turma = professores_turmas.id_turma and m.ativa = true and ra.id_responsavel = auth.uid()
    ))
  );

-- MATRICULAS:
create policy "matriculas_admin_all" on public.matriculas
  for all using (public.is_admin()) with check (public.is_admin());

create policy "matriculas_select_linked" on public.matriculas
  for select using (
    (public.is_professor() and exists (
      select 1 from public.professores_turmas pt
      where pt.id_turma = matriculas.id_turma and pt.id_professor = auth.uid() and pt.ativa = true
    ))
    or (public.is_responsavel() and exists (
      select 1 from public.responsaveis_alunos ra
      where ra.id_aluno = matriculas.id_aluno and ra.id_responsavel = auth.uid()
    ))
  );

-- AULAS (Admin NÃO lança nem edita aulas no MVP; apenas professores da oferta):
create policy "aulas_professor_all" on public.aulas
  for all using (
    public.is_professor() and exists (
      select 1 from public.professores_turmas pt
      where pt.id_professor_turma = aulas.id_professor_turma
        and pt.id_professor = auth.uid()
        and pt.ativa = true
    )
  )
  with check (
    public.is_professor() and exists (
      select 1 from public.professores_turmas pt
      where pt.id_professor_turma = aulas.id_professor_turma
        and pt.id_professor = auth.uid()
        and pt.ativa = true
    )
  );

create policy "aulas_responsavel_select" on public.aulas
  for select using (
    public.is_responsavel() and exists (
      select 1 from public.professores_turmas pt
      join public.matriculas m on m.id_turma = pt.id_turma and m.ativa = true
      join public.responsaveis_alunos ra on ra.id_aluno = m.id_aluno
      where pt.id_professor_turma = aulas.id_professor_turma
        and ra.id_responsavel = auth.uid()
    )
  );

-- FREQUENCIAS (Admin NÃO lança frequências no MVP):
create policy "frequencias_professor_all" on public.frequencias
  for all using (
    public.is_professor() and exists (
      select 1 from public.aulas a
      join public.professores_turmas pt on pt.id_professor_turma = a.id_professor_turma
      where a.id_aula = frequencias.id_aula
        and pt.id_professor = auth.uid()
        and pt.ativa = true
    )
  )
  with check (
    public.is_professor() and exists (
      select 1 from public.aulas a
      join public.professores_turmas pt on pt.id_professor_turma = a.id_professor_turma
      where a.id_aula = frequencias.id_aula
        and pt.id_professor = auth.uid()
        and pt.ativa = true
    )
  );

create policy "frequencias_responsavel_select" on public.frequencias
  for select using (
    public.is_responsavel() and exists (
      select 1 from public.responsaveis_alunos ra
      where ra.id_aluno = frequencias.id_aluno and ra.id_responsavel = auth.uid()
    )
  );

-- OCORRENCIAS (Professor registra/consulta dos seus alunos; Responsável apenas lê dos seus filhos):
create policy "ocorrencias_professor_all" on public.ocorrencias
  for all using (
    public.is_professor() and id_professor = auth.uid()
  )
  with check (
    public.is_professor()
    and id_professor = auth.uid()
    and exists (
      select 1 from public.matriculas m
      join public.professores_turmas pt on pt.id_turma = m.id_turma
      where m.id_aluno = ocorrencias.id_aluno
        and m.ativa = true
        and pt.id_professor = auth.uid()
        and pt.ativa = true
    )
  );

create policy "ocorrencias_responsavel_select" on public.ocorrencias
  for select using (
    public.is_responsavel() and exists (
      select 1 from public.responsaveis_alunos ra
      where ra.id_aluno = ocorrencias.id_aluno and ra.id_responsavel = auth.uid()
    )
  );

-- MENSAGENS (Privadas entre professor e responsável vinculados ao mesmo aluno; Admin NÃO lê):
create policy "mensagens_select_participantes" on public.mensagens
  for select using (
    (public.is_professor() or public.is_responsavel())
    and (id_remetente = auth.uid() or id_destinatario = auth.uid())
  );

create policy "mensagens_insert_participantes" on public.mensagens
  for insert with check (
    (public.is_professor() or public.is_responsavel())
    and id_remetente = auth.uid()
    and exists (
      -- Verifica se existe vínculo real de professor e responsável com o mesmo aluno
      select 1
      from public.responsaveis_alunos ra
      join public.matriculas m on m.id_aluno = ra.id_aluno and m.ativa = true
      join public.professores_turmas pt on pt.id_turma = m.id_turma and pt.ativa = true
      where ra.id_aluno = mensagens.id_aluno
        and (
          (ra.id_responsavel = auth.uid() and pt.id_professor = mensagens.id_destinatario)
          or
          (pt.id_professor = auth.uid() and ra.id_responsavel = mensagens.id_destinatario)
        )
    )
  );

-- Apenas o destinatário pode marcar como lida (sem alterar conteúdo, remetente ou aluno)
create policy "mensagens_update_lida_destinatario" on public.mensagens
  for update using (
    (public.is_professor() or public.is_responsavel())
    and id_destinatario = auth.uid()
  )
  with check (
    id_destinatario = auth.uid()
    and id_remetente = (select m.id_remetente from public.mensagens m where m.id_mensagem = mensagens.id_mensagem)
    and id_aluno = (select m.id_aluno from public.mensagens m where m.id_mensagem = mensagens.id_mensagem)
    and conteudo = (select m.conteudo from public.mensagens m where m.id_mensagem = mensagens.id_mensagem)
  );
