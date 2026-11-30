import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { EstadoCarregando, EstadoErro, EstadoVazio } from '../components/EstadoTela'
import { useAuth } from '../contexts/AuthContext'
import {
  listarFrequenciasDoAluno,
  listarMeusAlunos,
  listarOfertasDaTurma,
} from '../services/responsavelService'
import { calcularIndicadoresFrequencia } from '../utils/frequencia'

export default function ResponsavelDashboardPage() {
  const { profile } = useAuth()
  const [alunoIdSelecionado, setAlunoIdSelecionado] = useState('')

  const filhosQuery = useQuery({
    queryKey: ['responsavel-filhos', profile?.id],
    queryFn: () => listarMeusAlunos(profile.id),
    enabled: Boolean(profile?.id),
  })

  const vinculos = (filhosQuery.data || []).filter((v) => v.aluno && v.aluno.ativo)
  const vinculoAtivo =
    vinculos.find((v) => v.aluno.id_aluno === alunoIdSelecionado) || vinculos[0] || null
  const alunoAtivo = vinculoAtivo?.aluno || null
  const matriculaAtiva = (alunoAtivo?.matriculas || []).find((m) => m.ativa) || null

  const resumoQuery = useQuery({
    queryKey: ['responsavel-resumo', alunoAtivo?.id_aluno, matriculaAtiva?.turma?.id_turma],
    queryFn: async () => {
      const [frequencias, ofertas] = await Promise.all([
        listarFrequenciasDoAluno(alunoAtivo.id_aluno),
        matriculaAtiva?.turma?.id_turma
          ? listarOfertasDaTurma(matriculaAtiva.turma.id_turma)
          : Promise.resolve([]),
      ])

      const freqFinalizadas = frequencias.filter((f) => f.aula && f.aula.finalizada)

      const porDisciplina = ofertas.map((oferta) => {
        const registros = freqFinalizadas.filter(
          (f) => f.aula.id_professor_turma === oferta.id_professor_turma
        )
        const presencas = registros.filter((r) => r.presente).length
        const faltas = registros.filter((r) => !r.presente).length

        return {
          oferta,
          ...calcularIndicadoresFrequencia({
            aulasPrevistas: oferta.aulas_previstas,
            percentualMaxFaltas: oferta.percentual_max_faltas,
            presencas,
            faltas,
          }),
        }
      })

      const historicoOrdenado = [...freqFinalizadas].sort((a, b) =>
        b.aula.data_aula.localeCompare(a.aula.data_aula)
      )

      return { porDisciplina, historicoOrdenado, ofertas }
    },
    enabled: Boolean(alunoAtivo?.id_aluno),
  })

  return (
    <section className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold tracking-tight text-slate-900">
          Acompanhamento Familiar
        </h2>
        <p className="text-sm text-slate-600 mt-1">
          Consulte a frequência, o conceito qualitativo e a cota de faltas dos alunos vinculados à sua conta.
        </p>
      </div>

      {filhosQuery.isLoading && <EstadoCarregando mensagem="Carregando alunos vinculados..." />}
      {filhosQuery.isError && (
        <EstadoErro
          detalhe={filhosQuery.error?.message}
          onTentarNovamente={() => filhosQuery.refetch()}
        />
      )}

      {!filhosQuery.isLoading && !filhosQuery.isError && vinculos.length === 0 && (
        <EstadoVazio
          titulo="Nenhum aluno vinculado"
          descricao="Procure a secretaria da escola para vincular sua conta aos alunos."
        />
      )}

      {alunoAtivo && (
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="w-full sm:max-w-md">
              <label htmlFor="resp-select-aluno" className="block text-sm font-medium text-slate-800 mb-1">
                Aluno selecionado
              </label>
              <select
                id="resp-select-aluno"
                value={alunoAtivo.id_aluno}
                onChange={(e) => setAlunoIdSelecionado(e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                {vinculos.map((v) => (
                  <option key={v.aluno.id_aluno} value={v.aluno.id_aluno}>
                    {v.aluno.nome} (Matrícula: {v.aluno.matricula_escolar})
                  </option>
                ))}
              </select>
            </div>

            <div className="text-sm text-slate-700">
              {matriculaAtiva ? (
                <span>
                  Turma: <strong>{matriculaAtiva.turma?.nome}</strong> ({matriculaAtiva.turma?.ano_letivo})
                </span>
              ) : (
                <span className="text-slate-500">Sem matrícula ativa em turma</span>
              )}
            </div>
          </div>

          {resumoQuery.isLoading && <EstadoCarregando mensagem="Calculando frequência..." />}
          {resumoQuery.isError && (
            <EstadoErro
              detalhe={resumoQuery.error?.message}
              onTentarNovamente={() => resumoQuery.refetch()}
            />
          )}

          {resumoQuery.data && resumoQuery.data.porDisciplina.length === 0 && (
            <EstadoVazio
              titulo="Sem disciplinas ofertadas"
              descricao="Ainda não há disciplinas vinculadas à turma deste aluno."
            />
          )}

          {resumoQuery.data && resumoQuery.data.porDisciplina.length > 0 && (
            <div className="bg-white border border-slate-200 rounded-2xl overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-700">
                  <tr>
                    <th className="px-4 py-3 font-medium">Disciplina</th>
                    <th className="px-4 py-3 font-medium">Previstas / Reg.</th>
                    <th className="px-4 py-3 font-medium">Presenças / Faltas</th>
                    <th className="px-4 py-3 font-medium">Frequência</th>
                    <th className="px-4 py-3 font-medium">Conceito</th>
                    <th className="px-4 py-3 font-medium">Cota (Limite / Rest.)</th>
                    <th className="px-4 py-3 font-medium">Situação da cota</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {resumoQuery.data.porDisciplina.map((d) => (
                    <tr key={d.oferta.id_professor_turma}>
                      <td className="px-4 py-3 font-medium text-slate-900">
                        {d.oferta.disciplina?.nome}
                      </td>
                      <td className="px-4 py-3 tabular-nums text-slate-700">
                        {d.aulasPrevistas} / {d.aulasRegistradas}
                      </td>
                      <td className="px-4 py-3 tabular-nums text-slate-700">
                        {d.presencas} P / {d.faltas} F
                      </td>
                      <td className="px-4 py-3 tabular-nums font-medium text-slate-900">
                        {d.percentualFormatado}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-block px-2.5 py-0.5 text-xs font-medium rounded-full border ${d.conceito.classeBadge}`}
                        >
                          {d.conceito.label}
                        </span>
                      </td>
                      <td className="px-4 py-3 tabular-nums text-slate-700">
                        {d.limiteFaltas} / {d.faltasRestantes} rest.
                        {d.faltasExcedentes > 0 && (
                          <span className="text-red-700 font-medium">
                            {' '}
                            (+{d.faltasExcedentes} exc.)
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-block px-2.5 py-0.5 text-xs font-medium rounded-full border ${d.alertaCota.classeBadge}`}
                        >
                          {d.alertaCota.texto}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Histórico de chamadas */}
          {resumoQuery.data && resumoQuery.data.historicoOrdenado.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-base font-semibold text-slate-900">Histórico recente de aulas</h3>
              <div className="bg-white border border-slate-200 rounded-2xl overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-700">
                    <tr>
                      <th className="px-4 py-3 font-medium">Data</th>
                      <th className="px-4 py-3 font-medium">Aula nº</th>
                      <th className="px-4 py-3 font-medium">Conteúdo</th>
                      <th className="px-4 py-3 font-medium">Registro</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {resumoQuery.data.historicoOrdenado.slice(0, 20).map((reg) => (
                      <tr key={reg.id_frequencia}>
                        <td className="px-4 py-3 tabular-nums text-slate-900">
                          {reg.aula.data_aula}
                        </td>
                        <td className="px-4 py-3 tabular-nums text-slate-700">
                          {reg.aula.ordem_aula}ª
                        </td>
                        <td className="px-4 py-3 text-slate-700">
                          {reg.aula.conteudo || '—'}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-block px-2.5 py-0.5 text-xs font-medium rounded-full border ${
                              reg.presente
                                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                : 'bg-red-50 text-red-800 border-red-200'
                            }`}
                          >
                            {reg.presente ? 'Presente' : 'Falta'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  )
}
