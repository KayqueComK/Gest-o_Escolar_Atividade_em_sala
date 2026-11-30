import { useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'

// Mapa de navegação por perfil. Cada perfil vê apenas suas rotas autorizadas.
const MENU_POR_PERFIL = {
  admin: [
    { to: '/admin', label: 'Painel Geral' },
    { to: '/admin/alunos', label: 'Alunos e Matrículas' },
    { to: '/admin/turmas', label: 'Turmas e Ofertas' },
    { to: '/admin/vinculos', label: 'Usuários e Vínculos' },
  ],
  professor: [
    { to: '/professor', label: 'Minhas Turmas' },
    { to: '/professor/chamada', label: 'Registrar Frequência' },
    { to: '/professor/ocorrencias', label: 'Ocorrências' },
    { to: '/professor/mensagens', label: 'Mensagens' },
  ],
  responsavel: [
    { to: '/responsavel', label: 'Frequência' },
    { to: '/responsavel/ocorrencias', label: 'Ocorrências' },
    { to: '/responsavel/mensagens', label: 'Mensagens' },
  ],
}

const ROTULO_PERFIL = {
  admin: 'Administrador',
  professor: 'Professor',
  responsavel: 'Responsável',
}

/**
 * Layout principal das páginas autenticadas.
 * Usa <Outlet /> do React Router para renderizar a página filha ativa.
 */
export default function Layout() {
  const { profile, sair } = useAuth()
  const navigate = useNavigate()
  const [menuAberto, setMenuAberto] = useState(false)
  const [saindo, setSaindo] = useState(false)

  const links = MENU_POR_PERFIL[profile?.role] || []

  async function handleSair() {
    setSaindo(true)
    try {
      await sair()
      navigate('/login', { replace: true })
    } finally {
      setSaindo(false)
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col md:flex-row">
      {/* Barra superior para celular */}
      <header className="md:hidden bg-white border-b border-slate-200 px-4 py-3 flex items-center justify-between">
        <div>
          <span className="font-semibold text-slate-900 text-base">Frequência Escolar</span>
        </div>
        <button
          type="button"
          onClick={() => setMenuAberto((prev) => !prev)}
          aria-expanded={menuAberto}
          aria-label="Abrir menu de navegação"
          className="px-3 py-1.5 text-sm font-medium text-slate-700 border border-slate-300 rounded-lg hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-700"
        >
          {menuAberto ? 'Fechar' : 'Menu'}
        </button>
      </header>

      {/* Barra lateral (fixa no desktop, retrátil no celular) */}
      <aside
        className={`${
          menuAberto ? 'block' : 'hidden'
        } md:flex md:w-64 md:flex-col md:justify-between bg-white border-b md:border-b-0 md:border-r border-slate-200 p-5`}
      >
        <div className="space-y-6">
          <div className="hidden md:block">
            <h1 className="text-lg font-semibold tracking-tight text-slate-900">
              Frequência Escolar
            </h1>
            <p className="text-xs text-slate-600 mt-0.5">
              Controle de presença e comunicação
            </p>
          </div>

          <nav aria-label="Navegação principal" className="space-y-1">
            {links.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setMenuAberto(false)}
                className={({ isActive }) =>
                  `block px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-teal-50 text-teal-800 border border-teal-200'
                      : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="mt-6 pt-5 border-t border-slate-200 space-y-3">
          <div>
            <p className="text-sm font-medium text-slate-900 truncate">
              {profile?.nome || 'Usuário'}
            </p>
            <p className="text-xs text-slate-600 truncate">{profile?.email}</p>
            <span className="inline-block mt-1.5 px-2.5 py-0.5 text-xs font-medium rounded-full bg-slate-100 text-slate-700 border border-slate-200">
              {ROTULO_PERFIL[profile?.role] || profile?.role}
            </span>
          </div>

          <button
            type="button"
            onClick={handleSair}
            disabled={saindo}
            className="w-full px-3 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-100 hover:text-slate-900 disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-teal-700 focus:ring-offset-1"
          >
            {saindo ? 'Saindo...' : 'Sair da conta'}
          </button>
        </div>
      </aside>

      {/* Conteúdo principal renderizado pelas rotas filhas */}
      <main className="flex-1 p-5 md:p-8 max-w-6xl w-full mx-auto">
        <Outlet />
      </main>
    </div>
  )
}
