require('dotenv').config({ path: require('node:path').resolve(__dirname, '../.env') });

const sequelize = require('../config/bd');
const { Empresa, Usuario, PerfilEmpresa, Categoria, Servico, Avaliacao } = require('../models');

async function conferir() {
  await sequelize.authenticate();

  const modelos = [
    ['Empresas', Empresa],
    ['Representantes', Usuario],
    ['Perfis', PerfilEmpresa],
    ['Categorias', Categoria],
    ['Serviços', Servico],
    ['Avaliações', Avaliacao]
  ];

  for (const [nome, modelo] of modelos) {
    console.log(`${nome}: ${await modelo.count()}`);
  }

  const empresas = await Empresa.findAll({
    attributes: [
  'id',
  'nome',
  'cnpj',
  'email',
  'telefone',
  'contato',
  'endereco',
  'tipo_parceria',
  'website',
  'quantidade_vagas',
  'status_empresa'
],
    include: [
      { model: Usuario, as: 'usuario', attributes: ['nome', 'email'], required: false },
      { model: PerfilEmpresa, as: 'perfil', required: false },
      { model: Categoria, as: 'categorias', through: { attributes: [] }, required: false },
      { model: Servico, as: 'servicos', required: false }
    ],
    order: [['nome', 'ASC']]
  });

  console.log('\n=== EMPRESAS E RELACIONAMENTOS ===');
  console.log(JSON.stringify(empresas, null, 2));
}

conferir()
  .catch((erro) => {
    console.error(erro);
    process.exitCode = 1;
  })
  .finally(() => sequelize.close());
