const path = require('node:path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const { Sequelize } = require('sequelize');

const databaseUrl = process.env.DATABASE_URL?.trim();
const usarPostgres = Boolean(databaseUrl);

if (process.env.NODE_ENV === 'production' && !usarPostgres) {
  throw new Error('DATABASE_URL precisa estar configurada em produção.');
}

const opcoes = {
  logging: false
};

if (usarPostgres) {
  opcoes.dialect = 'postgres';
  opcoes.dialectOptions = process.env.DATABASE_SSL === 'true'
    ? { ssl: { require: true, rejectUnauthorized: false } }
    : {};
} else {
  opcoes.dialect = 'sqlite';
  opcoes.storage = path.resolve(__dirname, '../database.sqlite');
}

const sequelize = usarPostgres
  ? new Sequelize(databaseUrl, opcoes)
  : new Sequelize(opcoes);

module.exports = sequelize;
