import { useState } from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'

const ROTA_INICIAL_POR_PERFIL = {
  admin: '/admin',
  professor: '/professor',
  responsavel: '/responsavel',
}

/**
 * Tela única de login.
 * Não há cadastro público: contas são provisionadas pela administração.
 * Após autenticar, redireciona automaticamente para o painel do perfil real.
 */
export default function LoginPage() {
  const { session, profile, carregando, erroContaDesativada, entrar } = useAuth()
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState('')

  // Se já está autenticado, redireciona direto para a área do perfil
  if (!carregando && session && profile) {
    const destino = ROTA_INICIAL_POR_PERFIL[profile.role] || '/acesso-negado'
    return <Navigate to={destino} replace />
  }

  async function handleSubmit(evento) {
    evento.preventDefault()
    setErro('')
    setEnviando(true)

    try {
      await entrar(email.trim(), senha)
    } catch (err) {
      setErro(
        err?.message === 'Invalid login credentials'
          ? 'E-mail ou senha inválidos. Confira seus dados e tente novamente.'
          : 'Não foi possível entrar agora. Tente novamente em instantes.'
      )
    } finally {
      setEnviando(false)
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-sm">
        <div className="mb-6">
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Frequência Escolar
          </h1>
          <p className="text-sm text-slate-600 mt-1.5">
            Entre com sua conta institucional ou de responsável para continuar.
          </p>
        </div>

        {erroContaDesativada && (
          <div
            role="alert"
            className="mb-5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-sm text-red-800"
          >
            Esta conta foi desativada pela administração. Procure a secretaria escolar.
          </div>
        )}

        {erro && (
          <div
            role="alert"
            className="mb-5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-sm text-red-800"
          >
            {erro}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="login-email"
              className="block text-sm font-medium text-slate-800 mb-1.5"
            >
              E-mail
            </label>
            <input
              id="login-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nome@escola.local"
              className="w-full px-3.5 py-2.5 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-700 focus:border-teal-700"
            />
          </div>

          <div>
            <label
              htmlFor="login-senha"
              className="block text-sm font-medium text-slate-800 mb-1.5"
            >
              Senha
            </label>
            <input
              id="login-senha"
              type="password"
              required
              autoComplete="current-password"
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              placeholder="Digite sua senha"
              className="w-full px-3.5 py-2.5 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-700 focus:border-teal-700"
            />
          </div>

          <button
            type="submit"
            disabled={enviando || carregando}
            className="w-full mt-2 px-4 py-2.5 text-sm font-medium text-white bg-teal-700 rounded-lg hover:bg-teal-800 disabled:opacity-60 transition-colors focus:outline-none focus:ring-2 focus:ring-teal-700 focus:ring-offset-2"
          >
            {enviando ? 'Entrando...' : 'Entrar'}
          </button>
        </form>

        <p className="mt-6 text-xs text-slate-500 leading-relaxed">
          O acesso de professores e responsáveis é cadastrado exclusivamente pela secretaria. Alunos não possuem login próprio.
        </p>
      </div>
    </div>
  )
}
