const path = require('node:path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const { Sequelize } = require('sequelize');

const databaseUrl = process.env.DATABASE_URL?.trim();

if (!databaseUrl) {
  throw new Error('DATABASE_URL não configurada. Configure a connection string PostgreSQL do Supabase no arquivo .env.');
}

const usarSSL = process.env.DATABASE_SSL !== 'false';

const sequelize = new Sequelize(databaseUrl, {
  dialect: 'postgres',
  ...(usarSSL ? {
    dialectOptions: {
      ssl: {
        require: true,
        rejectUnauthorized: false
      }
    }
  } : {}),
  logging: false
});

module.exports = sequelize;
