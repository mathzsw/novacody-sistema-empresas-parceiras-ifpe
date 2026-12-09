# Novacody — Sistema de Empresas Parceiras

O **Novacody** é um sistema acadêmico desenvolvido no IFPE para aproximar a instituição das empresas parceiras. A plataforma permite consultar empresas cadastradas, conhecer suas informações e gerenciar os dados e interações relacionados a essas parcerias.

## Tecnologias utilizadas

| Parte | Tecnologias |
|---|---|
| Backend | Node.js e Express |
| Frontend | React, Vite e UIkit |
| Páginas administrativas | Handlebars |
| Banco de dados | PostgreSQL (Supabase) |
| ORM | Sequelize |
| Autenticação | Express Session e bcrypt |

## Funcionalidades

- Consulta pública de empresas aprovadas.
- Busca e filtragem das empresas cadastradas.
- Visualização de informações e serviços das empresas.
- Envio de avaliações, com fluxo de moderação.
- Cadastro e gerenciamento de empresas parceiras.
- Aprovação, rejeição e edição de cadastros.
- Acesso de administradores e representantes, com permissões diferentes.
- Gerenciamento de categorias no painel administrativo.
- Gerenciamento de perfis, serviços e avaliações.

## Como executar o projeto

### 1. Pré-requisitos

- Node.js na versão **22.23.4 ou superior**.
- npm.
- Acesso a um banco PostgreSQL compatível com o projeto.

### 2. Clonar o repositório

```bash
git clone https://github.com/mathzsw/novacody-sistema-empresas-parceiras-ifpe.git
cd novacody-sistema-empresas-parceiras-ifpe
git switch desenvolvimento-web
git pull origin desenvolvimento-web
```

### 3. Instalar as dependências

Na pasta principal do projeto:

```bash
npm ci
npm --prefix react-app ci
```

### 4. Configurar as variáveis de ambiente

Crie um arquivo `.env` na raiz, usando o modelo disponibilizado:

**Windows (PowerShell):**
```powershell
Copy-Item .env.example .env
```

**Linux/macOS:**
```bash
cp .env.example .env
```

Preencha as variáveis necessárias:

| Variável | Finalidade |
|---|---|
| `PORT` | Porta do servidor Express (padrão: 3000). |
| `NODE_ENV` | Ambiente de execução. |
| `DATABASE_URL` | String de conexão do PostgreSQL. |
| `DATABASE_SSL` | Habilita SSL na conexão com o banco. |
| `SESSION_SECRET` | Chave privada usada para proteger as sessões. |
| `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Dados utilizados na criação inicial de um administrador. |

O projeto utiliza o banco Supabase compartilhado pela equipe. A conexão deve ser obtida por um integrante autorizado ou pela pessoa responsável pela avaliação. Para executar o projeto com outro banco, é necessário que ele tenha o schema compatível; um banco PostgreSQL vazio não terá as tabelas automaticamente apenas com a configuração do `.env`.

**Importante:** não compartilhe o arquivo `.env`, senhas ou strings de conexão. O arquivo `.env.example` contém apenas valores ilustrativos.

### 5. Verificar o banco de dados

Depois de configurar a conexão, execute:

```bash
npm run db:check
```

Esse comando verifica se as tabelas, colunas e relacionamentos esperados estão presentes. Ele não substitui nem cria o schema.

Se for necessário criar o primeiro administrador e ainda não existir uma conta administrativa, configure as variáveis `ADMIN_*` no `.env` e execute:

```bash
npm run admin:create
```

Não execute scripts de popular ou alterar dados no banco compartilhado sem combinar antes com a equipe.

### 6. Iniciar a aplicação

Abra dois terminais na pasta principal do projeto.

**Terminal 1 — Backend (Express):**

```bash
npm run dev
```

**Terminal 2 — Frontend (React/Vite):**

```bash
npm run dev:react
```

A aplicação React ficará disponível em http://localhost:5173 e o servidor Express em http://localhost:3000.

## Organização do projeto

| Diretório/arquivo | Responsabilidade |
|---|---|
| `servidor.js` | Inicialização e configuração do servidor Express. |
| `config/` | Configuração da conexão com o banco e do Sequelize CLI. |
| `models/` | Models Sequelize que representam as tabelas e seus relacionamentos. |
| `controllers/` | Lógica das operações e regras da aplicação. |
| `routes/` | Definição dos endpoints e encaminhamento para os controllers. |
| `middlewares/` | Verificações executadas durante as requisições, como autenticação e autorização. |
| `views/` | Páginas renderizadas pelo servidor com Handlebars. |
| `public/` | Arquivos estáticos, incluindo CSS. |
| `react-app/` | Aplicação frontend desenvolvida com React e Vite. |
| `migrations/` | Histórico de migrations do Sequelize. |
| `scripts/` | Scripts auxiliares, como verificação do schema e criação do administrador. |
| `docs/` | Documentação complementar do projeto. |

### Acesso e permissões

O sistema possui áreas com permissões distintas. As rotas administrativas são protegidas por verificações de autenticação e autorização; representantes acessam as operações relacionadas à própria empresa. A consulta pública de empresas aprovadas não exige login.

## Comandos disponíveis

| Comando | O que faz |
|---|---|
| `npm start` | Inicia o servidor Express. |
| `npm run dev` | Inicia o backend em modo de desenvolvimento. |
| `npm run dev:react` | Inicia o frontend React com Vite. |
| `npm run build:react` | Gera a versão de produção do frontend. |
| `npm test` | Executa os testes automatizados. |
| `npm run db:check` | Verifica a estrutura do banco de dados. |
| `npm run admin:create` | Cria um administrador inicial. |

## Banco de dados

O banco utiliza PostgreSQL e é acessado pelo Sequelize. Os models definem as entidades, enquanto as associações entre elas ficam centralizadas em `models/index.js`.

A documentação das oito tabelas principais, suas colunas, chaves e relacionamentos está em **[docs/ESTRUTURA-BANCO.md](docs/ESTRUTURA-BANCO.md)**.

## Repositório

[GitHub — Novacody](https://github.com/mathzsw/novacody-sistema-empresas-parceiras-ifpe)

Branch utilizada na atividade: `desenvolvimento-web`.
