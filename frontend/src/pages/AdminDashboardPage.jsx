import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { EstadoCarregando, EstadoErro } from '../components/EstadoTela'
import { useAuth } from '../contexts/AuthContext'
import {
  listarAlunos,
  listarOfertas,
  listarPerfis,
  listarTurmas,
  listarVinculosResponsavel,
} from '../services/adminService'

export default function AdminDashboardPage() {
  const { profile } = useAuth()

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['admin-resumo'],
    queryFn: async () => {
      const [alunos, perfis, turmas, ofertas, vinculos] = await Promise.all([
        listarAlunos(),
        listarPerfis(),
        listarTurmas(),
        listarOfertas(),
        listarVinculosResponsavel(),
      ])

      return {
        alunosAtivos: alunos.filter((a) => a.ativo).length,
        totalAlunos: alunos.length,
        professores: perfis.filter((p) => p.role === 'professor' && p.ativo).length,
        responsaveis: perfis.filter((p) => p.role === 'responsavel' && p.ativo).length,
        turmasAtivas: turmas.filter((t) => t.ativa).length,
        ofertasAtivas: ofertas.filter((o) => o.ativa).length,
        vinculosFamiliares: vinculos.length,
      }
    },
  })

  return (
    <section className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold tracking-tight text-slate-900">
          Painel Administrativo
        </h2>
        <p className="text-sm text-slate-600 mt-1">
          Olá, {profile?.nome}. Acompanhe os cadastros institucionais e acesse as áreas de gestão.
        </p>
      </div>

      {isLoading && <EstadoCarregando mensagem="Carregando indicadores..." />}

      {isError && (
        <EstadoErro
          detalhe={error?.message}
          onTentarNovamente={() => refetch()}
        />
      )}

      {data && (
        <>
          <div className="bg-white border border-slate-200 rounded-2xl p-6">
            <h3 className="text-base font-semibold text-slate-900 mb-4">
              Resumo de cadastros e vínculos
            </h3>
            <dl className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <dt className="text-xs font-medium text-slate-600">Alunos ativos</dt>
                <dd className="text-2xl font-semibold text-slate-900 tabular-nums mt-1">
                  {data.alunosAtivos}
                </dd>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <dt className="text-xs font-medium text-slate-600">Professores</dt>
                <dd className="text-2xl font-semibold text-slate-900 tabular-nums mt-1">
                  {data.professores}
                </dd>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <dt className="text-xs font-medium text-slate-600">Responsáveis</dt>
                <dd className="text-2xl font-semibold text-slate-900 tabular-nums mt-1">
                  {data.responsaveis}
                </dd>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <dt className="text-xs font-medium text-slate-600">Turmas ativas</dt>
                <dd className="text-2xl font-semibold text-slate-900 tabular-nums mt-1">
                  {data.turmasAtivas}
                </dd>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <dt className="text-xs font-medium text-slate-600">Ofertas</dt>
                <dd className="text-2xl font-semibold text-slate-900 tabular-nums mt-1">
                  {data.ofertasAtivas}
                </dd>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <dt className="text-xs font-medium text-slate-600">Vínculos família</dt>
                <dd className="text-2xl font-semibold text-slate-900 tabular-nums mt-1">
                  {data.vinculosFamiliares}
                </dd>
              </div>
            </dl>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Link
              to="/admin/alunos"
              className="block bg-white border border-slate-200 rounded-2xl p-5 hover:border-teal-600 transition-colors"
            >
              <h3 className="text-base font-semibold text-slate-900">Alunos e Matrículas</h3>
              <p className="text-sm text-slate-600 mt-1">
                Cadastrar, editar, desativar alunos e vincular às turmas.
              </p>
            </Link>
            <Link
              to="/admin/turmas"
              className="block bg-white border border-slate-200 rounded-2xl p-5 hover:border-teal-600 transition-colors"
            >
              <h3 className="text-base font-semibold text-slate-900">Turmas e Ofertas</h3>
              <p className="text-sm text-slate-600 mt-1">
                Manter turmas, disciplinas, aulas previstas e limite de faltas.
              </p>
            </Link>
            <Link
              to="/admin/vinculos"
              className="block bg-white border border-slate-200 rounded-2xl p-5 hover:border-teal-600 transition-colors"
            >
              <h3 className="text-base font-semibold text-slate-900">Usuários e Responsáveis</h3>
              <p className="text-sm text-slate-600 mt-1">
                Gerenciar perfis e vincular responsáveis aos alunos.
              </p>
            </Link>
          </div>
        </>
      )}
    </section>
  )
}
