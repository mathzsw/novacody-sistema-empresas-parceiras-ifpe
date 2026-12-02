require('dotenv').config();
const sequelize = require('../config/bd');
const { QueryTypes } = require('sequelize');

const schemaEsperado = {
  admin: ['id', 'nome', 'email', 'senha', 'tipo'],
  empresa: ['id', 'nome', 'cnpj', 'email', 'telefone', 'contato', 'endereco', 'tipo_parceria', 'website', 'quantidade_vagas', 'descricao_vagas', 'aceita_estagiario', 'observacoes', 'status_empresa'],
  perfil_empresa: ['id', 'empresaId', 'descricao', 'logotipo', 'horario_funcionamento', 'redes_sociais', 'createdAt', 'updatedAt'],
  usuario: ['id', 'empresaId', 'nome', 'email', 'senha', 'ativo', 'createdAt', 'updatedAt'],
  categoria: ['id', 'nome', 'descricao', 'createdAt', 'updatedAt'],
  servico: ['id', 'empresaId', 'nome', 'descricao', 'ativo', 'createdAt', 'updatedAt'],
  avaliacao: ['id', 'empresaId', 'autor', 'nota', 'comentario', 'status', 'createdAt', 'updatedAt'],
  empresa_categoria: ['empresaId', 'categoriaId']
};

const relacionamentos = [
  ['perfil_empresa', 'empresaId', 'empresa'],
  ['usuario', 'empresaId', 'empresa'],
  ['servico', 'empresaId', 'empresa'],
  ['avaliacao', 'empresaId', 'empresa'],
  ['empresa_categoria', 'empresaId', 'empresa'],
  ['empresa_categoria', 'categoriaId', 'categoria']
];

async function verificarSchema() {
  let falhas = 0;
  try {
    await sequelize.authenticate();
    console.log('✓ Conexão PostgreSQL estabelecida.\n');

    const colunas = await sequelize.query(
      `SELECT table_name, column_name
       FROM information_schema.columns
       WHERE table_schema = current_schema()`,
      { type: QueryTypes.SELECT }
    );
    const existentes = new Map();
    for (const coluna of colunas) {
      if (!existentes.has(coluna.table_name)) existentes.set(coluna.table_name, new Set());
      existentes.get(coluna.table_name).add(coluna.column_name);
    }

    console.log('Verificação de tabelas e colunas:');
    for (const [tabela, obrigatorias] of Object.entries(schemaEsperado)) {
      const disponiveis = existentes.get(tabela);
      if (!disponiveis) {
        console.error(`✗ Tabela ausente: ${tabela}`);
        falhas++;
        continue;
      }
      const ausentes = obrigatorias.filter((coluna) => !disponiveis.has(coluna));
      if (ausentes.length) {
        console.error(`✗ ${tabela}: colunas ausentes: ${ausentes.join(', ')}`);
        falhas++;
      } else {
        console.log(`✓ ${tabela} (${obrigatorias.length} colunas verificadas)`);
      }
    }

    const chaves = await sequelize.query(
      `SELECT tc.table_name, kcu.column_name, ccu.table_name AS foreign_table_name
       FROM information_schema.table_constraints tc
       JOIN information_schema.key_column_usage kcu
         ON tc.constraint_name = kcu.constraint_name
        AND tc.constraint_schema = kcu.constraint_schema
       JOIN information_schema.constraint_column_usage ccu
         ON ccu.constraint_name = tc.constraint_name
        AND ccu.constraint_schema = tc.constraint_schema
       WHERE tc.constraint_type = 'FOREIGN KEY'
         AND tc.constraint_schema = current_schema()`,
      { type: QueryTypes.SELECT }
    );

    console.log('\nVerificação de chaves estrangeiras:');
    for (const [tabela, coluna, destino] of relacionamentos) {
      const existe = chaves.some((chave) =>
        chave.table_name === tabela &&
        chave.column_name === coluna &&
        chave.foreign_table_name === destino
      );
      if (existe) console.log(`✓ ${tabela}.${coluna} → ${destino}`);
      else {
        console.error(`✗ FK ausente: ${tabela}.${coluna} → ${destino}`);
        falhas++;
      }
    }

    const unicas = await sequelize.query(
      `SELECT tc.table_name, kcu.column_name
       FROM information_schema.table_constraints tc
       JOIN information_schema.key_column_usage kcu
         ON tc.constraint_name = kcu.constraint_name
        AND tc.constraint_schema = kcu.constraint_schema
       WHERE tc.constraint_type = 'UNIQUE'
         AND tc.constraint_schema = current_schema()`,
      { type: QueryTypes.SELECT }
    );
    console.log('\nVerificação das associações 1:1:');
    for (const [tabela, coluna] of [['perfil_empresa', 'empresaId'], ['usuario', 'empresaId']]) {
      const existe = unicas.some((item) => item.table_name === tabela && item.column_name === coluna);
      if (existe) console.log(`✓ ${tabela}.${coluna} é único`);
      else {
        console.error(`✗ Restrição UNIQUE ausente: ${tabela}.${coluna}`);
        falhas++;
      }
    }

    if (falhas) {
      console.error(`\nSchema incompleto: ${falhas} verificação(ões) falharam.`);
      process.exitCode = 1;
    } else {
      console.log('\n✓ Estrutura mínima do Novacody encontrada no banco remoto.');
    }
  } catch (erro) {
    console.error('Falha ao verificar o banco:', erro.message);
    process.exitCode = 1;
  } finally {
    await sequelize.close();
  }
}

verificarSchema();
