import { supabase } from './supabase'

// Serviço administrativo: concentra todas as consultas e gravações do perfil admin.
// Componentes não chamam o Supabase diretamente.

// --- ALUNOS ---
export async function listarAlunos() {
  const { data, error } = await supabase
    .from('alunos')
    .select('id_aluno, nome, matricula_escolar, ativo, criado_em')
    .order('nome')
  if (error) throw error
  return data
}

export async function salvarAluno({ id_aluno, nome, matricula_escolar, ativo = true }) {
  if (id_aluno) {
    const { data, error } = await supabase
      .from('alunos')
      .update({ nome, matricula_escolar, ativo })
      .eq('id_aluno', id_aluno)
      .select()
      .single()
    if (error) throw error
    return data
  }

  const { data, error } = await supabase
    .from('alunos')
    .insert({ nome, matricula_escolar, ativo })
    .select()
    .single()
  if (error) throw error
  return data
}

export async function alternarAtivoAluno(id_aluno, ativo) {
  const { data, error } = await supabase
    .from('alunos')
    .update({ ativo })
    .eq('id_aluno', id_aluno)
    .select()
    .single()
  if (error) throw error
  return data
}

// --- TURMAS ---
export async function listarTurmas() {
  const { data, error } = await supabase
    .from('turmas')
    .select('id_turma, nome, ano_letivo, turno, ativa')
    .order('ano_letivo', { ascending: false })
    .order('nome')
  if (error) throw error
  return data
}

export async function salvarTurma({ id_turma, nome, ano_letivo, turno, ativa = true }) {
  if (id_turma) {
    const { data, error } = await supabase
      .from('turmas')
      .update({ nome, ano_letivo: Number(ano_letivo), turno, ativa })
      .eq('id_turma', id_turma)
      .select()
      .single()
    if (error) throw error
    return data
  }

  const { data, error } = await supabase
    .from('turmas')
    .insert({ nome, ano_letivo: Number(ano_letivo), turno, ativa })
    .select()
    .single()
  if (error) throw error
  return data
}

// --- DISCIPLINAS ---
export async function listarDisciplinas() {
  const { data, error } = await supabase
    .from('disciplinas')
    .select('id_disciplina, nome, ativa')
    .order('nome')
  if (error) throw error
  return data
}

export async function salvarDisciplina({ id_disciplina, nome, ativa = true }) {
  if (id_disciplina) {
    const { data, error } = await supabase
      .from('disciplinas')
      .update({ nome, ativa })
      .eq('id_disciplina', id_disciplina)
      .select()
      .single()
    if (error) throw error
    return data
  }

  const { data, error } = await supabase
    .from('disciplinas')
    .insert({ nome, ativa })
    .select()
    .single()
  if (error) throw error
  return data
}

// --- PERFIS (PROFESSORES E RESPONSÁVEIS) ---
export async function listarPerfis(role) {
  let query = supabase
    .from('profiles')
    .select('id, nome, email, role, ativo, criado_em')
    .order('nome')

  if (role) {
    query = query.eq('role', role)
  }

  const { data, error } = await query
  if (error) throw error
  return data
}

export async function atualizarPerfilAdmin({ id, nome, role, ativo }) {
  const { data, error } = await supabase
    .from('profiles')
    .update({ nome, role, ativo })
    .eq('id', id)
    .select()
    .single()
  if (error) throw error
  return data
}

// --- OFERTAS (PROFESSORES_TURMAS) ---
export async function listarOfertas() {
  const { data, error } = await supabase
    .from('professores_turmas')
    .select(`
      id_professor_turma,
      id_professor,
      id_turma,
      id_disciplina,
      aulas_previstas,
      percentual_max_faltas,
      ativa,
      professor:profiles!professores_turmas_id_professor_fkey(id, nome, email),
      turma:turmas(id_turma, nome, ano_letivo, turno),
      disciplina:disciplinas(id_disciplina, nome)
    `)
    .order('criado_em', { ascending: false })
  if (error) throw error
  return data
}

export async function salvarOferta({
  id_professor_turma,
  id_professor,
  id_turma,
  id_disciplina,
  aulas_previstas,
  percentual_max_faltas,
  ativa = true,
}) {
  const payload = {
    id_professor,
    id_turma,
    id_disciplina,
    aulas_previstas: Number(aulas_previstas),
    percentual_max_faltas: Number(percentual_max_faltas),
    ativa,
  }

  if (id_professor_turma) {
    const { data, error } = await supabase
      .from('professores_turmas')
      .update(payload)
      .eq('id_professor_turma', id_professor_turma)
      .select()
      .single()
    if (error) throw error
    return data
  }

  const { data, error } = await supabase
    .from('professores_turmas')
    .insert(payload)
    .select()
    .single()
  if (error) throw error
  return data
}

// --- MATRÍCULAS ---
export async function listarMatriculas() {
  const { data, error } = await supabase
    .from('matriculas')
    .select(`
      id_matricula,
      id_aluno,
      id_turma,
      ativa,
      aluno:alunos(id_aluno, nome, matricula_escolar),
      turma:turmas(id_turma, nome, ano_letivo)
    `)
    .order('criado_em', { ascending: false })
  if (error) throw error
  return data
}

export async function criarMatricula({ id_aluno, id_turma }) {
  const { data, error } = await supabase
    .from('matriculas')
    .insert({ id_aluno, id_turma, ativa: true })
    .select()
    .single()
  if (error) throw error
  return data
}

export async function removerMatricula(id_matricula) {
  const { error } = await supabase
    .from('matriculas')
    .delete()
    .eq('id_matricula', id_matricula)
  if (error) throw error
}

// --- VÍNCULOS RESPONSÁVEL <-> ALUNO ---
export async function listarVinculosResponsavel() {
  const { data, error } = await supabase
    .from('responsaveis_alunos')
    .select(`
      id_responsavel_aluno,
      id_responsavel,
      id_aluno,
      parentesco,
      responsavel:profiles!responsaveis_alunos_id_responsavel_fkey(id, nome, email),
      aluno:alunos(id_aluno, nome, matricula_escolar)
    `)
    .order('criado_em', { ascending: false })
  if (error) throw error
  return data
}

export async function criarVinculoResponsavel({ id_responsavel, id_aluno, parentesco }) {
  const { data, error } = await supabase
    .from('responsaveis_alunos')
    .insert({ id_responsavel, id_aluno, parentesco: parentesco || 'Responsável' })
    .select()
    .single()
  if (error) throw error
  return data
}

export async function removerVinculoResponsavel(id_responsavel_aluno) {
  const { error } = await supabase
    .from('responsaveis_alunos')
    .delete()
    .eq('id_responsavel_aluno', id_responsavel_aluno)
  if (error) throw error
}
