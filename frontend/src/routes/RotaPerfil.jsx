import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'

/**
 * RotaPerfil: garante que apenas usuários com um dos perfis permitidos
 * acessem o conjunto de rotas filhas.
 */
export default function RotaPerfil({ perfisPermitidos }) {
  const { profile, carregando } = useAuth()

  if (carregando) {
    return null
  }

  if (!profile || !perfisPermitidos.includes(profile.role)) {
    return <Navigate to="/acesso-negado" replace />
  }

  return <Outlet />
}
