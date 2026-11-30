import { useAuth } from '../contexts/AuthContext'

export default function AdminDashboardPage() {
  const { profile } = useAuth()

  return (
    <section className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold tracking-tight text-slate-900">
          Painel Administrativo
        </h2>
        <p className="text-sm text-slate-600 mt-1">
          Bem-vindo(a), {profile?.nome}. Aqui você gerenciará professores, alunos, turmas e vínculos.
        </p>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl p-6">
        <h3 className="text-base font-semibold text-slate-900">
          Base de autenticação e rotas pronta
        </h3>
        <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
          Na próxima etapa serão implementados os cadastros de alunos, professores, responsáveis, turmas, disciplinas e vínculos, com atualização automática via TanStack Query.
        </p>
      </div>
    </section>
  )
}
