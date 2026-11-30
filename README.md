# Sistema de Controle de Frequência Escolar

Aplicação web didática desenvolvida com **React + Vite (JavaScript)**, **Tailwind CSS v4**, **React Router**, **TanStack Query** e **Supabase** (Auth, PostgreSQL e Row Level Security).

## Estrutura do Projeto

```text
APP_escola/
├── docs/                  # Documentação de design e arquitetura
├── specs/                 # Especificações funcionais e técnicas
├── database/
│   └── schema.sql         # Script completo do banco (tabelas, triggers e RLS)
└── frontend/
    ├── vercel.json        # Rewrite de rotas SPA para deploy na Vercel
    ├── .env.example       # Modelo de variáveis de ambiente públicas
    └── src/
        ├── components/    # Componentes reutilizáveis de UI
        ├── pages/         # Telas por perfil (Login, Admin, Professor, Responsável)
        ├── contexts/      # AuthContext (sessão, perfil e logout)
        ├── services/      # Chamadas isoladas ao Supabase
        ├── routes/        # RotaPrivada, RotaAdmin e mapa de rotas
        ├── App.jsx
        └── main.jsx
```

## Passo a passo de instalação local (Windows / VS Code)

1. Entre na pasta `frontend`:
   ```powershell
   cd frontend
   ```
2. Instale as dependências (caso ainda não tenha instalado):
   ```powershell
   npm install
   ```
3. Configure o arquivo `.env` na pasta `frontend/` com base no `.env.example`:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_PUBLISHABLE_KEY`
4. No painel do Supabase:
   - Desative a confirmação de e-mail em **Authentication → Providers → Email** (evita limite de envio em sala).
   - Revise e execute o conteúdo de `database/schema.sql` no **SQL Editor**.
   - Promova o primeiro administrador manualmente via SQL:
     ```sql
     UPDATE public.profiles SET role = 'admin' WHERE email = 'seu-admin@escola.local';
     ```
5. Inicie o servidor de desenvolvimento:
   ```powershell
   npm run dev
   ```
