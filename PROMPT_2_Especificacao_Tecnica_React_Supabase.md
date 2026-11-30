# PROMPT 2 — Especificação Técnica (React + Supabase)

> Pode ser colado depois do Prompt 1 ou salvo como `CLAUDE.md` na raiz do projeto.

Leia `docs/` e `specs/` antes de qualquer código. Responda em português. Os alunos usam Windows, com o terminal do VS Code.

## Stack (não troque sem perguntar)
- **Frontend:** React + Vite, em JavaScript (sem TypeScript), com Tailwind v4 via `@tailwindcss/vite`.
- **Rotas:** `react-router-dom`.
- **Dados:** `@tanstack/react-query` (`useQuery` para ler, `useMutation` para gravar).
- **Backend e banco:** Supabase (Auth + PostgreSQL + RLS), via `@supabase/supabase-js`.
- **Entrega:** Git, GitHub e Vercel.
- **Não usar:** Redux, bibliotecas de componentes prontos, axios ou backend próprio.

## Estrutura
```
projeto/
├── docs/  specs/
├── database/schema.sql
└── frontend/src/
    ├── components/   pages/   contexts/   services/   routes/
    ├── App.jsx   main.jsx
```

## Banco (Supabase)
- Gere o `database/schema.sql` comentado e explique-o antes de eu executar no SQL Editor.
- Tabela `profiles` (`id` ligado a `auth.users`, `nome`, `role` com valores `admin` ou `usuario`), criada automaticamente por um trigger no cadastro. Todo cadastro nasce `usuario`.
- O primeiro admin é promovido manualmente via SQL.
- **RLS em todas as tabelas**, seguindo a matriz de permissões. Use uma função `is_admin()` com `security definer`.
- O usuário não pode alterar o próprio `role`.
- Em sala, desative a confirmação de e-mail no Auth: o envio padrão de e-mails tem limite por hora e trava com a turma inteira se cadastrando.

## Frontend
- `.env` com `VITE_SUPABASE_URL` e `VITE_SUPABASE_PUBLISHABLE_KEY`, só a chave pública. Nunca use `service_role` no frontend.
- **Componente não chama o Supabase direto:** use funções em `services/` que retornam os dados ou lançam o erro (`if (error) throw error`).
- `AuthContext` com sessão, perfil, entrar, cadastrar e sair, usando `onAuthStateChange` com cleanup.
- `RotaPrivada` (exige login) e `RotaAdmin` (exige `role === 'admin'`) com `<Navigate replace />`. Layout com `Outlet` e página 404.
- Lembre a turma: esconder link e proteger rota não protegem o dado; quem protege é o RLS.
- Toda tela com dados tem **Loading, Erro (com "Tentar novamente"), Vazio e Sucesso**.
- Formulários controlados, e um mesmo formulário serve para criar e editar. Excluir sempre pede confirmação.
- No `QueryClient`, use `retry: 1`. Depois de gravar, use `invalidateQueries`.
- Comentários didáticos em português, ligando ao conteúdo das aulas (props, state, Context, Router, useQuery).

## Qualidade do front: `/impeccable`
- **Instalar:** `npx skills add https://github.com/pbakaus/impeccable --skill impeccable`
- Leia o `SKILL.md` dela, faça o setup e use só os comandos que existirem na versão instalada.
- Defina uma direção visual coerente com o tema, registre em `docs/design.md` e aplique com Tailwind.
- Use `/impeccable` ao criar cada tela, revise cada página pronta com ela e faça uma auditoria com polimento antes do deploy.
- **Mínimo de qualidade:** responsivo (celular e desktop), acessível (contraste, foco, `label`) e sem cara de template genérico.

## Git e Vercel
- `.gitignore` com `node_modules`, `dist` e `.env`. Confira com `git status` antes do primeiro commit.
- Um commit por etapa.
- **Vercel:**
  - Root Directory = `frontend`, preset Vite.
  - Configure as variáveis `VITE_` no painel.
  - Crie o `frontend/vercel.json` com rewrite de todas as rotas para `/index.html`. Sem ele, o F5 numa rota interna dá 404.
- Depois do deploy, cadastre o domínio da Vercel em Site URL e Redirect URLs no Auth do Supabase.

## Como trabalhar
- **Uma etapa por vez.**
  - Segunda: banco, auth, rotas e layout.
  - Quarta: CRUD, estados, Impeccable, GitHub e Vercel.
- **Ao fim de cada etapa:** diga o que foi feito, o conceito da disciplina aplicado, como testar e o commit sugerido. Depois, espere meu "OK".
- Na dúvida sobre uma regra de negócio, pergunte em vez de inventar. Prefira sempre o código mais simples, que o aluno consiga explicar.
