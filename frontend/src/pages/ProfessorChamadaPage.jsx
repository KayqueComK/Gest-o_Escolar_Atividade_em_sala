import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { EstadoCarregando, EstadoErro, EstadoVazio } from '../components/EstadoTela'
import { useAuth } from '../contexts/AuthContext'
import {
  listarAlunosDaTurma,
  listarAulasDaOferta,
  listarMinhasOfertas,
  salvarAulaEFrequencias,
} from '../services/professorService'

export default function ProfessorChamadaPage() {
  const { profile } = useAuth()
  const queryClient = useQueryClient()

  const hoje = new Date().toISOString().slice(0, 10)
  const [ofertaId, setOfertaId] = useState('')
  const [editandoAulaId, setEditandoAulaId] = useState(null)
  const [dataAula, setDataAula] = useState(hoje)
  const [ordemAula, setOrdemAula] = useState(1)
  const [conteudo, setConteudo] = useState('')
  // Mapa { [id_aluno]: true | false | null } — null significa ainda não marcado
  const [marcacoes, setMarcacoes] = useState({})
  const [erroValidacao, setErroValidacao] = useState('')
  const [sucessoMsg, setSucessoMsg] = useState('')

  const ofertasQuery = useQuery({
    queryKey: ['professor-ofertas', profile?.id],
    queryFn: () => listarMinhasOfertas(profile.id),
    enabled: Boolean(profile?.id),
  })

  const ofertas = ofertasQuery.data || []
  const ofertaAtiva = ofertas.find((o) => o.id_professor_turma === ofertaId) || ofertas[0] || null

  const alunosQuery = useQuery({
    queryKey: ['turma-alunos', ofertaAtiva?.id_turma],
    queryFn: () => listarAlunosDaTurma(ofertaAtiva.id_turma),
    enabled: Boolean(ofertaAtiva?.id_turma),
  })

  const aulasQuery = useQuery({
    queryKey: ['oferta-aulas', ofertaAtiva?.id_professor_turma],
    queryFn: () => listarAulasDaOferta(ofertaAtiva.id_professor_turma),
    enabled: Boolean(ofertaAtiva?.id_professor_turma),
  })

  const salvarMutation = useMutation({
    mutationFn: salvarAulaEFrequencias,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['oferta-aulas'] })
      queryClient.invalidateQueries({ queryKey: ['professor-indicadores'] })
      setSucessoMsg('Chamada registrada com sucesso!')
      setEditandoAulaId(null)
      setConteudo('')
      setMarcacoes({})
    },
  })

  const alunos = alunosQuery.data || []

  function marcarTodosPresentes() {
    const novoMapa = {}
    for (const aluno of alunos) {
      novoMapa[aluno.id_aluno] = true
    }
    setMarcacoes(novoMapa)
    setErroValidacao('')
  }

  function carregarAulaParaCorrecao(aula) {
    setEditandoAulaId(aula.id_aula)
    setDataAula(aula.data_aula)
    setOrdemAula(aula.ordem_aula)
    setConteudo(aula.conteudo || '')
    const mapa = {}
    for (const f of aula.frequencias || []) {
      mapa[f.id_aluno] = f.presente
    }
    setMarcacoes(mapa)
    setSucessoMsg('')
    setErroValidacao('')
  }

  function limparFormulario() {
    setEditandoAulaId(null)
    setDataAula(hoje)
    setOrdemAula(1)
    setConteudo('')
    setMarcacoes({})
    setErroValidacao('')
  }

  function handleSalvar(e) {
    e.preventDefault()
    setErroValidacao('')
    setSucessoMsg('')

    if (!ofertaAtiva || alunos.length === 0) return

    // Regra de negócio: salvar somente registros completos (não considerar não marcados como falta)
    const faltamMarcar = alunos.filter(
      (a) => marcacoes[a.id_aluno] !== true && marcacoes[a.id_aluno] !== false
    )
    if (faltamMarcar.length > 0) {
      setErroValidacao(
        `Marque presença ou falta para todos os alunos antes de salvar (${faltamMarcar.length} pendente(s)).`
      )
      return
    }

    salvarMutation.mutate({
      id_aula: editandoAulaId,
      id_professor_turma: ofertaAtiva.id_professor_turma,
      data_aula: dataAula,
      ordem_aula: ordemAula,
      conteudo: conteudo.trim(),
      marcacoes: alunos.map((a) => ({
        id_aluno: a.id_aluno,
        presente: marcacoes[a.id_aluno],
      })),
    })
  }

  return (
    <section className="space-y-8">
      <div>
        <h2 className="text-2xl font-semibold tracking-tight text-slate-900">
          Registro e Correção de Frequência
        </h2>
        <p className="text-sm text-slate-600 mt-1">
          Selecione a turma, informe a data e a ordem da aula no dia e marque todos os alunos.
        </p>
      </div>

      {ofertasQuery.isLoading && <EstadoCarregando />}
      {ofertasQuery.isError && (
        <EstadoErro
          detalhe={ofertasQuery.error?.message}
          onTentarNovamente={() => ofertasQuery.refetch()}
        />
      )}

      {!ofertasQuery.isLoading && !ofertasQuery.isError && ofertas.length === 0 && (
        <EstadoVazio
          titulo="Nenhuma oferta vinculada"
          descricao="Aguarde a administração vincular suas turmas e disciplinas."
        />
      )}

      {ofertaAtiva && (
        <>
          <form
            onSubmit={handleSalvar}
            className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-slate-900">
                {editandoAulaId ? 'Corrigir chamada existente' : 'Nova chamada'}
              </h3>
              {editandoAulaId && (
                <button
                  type="button"
                  onClick={limparFormulario}
                  className="text-sm text-slate-600 hover:underline"
                >
                  Cancelar edição
                </button>
              )}
            </div>

            {sucessoMsg && (
              <p className="text-sm text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg p-3">
                {sucessoMsg}
              </p>
            )}
            {(erroValidacao || salvarMutation.isError) && (
              <p
                role="alert"
                className="text-sm text-red-800 bg-red-50 border border-red-200 rounded-lg p-3"
              >
                {erroValidacao || salvarMutation.error?.message}
              </p>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
              <div className="sm:col-span-2">
                <label htmlFor="chamada-oferta" className="block text-sm font-medium text-slate-800 mb-1">
                  Turma e disciplina
                </label>
                <select
                  id="chamada-oferta"
                  value={ofertaAtiva.id_professor_turma}
                  disabled={Boolean(editandoAulaId)}
                  onChange={(e) => {
                    setOfertaId(e.target.value)
                    setMarcacoes({})
                  }}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white disabled:bg-slate-100"
                >
                  {ofertas.map((o) => (
                    <option key={o.id_professor_turma} value={o.id_professor_turma}>
                      {o.turma?.nome} — {o.disciplina?.nome}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="chamada-data" className="block text-sm font-medium text-slate-800 mb-1">
                  Data da aula
                </label>
                <input
                  id="chamada-data"
                  type="date"
                  required
                  value={dataAula}
                  onChange={(e) => setDataAula(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label htmlFor="chamada-ordem" className="block text-sm font-medium text-slate-800 mb-1">
                  Aula nº (no dia)
                </label>
                <input
                  id="chamada-ordem"
                  type="number"
                  min={1}
                  max={10}
                  required
                  value={ordemAula}
                  onChange={(e) => setOrdemAula(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg tabular-nums"
                />
              </div>
            </div>

            <div>
              <label htmlFor="chamada-conteudo" className="block text-sm font-medium text-slate-800 mb-1">
                Conteúdo ministrado (opcional)
              </label>
              <input
                id="chamada-conteudo"
                type="text"
                value={conteudo}
                onChange={(e) => setConteudo(e.target.value)}
                placeholder="Ex.: Frações e números decimais"
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>

            {alunosQuery.isLoading && <EstadoCarregando mensagem="Carregando alunos..." />}
            {!alunosQuery.isLoading && alunos.length === 0 && (
              <EstadoVazio
                titulo="Sem alunos matriculados"
                descricao="Não há alunos ativos nesta turma."
              />
            )}

            {alunos.length > 0 && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-medium text-slate-800">
                    Lista de chamada ({alunos.length} aluno(s))
                  </span>
                  <button
                    type="button"
                    onClick={marcarTodosPresentes}
                    className="px-3 py-1.5 text-xs font-medium text-teal-800 bg-teal-50 border border-teal-200 rounded-lg hover:bg-teal-100"
                  >
                    Marcar todos como presentes
                  </button>
                </div>

                <div className="border border-slate-200 rounded-xl divide-y divide-slate-200">
                  {alunos.map((aluno) => {
                    const estado = marcacoes[aluno.id_aluno]
                    return (
                      <div
                        key={aluno.id_aluno}
                        className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                      >
                        <div>
                          <p className="text-sm font-medium text-slate-900">{aluno.nome}</p>
                          <p className="text-xs text-slate-500 tabular-nums">
                            Matrícula: {aluno.matricula_escolar}
                          </p>
                        </div>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              setMarcacoes((prev) => ({ ...prev, [aluno.id_aluno]: true }))
                            }
                            className={`px-3.5 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
                              estado === true
                                ? 'bg-emerald-700 text-white border-emerald-700'
                                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                            }`}
                          >
                            Presente
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setMarcacoes((prev) => ({ ...prev, [aluno.id_aluno]: false }))
                            }
                            className={`px-3.5 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
                              estado === false
                                ? 'bg-red-700 text-white border-red-700'
                                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                            }`}
                          >
                            Falta
                          </button>
                        </div>
                      </div>
                    )
                  })}
                </div>

                <button
                  type="submit"
                  disabled={salvarMutation.isPending}
                  className="px-5 py-2.5 text-sm font-medium text-white bg-teal-700 rounded-lg hover:bg-teal-800 disabled:opacity-60"
                >
                  {salvarMutation.isPending
                    ? 'Salvando chamada...'
                    : editandoAulaId
                    ? 'Salvar correção'
                    : 'Salvar chamada'}
                </button>
              </div>
            )}
          </form>

          {/* Histórico de aulas para consulta/correção */}
          <div className="space-y-3">
            <h3 className="text-base font-semibold text-slate-900">Aulas registradas</h3>
            {aulasQuery.isLoading && <EstadoCarregando />}
            {aulasQuery.data?.length === 0 && (
              <EstadoVazio
                titulo="Nenhuma aula registrada ainda"
                descricao="As chamadas salvas aparecerão aqui para consulta ou correção."
              />
            )}
            {aulasQuery.data && aulasQuery.data.length > 0 && (
              <div className="bg-white border border-slate-200 rounded-2xl overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-700">
                    <tr>
                      <th className="px-4 py-3 font-medium">Data</th>
                      <th className="px-4 py-3 font-medium">Aula nº</th>
                      <th className="px-4 py-3 font-medium">Conteúdo</th>
                      <th className="px-4 py-3 font-medium">Presenças / Faltas</th>
                      <th className="px-4 py-3 font-medium text-right">Ação</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {aulasQuery.data.map((aula) => {
                      const totalPres = (aula.frequencias || []).filter((f) => f.presente).length
                      const totalFalt = (aula.frequencias || []).filter((f) => !f.presente).length
                      return (
                        <tr key={aula.id_aula}>
                          <td className="px-4 py-3 tabular-nums text-slate-900">
                            {aula.data_aula}
                          </td>
                          <td className="px-4 py-3 tabular-nums text-slate-700">
                            {aula.ordem_aula}ª
                          </td>
                          <td className="px-4 py-3 text-slate-700">
                            {aula.conteudo || '—'}
                          </td>
                          <td className="px-4 py-3 tabular-nums text-slate-700">
                            {totalPres} P / {totalFalt} F
                          </td>
                          <td className="px-4 py-3 text-right">
                            <button
                              type="button"
                              onClick={() => carregarAulaParaCorrecao(aula)}
                              className="text-teal-700 hover:underline font-medium"
                            >
                              Corrigir
                            </button>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </section>
  )
}
