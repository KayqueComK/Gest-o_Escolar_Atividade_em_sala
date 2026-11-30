import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { EstadoCarregando, EstadoErro, EstadoVazio } from '../components/EstadoTela'
import {
  alternarAtivoAluno,
  criarMatricula,
  listarAlunos,
  listarMatriculas,
  listarTurmas,
  removerMatricula,
  salvarAluno,
} from '../services/adminService'

export default function AdminAlunosPage() {
  const queryClient = useQueryClient()

  // Estado controlado para o formulário de criação/edição de aluno
  const [editandoId, setEditandoId] = useState(null)
  const [nome, setNome] = useState('')
  const [matriculaEscolar, setMatriculaEscolar] = useState('')
  const [feedback, setFeedback] = useState('')

  // Estado controlado para matrícula do aluno em turma
  const [alunoMatriculaId, setAlunoMatriculaId] = useState('')
  const [turmaMatriculaId, setTurmaMatriculaId] = useState('')

  const alunosQuery = useQuery({ queryKey: ['alunos'], queryFn: listarAlunos })
  const turmasQuery = useQuery({ queryKey: ['turmas'], queryFn: listarTurmas })
  const matriculasQuery = useQuery({ queryKey: ['matriculas'], queryFn: listarMatriculas })

  const salvarAlunoMutation = useMutation({
    mutationFn: salvarAluno,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['alunos'] })
      queryClient.invalidateQueries({ queryKey: ['admin-resumo'] })
      setEditandoId(null)
      setNome('')
      setMatriculaEscolar('')
      setFeedback('Aluno salvo com sucesso.')
    },
  })

  const alternarAtivoMutation = useMutation({
    mutationFn: ({ id_aluno, ativo }) => alternarAtivoAluno(id_aluno, ativo),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['alunos'] })
      queryClient.invalidateQueries({ queryKey: ['admin-resumo'] })
    },
  })

  const criarMatriculaMutation = useMutation({
    mutationFn: criarMatricula,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['matriculas'] })
      setAlunoMatriculaId('')
      setTurmaMatriculaId('')
    },
  })

  const removerMatriculaMutation = useMutation({
    mutationFn: removerMatricula,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['matriculas'] })
    },
  })

  function iniciarEdicao(aluno) {
    setEditandoId(aluno.id_aluno)
    setNome(aluno.nome)
    setMatriculaEscolar(aluno.matricula_escolar)
    setFeedback('')
  }

  function cancelarEdicao() {
    setEditandoId(null)
    setNome('')
    setMatriculaEscolar('')
  }

  function handleSubmitAluno(e) {
    e.preventDefault()
    setFeedback('')
    salvarAlunoMutation.mutate({
      id_aluno: editandoId,
      nome: nome.trim(),
      matricula_escolar: matriculaEscolar.trim(),
      ativo: true,
    })
  }

  function handleAlternarAtivo(aluno) {
    const acao = aluno.ativo ? 'desativar' : 'reativar'
    if (!window.confirm(`Deseja realmente ${acao} o(a) aluno(a) ${aluno.nome}?`)) {
      return
    }
    alternarAtivoMutation.mutate({ id_aluno: aluno.id_aluno, ativo: !aluno.ativo })
  }

  function handleSubmitMatricula(e) {
    e.preventDefault()
    if (!alunoMatriculaId || !turmaMatriculaId) return
    criarMatriculaMutation.mutate({
      id_aluno: alunoMatriculaId,
      id_turma: turmaMatriculaId,
    })
  }

  function handleRemoverMatricula(matricula) {
    if (
      !window.confirm(
        `Remover matrícula de ${matricula.aluno?.nome} na turma ${matricula.turma?.nome}?`
      )
    ) {
      return
    }
    removerMatriculaMutation.mutate(matricula.id_matricula)
  }

  const carregando = alunosQuery.isLoading || turmasQuery.isLoading || matriculasQuery.isLoading
  const erro = alunosQuery.isError || turmasQuery.isError || matriculasQuery.isError

  return (
    <section className="space-y-8">
      <div>
        <h2 className="text-2xl font-semibold tracking-tight text-slate-900">
          Alunos e Matrículas
        </h2>
        <p className="text-sm text-slate-600 mt-1">
          Cadastre estudantes (sem acesso de login) e vincule às turmas ativas.
        </p>
      </div>

      {carregando && <EstadoCarregando />}
      {erro && (
        <EstadoErro
          detalhe={
            alunosQuery.error?.message ||
            turmasQuery.error?.message ||
            matriculasQuery.error?.message
          }
          onTentarNovamente={() => {
            alunosQuery.refetch()
            turmasQuery.refetch()
            matriculasQuery.refetch()
          }}
        />
      )}

      {!carregando && !erro && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Formulário único de criação e edição de aluno */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <h3 className="text-base font-semibold text-slate-900">
              {editandoId ? 'Editar aluno' : 'Novo aluno'}
            </h3>

            {feedback && (
              <p className="text-sm text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg p-3">
                {feedback}
              </p>
            )}
            {salvarAlunoMutation.isError && (
              <p className="text-sm text-red-800 bg-red-50 border border-red-200 rounded-lg p-3">
                {salvarAlunoMutation.error?.message || 'Erro ao salvar aluno.'}
              </p>
            )}

            <form onSubmit={handleSubmitAluno} className="space-y-4">
              <div>
                <label htmlFor="aluno-nome" className="block text-sm font-medium text-slate-800 mb-1">
                  Nome completo
                </label>
                <input
                  id="aluno-nome"
                  type="text"
                  required
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                  placeholder="Ex.: Ana Clara Souza"
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700"
                />
              </div>

              <div>
                <label
                  htmlFor="aluno-matricula"
                  className="block text-sm font-medium text-slate-800 mb-1"
                >
                  Matrícula escolar
                </label>
                <input
                  id="aluno-matricula"
                  type="text"
                  required
                  value={matriculaEscolar}
                  onChange={(e) => setMatriculaEscolar(e.target.value)}
                  placeholder="Ex.: 2026-001"
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700"
                />
              </div>

              <div className="flex gap-2">
                <button
                  type="submit"
                  disabled={salvarAlunoMutation.isPending}
                  className="px-4 py-2 text-sm font-medium text-white bg-teal-700 rounded-lg hover:bg-teal-800 disabled:opacity-60"
                >
                  {salvarAlunoMutation.isPending
                    ? 'Salvando...'
                    : editandoId
                    ? 'Salvar alterações'
                    : 'Cadastrar aluno'}
                </button>
                {editandoId && (
                  <button
                    type="button"
                    onClick={cancelarEdicao}
                    className="px-4 py-2 text-sm font-medium text-slate-700 border border-slate-300 rounded-lg hover:bg-slate-100"
                  >
                    Cancelar
                  </button>
                )}
              </div>
            </form>
          </div>

          {/* Formulário de matrícula em turma */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <h3 className="text-base font-semibold text-slate-900">Matricular aluno em turma</h3>

            {criarMatriculaMutation.isError && (
              <p className="text-sm text-red-800 bg-red-50 border border-red-200 rounded-lg p-3">
                {criarMatriculaMutation.error?.message || 'Erro ao matricular aluno.'}
              </p>
            )}

            <form onSubmit={handleSubmitMatricula} className="space-y-4">
              <div>
                <label
                  htmlFor="matricula-aluno"
                  className="block text-sm font-medium text-slate-800 mb-1"
                >
                  Aluno
                </label>
                <select
                  id="matricula-aluno"
                  required
                  value={alunoMatriculaId}
                  onChange={(e) => setAlunoMatriculaId(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-teal-700"
                >
                  <option value="">Selecione um aluno</option>
                  {(alunosQuery.data || [])
                    .filter((a) => a.ativo)
                    .map((aluno) => (
                      <option key={aluno.id_aluno} value={aluno.id_aluno}>
                        {aluno.nome} ({aluno.matricula_escolar})
                      </option>
                    ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="matricula-turma"
                  className="block text-sm font-medium text-slate-800 mb-1"
                >
                  Turma
                </label>
                <select
                  id="matricula-turma"
                  required
                  value={turmaMatriculaId}
                  onChange={(e) => setTurmaMatriculaId(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-teal-700"
                >
                  <option value="">Selecione uma turma</option>
                  {(turmasQuery.data || [])
                    .filter((t) => t.ativa)
                    .map((turma) => (
                      <option key={turma.id_turma} value={turma.id_turma}>
                        {turma.nome} — {turma.ano_letivo} ({turma.turno})
                      </option>
                    ))}
                </select>
              </div>

              <button
                type="submit"
                disabled={criarMatriculaMutation.isPending}
                className="px-4 py-2 text-sm font-medium text-white bg-teal-700 rounded-lg hover:bg-teal-800 disabled:opacity-60"
              >
                {criarMatriculaMutation.isPending ? 'Vinculando...' : 'Matricular'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Lista de alunos */}
      {!carregando && !erro && (
        <div className="space-y-3">
          <h3 className="text-base font-semibold text-slate-900">Alunos cadastrados</h3>
          {alunosQuery.data?.length === 0 ? (
            <EstadoVazio
              titulo="Nenhum aluno cadastrado"
              descricao="Use o formulário acima para cadastrar o primeiro aluno."
            />
          ) : (
            <div className="bg-white border border-slate-200 rounded-2xl overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-700">
                  <tr>
                    <th className="px-4 py-3 font-medium">Nome</th>
                    <th className="px-4 py-3 font-medium">Matrícula</th>
                    <th className="px-4 py-3 font-medium">Situação</th>
                    <th className="px-4 py-3 font-medium text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {alunosQuery.data.map((aluno) => (
                    <tr key={aluno.id_aluno}>
                      <td className="px-4 py-3 font-medium text-slate-900">{aluno.nome}</td>
                      <td className="px-4 py-3 text-slate-600 tabular-nums">
                        {aluno.matricula_escolar}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-block px-2.5 py-0.5 text-xs font-medium rounded-full border ${
                            aluno.ativo
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                              : 'bg-slate-100 text-slate-600 border-slate-200'
                          }`}
                        >
                          {aluno.ativo ? 'Ativo' : 'Desativado'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right space-x-2">
                        <button
                          type="button"
                          onClick={() => iniciarEdicao(aluno)}
                          className="text-teal-700 hover:underline font-medium"
                        >
                          Editar
                        </button>
                        <button
                          type="button"
                          onClick={() => handleAlternarAtivo(aluno)}
                          className="text-slate-700 hover:underline font-medium"
                        >
                          {aluno.ativo ? 'Desativar' : 'Reativar'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Lista de matrículas */}
      {!carregando && !erro && (
        <div className="space-y-3">
          <h3 className="text-base font-semibold text-slate-900">Matrículas ativas</h3>
          {matriculasQuery.data?.length === 0 ? (
            <EstadoVazio
              titulo="Nenhuma matrícula registrada"
              descricao="Vincule um aluno a uma turma usando o formulário acima."
            />
          ) : (
            <div className="bg-white border border-slate-200 rounded-2xl overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-700">
                  <tr>
                    <th className="px-4 py-3 font-medium">Aluno</th>
                    <th className="px-4 py-3 font-medium">Turma</th>
                    <th className="px-4 py-3 font-medium text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {matriculasQuery.data.map((m) => (
                    <tr key={m.id_matricula}>
                      <td className="px-4 py-3 font-medium text-slate-900">{m.aluno?.nome}</td>
                      <td className="px-4 py-3 text-slate-600">
                        {m.turma?.nome} ({m.turma?.ano_letivo})
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => handleRemoverMatricula(m)}
                          className="text-red-700 hover:underline font-medium"
                        >
                          Remover
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </section>
  )
}
