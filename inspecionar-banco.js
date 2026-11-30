const sqlite3 = require("sqlite3").verbose();

const db = new sqlite3.Database("database-antigo.sqlite");

db.all(
  "SELECT name, sql FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'",
  (error, tables) => {
    if (error) {
      console.error(error);
      db.close();
      process.exitCode = 1;
      return;
    }

    console.log("\n=== ESTRUTURA DO BANCO ===");
    console.log(JSON.stringify(tables, null, 2));

    db.all("SELECT * FROM empresa", (error, companies) => {
      if (error) {
        console.error("\nErro ao consultar empresas:", error.message);
        db.close();
        process.exitCode = 1;
        return;
      }

      console.log("\n=== EMPRESAS CADASTRADAS ===");
      console.log(JSON.stringify(companies, null, 2));

      db.close();
    });
  }
);
