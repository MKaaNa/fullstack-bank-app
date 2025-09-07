const { Pool } = require('pg');

// Connection settings come from the environment (see .env.example).
const pool = new Pool({
  user: process.env.PGUSER || 'postgres',
  password: process.env.PGPASSWORD || '',
  host: process.env.PGHOST || 'localhost',
  port: Number(process.env.PGPORT) || 5432,
  database: process.env.PGDATABASE || 'bank_account'
});

// A dedicated client is needed so that begin/commit run on the same connection.
const getClient = () => pool.connect();

module.exports = { pool, getClient };
