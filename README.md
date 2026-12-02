# Novacody — Sistema de Empresas Parceiras do IFPE

Sistema web para cadastro, consulta e gerenciamento de empresas parceiras do Instituto Federal de Pernambuco — Campus Jaboatão dos Guararapes.

## Equipe

- **Matheus Augusto Rodrigues de Alencar** — interface, integração e funcionalidades de empresas.
- **Thaís Myller** (GitHub: [@taismll](https://github.com/taismll)) — desenvolvimento das funcionalidades administrativas, organização e colaboração no projeto.

## Funcionalidades

- Cadastro público de empresas, com análise e aprovação administrativa.
- Login administrativo e de representantes com sessão.
- Senhas protegidas com bcrypt.
- Proteção de rotas administrativas e isolamento do painel do representante à própria empresa.
- Gerenciamento de empresas, representantes e administradores.
- Models: Admin, Empresa, PerfilEmpresa, Usuario, Categoria, Servico, Avaliacao e EmpresaCategoria.
- Associações 1:1, 1:N e N:N.
- API pública de empresas e categorias.
- API administrativa para gerenciamento de categorias, perfis, avaliações e vínculos empresa-categoria.
- Vitrine pública em React + Vite + UIkit para listar e filtrar empresas aprovadas, consultar avaliações e enviar avaliações para moderação.
- Painel administrativo em React: após autenticação, lista todas as empresas cadastradas (aprovadas, pendentes e rejeitadas), com operações de cadastro, edição, aprovação e exclusão.
- Script para criação do primeiro administrador.

## Tecnologias

Node.js, Express 5, Express Handlebars, Sequelize 6, PostgreSQL/Supabase, bcrypt, express-session, dotenv, React, Vite e UIkit.

## Requisitos

- Node.js **22.23.4 ou superior**.
- Banco PostgreSQL no Supabase.
- URL de conexão PostgreSQL do projeto Supabase.

## Configuração local

1. Instale as dependências do servidor:

```bash
npm install
```

2. Crie seu arquivo local de ambiente a partir do modelo:

**PowerShell:**
```powershell
Copy-Item .env.example .env
```

3. Abra o arquivo `.env` e configure:
   - `DATABASE_URL`: connection string PostgreSQL do Supabase (Project Settings → Database → Connection string).
   - `SESSION_SECRET`: chave aleatória longa e privada.
   - `ADMIN_NAME`, `ADMIN_EMAIL` e `ADMIN_PASSWORD`: dados para criar o primeiro administrador; a senha deve ter pelo menos 8 caracteres.
   - `DATABASE_SSL=true` para conexão SSL.

**Atenção:** o servidor exige `DATABASE_URL`. Sem essa variável, a aplicação e o script de criação do administrador não iniciam. O arquivo `.env` é local e não deve ser enviado ao GitHub.

4. Crie o primeiro administrador:

```bash
npm run admin:create
```

5. Verifique se o schema do Supabase contém todas as tabelas, colunas e chaves estrangeiras esperadas:

```bash
npm run db:check
```

O comando é somente de leitura: conecta ao PostgreSQL e informa estruturas ausentes, sem criar, alterar ou excluir tabelas.

6. Inicie o servidor:

```bash
npm run dev
```

Acesse http://localhost:3000.

## Aplicação React

Em outro terminal, instale as dependências do frontend:

```bash
npm --prefix react-app install
```

Inicie o Vite:

```bash
npm run dev:react
```

A vitrine React fica em http://localhost:5173 e utiliza o proxy de desenvolvimento para consumir a API Express em `/api`.

Para verificar a compilação de produção:

```bash
npm run build:react
```

## API

### Sessão administrativa (React)

- `GET /api/auth/me` — verifica se existe sessão administrativa.
- `POST /api/auth/login` — autentica administrador por e-mail e senha.
- `POST /api/auth/logout` — encerra a sessão.

### Pública

- `GET /api/empresas` — empresas aprovadas.
- `GET /api/categorias` — categorias.
- `GET /api/empresas/:id/avaliacoes` — avaliações aprovadas de uma empresa.
- `POST /api/avaliacoes` — envia avaliação para moderação.

### Administrativa

Todas as rotas abaixo exigem sessão de administrador:

- `GET, POST /api/admin/empresas`
- `PUT, DELETE /api/admin/empresas/:id`
- `GET, POST /api/admin/categorias`
- `PUT, DELETE /api/admin/categorias/:id`
- `GET, POST /api/admin/avaliacoes`
- `PUT, DELETE /api/admin/avaliacoes/:id`
- `GET, POST /api/admin/perfis`
- `PUT, DELETE /api/admin/perfis/:id`
- `POST, DELETE /api/admin/empresa-categorias`

O gerenciamento administrativo de empresas e representantes também está disponível pelas rotas web protegidas do Express.

## Banco de dados e produção

A conexão atual é PostgreSQL, configurada por `DATABASE_URL`. O servidor não executa sincronização automática do schema; alterações estruturais devem ser feitas por migrations revisadas. A migration baseline registra o schema existente, mas não cria as tabelas.

O armazenamento padrão de sessões do Express é em memória e serve apenas para desenvolvimento/apresentação local. Antes de produção, configure um armazenamento de sessão persistente, HTTPS, segredo de sessão forte e proteção CSRF adequada.

## Regras de acesso

- Visitantes consultam somente empresas aprovadas.
- Administradores autenticados gerenciam empresas, representantes, administradores e dados administrativos.
- Representantes autenticados acessam e atualizam somente os dados vinculados à própria empresa.
- Cadastros públicos ficam pendentes; a conta do representante só é ativada após aprovação da empresa.

## Testes

Execute os testes automatizados:

```bash
npm test
```

Os testes automatizados existentes cobrem os middlewares de autenticação/autorização. Execute também `npm run db:check` para conferir o schema remoto. Esses comandos não substituem a validação manual dos fluxos de login, CRUDs e aplicação React.

## Estrutura

```text
config/          conexão com banco
controllers/     regras das requisições
middlewares/     autenticação e autorização
models/          entidades e associações Sequelize
migrations/      histórico de alterações do schema
routes/          rotas web e API
scripts/         tarefas administrativas
tests/           testes automatizados
views/           páginas Handlebars
public/          arquivos estáticos
react-app/       vitrine React + UIkit
app.js           configuração Express
servidor.js      inicialização
```

## Repositório

[GitHub — Novacody](https://github.com/mathzsw/novacody-sistema-empresas-parceiras-ifpe)

A evolução de Desenvolvimento Web está em branch separada para revisão da equipe antes da integração. Matheus e Thaís devem testar e revisar as funcionalidades em conjunto.
