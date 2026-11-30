import { supabase } from './supabase'

// Regra do projeto: componentes nunca chamam o Supabase diretamente.
// Toda operação de autenticação e busca de perfil fica isolada neste serviço.

/**
 * Realiza login com e-mail e senha no Supabase Auth.
 */
export async function loginComEmailESenha(email, password) {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  })
  if (error) throw error
  return data
}

/**
 * Encerra a sessão atual no Supabase Auth.
 */
export async function logout() {
  const { error } = await supabase.auth.signOut()
  if (error) throw error
}

/**
 * Retorna a sessão atual (ou null se não estiver autenticado).
 */
export async function obterSessaoAtual() {
  const { data, error } = await supabase.auth.getSession()
  if (error) throw error
  return data.session
}

/**
 * Busca o perfil do usuário na tabela public.profiles pelo ID (auth.uid).
 * Retorna nome, email, role ('admin' | 'professor' | 'responsavel') e ativo.
 */
export async function obterPerfilPorId(userId) {
  const { data, error } = await supabase
    .from('profiles')
    .select('id, nome, email, role, ativo')
    .eq('id', userId)
    .single()

  if (error) throw error
  return data
}

/**
 * Inscreve um listener para mudanças de autenticação (login, logout, refresh de token).
 * Retorna a assinatura para ser limpa no cleanup do useEffect.
 */
export function observarMudancaDeAutenticacao(callback) {
  const {
    data: { subscription },
  } = supabase.auth.onAuthStateChange(callback)

  return subscription
}
