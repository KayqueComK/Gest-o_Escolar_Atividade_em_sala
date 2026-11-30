import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { EstadoCarregando, EstadoErro, EstadoVazio } from '../components/EstadoTela'
import {
  atualizarPerfilAdmin,
  criarVinculoResponsavel,
  listarAlunos,
  listarPerfis,
  listarVinculosResponsavel,
  removerVinculoResponsavel,
} from '../services/adminService'

export default function AdminVinculosPage() {
  const queryClient = useQueryClient()

  const [idResponsavel, setIdResponsavel] = useState('')
  const [idAluno, setIdAluno] = useState('')
  const [parentesco, setParentesco] = useState('Mãe/Pai')

  const perfisQuery = useQuery({ queryKey: ['perfis'], queryFn: () => listarPerfis() })
  const alunosQuery = useQuery({ queryKey: ['alunos'], queryFn: listarAlunos })
  const vinculosQuery = useQuery({
    queryKey: ['vinculos-responsavel'],
    queryFn: listarVinculosResponsavel,
  })

  const atualizarPerfilMutation = useMutation({
    mutationFn: atualizarPerfilAdmin,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['perfis'] })
      queryClient.invalidateQueries({ queryKey: ['admin-resumo'] })
    },
  })

  const criarVinculoMutation = useMutation({
    mutationFn: criarVinculoResponsavel,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['vinculos-responsavel'] })
      queryClient.invalidateQueries({ queryKey: ['admin-resumo'] })
      setIdResponsavel('')
      setIdAluno('')
    },
  })

  const removerVinculoMutation = useMutation({
    mutationFn: removerVinculoResponsavel,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['vinculos-responsavel'] })
      queryClient.invalidateQueries({ queryKey: ['admin-resumo'] })
    },
  })

  function handleTrocarRole(perfil, novoRole) {
    if (!window.confirm(`Alterar perfil de ${perfil.nome} para "${novoRole}"?`)) return
    atualizarPerfilMutation.mutate({
      id: perfil.id,
      nome: perfil.nome,
      role: novoRole,
      ativo: perfil.ativo,
    })
  }

  function handleAlternarAtivoPerfil(perfil) {
    const acao = perfil.ativo ? 'desativar' : 'reativar'
    if (!window.confirm(`Deseja realmente ${acao} a conta de ${perfil.nome}?`)) return
    atualizarPerfilMutation.mutate({
      id: perfil.id,
      nome: perfil.nome,
      role: perfil.role,
      ativo: !perfil.ativo,
    })
  }

  function handleRemoverVinculo(vinculo) {
    if (
      !window.confirm(
        `Remover vínculo de ${vinculo.responsavel?.nome} com ${vinculo.aluno?.nome}?`
      )
    ) {
      return
    }
    removerVinculoMutation.mutate(vinculo.id_responsavel_aluno)
  }

  const carregando = perfisQuery.isLoading || alunosQuery.isLoading || vinculosQuery.isLoading
  const erro = perfisQuery.isError || alunosQuery.isError || vinculosQuery.isError

  const responsaveis = (perfisQuery.data || []).filter((p) => p.role === 'responsavel' && p.ativo)

  return (
    <section className="space-y-8">
      <div>
        <h2 className="text-2xl font-semibold tracking-tight text-slate-900">
          Usuários e Vínculos Familiares
        </h2>
        <p className="text-sm text-slate-600 mt-1">
          Gerencie perfis de professores e responsáveis e associe responsáveis aos alunos que acompanham.
        </p>
      </div>

      <div className="bg-sky-50 border border-sky-200 rounded-2xl p-4 text-sm text-sky-900">
        Por segurança (sem expor a chave <code className="font-mono">service_role</code> no navegador), novas contas de acesso são criadas pelo administrador no painel do Supabase Auth (ou Edge Function) e aparecem aqui automaticamente via trigger.
      </div>

      {carregando && <EstadoCarregando />}
      {erro && (
        <EstadoErro
          detalhe={perfisQuery.error?.message || vinculosQuery.error?.message}
          onTentarNovamente={() => {
            perfisQuery.refetch()
            alunosQuery.refetch()
            vinculosQuery.refetch()
          }}
        />
      )}

      {!carregando && !erro && (
        <>
          {/* Vincular Responsável a Aluno */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <h3 className="text-base font-semibold text-slate-900">
              Vincular responsável ao aluno
            </h3>

            {criarVinculoMutation.isError && (
              <p className="text-sm text-red-800 bg-red-50 border border-red-200 rounded-lg p-3">
                {criarVinculoMutation.error?.message}
              </p>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault()
                criarVinculoMutation.mutate({
                  id_responsavel: idResponsavel,
                  id_aluno: idAluno,
                  parentesco: parentesco.trim(),
                })
              }}
              className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end"
            >
              <div>
                <label htmlFor="vinc-resp" className="block text-sm font-medium text-slate-800 mb-1">
                  Responsável
                </label>
                <select
                  id="vinc-resp"
                  required
                  value={idResponsavel}
                  onChange={(e) => setIdResponsavel(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  <option value="">Selecione</option>
                  {responsaveis.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.nome} ({r.email})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="vinc-aluno" className="block text-sm font-medium text-slate-800 mb-1">
                  Aluno
                </label>
                <select
                  id="vinc-aluno"
                  required
                  value={idAluno}
                  onChange={(e) => setIdAluno(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  <option value="">Selecione</option>
                  {(alunosQuery.data || [])
                    .filter((a) => a.ativo)
                    .map((a) => (
                      <option key={a.id_aluno} value={a.id_aluno}>
                        {a.nome} ({a.matricula_escolar})
                      </option>
                    ))}
                </select>
              </div>

              <div>
                <label htmlFor="vinc-parentesco" className="block text-sm font-medium text-slate-800 mb-1">
                  Parentesco
                </label>
                <input
                  id="vinc-parentesco"
                  type="text"
                  required
                  value={parentesco}
                  onChange={(e) => setParentesco(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <div className="sm:col-span-3">
                <button
                  type="submit"
                  disabled={criarVinculoMutation.isPending}
                  className="px-4 py-2 text-sm font-medium text-white bg-teal-700 rounded-lg hover:bg-teal-800 disabled:opacity-60"
                >
                  {criarVinculoMutation.isPending ? 'Vinculando...' : 'Criar vínculo'}
                </button>
              </div>
            </form>
          </div>

          {/* Lista de Vínculos */}
          <div className="space-y-3">
            <h3 className="text-base font-semibold text-slate-900">Vínculos familiares</h3>
            {vinculosQuery.data?.length === 0 ? (
              <EstadoVazio
                titulo="Nenhum vínculo familiar cadastrado"
                descricao="Associe um responsável a um aluno usando o formulário acima."
              />
            ) : (
              <div className="bg-white border border-slate-200 rounded-2xl overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-700">
                    <tr>
                      <th className="px-4 py-3 font-medium">Responsável</th>
                      <th className="px-4 py-3 font-medium">Aluno</th>
                      <th className="px-4 py-3 font-medium">Parentesco</th>
                      <th className="px-4 py-3 font-medium text-right">Ações</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {vinculosQuery.data.map((v) => (
                      <tr key={v.id_responsavel_aluno}>
                        <td className="px-4 py-3 font-medium text-slate-900">
                          {v.responsavel?.nome}
                        </td>
                        <td className="px-4 py-3 text-slate-700">{v.aluno?.nome}</td>
                        <td className="px-4 py-3 text-slate-600">{v.parentesco}</td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => handleRemoverVinculo(v)}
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

          {/* Lista de Perfis */}
          <div className="space-y-3">
            <h3 className="text-base font-semibold text-slate-900">Contas de acesso (Perfis)</h3>
            <div className="bg-white border border-slate-200 rounded-2xl overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-700">
                  <tr>
                    <th className="px-4 py-3 font-medium">Nome</th>
                    <th className="px-4 py-3 font-medium">E-mail</th>
                    <th className="px-4 py-3 font-medium">Perfil</th>
                    <th className="px-4 py-3 font-medium">Situação</th>
                    <th className="px-4 py-3 font-medium text-right">Ação</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {perfisQuery.data.map((p) => (
                    <tr key={p.id}>
                      <td className="px-4 py-3 font-medium text-slate-900">{p.nome}</td>
                      <td className="px-4 py-3 text-slate-600">{p.email}</td>
                      <td className="px-4 py-3">
                        <select
                          aria-label={`Perfil de ${p.nome}`}
                          value={p.role}
                          onChange={(e) => handleTrocarRole(p, e.target.value)}
                          className="px-2.5 py-1 text-xs border border-slate-300 rounded-lg bg-white"
                        >
                          <option value="admin">admin</option>
                          <option value="professor">professor</option>
                          <option value="responsavel">responsavel</option>
                        </select>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-block px-2.5 py-0.5 text-xs font-medium rounded-full border ${
                            p.ativo
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                              : 'bg-slate-100 text-slate-600 border-slate-200'
                          }`}
                        >
                          {p.ativo ? 'Ativa' : 'Desativada'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => handleAlternarAtivoPerfil(p)}
                          className="text-slate-700 hover:underline font-medium"
                        >
                          {p.ativo ? 'Desativar' : 'Reativar'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </section>
  )
}
