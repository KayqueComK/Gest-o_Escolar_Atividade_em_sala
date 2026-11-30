import { supabase } from './supabase'

// Serviço do Responsável: acompanhamento de frequência, ocorrências e mensagens dos filhos vinculados.

export async function listarMeusAlunos(idResponsavel) {
  const { data, error } = await supabase
    .from('responsaveis_alunos')
    .select(`
      id_responsavel_aluno,
      parentesco,
      aluno:alunos(
        id_aluno,
        nome,
        matricula_escolar,
        ativo,
        matriculas(
          id_matricula,
          ativa,
          turma:turmas(id_turma, nome, ano_letivo, turno)
        )
      )
    `)
    .eq('id_responsavel', idResponsavel)
  if (error) throw error
  return data || []
}

export async function listarFrequenciasDoAluno(idAluno) {
  const { data, error } = await supabase
    .from('frequencias')
    .select(`
      id_frequencia,
      presente,
      aula:aulas(
        id_aula,
        data_aula,
        ordem_aula,
        conteudo,
        finalizada,
        id_professor_turma
      )
    `)
    .eq('id_aluno', idAluno)
  if (error) throw error
  return data || []
}

export async function listarOfertasDaTurma(idTurma) {
  const { data, error } = await supabase
    .from('professores_turmas')
    .select(`
      id_professor_turma,
      aulas_previstas,
      percentual_max_faltas,
      disciplina:disciplinas(id_disciplina, nome),
      professor:profiles!professores_turmas_id_professor_fkey(id, nome, email)
    `)
    .eq('id_turma', idTurma)
    .eq('ativa', true)
  if (error) throw error
  return data || []
}

export async function listarOcorrenciasDoAluno(idAluno) {
  const { data, error } = await supabase
    .from('ocorrencias')
    .select(`
      id_ocorrencia,
      data_ocorrencia,
      tipo,
      titulo,
      descricao,
      professor:profiles!ocorrencias_id_professor_fkey(id, nome),
      oferta:professores_turmas(
        disciplina:disciplinas(nome),
        turma:turmas(nome)
      )
    `)
    .eq('id_aluno', idAluno)
    .order('data_ocorrencia', { ascending: false })
    .order('criado_em', { ascending: false })
  if (error) throw error
  return data || []
}
