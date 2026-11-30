// Componentes reutilizáveis para garantir os 4 estados em todas as telas com dados:
// Loading, Erro (com "Tentar novamente"), Vazio e Sucesso.

export function EstadoCarregando({ mensagem = 'Carregando dados...' }) {
  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center">
      <div className="w-7 h-7 border-2 border-teal-700 border-t-transparent rounded-full animate-spin mx-auto" />
      <p className="text-sm text-slate-600 mt-3">{mensagem}</p>
    </div>
  )
}

export function EstadoErro({
  titulo = 'Não foi possível carregar os dados',
  detalhe,
  onTentarNovamente,
}) {
  return (
    <div
      role="alert"
      className="bg-red-50 border border-red-200 rounded-2xl p-6 space-y-3"
    >
      <div>
        <h3 className="text-sm font-semibold text-red-900">{titulo}</h3>
        {detalhe && <p className="text-sm text-red-800 mt-1">{detalhe}</p>}
      </div>
      {onTentarNovamente && (
        <button
          type="button"
          onClick={onTentarNovamente}
          className="px-4 py-2 text-sm font-medium text-white bg-red-700 rounded-lg hover:bg-red-800 focus:outline-none focus:ring-2 focus:ring-red-700 focus:ring-offset-2"
        >
          Tentar novamente
        </button>
      )}
    </div>
  )
}

export function EstadoVazio({ titulo = 'Nenhum registro encontrado', descricao, acao }) {
  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-2">
      <h3 className="text-sm font-semibold text-slate-900">{titulo}</h3>
      {descricao && <p className="text-sm text-slate-600 max-w-md mx-auto">{descricao}</p>}
      {acao && <div className="pt-2">{acao}</div>}
    </div>
  )
}
