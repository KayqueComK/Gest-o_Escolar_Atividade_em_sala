import { Link } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'

const ROTA_POR_PERFIL = {
  admin: '/admin',
  professor: '/professor',
  responsavel: '/responsavel',
}

export default function AcessoNegadoPage() {
  const { profile } = useAuth()
  const destino = ROTA_POR_PERFIL[profile?.role] || '/login'

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center px-4">
      <div className="max-w-md w-full bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-4">
        <h1 className="text-xl font-semibold text-slate-900">Acesso não autorizado</h1>
        <p className="text-sm text-slate-600 leading-relaxed">
          Seu perfil atual não tem permissão para visualizar esta página.
        </p>
        <Link
          to={destino}
          className="inline-block px-4 py-2 text-sm font-medium text-white bg-teal-700 rounded-lg hover:bg-teal-800 focus:outline-none focus:ring-2 focus:ring-teal-700 focus:ring-offset-2"
        >
          Voltar para meu painel
        </Link>
      </div>
    </div>
  )
}
