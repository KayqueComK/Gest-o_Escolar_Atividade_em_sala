import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { EstadoCarregando, EstadoErro, EstadoVazio } from '../components/EstadoTela'
import { useAuth } from '../contexts/AuthContext'
import { listarMeusAlunos, listarOcorrenciasDoAluno } from '../services/responsavelService'

export default function ResponsavelOcorrenciasPage() {
  const { profile } = useAuth()
  const [alunoId, setAlunoId] = useState('')

  const filhosQuery = useQuery({
    queryKey: ['responsavel-filhos', profile?.id],
    queryFn: () => listarMeusAlunos(profile.id),
    enabled: Boolean(profile?.id),
  })

  const vinculos = (filhosQuery.data || []).filter((v) => v.aluno && v.aluno.ativo)
  const alunoAtivo =
    (vinculos.find((v) => v.aluno.id_aluno === alunoId) || vinculos[0])?.aluno || null

  const ocorrenciasQuery = useQuery({
    queryKey: ['responsavel-ocorrencias', alunoAtivo?.id_aluno],
    queryFn: () => listarOcorrenciasDoAluno(alunoAtivo.id_aluno),
    enabled: Boolean(alunoAtivo?.id_aluno),
  })

  return (
    <section className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold tracking-tight text-slate-900">
          Ocorrências e Advertências
        </h2>
        <p className="text-sm text-slate-600 mt-1">
          Acompanhe os registros pedagógicos feitos pelos professores (somente leitura).
        </p>
      </div>

      {filhosQuery.isLoading && <EstadoCarregando />}
      {filhosQuery.isError && (
        <EstadoErro
          detalhe={filhosQuery.error?.message}
          onTentarNovamente={() => filhosQuery.refetch()}
        />
      )}

      {!filhosQuery.isLoading && vinculos.length === 0 && (
        <EstadoVazio
          titulo="Nenhum aluno vinculado"
          descricao="Não há alunos vinculados à sua conta."
        />
      )}

      {alunoAtivo && (
        <div className="space-y-4">
          <div className="max-w-md">
            <label htmlFor="resp-oc-aluno" className="block text-sm font-medium text-slate-800 mb-1">
              Aluno
            </label>
            <select
              id="resp-oc-aluno"
              value={alunoAtivo.id_aluno}
              onChange={(e) => setAlunoId(e.target.value)}
              className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              {vinculos.map((v) => (
                <option key={v.aluno.id_aluno} value={v.aluno.id_aluno}>
                  {v.aluno.nome}
                </option>
              ))}
            </select>
          </div>

          {ocorrenciasQuery.isLoading && <EstadoCarregando />}
          {ocorrenciasQuery.isError && (
            <EstadoErro
              detalhe={ocorrenciasQuery.error?.message}
              onTentarNovamente={() => ocorrenciasQuery.refetch()}
            />
          )}
          {ocorrenciasQuery.data?.length === 0 && (
            <EstadoVazio
              titulo="Nenhuma ocorrência registrada"
              descricao="Não há ocorrências ou advertências para este aluno."
            />
          )}
          {ocorrenciasQuery.data && ocorrenciasQuery.data.length > 0 && (
            <div className="space-y-3">
              {ocorrenciasQuery.data.map((oc) => (
                <article
                  key={oc.id_ocorrencia}
                  className="bg-white border border-slate-200 rounded-2xl p-5 space-y-1.5"
                >
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
                    <span className="px-2.5 py-0.5 font-medium rounded-full bg-slate-100 text-slate-800 border border-slate-200">
                      {oc.tipo}
                    </span>
                    <span className="tabular-nums">{oc.data_ocorrencia}</span>
                    <span>Professor: {oc.professor?.nome}</span>
                    {oc.oferta?.disciplina?.nome && (
                      <span>· {oc.oferta.disciplina.nome}</span>
                    )}
                  </div>
                  <h3 className="text-sm font-semibold text-slate-900">{oc.titulo}</h3>
                  <p className="text-sm text-slate-600">{oc.descricao}</p>
                </article>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  )
}
