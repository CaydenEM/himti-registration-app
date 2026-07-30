require("dotenv").config();

const { pool } = require("../config/database");

async function testConnection() {
  try {
    const result = await pool.query(
      `
      SELECT
        current_database() AS database_name,
        CURRENT_TIMESTAMP AS connected_at
      `
    );

    console.log(
      "PostgreSQL connected successfully."
    );

    console.table(result.rows);
  } catch (error) {
    console.error(
      "Database connection failed:"
    );

    console.error(error.message);

    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

testConnection();