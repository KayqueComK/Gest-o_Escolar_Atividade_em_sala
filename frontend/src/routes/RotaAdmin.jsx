import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'

/**
 * RotaAdmin: exige que o usuário autenticado possua role === 'admin'.
 * Lembrete: esconder rotas no React melhora a navegação, mas quem protege
 * os dados de verdade são as políticas RLS no PostgreSQL.
 */
export default function RotaAdmin() {
  const { profile, carregando } = useAuth()

  if (carregando) {
    return null
  }

  if (profile?.role !== 'admin') {
    return <Navigate to="/acesso-negado" replace />
  }

  return <Outlet />
}
