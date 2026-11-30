import { supabase } from './supabase'

// Serviço do Professor: ofertas vinculadas, registro de aulas/frequência, ocorrências e mensagens.

export async function listarMinhasOfertas(idProfessor) {
  const { data, error } = await supabase
    .from('professores_turmas')
    .select(`
      id_professor_turma,
      id_turma,
      aulas_previstas,
      percentual_max_faltas,
      ativa,
      turma:turmas(id_turma, nome, ano_letivo, turno),
      disciplina:disciplinas(id_disciplina, nome)
    `)
    .eq('id_professor', idProfessor)
    .eq('ativa', true)
    .order('criado_em', { ascending: false })
  if (error) throw error
  return data
}

export async function listarAlunosDaTurma(idTurma) {
  const { data, error } = await supabase
    .from('matriculas')
    .select(`
      id_matricula,
      aluno:alunos(id_aluno, nome, matricula_escolar, ativo)
    `)
    .eq('id_turma', idTurma)
    .eq('ativa', true)
  if (error) throw error

  return (data || [])
    .map((item) => item.aluno)
    .filter((aluno) => aluno && aluno.ativo)
    .sort((a, b) => a.nome.localeCompare(b.nome))
}

export async function listarAulasDaOferta(idProfessorTurma) {
  const { data, error } = await supabase
    .from('aulas')
    .select(`
      id_aula,
      data_aula,
      ordem_aula,
      conteudo,
      finalizada,
      frequencias(id_frequencia, id_aluno, presente)
    `)
    .eq('id_professor_turma', idProfessorTurma)
    .order('data_aula', { ascending: false })
    .order('ordem_aula', { ascending: false })
  if (error) throw error
  return data
}

/**
 * Cria (ou atualiza) a aula e grava todas as marcações de presença/falta.
 * Só salva quando todos os alunos da turma foram marcados.
 */
export async function salvarAulaEFrequencias({
  id_aula,
  id_professor_turma,
  data_aula,
  ordem_aula,
  conteudo,
  marcacoes,
}) {
  let aulaId = id_aula

  if (aulaId) {
    const { error } = await supabase
      .from('aulas')
      .update({
        data_aula,
        ordem_aula: Number(ordem_aula),
        conteudo: conteudo || null,
        finalizada: true,
      })
      .eq('id_aula', aulaId)
    if (error) throw error
  } else {
    const { data, error } = await supabase
      .from('aulas')
      .insert({
        id_professor_turma,
        data_aula,
        ordem_aula: Number(ordem_aula),
        conteudo: conteudo || null,
        finalizada: true,
      })
      .select('id_aula')
      .single()
    if (error) throw error
    aulaId = data.id_aula
  }

  const linhasFrequencia = marcacoes.map((item) => ({
    id_aula: aulaId,
    id_aluno: item.id_aluno,
    presente: item.presente,
    atualizado_em: new Date().toISOString(),
  }))

  const { error: freqError } = await supabase
    .from('frequencias')
    .upsert(linhasFrequencia, { onConflict: 'id_aula,id_aluno' })
  if (freqError) throw freqError

  return aulaId
}

// --- OCORRÊNCIAS ---
export async function listarOcorrenciasDoProfessor(idProfessor) {
  const { data, error } = await supabase
    .from('ocorrencias')
    .select(`
      id_ocorrencia,
      id_aluno,
      id_professor_turma,
      data_ocorrencia,
      tipo,
      titulo,
      descricao,
      aluno:alunos(id_aluno, nome, matricula_escolar),
      oferta:professores_turmas(
        id_professor_turma,
        disciplina:disciplinas(nome),
        turma:turmas(nome)
      )
    `)
    .eq('id_professor', idProfessor)
    .order('data_ocorrencia', { ascending: false })
    .order('criado_em', { ascending: false })
  if (error) throw error
  return data
}

export async function salvarOcorrencia({
  id_ocorrencia,
  id_aluno,
  id_professor,
  id_professor_turma,
  data_ocorrencia,
  tipo,
  titulo,
  descricao,
}) {
  const payload = {
    id_aluno,
    id_professor,
    id_professor_turma: id_professor_turma || null,
    data_ocorrencia,
    tipo,
    titulo,
    descricao,
  }

  if (id_ocorrencia) {
    const { data, error } = await supabase
      .from('ocorrencias')
      .update(payload)
      .eq('id_ocorrencia', id_ocorrencia)
      .select()
      .single()
    if (error) throw error
    return data
  }

  const { data, error } = await supabase
    .from('ocorrencias')
    .insert(payload)
    .select()
    .single()
  if (error) throw error
  return data
}

export async function excluirOcorrencia(id_ocorrencia) {
  const { error } = await supabase
    .from('ocorrencias')
    .delete()
    .eq('id_ocorrencia', id_ocorrencia)
  if (error) throw error
}

// --- MENSAGENS ---
export async function listarResponsaveisDosAlunosDoProfessor(idProfessor) {
  const ofertas = await listarMinhasOfertas(idProfessor)
  const turmaIds = [...new Set(ofertas.map((o) => o.id_turma))]
  if (turmaIds.length === 0) return []

  const { data: matriculas, error: matErr } = await supabase
    .from('matriculas')
    .select('id_aluno, aluno:alunos(id_aluno, nome)')
    .in('id_turma', turmaIds)
    .eq('ativa', true)
  if (matErr) throw matErr

  const alunoIds = [...new Set((matriculas || []).map((m) => m.id_aluno))]
  if (alunoIds.length === 0) return []

  const { data, error } = await supabase
    .from('responsaveis_alunos')
    .select(`
      id_aluno,
      parentesco,
      aluno:alunos(id_aluno, nome),
      responsavel:profiles!responsaveis_alunos_id_responsavel_fkey(id, nome, email)
    `)
    .in('id_aluno', alunoIds)
  if (error) throw error
  return data || []
}

export async function listarMensagensUsuario() {
  const { data, error } = await supabase
    .from('mensagens')
    .select(`
      id_mensagem,
      id_aluno,
      id_remetente,
      id_destinatario,
      conteudo,
      lida,
      enviada_em,
      aluno:alunos(id_aluno, nome),
      remetente:profiles!mensagens_id_remetente_fkey(id, nome, role),
      destinatario:profiles!mensagens_id_destinatario_fkey(id, nome, role)
    `)
    .order('enviada_em', { ascending: false })
  if (error) throw error
  return data
}

export async function enviarMensagem({ id_aluno, id_remetente, id_destinatario, conteudo }) {
  const { data, error } = await supabase
    .from('mensagens')
    .insert({ id_aluno, id_remetente, id_destinatario, conteudo })
    .select()
    .single()
  if (error) throw error
  return data
}

export async function marcarMensagemComoLida(id_mensagem) {
  const { error } = await supabase
    .from('mensagens')
    .update({ lida: true })
    .eq('id_mensagem', id_mensagem)
  if (error) throw error
}
