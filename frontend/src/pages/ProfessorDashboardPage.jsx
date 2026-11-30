import { useAuth } from '../contexts/AuthContext'

export default function ProfessorDashboardPage() {
  const { profile } = useAuth()

  return (
    <section className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold tracking-tight text-slate-900">
          Painel do Professor
        </h2>
        <p className="text-sm text-slate-600 mt-1">
          Olá, {profile?.nome}. Este espaço reúne suas turmas, chamada diária, ocorrências e mensagens.
        </p>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl p-6">
        <h3 className="text-base font-semibold text-slate-900">
          Base de autenticação e rotas pronta
        </h3>
        <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
          Na próxima etapa você poderá registrar aulas, lançar presenças e faltas, acompanhar cotas e enviar mensagens aos responsáveis vinculados.
        </p>
      </div>
    </section>
  )
}
