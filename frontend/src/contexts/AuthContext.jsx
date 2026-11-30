import { createContext, useContext, useEffect, useState } from 'react'
import {
  loginComEmailESenha,
  logout,
  observarMudancaDeAutenticacao,
  obterPerfilPorId,
  obterSessaoAtual,
} from '../services/authService'

// Context API: compartilha sessão e perfil autenticado com toda a árvore de componentes
// sem precisar passar props manualmente em cada nível (evita prop drilling).
const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [profile, setProfile] = useState(null)
  const [carregando, setCarregando] = useState(true)
  const [erroContaDesativada, setErroContaDesativada] = useState(false)

  // Carrega o perfil do banco e bloqueia contas marcadas como ativo = false
  async function carregarPerfil(sessaoAtual) {
    if (!sessaoAtual?.user) {
      setProfile(null)
      return
    }

    try {
      const perfil = await obterPerfilPorId(sessaoAtual.user.id)
      if (!perfil.ativo) {
        // Conta desativada pelo administrador: encerra a sessão imediatamente
        await logout()
        setSession(null)
        setProfile(null)
        setErroContaDesativada(true)
        return
      }
      setErroContaDesativada(false)
      setProfile(perfil)
    } catch {
      setProfile(null)
    }
  }

  useEffect(() => {
    let ativo = true

    async function iniciarAuth() {
      try {
        const sessaoInicial = await obterSessaoAtual()
        if (!ativo) return
        setSession(sessaoInicial)
        await carregarPerfil(sessaoInicial)
      } finally {
        if (ativo) setCarregando(false)
      }
    }

    iniciarAuth()

    // Escuta mudanças na sessão (login, logout, expiração) com cleanup obrigatório
    const subscription = observarMudancaDeAutenticacao(async (_event, novaSessao) => {
      if (!ativo) return
      setSession(novaSessao)
      await carregarPerfil(novaSessao)
      setCarregando(false)
    })

    return () => {
      ativo = false
      subscription.unsubscribe()
    }
  }, [])

  async function entrar(email, senha) {
    setErroContaDesativada(false)
    const data = await loginComEmailESenha(email, senha)
    if (data.session) {
      setSession(data.session)
      await carregarPerfil(data.session)
    }
    return data
  }

  async function sair() {
    await logout()
    setSession(null)
    setProfile(null)
    setErroContaDesativada(false)
  }

  const valor = {
    session,
    profile,
    carregando,
    erroContaDesativada,
    entrar,
    sair,
  }

  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const contexto = useContext(AuthContext)
  if (!contexto) {
    throw new Error('useAuth deve ser usado dentro de um AuthProvider')
  }
  return contexto
}
