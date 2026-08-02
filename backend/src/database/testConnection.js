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

    if (error.code === '28P01') {
      console.error('PostgreSQL rejected the username/password in DATABASE_URL.');
    } else if (error.message.includes('password must be a string')) {
      console.error('DATABASE_URL must include a valid PostgreSQL username and password.');
    } else {
      console.error(error.message);
    }

    process.exitCode = 1;
  } finally {
    process.exit(process.exitCode || 0);
  }
}

testConnection();
