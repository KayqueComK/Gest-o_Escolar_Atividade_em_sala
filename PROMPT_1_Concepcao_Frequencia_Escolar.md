# PROMPT 1 — Concepção do Projeto: Sistema de Controle de Frequência Escolar

Você é tech lead e professor de uma turma de Sistemas de Informação (disciplina Desenvolvimento Front-end). Em duas aulas vamos construir, com IA, uma aplicação web completa usando **React + Vite + JavaScript + Tailwind CSS**, **Supabase** (Auth, PostgreSQL, RLS), **GitHub** e **Vercel**. A turma já conhece componentes, props, state, formulários, useEffect, Context, React Router com rotas protegidas por perfil, fetch, Loading/Erro e TanStack Query.

Responda em português do Brasil, com linguagem simples, explicando o porquê de cada decisão. O professor é o responsável pela validação das propostas; não considere decisões técnicas ainda não validadas como requisitos definitivos.

## CONTEXTO

### 1. Origem e objetivo do projeto

O Sistema de Controle de Frequência Escolar foi definido coletivamente durante uma aula de Desenvolvimento Front-end. O professor apresentou a ideia inicial: desenvolver uma aplicação web na qual professores registrem a frequência escolar e responsáveis acompanhem as presenças e faltas dos filhos. Os alunos da disciplina contribuíram com quatro funcionalidades adicionais, posteriormente aprovadas pelo professor:

1. Comunicação interna entre professor e responsável, por meio de mensagens convencionais.
2. Classificação qualitativa da frequência, apresentando um conceito associado ao percentual de presença.
3. Visualização explícita da cota de faltas, das faltas acumuladas e das faltas restantes.
4. Registro de ocorrências escolares e advertências pelos professores, para consulta pelos responsáveis.

Durante a moderação, o professor também definiu a criação de um perfil administrativo para cadastrar professores e alunos e organizar os vínculos necessários. Os alunos da escola são menores de idade e não terão acesso ao sistema. Somente os responsáveis vinculados a eles poderão acessar a área destinada às famílias.

O objetivo é entregar uma aplicação web didática, funcional, responsiva e integrada ao Supabase, com autenticação real, persistência em PostgreSQL e autorização no banco de dados. O projeto será desenvolvido com auxílio de um agente de IA no VS Code, seguindo as etapas de concepção, validação e implementação. Não utilizar dados pessoais reais de menores de idade durante as aulas ou a demonstração.

### 2. Perfis de acesso

Existem exatamente três perfis autenticados: `admin`, `professor` e `responsavel`. Aluno é uma entidade de dados, e não um usuário autenticado.

#### Administrador (`admin`)

- Acessar um painel administrativo exclusivo.
- Cadastrar, consultar, editar e desativar professores e alunos.
- Cadastrar responsáveis e gerenciar suas contas de acesso.
- Vincular responsáveis aos alunos que poderão acompanhar.
- Manter os cadastros necessários de turmas, disciplinas, matrículas e vínculos entre professores, turmas e disciplinas.
- Definir a quantidade de aulas previstas e o percentual de faltas permitido por oferta de turma/disciplina.
- Consultar indicadores de cadastros e vínculos.

Como premissa de acesso mínimo do MVP, o administrador não deve lançar frequências, registrar ocorrências pedagógicas ou ler mensagens privadas de professores e responsáveis.

#### Professor (`professor`)

- Acessar seu painel e consultar exclusivamente suas turmas, disciplinas e alunos vinculados.
- Registrar aulas e marcar presenças ou faltas.
- Consultar e corrigir frequências das próprias ofertas de turma/disciplina.
- Acompanhar os conceitos de frequência e a cota de faltas dos alunos.
- Registrar ocorrências e advertências escolares.
- Enviar e receber mensagens dos responsáveis dos alunos que acompanha.

O professor não realiza o cadastro institucional de alunos, professores ou responsáveis.

#### Responsável (`responsavel`)

- Acessar seu painel e consultar exclusivamente os alunos vinculados à sua conta.
- Visualizar o histórico de presenças e faltas, o percentual e o conceito de frequência.
- Consultar o limite de faltas, as faltas acumuladas, as restantes e os alertas.
- Consultar ocorrências e advertências registradas para seus filhos.
- Enviar e receber mensagens dos professores vinculados aos alunos sob sua responsabilidade.

Um responsável poderá acompanhar mais de um aluno, e um aluno poderá possuir mais de um responsável autorizado.

#### Aluno (sem perfil de acesso)

O aluno é cadastrado pelo administrador e possui seus dados escolares vinculados a uma turma e a seus responsáveis. Não criar conta em `auth.users`, senha, login, dashboard ou qualquer rota autenticada destinada ao aluno. Não permitir mensagens destinadas diretamente ao aluno.

### 3. Funcionalidades e regras de negócio

#### 3.1. Autenticação e autorização

- Utilizar Supabase Auth e uma tabela `profiles` associada aos usuários de `auth.users`.
- Disponibilizar uma única tela de login, com redirecionamento conforme o perfil real da conta.
- Não permitir que o usuário escolha ou altere o próprio perfil ou seus vínculos de autorização.
- Proteger as rotas por perfil no React e aplicar RLS no PostgreSQL. A proteção visual não substitui a autorização no banco.
- Não oferecer cadastro público. Prever provisionamento administrativo seguro das contas de professores e responsáveis. A criação de usuários pelo administrador deverá utilizar uma operação privilegiada em ambiente servidor confiável (por exemplo, Supabase Edge Function), validando o perfil administrativo antes de executar a ação. Nunca expor a chave `service_role` ou segredos no frontend, no GitHub ou em variáveis `VITE_*`.
- Prever logout, sessão, tratamento de acesso negado e impedimento de acesso por contas desativadas.

#### 3.2. Cadastros e vínculos administrativos

O administrador cadastra professores e alunos, mantém responsáveis e organiza os vínculos acadêmicos e familiares. Para o MVP, as interfaces de cadastros auxiliares podem ser simples ou utilizar registros fictícios previamente inseridos, desde que os vínculos sejam reais no banco e a associação de responsáveis aos alunos seja administrável.

Informações mínimas de alunos: nome, matrícula escolar e situação. Informações mínimas de professores e responsáveis: nome, e-mail e situação, associados ao perfil autenticado. Evitar exclusões físicas que eliminem histórico; preferir desativação quando houver registros dependentes. Validar unicidade e impedir vínculos duplicados.

#### 3.3. Controle de frequência

O professor seleciona uma de suas turmas e disciplinas, informa a data da aula e marca cada aluno como presente ou ausente. Uma aula corresponde a uma unidade de presença ou falta. Permitir mais de uma aula no mesmo dia por meio de uma identificação ou ordem da aula.

- Não considerar alunos ainda não marcados como ausentes.
- Permitir marcar todos como presentes por uma ação explícita e ajustar casos individuais.
- Salvar somente registros completos de frequência e não contabilizar aulas não realizadas ou não finalizadas.
- Impedir frequência duplicada para o mesmo aluno na mesma aula.
- Permitir correção pelo professor autorizado e atualizar os indicadores.
- Permitir consulta de histórico por aluno, turma, disciplina e período, respeitando os vínculos de acesso.

#### 3.4. Classificação qualitativa da frequência

Apresentar o percentual de frequência acompanhado de um conceito textual e indicador visual. Proposta inicial aprovada para a atividade, com faixas centralizadas e ajustáveis:

| Percentual | Conceito |
| --- | --- |
| 95% a 100% | Excelente |
| 85% a menos de 95% | Boa |
| 75% a menos de 85% | Regular |
| 60% a menos de 75% | Baixa |
| Abaixo de 60% | Crítica |
| Sem aulas registradas | Sem registros |

Calcular o conceito com o percentual não arredondado. Utilizar cor como elemento complementar, nunca como único indicador.

#### 3.5. Cota de faltas

Professor e responsável devem visualizar explicitamente a quantidade de aulas previstas, as presenças, as faltas acumuladas, o limite de faltas, as faltas restantes e as faltas excedentes, quando houver.

Regras iniciais da aplicação didática:

```text
Aulas registradas = presenças + faltas
Frequência (%) = (presenças / aulas registradas) × 100
Limite de faltas = piso(aulas previstas × percentual máximo de faltas / 100)
Faltas restantes = máximo(0, limite de faltas - faltas acumuladas)
Faltas excedentes = máximo(0, faltas acumuladas - limite de faltas)
```

- O percentual máximo de faltas terá valor inicial de 25%, configurável por oferta. Não apresentar esse valor como uma regra legal universal.
- A frequência atual utiliza as aulas efetivamente registradas para o aluno; a cota utiliza o total de aulas previstas.
- Exibir alertas de cota normal, próxima do limite (a partir de 75% da cota consumida, como parâmetro inicial), atingida ou ultrapassada.
- Tratar ausência de aulas registradas, limite zero e inconsistências de quantidade prevista sem divisões por zero.
- Não declarar reprovação automática; o sistema apresenta indicadores de assiduidade.

Exemplo didático: 80 aulas previstas, 60 registradas, 48 presenças e 12 faltas representam frequência de 80% (Regular), limite de 20 faltas e 8 faltas restantes.

#### 3.6. Ocorrências e advertências

O professor poderá registrar ocorrências para os alunos que acompanha. Cada ocorrência deve identificar aluno, professor autor, data, tipo, título e descrição, além da oferta de turma/disciplina quando pertinente.

Tipos iniciais: advertência, observação, comunicado e elogio. Os responsáveis podem consultar os registros em ordem cronológica, sem editar ou excluir. Ocorrências não alteram automaticamente o cálculo de frequência.

#### 3.7. Mensagens convencionais

Implementar uma caixa de mensagens assíncronas entre professor e responsável, com histórico, identificação do remetente, data/hora e indicação de leitura. Professor e responsável podem iniciar comunicação desde que exista um aluno vinculado a ambos. Contextualizar a conversa pelo aluno.

- Enviar mensagens de texto e consultar o histórico cronológico.
- Exibir interlocutor, aluno relacionado e mensagens não lidas.
- Marcar mensagens recebidas como lidas, sem permitir adulteração do remetente, destinatário ou conteúdo por outros usuários.
- Atualizar as mensagens por nova consulta ao banco, navegação ou ação explícita de atualização.
- Não utilizar WebSockets, Supabase Realtime, polling contínuo, chamadas, anexos ou serviços externos de mensagens.

As mensagens são privadas entre os participantes autorizados. O administrador não participa das conversas no MVP.

### 4. Modelo de dados conceitual de referência

O modelo anterior à adaptação para Supabase possuía 12 entidades. Utilize a seguinte referência, substituindo `usuarios` por `profiles`, e avalie a possibilidade de simplificação para duas aulas sem perder regras de acesso nem funcionalidades aprovadas:

| Entidade | Finalidade |
| --- | --- |
| `profiles` | Identificação, perfil e situação dos usuários autenticados; vínculo 1:1 com `auth.users`. |
| `alunos` | Estudantes menores de idade, sem conta de acesso. |
| `responsaveis_alunos` | Vínculo entre responsáveis autenticados e alunos. |
| `turmas` | Turmas e períodos letivos. |
| `disciplinas` | Disciplinas escolares. |
| `professores_turmas` | Oferta de turma/disciplina, professor responsável, aulas previstas e limite de faltas. |
| `matriculas` | Vínculo entre alunos e turmas. |
| `aulas` | Identificação e situação das aulas realizadas. |
| `frequencias` | Presença ou falta de cada aluno em cada aula. |
| `ocorrencias` | Registros pedagógicos relacionados a alunos. |
| `conversas` | Contexto de comunicação entre professor, responsável e aluno. |
| `mensagens` | Conteúdo, remetente, data de envio e situação de leitura. |

Essa relação é uma referência conceitual, e não um modelo físico já aprovado. O agente deverá propor atributos, tipos, chaves e restrições para validação. Caso consolide entidades, explique o que foi simplificado e como serão preservados os vínculos, a integridade e as permissões. Por exemplo, pode avaliar uma única tabela de mensagens com referências diretas aos participantes e ao aluno, caso dispense a tabela `conversas`.

Utilize nomes de entidades no plural e atributos no singular, com identificadores no padrão `id_nome_entidade` (ex.: `id_aluno`, `id_frequencia`). A tabela `profiles` é mantida com esse nome por convenção do projeto e deverá possuir uma chave UUID vinculada a `auth.users.id`. Justifique o nome escolhido para essa chave e mantenha consistência nas referências.

Não armazene senhas em tabelas da aplicação. Evite duplicar totais de presença, faltas ou conceitos que possam ser derivados dos registros existentes. Preveja restrições de unicidade, chaves estrangeiras e verificações de integridade pertinentes.

### 5. Tecnologias e premissas técnicas

- **Frontend:** React, Vite, JavaScript (sem TypeScript), Tailwind CSS e React Router.
- **Gerenciamento de estado:** Context para autenticação e TanStack Query para consultas e mutações de dados remotos, quando adequado.
- **Backend como serviço:** Supabase Auth, PostgreSQL, RLS e cliente oficial Supabase para JavaScript. Operações administrativas privilegiadas devem executar em ambiente servidor confiável.
- **Versionamento e publicação:** GitHub e Vercel.
- **Interface:** responsiva, com dashboards por perfil, navegação simples, formulários, estados de carregamento, mensagens de erro, feedback de salvamento e estados vazios.
- **Dados:** utilizar apenas dados fictícios, incluindo contas de teste distintas e vínculos que permitam validar tentativas de acesso indevido.
- **Integração:** a persistência real será no Supabase. Mocks podem ser utilizados temporariamente durante a construção visual, mas não substituem a autenticação e o banco no resultado final.

A stack do prompt-base substitui a proposta anterior de aplicação exclusivamente local com dados simulados. Não criar uma API Node.js ou outro backend próprio sem necessidade técnica justificada e aprovação do professor.

### 6. Fora do escopo

- Acesso de alunos menores de idade ao sistema.
- Cadastro público de contas.
- Chat em tempo real, notificações push, WhatsApp, e-mail transacional próprio, anexos e chamadas.
- Notas, boletins, pagamentos, gestão acadêmica completa e aplicativo mobile nativo.
- Relatórios avançados, automações externas e personalizações complexas de identidade visual.
- Uso de dados reais ou disponibilização da aplicação didática como sistema escolar de produção.

## O que fazer

**Não escreva código ainda.** Transforme o contexto acima em um projeto, seguindo o fluxo:

`IDEIA → PROBLEMA → USUÁRIOS → PERFIS → FUNCIONALIDADES → ENTIDADES → RELACIONAMENTOS → PERMISSÕES → TELAS → ARQUITETURA`

Se o contexto estiver vago em algum ponto que impeça a concepção, faça até 3 perguntas antes de começar. Não pergunte novamente sobre decisões já aprovadas. Explicite premissas e decisões complementares que ainda precisam de validação.

### Escopo adaptado para duas aulas

As restrições genéricas de dois perfis e três a cinco entidades do prompt original foram adaptadas porque não comportam o projeto aprovado. Siga estas regras específicas:

- **3 perfis obrigatórios:** `admin`, `professor` e `responsavel`, além da entidade `alunos` sem autenticação.
- **Modelo mínimo suficiente:** utilize a menor quantidade de entidades que preserve as funcionalidades e os controles de acesso. As 12 entidades da referência são um ponto de partida, não uma quantidade obrigatória. Não force o limite original de cinco entidades nem introduza tabelas desnecessárias.
- **CRUD prioritário:** cadastro administrativo de alunos e professores, incluindo desativação segura em lugar de exclusão física quando necessário. Disponibilizar também o cadastro de responsáveis e os vínculos essenciais. Cadastros auxiliares podem começar com dados fictícios previamente inseridos e interfaces simplificadas, mediante validação.
- **Relacionamentos:** contemple pelo menos um relacionamento 1:N e os relacionamentos N:N necessários para os vínculos acadêmicos e familiares.
- **Segunda-feira [SEG]:** priorize fundação do projeto, autenticação, perfis, cadastros administrativos, vínculos e fluxo básico de registro e consulta de frequência.
- **Quarta-feira [QUA]:** priorize conceitos, cota de faltas, ocorrências, mensagens convencionais, ajustes de integração, testes de RLS, responsividade e publicação.
- Não eliminar nenhuma das quatro contribuições aprovadas dos alunos. Caso duas aulas não sejam suficientes, sinalize a limitação, proponha simplificações e identifique quais incrementos exigiriam tempo adicional. Não declare que funcionalidades não implementadas estão concluídas.

## Entregue

1. **Visão:** o problema em uma frase, o público, os três perfis de acesso, o objetivo e o que fica fora do escopo.
2. **Funcionalidades:** histórias no formato "Como [perfil], quero [ação], para [benefício]", cada uma marcada como [SEG] ou [QUA] conforme a aula em que será feita. Identifique critérios de aceite essenciais, origem da contribuição e dependências relevantes. Diferencie requisitos aprovados de decisões técnicas sugeridas.
3. **Modelo de dados:** entidades, atributos com tipo PostgreSQL, chaves primárias e estrangeiras, restrições de integridade, relacionamentos e um diagrama Mermaid (`erDiagram`). Explique como `profiles` se relaciona com `auth.users`, por que alunos não têm conta e como os vínculos permitirão a futura implementação das políticas RLS. Apresente o modelo para aprovação; não gere migrations nem comandos SQL de implementação nesta etapa.
4. **Permissões:** após aprovação dos itens 1 a 3, apresente uma tabela entidade × ação × perfil, dizendo como cada regra será garantida no banco (RLS). Considere autorização por vínculo ativo, proteção contra alteração indevida de perfil, isolamento das mensagens e criação administrativa segura de contas. Preveja testes negativos entre usuários do mesmo perfil, além de testes entre perfis distintos. Não confie apenas na proteção das rotas React.
5. **Telas e rotas:** quais são públicas, quais exigem login e quais são exclusivas de cada perfil. Inclua painel administrativo, cadastro de professores e alunos, vínculos, painel do professor, registro de frequência, ocorrências, painel do responsável, acompanhamento dos filhos e mensagens. Não crie área do aluno.
6. **Estrutura:** as pastas `docs/`, `specs/`, `frontend/`, `database/` e um `README.md`. No Claude Code, após a validação correspondente, crie os arquivos de documentação; em um chat, mostre o conteúdo de cada um. Inspecione a estrutura já existente, preserve arquivos não relacionados e evite duplicação. Documente futuramente a configuração do Supabase, variáveis públicas do frontend, secrets exclusivos do servidor, GitHub e Vercel, sem inserir credenciais reais no repositório.

## Ponto de parada obrigatório

**Nesta primeira execução, entregue somente os itens 1, 2 e 3. Pare depois do modelo de dados para que o professor e a turma possam validar.**

Não prossiga automaticamente para permissões detalhadas, telas, arquitetura de arquivos ou desenvolvimento. Não instale dependências, não crie o projeto React, não execute SQL, não altere o Supabase e não publique a aplicação nesta etapa de concepção. Após a aprovação explícita dos itens 1 a 3, prossiga com os itens 4, 5 e 6, ainda sem iniciar a implementação sem a autorização correspondente.

Termine a primeira resposta com um resumo de 5 linhas que um aluno consiga explicar com as próprias palavras.
