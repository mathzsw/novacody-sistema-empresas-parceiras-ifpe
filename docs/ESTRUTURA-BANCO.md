# Estrutura do banco de dados — Novacody

Esta documentação descreve as oito tabelas principais do schema `public`, conferidas no PostgreSQL do Supabase em 09/12/2026. Os nomes das colunas respeitam a grafia real do banco, inclusive `empresaId`, `categoriaId`, `createdAt` e `updatedAt`.

## Visão geral dos relacionamentos

- **Empresa 1:1 PerfilEmpresa:** cada perfil pertence a uma empresa; `perfil_empresa.empresaId` é único.
- **Empresa 1:1 Usuario:** cada conta de representante pertence a uma empresa; `usuario.empresaId` é único.
- **Empresa 1:N Servico:** uma empresa pode cadastrar vários serviços.
- **Empresa 1:N Avaliacao:** uma empresa pode receber várias avaliações.
- **Empresa N:N Categoria:** a associação é feita pela tabela intermediária `empresa_categoria`.
- **Admin:** tabela independente; administra o sistema e não possui chave estrangeira para Empresa.

As associações Sequelize estão centralizadas em `models/index.js`.

## Tabelas e colunas

### 1. `admin` — administradores

**Model:** `models/admin.js`  
**Uso no código:** `controllers/adminController.js`, `controllers/authController.js`, `scripts/criar-admin.js`; rotas em `routes/adminRoutes.js` e `routes/authRoutes.js`.

| Coluna | Tipo PostgreSQL | Obrigatória | Finalidade |
|---|---|---:|---|
| `id` | integer | Sim | Identificador do administrador (PK). |
| `nome` | varchar(120) | Sim | Nome. |
| `email` | varchar(160) | Sim | E-mail único usado no login. |
| `senha` | varchar(255) | Sim | Hash da senha gerado com bcrypt. |
| `tipo` | varchar(30) | Sim | Tipo de conta; padrão `admin`. |

### 2. `empresa` — cadastro das empresas parceiras

**Model:** `models/empresa.js`  
**Uso no código:** `controllers/empresaController.js`, `controllers/representanteController.js`, `controllers/usuarioController.js`, `routes/apiRoutes.js` e `routes/empresaRoutes.js`.

| Coluna | Tipo PostgreSQL | Obrigatória | Finalidade |
|---|---|---:|---|
| `id` | integer | Sim | Identificador da empresa (PK). |
| `nome` | varchar(160) | Sim | Nome da empresa. |
| `cnpj` | varchar(18) | Não | CNPJ; único quando informado. |
| `email` | varchar(160) | Não | E-mail de contato. |
| `telefone` | varchar(30) | Não | Telefone. |
| `contato` | varchar(120) | Não | Pessoa ou contato de referência. |
| `endereco` | varchar(255) | Não | Endereço. |
| `tipo_parceria` | varchar(80) | Não | Tipo de parceria. |
| `website` | varchar(255) | Não | Site da empresa. |
| `quantidade_vagas` | integer | Não | Quantidade de vagas oferecidas. |
| `descricao_vagas` | text | Não | Descrição das vagas. |
| `aceita_estagiario` | boolean | Não | Indica se aceita estagiários; padrão `false`. |
| `observacoes` | text | Não | Observações internas. |
| `status_empresa` | enum | Sim | Situação: `pendente`, `aprovada` ou `rejeitada`; padrão `pendente`. |

### 3. `perfil_empresa` — informações complementares da empresa

**Model:** `models/perfilEmpresa.js`  
**Uso no código:** `controllers/representanteController.js` e endpoints de perfil em `routes/apiRoutes.js`.

| Coluna | Tipo PostgreSQL | Obrigatória | Finalidade |
|---|---|---:|---|
| `id` | integer | Sim | Identificador do perfil (PK). |
| `descricao` | text | Não | Apresentação da empresa. |
| `logotipo` | varchar(255) | Não | URL ou referência do logotipo. |
| `horario_funcionamento` | varchar(160) | Não | Horário de funcionamento. |
| `redes_sociais` | json | Não | Dados de redes sociais. |
| `empresaId` | integer | Sim | FK para `empresa.id`; único (relação 1:1). |
| `createdAt` | timestamptz | Sim | Data de criação. |
| `updatedAt` | timestamptz | Sim | Data da última atualização. |

### 4. `usuario` — representantes das empresas

**Model:** `models/usuario.js`  
**Uso no código:** `controllers/authController.js`, `controllers/usuarioController.js`, `controllers/empresaController.js`, `middlewares/autenticacao.js) e `routes/representanteRoutes.js`.

| Coluna | Tipo PostgreSQL | Obrigatória | Finalidade |
|---|---|---:|---|
| `id` | integer | Sim | Identificador do representante (PK). |
| `nome` | varchar(120) | Sim | Nome. |
| `email` | varchar(160) | Sim | E-mail único usado no login. |
| `senha` | varchar(255) | Sim | Hash da senha gerado com bcrypt. |
| `ativo` | boolean | Sim | Controla se a conta está ativa; padrão `true`. |
| `empresaId` | integer | Sim | FK para `empresa.id`; único (relação 1:1). |
| `createdAt` | timestamptz | Sim | Data de criação. |
| `updatedAt` | timestamptz | Sim | Data da última atualização. |

### 5. `categoria` — categorias de atuação

**Model:** `models/categoria.js`  
**Uso no código:** endpoints de categorias em `routes/apiRoutes.js`; associação em `models/index.js`.

| Coluna | Tipo PostgreSQL | Obrigatória | Finalidade |
|---|---|---:|---|
| `id` | integer | Sim | Identificador da categoria (PK). |
| `nome` | varchar(80) | Sim | Nome único da categoria. |
| `descricao` | text | Não | Descrição. |
| `createdAt` | timestamptz | Sim | Data de criação. |
| `updatedAt` | timestamptz | Sim | Data da última atualização. |

### 6. `servico` — serviços oferecidos pelas empresas

**Model:** `models/servico.js`  
**Uso no código:** `controllers/representanteController.js` e `routes/representanteRoutes.js`.

| Coluna | Tipo PostgreSQL | Obrigatória | Finalidade |
|---|---|---:|---|
| `id` | integer | Sim | Identificador do serviço (PK). |
| `nome` | varchar(120) | Sim | Nome do serviço. |
| `descricao` | text | Não | Descrição. |
| `ativo` | boolean | Sim | Indica se o serviço está ativo; padrão `true`. |
| `empresaId` | integer | Não | FK para `empresa.id`. |
| `createdAt` | timestamptz | Sim | Data de criação. |
| `updatedAt` | timestamptz | Sim | Data da última atualização. |

### 7. `avaliacao` — avaliações das empresas

**Model:** `models/avaliacao.js`  
**Uso no código:** `controllers/avaliacaoController.js`, `controllers/representanteController.js` e endpoints de avaliações em `routes/apiRoutes.js`.

| Coluna | Tipo PostgreSQL | Obrigatória | Finalidade |
|---|---|---:|---|
| `id` | integer | Sim | Identificador da avaliação (PK). |
| `autor` | varchar(120) | Sim | Nome de quem avaliou. |
| `nota` | integer | Sim | Nota de 1 a 5. |
| `comentario` | text | Sim | Texto da avaliação. |
| `status` | varchar(20) | Sim | Situação: `pendente`, `aprovada` ou `rejeitada`; padrão `pendente`. |
| `empresaId` | integer | Não | FK para `empresa.id`. |
| `createdAt` | timestamptz | Sim | Data de criação. |
| `updatedAt` | timestamptz | Sim | Data da última atualização. |

### 8. `empresa_categoria` — vínculo entre empresas e categorias

**Model:** `models/empresaCategoria.js`  
**Associações:** `models/index.js).  
**Uso no código:** endpoints de vínculo em `routes/apiRoutes.js`.

| Coluna | Tipo PostgreSQL | Obrigatória | Finalidade |
|---|---|---:|---|
| `empresaId` | integer | Sim | Parte da PK composta; FK para `empresa.id`. |
| `categoriaId` | integer | Sim | Parte da PK composta; FK para `categoria.id`. |

A chave primária composta impede repetir o mesmo vínculo entre uma empresa e uma categoria.

## Onde as relações são definidas

Arquivo `models/index.js`:

- `Empresa.hasOne(PerfilEmpresa)` e `PerfilEmpresa.belongsTo(Empresa)`.
- `Empresa.hasOne(Usuario)` e `Usuario.belongsTo(Empresa)`.
- `Empresa.hasMany(Servico)` e `Servico.belongsTo(Empresa)`.
- `Empresa.hasMany(Avaliacao)` e `Avaliacao.belongsTo(Empresa)`.
- `Empresa.belongsToMany(Categoria)` e `Categoria.belongsToMany(Empresa)`, usando `EmpresaCategoria`.

## Arquivos relacionados ao banco

- `config/bd.js`: cria a conexão Sequelize usando `DATABASE_URL`.
- `config/config.js`: configura a conexão utilizada pelo Sequelize CLI.
- `models/`: define as entidades e seus campos.
- `models/index.js`: registra e associa os models.
- `migrations/`: registra a baseline do schema existente; a migration baseline atual não cria as tabelas.
- `scripts/verificar-schema.js`: verifica tabelas, colunas e chaves estrangeiras.
- `scripts/criar-admin.js`: cria o administrador inicial com senha protegida por bcrypt.

**Observação:** esta documentação descreve as tabelas principais do sistema. A tabela técnica `SequelizeMeta`, usada pelo Sequelize CLI para registrar migrations, não é uma entidade funcional do Novacody.
