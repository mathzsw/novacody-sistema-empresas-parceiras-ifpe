require('dotenv').config();
const app = require('./app');
const sequelize = require('./config/bd');
require('./models');

const PORT = Number(process.env.PORT) || 3000;

async function iniciarServidor() {
  try {
    await sequelize.authenticate();

    if (process.env.NODE_ENV !== 'production') {
      await sequelize.sync();
    }

    console.log('Banco conectado:', sequelize.getDialect());

    if (process.env.NODE_ENV === 'production') {
      console.log('Sincronização automática desativada em produção. Utilize migrations.');
    } else {
      console.log('Modelos sincronizados para desenvolvimento.');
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
