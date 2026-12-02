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
- Painel administrativo em React para consultar e gerenciar empresas cadastradas.
- Scripts para criação de administrador, conferência e verificação do banco de dados.

## Tecnologias

Node.js, Express 5, Express Handlebars, Sequelize 6, PostgreSQL, Supabase, bcrypt, express-session, dotenv, React, Vite e UIkit.

## Requisitos

- Node.js **22.23.4 ou superior**.
- npm (instalado com o Node.js).
- PostgreSQL 14 ou superior, caso opte por executar com banco local.
- Acesso a um banco PostgreSQL compatível: local ou hospedado no Supabase.

## Instalação e execução local

### 1. Obter o projeto

Clone o repositório e entre na pasta:

```bash
git clone https://github.com/mathzsw/novacody-sistema-empresas-parceiras-ifpe.git
cd novacody-sistema-empresas-parceiras-ifpe
```

Para avaliar a versão da branch `desenvolvimento-web`:

```bash
git switch desenvolvimento-web
git pull origin desenvolvimento-web
```

### 2. Instalar as dependências

Na pasta principal do projeto, use `npm ci` para instalar exatamente as versões registradas no `package-lock.json` (tanto na raiz quanto em `react-app/`):

```bash
npm ci
npm --prefix react-app ci
```

### 3. Configurar o banco de dados

O sistema utiliza PostgreSQL. É possível conectar a uma instância Supabase ou a um PostgreSQL instalado no computador.

#### Opção A — PostgreSQL local (para avaliação independente)

1. Instale o PostgreSQL e crie um banco vazio chamado `novacody`.
2. Obtenha com a equipe o arquivo de backup `novacody-banco.sql`. Ele deve conter a estrutura das tabelas, relacionamentos e os dados de demonstração necessários para testar o sistema.
3. Restaure o backup no banco criado. Exemplo:

```bash
psql -U postgres -d novacody -f novacody-banco.sql
```

O comando pressupõe que o PostgreSQL esteja instalado, que o usuário `postgres` exista e que o arquivo SQL esteja no diretório atual. Ajuste o usuário, o banco ou o caminho conforme sua instalação.

#### Opção B — Supabase

Utilize uma connection string PostgreSQL de um projeto Supabase ao qual você tenha autorização de acesso. Ela fica em **Project Settings → Database → Connection string**.

> **Importante:** o repositório não contém credenciais do Supabase nem o backup SQL. Para avaliar sem acesso ao projeto Supabase da equipe, solicite também o arquivo `novacody-banco.sql`. Não compartilhe backups que contenham dados pessoais ou informações privadas.

### 4. Configurar as variáveis de ambiente

Crie o arquivo `.env` a partir do modelo.

**PowerShell (Windows):**

```powershell
Copy-Item .env.example .env
```

**Linux/macOS:**

```bash
cp .env.example .env
```

Para PostgreSQL local, configure no `.env`:

```env
PORT=3000
NODE_ENV=development
SESSION_SECRET=gere-uma-chave-aleatoria-grande-e-mantenha-em-segredo
DATABASE_URL=postgresql://postgres:SUA_SENHA@localhost:5432/novacody
DATABASE_SSL=false
ADMIN_NAME=Administrador IFPE
ADMIN_EMAIL=admin@ifpe.edu.br
ADMIN_PASSWORD=defina-uma-senha-com-pelo-menos-8-caracteres
```

Para Supabase, substitua `DATABASE_URL` pela connection string autorizada e configure `DATABASE_SSL=true`.

- `DATABASE_URL`: endereço de conexão do PostgreSQL.
- `DATABASE_SSL`: use `false` para PostgreSQL local sem SSL e `true` para a conexão SSL do Supabase.
- `SESSION_SECRET`: segredo privado usado para proteger as sessões.
- `ADMIN_NAME`, `ADMIN_EMAIL` e `ADMIN_PASSWORD`: dados utilizados pelo script de criação do administrador.

**Segurança:** nunca envie o arquivo `.env`, senhas, tokens ou connection strings privadas ao GitHub ou ao Classroom. O arquivo `.env.example` contém apenas valores ilustrativos.

### 5. Criar ou utilizar uma conta administrativa

Se o banco restaurado ainda não possuir um administrador, crie um com:

```bash
npm run admin:create
```

O script utiliza os dados `ADMIN_*` do arquivo `.env` e protege a senha com bcrypt. Se o backup já possuir uma conta administrativa, utilize as credenciais de avaliação fornecidas pela equipe; não é necessário criar outra conta.

### 6. Verificar o banco de dados

```bash
npm run db:check
```

Esse comando verifica se as tabelas, colunas e relacionamentos esperados existem. Ele não cria nem altera a estrutura do banco.

### 7. Iniciar o backend e o frontend

Abra **dois terminais** na pasta principal do projeto.

**Terminal 1 — Backend (Express):**

```bash
npm run dev
```

O servidor ficará disponível em http://localhost:3000.

**Terminal 2 — Frontend (React + Vite):**

```bash
npm run dev:react
```

A aplicação React ficará disponível em http://localhost:5173. Durante o desenvolvimento, o Vite encaminha as requisições iniciadas por `/api` para o backend Express na porta 3000.

Para acessar a aplicação, abra http://localhost:5173 no navegador.

## Como testar o sistema

1. Acesse a vitrine React em http://localhost:5173.
2. Verifique se as empresas aprovadas são carregadas.
3. Teste a busca e os filtros disponíveis.
4. Consulte as avaliações de uma empresa e, se desejar, envie uma avaliação para moderação.
5. Entre no painel administrativo com uma conta autorizada.
6. Verifique a listagem e as operações de cadastro, edição, aprovação e exclusão.
7. Confira se as alterações aparecem corretamente após atualizar a página.

Faça os testes de alteração preferencialmente em um banco de demonstração, não em uma base com dados reais.

## Comandos disponíveis

Execute os comandos a partir da pasta principal:

| Comando | Finalidade |
|---|---|
| `npm start` | Inicia o servidor Express. |
| `npm run dev` | Inicia o Express em modo de desenvolvimento, reiniciando ao detectar alterações. |
| `npm run dev:react` | Inicia o servidor de desenvolvimento do React/Vite. |
| `npm run build:react` | Gera a versão de produção do frontend React. |
| `npm test` | Executa os testes automatizados com o test runner do Node.js. |
| `npm run admin:create` | Cria um administrador com os dados definidos no `.env`. |
| `npm run db:check` | Verifica a estrutura do banco de dados. |
| `npm run db:seed:realista` | Insere dados de demonstração em ambiente local SQLite; não deve ser usado com `DATABASE_URL` configurada. |

Scripts auxiliares executados diretamente:

| Comando | Finalidade |
|---|---|
| `node scripts/conferir-banco.js` | Exibe contagens e relacionamentos dos registros do banco conectado. |
| `node scripts/popular-banco.js` | Cria dados fictícios de demonstração em SQLite local; bloqueia execução quando `DATABASE_URL` está configurada. |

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

## Banco de dados e observações técnicas

A conexão é realizada pelo Sequelize usando PostgreSQL e a variável `DATABASE_URL`. O servidor não executa sincronização automática do schema; alterações estruturais devem ser feitas por migrations revisadas. A migration baseline registra o schema existente, mas não cria as tabelas.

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

Os testes existentes cobrem os middlewares de autenticação e autorização. Execute também `npm run db:check` para conferir a estrutura do banco. Esses comandos não substituem a validação manual dos fluxos de login, CRUDs e aplicação React.

## Estrutura do projeto

```text
config/          conexão com banco
controllers/     regras das requisições
middlewares/     autenticação e autorização
models/          entidades e associações Sequelize
migrations/      histórico de alterações do schema
routes/          rotas web e API
scripts/         tarefas administrativas e de demonstração
tests/           testes automatizados
views/           páginas Handlebars
public/          arquivos estáticos
react-app/       vitrine React + UIkit
app.js           configuração Express
servidor.js      inicialização do servidor
```

## Repositório

[GitHub — Novacody](https://github.com/mathzsw/novacody-sistema-empresas-parceiras-ifpe)

A branch `desenvolvimento-web` reúne a evolução do projeto para a atividade de Desenvolvimento Web.
