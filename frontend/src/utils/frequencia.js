// Funções puras de cálculo de frequência e cota de faltas conforme regras do projeto.
// Mantemos a lógica centralizada aqui para reutilizar nos painéis de Professor e Responsável.

export const CONCEITOS_FREQUENCIA = [
  { min: 95, label: 'Excelente', classeBadge: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
  { min: 85, label: 'Boa', classeBadge: 'bg-sky-50 text-sky-800 border-sky-200' },
  { min: 75, label: 'Regular', classeBadge: 'bg-amber-50 text-amber-800 border-amber-200' },
  { min: 60, label: 'Baixa', classeBadge: 'bg-orange-50 text-orange-800 border-orange-200' },
  { min: 0, label: 'Crítica', classeBadge: 'bg-red-50 text-red-800 border-red-200' },
]

/**
 * Classifica o percentual (sem arredondamento) no conceito qualitativo correspondente.
 */
export function obterConceitoFrequencia(percentual) {
  if (percentual === null || percentual === undefined) {
    return {
      label: 'Sem registros',
      classeBadge: 'bg-slate-100 text-slate-700 border-slate-200',
    }
  }

  for (const faixa of CONCEITOS_FREQUENCIA) {
    if (percentual >= faixa.min) {
      return faixa
    }
  }

  return CONCEITOS_FREQUENCIA[CONCEITOS_FREQUENCIA.length - 1]
}

/**
 * Calcula todos os indicadores de assiduidade e cota de faltas de um aluno em uma oferta.
 * Trata divisão por zero (sem aulas registradas) e limite zero com segurança.
 */
export function calcularIndicadoresFrequencia({
  aulasPrevistas = 0,
  percentualMaxFaltas = 25,
  presencas = 0,
  faltas = 0,
}) {
  const aulasRegistradas = presencas + faltas
  const percentual = aulasRegistradas > 0 ? (presencas / aulasRegistradas) * 100 : null
  const conceito = obterConceitoFrequencia(percentual)

  const previstasValidas = Math.max(0, Number(aulasPrevistas) || 0)
  const percentualLimite = Math.max(0, Number(percentualMaxFaltas) || 0)
  const limiteFaltas = Math.floor((previstasValidas * percentualLimite) / 100)

  const faltasRestantes = Math.max(0, limiteFaltas - faltas)
  const faltasExcedentes = Math.max(0, faltas - limiteFaltas)

  let alertaCota = {
    nivel: 'normal',
    texto: 'Cota normal',
    classeBadge: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  }

  if (faltas > limiteFaltas) {
    alertaCota = {
      nivel: 'ultrapassada',
      texto: 'Limite ultrapassado',
      classeBadge: 'bg-red-50 text-red-800 border-red-200',
    }
  } else if (limiteFaltas > 0 && faltas === limiteFaltas) {
    alertaCota = {
      nivel: 'atingida',
      texto: 'Limite atingido',
      classeBadge: 'bg-orange-50 text-orange-800 border-orange-200',
    }
  } else if (limiteFaltas > 0 && faltas >= limiteFaltas * 0.75) {
    alertaCota = {
      nivel: 'proxima',
      texto: 'Próxima do limite',
      classeBadge: 'bg-amber-50 text-amber-800 border-amber-200',
    }
  }

  return {
    aulasPrevistas: previstasValidas,
    aulasRegistradas,
    presencas,
    faltas,
    percentual,
    percentualFormatado: percentual !== null ? `${percentual.toFixed(1)}%` : '—',
    conceito,
    limiteFaltas,
    faltasRestantes,
    faltasExcedentes,
    alertaCota,
  }
}
