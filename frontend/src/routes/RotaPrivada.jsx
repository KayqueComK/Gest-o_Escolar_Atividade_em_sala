import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'

/**
 * RotaPrivada: exige que o usuário esteja autenticado.
 * Enquanto a sessão está sendo verificada, exibe um estado de carregamento.
 * Se não houver sessão/perfil, redireciona para /login com replace (não suja o histórico).
 */
export default function RotaPrivada() {
  const { session, profile, carregando } = useAuth()

  if (carregando) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 text-slate-700">
        <div className="text-center space-y-2">
          <div className="w-8 h-8 border-2 border-teal-700 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-sm font-medium">Verificando sessão...</p>
        </div>
      </div>
    )
  }

  if (!session || !profile) {
    return <Navigate to="/login" replace />
  }

  return <Outlet />
}
