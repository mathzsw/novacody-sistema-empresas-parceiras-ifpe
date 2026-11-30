'use strict';

/**
 * Baseline do schema Novacody já existente no Supabase.
 *
 * As tabelas e os relacionamentos foram criados antes do controle de
 * migrations do Sequelize. Por isso, esta migration intencionalmente não
 * cria, altera ou remove estruturas: sua execução apenas registra o marco
 * inicial na tabela SequelizeMeta.
 *
 * Não adicionar createTable/dropTable aqui. Alterações futuras devem ser
 * registradas em novas migrations incrementais.
 */
module.exports = {
  async up() {
    // Schema existente: nenhuma operação DDL necessária.
  },

  async down() {
    // Baseline não reversível: não remover tabelas existentes.
  }
};
