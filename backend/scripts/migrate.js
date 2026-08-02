const fs = require('fs');
const path = require('path');
const { pool } = require('../src/config/database');

async function runMigrations() {
  let client;
  try {
    client = await pool.connect();
    await client.query('BEGIN');
    
    // init migrations table
    await client.query(`
      CREATE TABLE IF NOT EXISTS migrations (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL UNIQUE,
        executed_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
      );
    `);

    const migrationsDir = path.join(__dirname, '../src/database/migrations');
    const files = fs.readdirSync(migrationsDir).filter(f => f.endsWith('.sql')).sort();

    for (const file of files) {
      const { rows } = await client.query('SELECT name FROM migrations WHERE name = $1', [file]);
      if (rows.length === 0) {
        console.log(`running migration: ${file}`);
        const sql = fs.readFileSync(path.join(migrationsDir, file), 'utf8');
        await client.query(sql);
        await client.query('INSERT INTO migrations (name) VALUES ($1)', [file]);
        console.log(`migration completed: ${file}`);
      } else {
        console.log(`skipping already executed migration: ${file}`);
      }
    }

    await client.query('COMMIT');
    console.log('all migrations ran successfully.');
  } catch (error) {
    if (client) await client.query('ROLLBACK');
    if (error.code === '28P01') {
      console.error('Migration failed: PostgreSQL rejected the username/password in DATABASE_URL.');
    } else {
      console.error('Migration failed:', error.message);
    }
    process.exitCode = 1;
  } finally {
    if (client) client.release();
    await pool.end();
  }
}

runMigrations();
