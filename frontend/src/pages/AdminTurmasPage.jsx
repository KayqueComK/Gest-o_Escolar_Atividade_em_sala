import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { EstadoCarregando, EstadoErro, EstadoVazio } from '../components/EstadoTela'
import {
  listarDisciplinas,
  listarOfertas,
  listarPerfis,
  listarTurmas,
  salvarDisciplina,
  salvarOferta,
  salvarTurma,
} from '../services/adminService'

export default function AdminTurmasPage() {
  const queryClient = useQueryClient()

  // Turma
  const [nomeTurma, setNomeTurma] = useState('')
  const [anoLetivo, setAnoLetivo] = useState(new Date().getFullYear())
  const [turno, setTurno] = useState('Manhã')

  // Disciplina
  const [nomeDisciplina, setNomeDisciplina] = useState('')

  // Oferta (Professor + Turma + Disciplina)
  const [idProfessor, setIdProfessor] = useState('')
  const [idTurma, setIdTurma] = useState('')
  const [idDisciplina, setIdDisciplina] = useState('')
  const [aulasPrevistas, setAulasPrevistas] = useState(80)
  const [percentualMaxFaltas, setPercentualMaxFaltas] = useState(25)

  const turmasQuery = useQuery({ queryKey: ['turmas'], queryFn: listarTurmas })
  const disciplinasQuery = useQuery({ queryKey: ['disciplinas'], queryFn: listarDisciplinas })
  const professoresQuery = useQuery({
    queryKey: ['perfis', 'professor'],
    queryFn: () => listarPerfis('professor'),
  })
  const ofertasQuery = useQuery({ queryKey: ['ofertas'], queryFn: listarOfertas })

  const turmaMutation = useMutation({
    mutationFn: salvarTurma,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['turmas'] })
      queryClient.invalidateQueries({ queryKey: ['admin-resumo'] })
      setNomeTurma('')
    },
  })

  const disciplinaMutation = useMutation({
    mutationFn: salvarDisciplina,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['disciplinas'] })
      setNomeDisciplina('')
    },
  })

  const ofertaMutation = useMutation({
    mutationFn: salvarOferta,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ofertas'] })
      queryClient.invalidateQueries({ queryKey: ['admin-resumo'] })
      setIdProfessor('')
      setIdTurma('')
      setIdDisciplina('')
    },
  })

  const carregando =
    turmasQuery.isLoading ||
    disciplinasQuery.isLoading ||
    professoresQuery.isLoading ||
    ofertasQuery.isLoading

  const erro =
    turmasQuery.isError ||
    disciplinasQuery.isError ||
    professoresQuery.isError ||
    ofertasQuery.isError

  return (
    <section className="space-y-8">
      <div>
        <h2 className="text-2xl font-semibold tracking-tight text-slate-900">
          Turmas, Disciplinas e Ofertas
        </h2>
        <p className="text-sm text-slate-600 mt-1">
          Configure turmas, disciplinas e o vínculo de professores com a quantidade de aulas previstas e limite de faltas.
        </p>
      </div>

      {carregando && <EstadoCarregando />}
      {erro && (
        <EstadoErro
          detalhe={
            turmasQuery.error?.message ||
            disciplinasQuery.error?.message ||
            ofertasQuery.error?.message
          }
          onTentarNovamente={() => {
            turmasQuery.refetch()
            disciplinasQuery.refetch()
            professoresQuery.refetch()
            ofertasQuery.refetch()
          }}
        />
      )}

      {!carregando && !erro && (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Nova Turma */}
            <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
              <h3 className="text-base font-semibold text-slate-900">Nova turma</h3>
              {turmaMutation.isError && (
                <p className="text-sm text-red-800 bg-red-50 border border-red-200 rounded-lg p-3">
                  {turmaMutation.error?.message}
                </p>
              )}
              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  turmaMutation.mutate({ nome: nomeTurma.trim(), ano_letivo: anoLetivo, turno })
                }}
                className="space-y-3"
              >
                <div>
                  <label htmlFor="turma-nome" className="block text-sm font-medium text-slate-800 mb-1">
                    Nome da turma
                  </label>
                  <input
                    id="turma-nome"
                    type="text"
                    required
                    value={nomeTurma}
                    onChange={(e) => setNomeTurma(e.target.value)}
                    placeholder="Ex.: 7º Ano A"
                    className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="turma-ano" className="block text-sm font-medium text-slate-800 mb-1">
                      Ano letivo
                    </label>
                    <input
                      id="turma-ano"
                      type="number"
                      required
                      value={anoLetivo}
                      onChange={(e) => setAnoLetivo(e.target.value)}
                      className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg tabular-nums"
                    />
                  </div>
                  <div>
                    <label htmlFor="turma-turno" className="block text-sm font-medium text-slate-800 mb-1">
                      Turno
                    </label>
                    <select
                      id="turma-turno"
                      value={turno}
                      onChange={(e) => setTurno(e.target.value)}
                      className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                    >
                      <option value="Manhã">Manhã</option>
                      <option value="Tarde">Tarde</option>
                      <option value="Noite">Noite</option>
                      <option value="Integral">Integral</option>
                    </select>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={turmaMutation.isPending}
                  className="px-4 py-2 text-sm font-medium text-white bg-teal-700 rounded-lg hover:bg-teal-800 disabled:opacity-60"
                >
                  {turmaMutation.isPending ? 'Salvando...' : 'Cadastrar turma'}
                </button>
              </form>
            </div>

            {/* Nova Disciplina */}
            <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
              <h3 className="text-base font-semibold text-slate-900">Nova disciplina</h3>
              {disciplinaMutation.isError && (
                <p className="text-sm text-red-800 bg-red-50 border border-red-200 rounded-lg p-3">
                  {disciplinaMutation.error?.message}
                </p>
              )}
              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  disciplinaMutation.mutate({ nome: nomeDisciplina.trim() })
                }}
                className="space-y-3"
              >
                <div>
                  <label
                    htmlFor="disc-nome"
                    className="block text-sm font-medium text-slate-800 mb-1"
                  >
                    Nome da disciplina
                  </label>
                  <input
                    id="disc-nome"
                    type="text"
                    required
                    value={nomeDisciplina}
                    onChange={(e) => setNomeDisciplina(e.target.value)}
                    placeholder="Ex.: Matemática"
                    className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <button
                  type="submit"
                  disabled={disciplinaMutation.isPending}
                  className="px-4 py-2 text-sm font-medium text-white bg-teal-700 rounded-lg hover:bg-teal-800 disabled:opacity-60"
                >
                  {disciplinaMutation.isPending ? 'Salvando...' : 'Cadastrar disciplina'}
                </button>
              </form>
            </div>
          </div>

          {/* Nova Oferta (Professor + Turma + Disciplina) */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <h3 className="text-base font-semibold text-slate-900">
              Vincular professor à turma e disciplina (Oferta)
            </h3>
            {ofertaMutation.isError && (
              <p className="text-sm text-red-800 bg-red-50 border border-red-200 rounded-lg p-3">
                {ofertaMutation.error?.message}
              </p>
            )}
            <form
              onSubmit={(e) => {
                e.preventDefault()
                ofertaMutation.mutate({
                  id_professor: idProfessor,
                  id_turma: idTurma,
                  id_disciplina: idDisciplina,
                  aulas_previstas: aulasPrevistas,
                  percentual_max_faltas: percentualMaxFaltas,
                })
              }}
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 items-end"
            >
              <div>
                <label htmlFor="oferta-prof" className="block text-sm font-medium text-slate-800 mb-1">
                  Professor
                </label>
                <select
                  id="oferta-prof"
                  required
                  value={idProfessor}
                  onChange={(e) => setIdProfessor(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  <option value="">Selecione</option>
                  {(professoresQuery.data || [])
                    .filter((p) => p.ativo)
                    .map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.nome}
                      </option>
                    ))}
                </select>
              </div>

              <div>
                <label htmlFor="oferta-turma" className="block text-sm font-medium text-slate-800 mb-1">
                  Turma
                </label>
                <select
                  id="oferta-turma"
                  required
                  value={idTurma}
                  onChange={(e) => setIdTurma(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  <option value="">Selecione</option>
                  {(turmasQuery.data || [])
                    .filter((t) => t.ativa)
                    .map((t) => (
                      <option key={t.id_turma} value={t.id_turma}>
                        {t.nome} ({t.ano_letivo})
                      </option>
                    ))}
                </select>
              </div>

              <div>
                <label htmlFor="oferta-disc" className="block text-sm font-medium text-slate-800 mb-1">
                  Disciplina
                </label>
                <select
                  id="oferta-disc"
                  required
                  value={idDisciplina}
                  onChange={(e) => setIdDisciplina(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  <option value="">Selecione</option>
                  {(disciplinasQuery.data || [])
                    .filter((d) => d.ativa)
                    .map((d) => (
                      <option key={d.id_disciplina} value={d.id_disciplina}>
                        {d.nome}
                      </option>
                    ))}
                </select>
              </div>

              <div>
                <label htmlFor="oferta-aulas" className="block text-sm font-medium text-slate-800 mb-1">
                  Aulas previstas
                </label>
                <input
                  id="oferta-aulas"
                  type="number"
                  min={1}
                  required
                  value={aulasPrevistas}
                  onChange={(e) => setAulasPrevistas(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg tabular-nums"
                />
              </div>

              <div>
                <label htmlFor="oferta-limite" className="block text-sm font-medium text-slate-800 mb-1">
                  Máx. faltas (%)
                </label>
                <input
                  id="oferta-limite"
                  type="number"
                  min={0}
                  max={100}
                  step="0.5"
                  required
                  value={percentualMaxFaltas}
                  onChange={(e) => setPercentualMaxFaltas(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg tabular-nums"
                />
              </div>

              <div className="sm:col-span-2 lg:col-span-5">
                <button
                  type="submit"
                  disabled={ofertaMutation.isPending}
                  className="px-4 py-2 text-sm font-medium text-white bg-teal-700 rounded-lg hover:bg-teal-800 disabled:opacity-60"
                >
                  {ofertaMutation.isPending ? 'Criando oferta...' : 'Criar oferta'}
                </button>
              </div>
            </form>
          </div>

          {/* Tabela de ofertas */}
          <div className="space-y-3">
            <h3 className="text-base font-semibold text-slate-900">Ofertas cadastradas</h3>
            {ofertasQuery.data?.length === 0 ? (
              <EstadoVazio
                titulo="Nenhuma oferta cadastrada"
                descricao="Vincule um professor a uma turma e disciplina para liberar o lançamento de frequência."
              />
            ) : (
              <div className="bg-white border border-slate-200 rounded-2xl overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-700">
                    <tr>
                      <th className="px-4 py-3 font-medium">Turma</th>
                      <th className="px-4 py-3 font-medium">Disciplina</th>
                      <th className="px-4 py-3 font-medium">Professor</th>
                      <th className="px-4 py-3 font-medium">Aulas previstas</th>
                      <th className="px-4 py-3 font-medium">Limite faltas</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {ofertasQuery.data.map((o) => (
                      <tr key={o.id_professor_turma}>
                        <td className="px-4 py-3 font-medium text-slate-900">
                          {o.turma?.nome} ({o.turma?.ano_letivo})
                        </td>
                        <td className="px-4 py-3 text-slate-700">{o.disciplina?.nome}</td>
                        <td className="px-4 py-3 text-slate-700">{o.professor?.nome}</td>
                        <td className="px-4 py-3 text-slate-700 tabular-nums">{o.aulas_previstas}</td>
                        <td className="px-4 py-3 text-slate-700 tabular-nums">
                          {o.percentual_max_faltas}%
                        </td>
                      </tr>
                    ))}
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
