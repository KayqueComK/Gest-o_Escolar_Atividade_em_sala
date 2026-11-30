# Direção Visual — Sistema de Controle de Frequência Escolar

> Modo de superfície: **Operate** (aplicação de trabalho diário em sala de aula, secretaria e acompanhamento familiar).

## Paleta e Superfícies
- **Superfície base (clara, leitura confortável em sala e celular):** `#F8FAFC` (fundo da página), `#FFFFFF` (superfícies elevadas com borda `1px solid #E2E8F0`).
- **Tipografia:** `#0F172A` (títulos e texto principal), `#475569` (texto secundário, contraste ≥ 4.5:1).
- **Cor primária institucional:** Azul-petróleo escolar `#0F766E` (hover `#115E59`), com foco visível `ring-2 ring-teal-600 ring-offset-2`.
- **Semântica de frequência (sempre acompanhada de rótulo textual, nunca cor isolada):**
  - Excelente (95%–100%): `#047857` / fundo `#ECFDF5`
  - Boa (85%–94,9%): `#0369A1` / fundo `#F0F9FF`
  - Regular (75%–84,9%): `#B45309` / fundo `#FFFBEB`
  - Baixa (60%–74,9%): `#C2410C` / fundo `#FFF7ED`
  - Crítica (< 60%): `#B91C1C` / fundo `#FEF2F2`

## Tipografia e Dados
- **Números tabulares (`tabular-nums`):** obrigatórios para percentuais de presença, cotas de faltas e matrículas.
- **Hierarquia:** títulos diretos e sem rótulos decorativos acima do título; espaçamento maior acima dos cabeçalhos do que abaixo.

## Acessibilidade e Responsividade
- Todo campo de formulário possui `<label htmlFor="...">` explícito.
- Navegação adaptável: barra lateral fixa no desktop (`md:`) e menu superior compacto/gaveta no celular.
- Toda tela com dados implementa os 4 estados: **Carregando**, **Erro (com "Tentar novamente")**, **Vazio** e **Sucesso**.
