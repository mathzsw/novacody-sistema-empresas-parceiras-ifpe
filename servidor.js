require('dotenv').config();
const app = require('./app');
const sequelize = require('./config/bd');
require('./models');

const PORT = Number(process.env.PORT) || 3000;

async function iniciarServidor() {
  try {
    await sequelize.authenticate();

    const sincronizarSQLite = sequelize.getDialect() === 'sqlite' && process.env.NODE_ENV !== 'production';

    if (sincronizarSQLite) {
      await sequelize.sync();
    }

    console.log('Banco conectado:', sequelize.getDialect());

    if (sincronizarSQLite) {
      console.log('Modelos SQLite sincronizados para desenvolvimento.');
    } else {
      console.log('Sincronização automática desativada. Utilize migrations para alterações no esquema.');
    }

    app.listen(PORT, () => {
      console.log('Novacody disponível em http://localhost:' + PORT);
    });
  } catch (erro) {
    console.error('Não foi possível iniciar o Novacody:', erro);
    process.exit(1);
  }
}

iniciarServidor();
