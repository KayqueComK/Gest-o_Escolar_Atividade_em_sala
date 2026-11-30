import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { EstadoCarregando, EstadoErro, EstadoVazio } from '../components/EstadoTela'
import { useAuth } from '../contexts/AuthContext'
import {
  enviarMensagem,
  listarMensagensUsuario,
  marcarMensagemComoLida,
} from '../services/professorService'
import { listarMeusAlunos, listarOfertasDaTurma } from '../services/responsavelService'

export default function ResponsavelMensagensPage() {
  const { profile } = useAuth()
  const queryClient = useQueryClient()

  const [destinoChave, setDestinoChave] = useState('')
  const [conteudo, setConteudo] = useState('')

  const contatosQuery = useQuery({
    queryKey: ['resp-contatos', profile?.id],
    queryFn: async () => {
      const vinculos = await listarMeusAlunos(profile.id)
      const lista = []
      for (const v of vinculos) {
        const aluno = v.aluno
        if (!aluno?.ativo) continue
        const mat = (aluno.matriculas || []).find((m) => m.ativa)
        if (!mat?.turma?.id_turma) continue
        const ofertas = await listarOfertasDaTurma(mat.turma.id_turma)
        for (const o of ofertas) {
          if (o.professor) {
            lista.push({
              id_aluno: aluno.id_aluno,
              alunoNome: aluno.nome,
              professorId: o.professor.id,
              professorNome: o.professor.nome,
              disciplinaNome: o.disciplina?.nome,
            })
          }
        }
      }
      return lista
    },
    enabled: Boolean(profile?.id),
  })

  const mensagensQuery = useQuery({
    queryKey: ['mensagens', profile?.id],
    queryFn: listarMensagensUsuario,
    enabled: Boolean(profile?.id),
  })

  const enviarMutation = useMutation({
    mutationFn: enviarMensagem,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['mensagens'] })
      setConteudo('')
    },
  })

  const marcarLidaMutation = useMutation({
    mutationFn: marcarMensagemComoLida,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['mensagens'] })
    },
  })

  function handleEnviar(e) {
    e.preventDefault()
    if (!destinoChave || !conteudo.trim()) return
    const [id_aluno, id_destinatario] = destinoChave.split('|')
    enviarMutation.mutate({
      id_aluno,
      id_remetente: profile.id,
      id_destinatario,
      conteudo: conteudo.trim(),
    })
  }

  return (
    <section className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-slate-900">Mensagens</h2>
          <p className="text-sm text-slate-600 mt-1">
            Converse com os professores vinculados aos alunos sob sua responsabilidade.
          </p>
        </div>
        <button
          type="button"
          onClick={() => mensagensQuery.refetch()}
          className="px-3.5 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-100"
        >
          Atualizar mensagens
        </button>
      </div>

      <form
        onSubmit={handleEnviar}
        className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4"
      >
        <h3 className="text-base font-semibold text-slate-900">Nova mensagem</h3>
        {enviarMutation.isError && (
          <p className="text-sm text-red-800 bg-red-50 border border-red-200 rounded-lg p-3">
            {enviarMutation.error?.message}
          </p>
        )}

        <div>
          <label htmlFor="resp-msg-dest" className="block text-sm font-medium text-slate-800 mb-1">
            Professor e aluno relacionado
          </label>
          <select
            id="resp-msg-dest"
            required
            value={destinoChave}
            onChange={(e) => setDestinoChave(e.target.value)}
            className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg bg-white"
          >
            <option value="">Selecione um professor</option>
            {(contatosQuery.data || []).map((c, idx) => (
              <option
                key={`${c.id_aluno}-${c.professorId}-${idx}`}
                value={`${c.id_aluno}|${c.professorId}`}
              >
                {c.professorNome} ({c.disciplinaNome}) — Aluno: {c.alunoNome}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="resp-msg-texto" className="block text-sm font-medium text-slate-800 mb-1">
            Mensagem
          </label>
          <textarea
            id="resp-msg-texto"
            rows={3}
            required
            value={conteudo}
            onChange={(e) => setConteudo(e.target.value)}
            placeholder="Escreva sua mensagem para o professor..."
            className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
          />
        </div>

        <button
          type="submit"
          disabled={enviarMutation.isPending}
          className="px-4 py-2 text-sm font-medium text-white bg-teal-700 rounded-lg hover:bg-teal-800 disabled:opacity-60"
        >
          {enviarMutation.isPending ? 'Enviando...' : 'Enviar mensagem'}
        </button>
      </form>

      <div className="space-y-3">
        <h3 className="text-base font-semibold text-slate-900">Histórico de mensagens</h3>
        {mensagensQuery.isLoading && <EstadoCarregando />}
        {mensagensQuery.isError && (
          <EstadoErro
            detalhe={mensagensQuery.error?.message}
            onTentarNovamente={() => mensagensQuery.refetch()}
          />
        )}
        {mensagensQuery.data?.length === 0 && (
          <EstadoVazio
            titulo="Nenhuma mensagem"
            descricao="Suas conversas com os professores aparecerão aqui."
          />
        )}
        {mensagensQuery.data && mensagensQuery.data.length > 0 && (
          <div className="space-y-3">
            {mensagensQuery.data.map((m) => {
              const recebida = m.id_destinatario === profile.id
              return (
                <article
                  key={m.id_mensagem}
                  className="bg-white border border-slate-200 rounded-2xl p-4 space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
                    <span>
                      <strong>{recebida ? `De: ${m.remetente?.nome}` : `Para: ${m.destinatario?.nome}`}</strong>
                      {' · '}Aluno: {m.aluno?.nome}
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="tabular-nums">
                        {new Date(m.enviada_em).toLocaleString('pt-BR')}
                      </span>
                      {recebida && !m.lida && (
                        <button
                          type="button"
                          onClick={() => marcarLidaMutation.mutate(m.id_mensagem)}
                          className="px-2 py-0.5 text-xs font-medium text-teal-800 bg-teal-50 border border-teal-200 rounded-full hover:bg-teal-100"
                        >
                          Marcar como lida
                        </button>
                      )}
                      {m.lida && <span className="text-slate-400">Lida</span>}
                    </div>
                  </div>
                  <p className="text-sm text-slate-900">{m.conteudo}</p>
                </article>
              )
            })}
          </div>
        )}
      </div>
    </section>
  )
}
