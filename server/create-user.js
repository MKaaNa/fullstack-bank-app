// Usage: node create-user.js <personel_id> <password> <first_name> <last_name> <email>
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });
const bcrypt = require('bcryptjs');
const { pool } = require('./db/connect');

(async () => {
  const [personelId, password, firstName, lastName, email] = process.argv.slice(2);
  if (!email) throw new Error('Usage: node create-user.js <personel_id> <password> <first_name> <last_name> <email>');
  await pool.query(
    'INSERT INTO bank_user (personel_id, password, first_name, last_name, email) VALUES ($1,$2,$3,$4,$5)',
    [personelId, await bcrypt.hash(password, 10), firstName, lastName, email]
  );
  await pool.end();
})().catch((error) => { console.error(error.message); process.exit(1); });
