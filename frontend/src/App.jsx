import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import { AuthProvider, useAuth } from './contexts/AuthContext'
import AcessoNegadoPage from './pages/AcessoNegadoPage'
import AdminAlunosPage from './pages/AdminAlunosPage'
import AdminDashboardPage from './pages/AdminDashboardPage'
import AdminTurmasPage from './pages/AdminTurmasPage'
import AdminVinculosPage from './pages/AdminVinculosPage'
import LoginPage from './pages/LoginPage'
import NotFoundPage from './pages/NotFoundPage'
import ProfessorChamadaPage from './pages/ProfessorChamadaPage'
import ProfessorDashboardPage from './pages/ProfessorDashboardPage'
import ProfessorMensagensPage from './pages/ProfessorMensagensPage'
import ProfessorOcorrenciasPage from './pages/ProfessorOcorrenciasPage'
import ResponsavelDashboardPage from './pages/ResponsavelDashboardPage'
import ResponsavelMensagensPage from './pages/ResponsavelMensagensPage'
import ResponsavelOcorrenciasPage from './pages/ResponsavelOcorrenciasPage'
import RotaAdmin from './routes/RotaAdmin'
import RotaPerfil from './routes/RotaPerfil'
import RotaPrivada from './routes/RotaPrivada'

// Configuração global do TanStack Query: retry: 1 conforme especificação da turma.
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
})

/**
 * Redireciona a rota raiz "/" de acordo com o perfil real do usuário autenticado.
 */
function RedirecionamentoInicial() {
  const { session, profile, carregando } = useAuth()

  if (carregando) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 text-slate-700">
        <p className="text-sm font-medium">Carregando...</p>
      </div>
    )
  }

  if (!session || !profile) {
    return <Navigate to="/login" replace />
  }

  const destinos = {
    admin: '/admin',
    professor: '/professor',
    responsavel: '/responsavel',
  }

  return <Navigate to={destinos[profile.role] || '/acesso-negado'} replace />
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<RedirecionamentoInicial />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/acesso-negado" element={<AcessoNegadoPage />} />

            {/* Rotas que exigem usuário autenticado */}
            <Route element={<RotaPrivada />}>
              <Route element={<Layout />}>
                {/* Área exclusiva do Administrador */}
                <Route element={<RotaAdmin />}>
                  <Route path="/admin" element={<AdminDashboardPage />} />
                  <Route path="/admin/alunos" element={<AdminAlunosPage />} />
                  <Route path="/admin/turmas" element={<AdminTurmasPage />} />
                  <Route path="/admin/vinculos" element={<AdminVinculosPage />} />
                </Route>

                {/* Área exclusiva do Professor */}
                <Route element={<RotaPerfil perfisPermitidos={['professor']} />}>
                  <Route path="/professor" element={<ProfessorDashboardPage />} />
                  <Route path="/professor/chamada" element={<ProfessorChamadaPage />} />
                  <Route path="/professor/ocorrencias" element={<ProfessorOcorrenciasPage />} />
                  <Route path="/professor/mensagens" element={<ProfessorMensagensPage />} />
                </Route>

                {/* Área exclusiva do Responsável */}
                <Route element={<RotaPerfil perfisPermitidos={['responsavel']} />}>
                  <Route path="/responsavel" element={<ResponsavelDashboardPage />} />
                  <Route path="/responsavel/ocorrencias" element={<ResponsavelOcorrenciasPage />} />
                  <Route path="/responsavel/mensagens" element={<ResponsavelMensagensPage />} />
                </Route>
              </Route>
            </Route>

            {/* Qualquer rota inexistente cai na página 404 */}
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </QueryClientProvider>
  )
}
