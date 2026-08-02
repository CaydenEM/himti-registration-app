const fs = require('fs');
const path = require('path');
const { pool } = require('../src/config/database');

async function runSeeds() {
  let client;
  try {
    client = await pool.connect();
    const seedsDir = path.join(__dirname, '../src/database/seeds');
    const files = fs.readdirSync(seedsDir).filter(f => f.endsWith('.js')).sort();

    for (const file of files) {
      console.log(`running seed: ${file}`);
      const seedModule = require(path.join(seedsDir, file));
      await seedModule.seed(client);
      console.log(`seed completed: ${file}`);
    }

    console.log('all seeds ran successfully.');
  } catch (error) {
    if (error.code === '28P01') {
      console.error('Seed failed: PostgreSQL rejected the username/password in DATABASE_URL.');
    } else {
      console.error('Seed failed:', error.message);
    }
    process.exitCode = 1;
  } finally {
    if (client) client.release();
    await pool.end();
  }
}

runSeeds();
