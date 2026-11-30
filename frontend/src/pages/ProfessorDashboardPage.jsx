import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { EstadoCarregando, EstadoErro, EstadoVazio } from '../components/EstadoTela'
import { useAuth } from '../contexts/AuthContext'
import {
  listarAlunosDaTurma,
  listarAulasDaOferta,
  listarMinhasOfertas,
} from '../services/professorService'
import { calcularIndicadoresFrequencia } from '../utils/frequencia'

export default function ProfessorDashboardPage() {
  const { profile } = useAuth()
  const [ofertaSelecionadaId, setOfertaSelecionadaId] = useState('')

  const ofertasQuery = useQuery({
    queryKey: ['professor-ofertas', profile?.id],
    queryFn: () => listarMinhasOfertas(profile.id),
    enabled: Boolean(profile?.id),
  })

  const ofertas = ofertasQuery.data || []
  const ofertaAtiva =
    ofertas.find((o) => o.id_professor_turma === ofertaSelecionadaId) || ofertas[0] || null

  const detalhesQuery = useQuery({
    queryKey: ['professor-indicadores', ofertaAtiva?.id_professor_turma],
    queryFn: async () => {
      const [alunos, aulas] = await Promise.all([
        listarAlunosDaTurma(ofertaAtiva.id_turma),
        listarAulasDaOferta(ofertaAtiva.id_professor_turma),
      ])

      const aulasFinalizadas = aulas.filter((a) => a.finalizada)

      const resumoPorAluno = alunos.map((aluno) => {
        let presencas = 0
        let faltas = 0

        for (const aula of aulasFinalizadas) {
          const registro = (aula.frequencias || []).find((f) => f.id_aluno === aluno.id_aluno)
          if (registro) {
            if (registro.presente) presencas += 1
            else faltas += 1
          }
        }

        const indicadores = calcularIndicadoresFrequencia({
          aulasPrevistas: ofertaAtiva.aulas_previstas,
          percentualMaxFaltas: ofertaAtiva.percentual_max_faltas,
          presencas,
          faltas,
        })

        return {
          aluno,
          ...indicadores,
        }
      })

      return {
        totalAulasRegistradas: aulasFinalizadas.length,
        resumoPorAluno,
      }
    },
    enabled: Boolean(ofertaAtiva),
  })

  return (
    <section className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-slate-900">
            Painel do Professor
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Acompanhe a frequência, os conceitos e a cota de faltas dos alunos em suas turmas.
          </p>
        </div>

        <Link
          to="/professor/chamada"
          className="inline-flex items-center justify-center px-4 py-2 text-sm font-medium text-white bg-teal-700 rounded-lg hover:bg-teal-800"
        >
          Registrar chamada
        </Link>
      </div>

      {ofertasQuery.isLoading && <EstadoCarregando mensagem="Carregando suas turmas..." />}
      {ofertasQuery.isError && (
        <EstadoErro
          detalhe={ofertasQuery.error?.message}
          onTentarNovamente={() => ofertasQuery.refetch()}
        />
      )}

      {!ofertasQuery.isLoading && !ofertasQuery.isError && ofertas.length === 0 && (
        <EstadoVazio
          titulo="Nenhuma turma vinculada"
          descricao="Solicite à administração o vínculo com suas turmas e disciplinas."
        />
      )}

      {ofertaAtiva && (
        <div className="space-y-5">
          <div className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="w-full sm:max-w-md">
              <label
                htmlFor="prof-select-oferta"
                className="block text-sm font-medium text-slate-800 mb-1"
              >
                Turma e disciplina
              </label>
              <select
                id="prof-select-oferta"
                value={ofertaAtiva.id_professor_turma}
                onChange={(e) => setOfertaSelecionadaId(e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                {ofertas.map((o) => (
                  <option key={o.id_professor_turma} value={o.id_professor_turma}>
                    {o.turma?.nome} ({o.turma?.ano_letivo}) — {o.disciplina?.nome}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex gap-6 text-sm text-slate-700">
              <div>
                <span className="text-slate-500">Aulas previstas: </span>
                <strong className="tabular-nums">{ofertaAtiva.aulas_previstas}</strong>
              </div>
              <div>
                <span className="text-slate-500">Máx. faltas: </span>
                <strong className="tabular-nums">{ofertaAtiva.percentual_max_faltas}%</strong>
              </div>
            </div>
          </div>

          {detalhesQuery.isLoading && <EstadoCarregando mensagem="Calculando indicadores..." />}
          {detalhesQuery.isError && (
            <EstadoErro
              detalhe={detalhesQuery.error?.message}
              onTentarNovamente={() => detalhesQuery.refetch()}
            />
          )}

          {detalhesQuery.data && detalhesQuery.data.resumoPorAluno.length === 0 && (
            <EstadoVazio
              titulo="Nenhum aluno matriculado nesta turma"
              descricao="A administração precisa matricular os alunos na turma."
            />
          )}

          {detalhesQuery.data && detalhesQuery.data.resumoPorAluno.length > 0 && (
            <div className="bg-white border border-slate-200 rounded-2xl overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-700">
                  <tr>
                    <th className="px-4 py-3 font-medium">Aluno</th>
                    <th className="px-4 py-3 font-medium">Presenças</th>
                    <th className="px-4 py-3 font-medium">Faltas</th>
                    <th className="px-4 py-3 font-medium">Frequência</th>
                    <th className="px-4 py-3 font-medium">Conceito</th>
                    <th className="px-4 py-3 font-medium">Cota (Limite / Rest.)</th>
                    <th className="px-4 py-3 font-medium">Alerta</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {detalhesQuery.data.resumoPorAluno.map((item) => (
                    <tr key={item.aluno.id_aluno}>
                      <td className="px-4 py-3 font-medium text-slate-900">{item.aluno.nome}</td>
                      <td className="px-4 py-3 tabular-nums text-slate-700">{item.presencas}</td>
                      <td className="px-4 py-3 tabular-nums text-slate-700">{item.faltas}</td>
                      <td className="px-4 py-3 tabular-nums font-medium text-slate-900">
                        {item.percentualFormatado}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-block px-2.5 py-0.5 text-xs font-medium rounded-full border ${item.conceito.classeBadge}`}
                        >
                          {item.conceito.label}
                        </span>
                      </td>
                      <td className="px-4 py-3 tabular-nums text-slate-700">
                        {item.limiteFaltas} / {item.faltasRestantes} rest.
                        {item.faltasExcedentes > 0 && (
                          <span className="text-red-700 font-medium">
                            {' '}
                            (+{item.faltasExcedentes} exc.)
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-block px-2.5 py-0.5 text-xs font-medium rounded-full border ${item.alertaCota.classeBadge}`}
                        >
                          {item.alertaCota.texto}
                        </span>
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
