require("dotenv").config();

const fs = require("fs");
const path = require("path");

const { pool } = require("../config/database");

async function runMigrations() {
  try {
    const migrationsFolder = path.join(
      __dirname,
      "migrations"
    );

    const migrationFiles = fs
      .readdirSync(migrationsFolder)
      .filter((file) => file.endsWith(".sql"))
      .sort();

    for (const file of migrationFiles) {
      const filePath = path.join(
        migrationsFolder,
        file
      );

      const sql = fs.readFileSync(
        filePath,
        "utf8"
      );

      console.log(`Running migration: ${file}`);

      await pool.query(sql);

      console.log(`Completed: ${file}`);
    }

    console.log(
      "All database migrations completed successfully."
    );
  } catch (error) {
    console.error(
      "Migration failed:",
      error.message
    );

    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

runMigrations();