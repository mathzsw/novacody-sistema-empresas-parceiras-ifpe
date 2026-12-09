# Novacody — Sistema de Empresas Parceiras

Sistema acadêmico desenvolvido no IFPE para cadastro, consulta e gerenciamento de empresas parceiras.

## Tecnologias

- **Backend:** Node.js e Express
- **Frontend:** React, Vite e UIkit
- **Banco de dados:** PostgreSQL e Sequelize
- **Autenticação:** sessões e bcrypt

## Instalação

Clone o repositório e acesse a branch utilizada na atividade:

```bash
git clone https://github.com/mathzsw/novacody-sistema-empresas-parceiras-ifpe.git
cd novacody-sistema-empresas-parceiras-ifpe
git switch desenvolvimento-web
git pull origin desenvolvimento-web
```

Instale as dependências:

```bash
npm ci
npm --prefix react-app ci
```

## Configuração

Crie seu arquivo local de ambiente a partir do modelo:

**Windows (PowerShell):**
```powershell
Copy-Item .env.example .env
```

**Linux/macOS:**
```bash
cp .env.example .env
```

Configure no `.env`:

- `DATABASE_URL`: connection string PostgreSQL do projeto Supabase, disponibilizada à pessoa avaliadora por canal autorizado.
- `DATABASE_SSL=true`: conexão SSL do Supabase.
- `SESSION_SECRET`: segredo aleatório e privado para as sessões.
- `ADMIN_NAME`, `ADMIN_EMAIL` e `ADMIN_PASSWORD`: usados somente se for necessário criar um administrador.

Não publique nem envie o arquivo `.env`. Ele contém credenciais privadas. O arquivo `.env.example` é apenas um modelo e não contém acesso real ao banco.

O projeto utiliza o banco Supabase compartilhado pela equipe. A pessoa avaliadora que já possui autorização pode utilizar sua connection string. Para uma avaliação isolada em PostgreSQL local, é necessário um backup SQL fornecido separadamente pela equipe; esse backup não está incluído neste repositório.

## Verificação e execução

Confira se a estrutura do banco está compatível:

```bash
npm run db:check
```

Se ainda não houver administrador cadastrado, configure as variáveis `ADMIN_*` no `.env` e execute:

```bash
npm run admin:create
```

Inicie o backend e o frontend em terminais separados:

**Terminal 1 — Backend**
```bash
npm run dev
```

**Terminal 2 — Frontend**
```bash
npm run dev:react
```

Acesse http://localhost:5173. O backend Express fica disponível em http://localhost:3000.

## Funcionalidades

- Consulta pública, busca e filtros de empresas aprovadas.
- Visualização e envio de avaliações para moderação.
- Cadastro, edição, aprovação e exclusão de empresas.
- Gerenciamento de representantes, categorias, perfis e avaliações.
- Autenticação e controle de acesso para administradores e representantes.

## Comandos

| Comando | Finalidade |
|---|---|
| `npm start` | Inicia o servidor Express |
| `npm run dev` | Inicia o backend em desenvolvimento |
| `npm run dev:react` | Inicia o frontend React |
| `npm run build:react` | Gera a versão de produção do frontend |
| `npm test` | Executa os testes automatizados |
| `npm run db:check` | Verifica tabelas, colunas e relacionamentos |
| `npm run admin:create` | Cria um administrador inicial |

## Documentação do banco

A descrição das oito tabelas, suas colunas, relacionamentos e arquivos do código está em [docs/ESTRUTURA-BANCO.md](docs/ESTRUTURA-BANCO.md).

## Repositório

[GitHub — Novacody](https://github.com/mathzsw/novacody-sistema-empresas-parceiras-ifpe)  
Branch da atividade: `desenvolvimento-web`.
