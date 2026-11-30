import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { EstadoCarregando, EstadoErro, EstadoVazio } from '../components/EstadoTela'
import { useAuth } from '../contexts/AuthContext'
import {
  excluirOcorrencia,
  listarAlunosDaTurma,
  listarMinhasOfertas,
  listarOcorrenciasDoProfessor,
  salvarOcorrencia,
} from '../services/professorService'

const TIPOS_OCORRENCIA = [
  { value: 'observacao', label: 'Observação' },
  { value: 'advertencia', label: 'Advertência' },
  { value: 'comunicado', label: 'Comunicado' },
  { value: 'elogio', label: 'Elogio' },
]

export default function ProfessorOcorrenciasPage() {
  const { profile } = useAuth()
  const queryClient = useQueryClient()

  const hoje = new Date().toISOString().slice(0, 10)
  const [editandoId, setEditandoId] = useState(null)
  const [idOferta, setIdOferta] = useState('')
  const [idAluno, setIdAluno] = useState('')
  const [dataOcorrencia, setDataOcorrencia] = useState(hoje)
  const [tipo, setTipo] = useState('observacao')
  const [titulo, setTitulo] = useState('')
  const [descricao, setDescricao] = useState('')

  const ofertasQuery = useQuery({
    queryKey: ['professor-ofertas', profile?.id],
    queryFn: () => listarMinhasOfertas(profile.id),
    enabled: Boolean(profile?.id),
  })

  const ofertaSelecionada =
    (ofertasQuery.data || []).find((o) => o.id_professor_turma === idOferta) ||
    ofertasQuery.data?.[0] ||
    null

  const alunosQuery = useQuery({
    queryKey: ['turma-alunos', ofertaSelecionada?.id_turma],
    queryFn: () => listarAlunosDaTurma(ofertaSelecionada.id_turma),
    enabled: Boolean(ofertaSelecionada?.id_turma),
  })

  const ocorrenciasQuery = useQuery({
    queryKey: ['professor-ocorrencias', profile?.id],
    queryFn: () => listarOcorrenciasDoProfessor(profile.id),
    enabled: Boolean(profile?.id),
  })

  const salvarMutation = useMutation({
    mutationFn: salvarOcorrencia,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['professor-ocorrencias'] })
      limparForm()
    },
  })

  const excluirMutation = useMutation({
    mutationFn: excluirOcorrencia,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['professor-ocorrencias'] })
    },
  })

  function limparForm() {
    setEditandoId(null)
    setIdAluno('')
    setDataOcorrencia(hoje)
    setTipo('observacao')
    setTitulo('')
    setDescricao('')
  }

  function iniciarEdicao(oc) {
    setEditandoId(oc.id_ocorrencia)
    if (oc.id_professor_turma) setIdOferta(oc.id_professor_turma)
    setIdAluno(oc.id_aluno)
    setDataOcorrencia(oc.data_ocorrencia)
    setTipo(oc.tipo)
    setTitulo(oc.titulo)
    setDescricao(oc.descricao)
  }

  function handleExcluir(oc) {
    if (!window.confirm(`Excluir a ocorrência "${oc.titulo}"?`)) return
    excluirMutation.mutate(oc.id_ocorrencia)
  }

  function handleSubmit(e) {
    e.preventDefault()
    salvarMutation.mutate({
      id_ocorrencia: editandoId,
      id_aluno: idAluno,
      id_professor: profile.id,
      id_professor_turma: ofertaSelecionada?.id_professor_turma || null,
      data_ocorrencia: dataOcorrencia,
      tipo,
      titulo: titulo.trim(),
      descricao: descricao.trim(),
    })
  }

  return (
    <section className="space-y-8">
      <div>
        <h2 className="text-2xl font-semibold tracking-tight text-slate-900">
          Ocorrências e Advertências
        </h2>
        <p className="text-sm text-slate-600 mt-1">
          Registre observações, advertências, comunicados ou elogios para consulta dos responsáveis.
        </p>
      </div>

      {ofertasQuery.isLoading && <EstadoCarregando />}
      {ofertasQuery.isError && (
        <EstadoErro
          detalhe={ofertasQuery.error?.message}
          onTentarNovamente={() => ofertasQuery.refetch()}
        />
      )}

      {ofertaSelecionada && (
        <form
          onSubmit={handleSubmit}
          className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4"
        >
          <h3 className="text-base font-semibold text-slate-900">
            {editandoId ? 'Editar ocorrência' : 'Nova ocorrência'}
          </h3>

          {salvarMutation.isError && (
            <p className="text-sm text-red-800 bg-red-50 border border-red-200 rounded-lg p-3">
              {salvarMutation.error?.message}
            </p>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label htmlFor="oc-oferta" className="block text-sm font-medium text-slate-800 mb-1">
                Turma / Disciplina
              </label>
              <select
                id="oc-oferta"
                value={ofertaSelecionada.id_professor_turma}
                onChange={(e) => {
                  setIdOferta(e.target.value)
                  setIdAluno('')
                }}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                {(ofertasQuery.data || []).map((o) => (
                  <option key={o.id_professor_turma} value={o.id_professor_turma}>
                    {o.turma?.nome} — {o.disciplina?.nome}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="oc-aluno" className="block text-sm font-medium text-slate-800 mb-1">
                Aluno
              </label>
              <select
                id="oc-aluno"
                required
                value={idAluno}
                onChange={(e) => setIdAluno(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value="">Selecione</option>
                {(alunosQuery.data || []).map((a) => (
                  <option key={a.id_aluno} value={a.id_aluno}>
                    {a.nome}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="oc-tipo" className="block text-sm font-medium text-slate-800 mb-1">
                Tipo
              </label>
              <select
                id="oc-tipo"
                value={tipo}
                onChange={(e) => setTipo(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                {TIPOS_OCORRENCIA.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="oc-data" className="block text-sm font-medium text-slate-800 mb-1">
                Data
              </label>
              <input
                id="oc-data"
                type="date"
                required
                value={dataOcorrencia}
                onChange={(e) => setDataOcorrencia(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <div>
            <label htmlFor="oc-titulo" className="block text-sm font-medium text-slate-800 mb-1">
              Título
            </label>
            <input
              id="oc-titulo"
              type="text"
              required
              value={titulo}
              onChange={(e) => setTitulo(e.target.value)}
              placeholder="Ex.: Participação destacada em aula"
              className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <div>
            <label htmlFor="oc-desc" className="block text-sm font-medium text-slate-800 mb-1">
              Descrição
            </label>
            <textarea
              id="oc-desc"
              rows={3}
              required
              value={descricao}
              onChange={(e) => setDescricao(e.target.value)}
              className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <div className="flex gap-2">
            <button
              type="submit"
              disabled={salvarMutation.isPending}
              className="px-4 py-2 text-sm font-medium text-white bg-teal-700 rounded-lg hover:bg-teal-800 disabled:opacity-60"
            >
              {salvarMutation.isPending
                ? 'Salvando...'
                : editandoId
                ? 'Salvar alterações'
                : 'Registrar ocorrência'}
            </button>
            {editandoId && (
              <button
                type="button"
                onClick={limparForm}
                className="px-4 py-2 text-sm font-medium text-slate-700 border border-slate-300 rounded-lg hover:bg-slate-100"
              >
                Cancelar
              </button>
            )}
          </div>
        </form>
      )}

      <div className="space-y-3">
        <h3 className="text-base font-semibold text-slate-900">Ocorrências registradas</h3>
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
            descricao="Os registros criados aparecerão aqui."
          />
        )}
        {ocorrenciasQuery.data && ocorrenciasQuery.data.length > 0 && (
          <div className="space-y-3">
            {ocorrenciasQuery.data.map((oc) => (
              <article
                key={oc.id_ocorrencia}
                className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2.5 py-0.5 text-xs font-medium rounded-full bg-slate-100 text-slate-800 border border-slate-200">
                      {oc.tipo}
                    </span>
                    <span className="text-xs text-slate-500 tabular-nums">
                      {oc.data_ocorrencia}
                    </span>
                    <span className="text-xs font-medium text-slate-700">
                      Aluno: {oc.aluno?.nome}
                    </span>
                  </div>
                  <h4 className="text-sm font-semibold text-slate-900">{oc.titulo}</h4>
                  <p className="text-sm text-slate-600">{oc.descricao}</p>
                </div>

                <div className="flex gap-3 text-sm shrink-0">
                  <button
                    type="button"
                    onClick={() => iniciarEdicao(oc)}
                    className="text-teal-700 hover:underline font-medium"
                  >
                    Editar
                  </button>
                  <button
                    type="button"
                    onClick={() => handleExcluir(oc)}
                    className="text-red-700 hover:underline font-medium"
                  >
                    Excluir
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}
