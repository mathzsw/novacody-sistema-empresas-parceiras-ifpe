require('dotenv').config();

const crypto = require('node:crypto');
const bcrypt = require('bcrypt');
const sequelize = require('../config/bd');
const {
  Empresa,
  PerfilEmpresa,
  Usuario,
  Categoria,
  Servico,
  Avaliacao,
  EmpresaCategoria
} = require('../models');

const empresas = [
  {
    nome: 'ByteNorte Demonstração',
    email: 'contato@bytenorte.example.test',
    telefone: '(81) 3000-1001',
    contato: 'Equipe de demonstração',
    tipo_parceria: 'Demonstração acadêmica',
    website: 'https://example.com',
    quantidade_vagas: 5,
    descricao_vagas: 'Vagas fictícias para testar a apresentação de oportunidades.',
    aceita_estagiario: true,
    status_empresa: 'aprovada',
    observacoes: 'DADO FICTÍCIO PARA TESTES. Não representa empresa ou parceria real.',
    descricao: 'Empresa fictícia de demonstração da área de tecnologia.',
    representante: {
      nome: 'Representante ByteNorte',
      email: 'representante.bytenorte@example.test'
    },
    categorias: ['Tecnologia', 'Desenvolvimento de Software'],
    servicos: ['Desenvolvimento web', 'Suporte técnico']
  },
  {
    nome: 'Ponte Digital Demonstração',
    email: 'contato@pontedigital.example.test',
    telefone: '(81) 3000-1002',
    contato: 'Equipe de demonstração',
    tipo_parceria: 'Demonstração acadêmica',
    website: 'https://example.com',
    quantidade_vagas: 3,
    descricao_vagas: 'Vagas fictícias para testar o painel de empresas.',
    aceita_estagiario: true,
    status_empresa: 'aprovada',
    observacoes: 'DADO FICTÍCIO PARA TESTES. Não representa empresa ou parceria real.',
    descricao: 'Empresa fictícia voltada a soluções digitais.',
    representante: {
      nome: 'Representante Ponte Digital',
      email: 'representante.ponte@example.test'
    },
    categorias: ['Tecnologia', 'Consultoria'],
    servicos: ['Consultoria em tecnologia', 'Análise de sistemas']
  },
  {
    nome: 'Aprender Tech Demonstração',
    email: 'contato@aprendertech.example.test',
    telefone: '(81) 3000-1003',
    contato: 'Equipe de demonstração',
    tipo_parceria: 'Demonstração acadêmica',
    website: 'https://example.com',
    quantidade_vagas: 2,
    descricao_vagas: 'Oportunidades fictícias para testes de interface.',
    aceita_estagiario: false,
    status_empresa: 'aprovada',
    observacoes: 'DADO FICTÍCIO PARA TESTES. Não representa empresa ou parceria real.',
    descricao: 'Organização fictícia para demonstração de serviços educacionais.',
    representante: {
      nome: 'Representante Aprender Tech',
      email: 'representante.aprender@example.test'
    },
    categorias: ['Educação', 'Tecnologia'],
    servicos: ['Capacitação digital', 'Treinamentos']
  },
  {
    nome: 'Oficina de Inovação Demonstração',
    email: 'contato@oficinainovacao.example.test',
    telefone: '(81) 3000-1004',
    contato: 'Equipe de demonstração',
    tipo_parceria: 'Demonstração acadêmica',
    website: 'https://example.com',
    quantidade_vagas: 0,
    descricao_vagas: 'Cadastro fictício aguardando aprovação.',
    aceita_estagiario: false,
    status_empresa: 'pendente',
    observacoes: 'DADO FICTÍCIO PARA TESTES. Cadastro pendente de demonstração.',
    descricao: 'Empresa fictícia para testar a fila de aprovação.'
  }
];

const categorias = [
  ['Tecnologia', 'Empresas e serviços de tecnologia.'],
  ['Desenvolvimento de Software', 'Desenvolvimento e manutenção de sistemas.'],
  ['Consultoria', 'Consultoria e orientação profissional.'],
  ['Educação', 'Capacitação e serviços educacionais.']
];

async function executar() {
  if (process.env.DATABASE_URL) {
    throw new Error('Execução interrompida: DATABASE_URL está configurada. Este seed é somente para SQLite local.');
  }

  await sequelize.authenticate();
  await sequelize.sync();

  const senhaTemporaria = crypto.randomBytes(12).toString('base64url');
  const senhaHash = await bcrypt.hash(senhaTemporaria, 12);

  const resultado = {
    empresasCriadas: 0,
    representantesCriados: 0,
    perfisCriados: 0,
    categoriasCriadas: 0,
    servicosCriados: 0,
    avaliacoesCriadas: 0
  };

  await sequelize.transaction(async (transaction) => {
    const categoriasSalvas = {};

    for (const [nome, descricao] of categorias) {
      const [categoria, criada] = await Categoria.findOrCreate({
        where: { nome },
        defaults: { descricao },
        transaction
      });

      categoriasSalvas[nome] = categoria;
      if (criada) resultado.categoriasCriadas++;
    }

    for (const dados of empresas) {
      const [empresa, criada] = await Empresa.findOrCreate({
        where: { nome: dados.nome },
        defaults: {
          nome: dados.nome,
          email: dados.email,
          telefone: dados.telefone,
          contato: dados.contato,
          tipo_parceria: dados.tipo_parceria,
          website: dados.website,
          quantidade_vagas: dados.quantidade_vagas,
          descricao_vagas: dados.descricao_vagas,
          aceita_estagiario: dados.aceita_estagiario,
          status_empresa: dados.status_empresa,
          observacoes: dados.observacoes
        },
        transaction
      });

      if (criada) resultado.empresasCriadas++;

      const [perfil, perfilCriado] = await PerfilEmpresa.findOrCreate({
        where: { empresaId: empresa.id },
        defaults: {
          descricao: dados.descricao,
          horario_funcionamento: 'Segunda a sexta, horário comercial',
          redes_sociais: {}
        },
        transaction
      });

      if (perfilCriado) resultado.perfisCriados++;

      for (const nomeCategoria of dados.categorias || []) {
        const categoria = categoriasSalvas[nomeCategoria];

        await EmpresaCategoria.findOrCreate({
          where: {
            empresaId: empresa.id,
            categoriaId: categoria.id
          },
          defaults: {
            empresaId: empresa.id,
            categoriaId: categoria.id
          },
          transaction
        });
      }

      for (const nomeServico of dados.servicos || []) {
        const [servico, servicoCriado] = await Servico.findOrCreate({
          where: {
            empresaId: empresa.id,
            nome: nomeServico
          },
          defaults: {
            nome: nomeServico,
            descricao: 'Serviço fictício para demonstração do sistema.',
            ativo: true,
            empresaId: empresa.id
          },
          transaction
        });

        if (servicoCriado) resultado.servicosCriados++;
      }

      if (dados.representante) {
        const existente = await Usuario.findOne({
          where: {
            email: dados.representante.email
          },
          transaction
        });

        if (!existente) {
          await Usuario.create({
            nome: dados.representante.nome,
            email: dados.representante.email,
            senha: senhaHash,
            empresaId: empresa.id,
            ativo: true
          }, { transaction });

          resultado.representantesCriados++;
        }
      }

      if (dados.representante) {
        const avaliacaoExistente = await Avaliacao.findOne({
          where: {
            empresaId: empresa.id,
            autor: 'Usuário demonstrativo'
          },
          transaction
        });

        if (!avaliacaoExistente) {
          await Avaliacao.create({
            empresaId: empresa.id,
            autor: 'Usuário demonstrativo',
            nota: 5,
            comentario: 'Avaliação fictícia para testar a moderação de avaliações.',
            status: 'pendente'
          }, { transaction });

          resultado.avaliacoesCriadas++;
        }
      }
    }
  });

  console.log('\n=== POPULAÇÃO CONCLUÍDA ===');
  console.table(resultado);
  console.log('\n=== ACESSO DOS REPRESENTANTES NOVOS ===');
  console.log('Senha temporária comum aos representantes criados nesta execução:');
  console.log(senhaTemporaria);
  console.log('\nGuarde essa senha localmente. Ela não será exibida novamente em execuções posteriores.');
  console.log('Todos os cadastros são fictícios e destinados exclusivamente a testes.');
}

executar()
  .catch((erro) => {
    console.error('\nFalha na população:', erro.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await sequelize.close();
  });
