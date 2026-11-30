import { useAuth } from '../contexts/AuthContext'

export default function ResponsavelDashboardPage() {
  const { profile } = useAuth()

  return (
    <section className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold tracking-tight text-slate-900">
          Acompanhamento Familiar
        </h2>
        <p className="text-sm text-slate-600 mt-1">
          Olá, {profile?.nome}. Aqui você acompanha a frequência, cota de faltas e ocorrências dos alunos vinculados.
        </p>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl p-6">
        <h3 className="text-base font-semibold text-slate-900">
          Base de autenticação e rotas pronta
        </h3>
        <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
          Na próxima etapa você visualizará o histórico de presenças, o conceito qualitativo, o limite de faltas e as mensagens com professores.
        </p>
      </div>
    </section>
  )
}
