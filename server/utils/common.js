const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { pool } = require('../db/connect');

const isInvalidField = (receivedFields, validFieldsToUpdate) =>
  receivedFields.some((field) => !validFieldsToUpdate.includes(field));

// Returns the user without the password hash, or null when the credentials do not match.
const validateUser = async (personelId, password) => {
  if (typeof personelId !== 'string' || typeof password !== 'string') return null;
  const result = await pool.query('SELECT * FROM bank_user WHERE personel_id = $1', [personelId]);
  const user = result.rows[0];
  if (!user || !(await bcrypt.compare(password, user.password))) return null;
  const { password: hash, ...safeUser } = user;
  return safeUser;
};

const generateAuthToken = async ({ userid, personel_id }) =>
  jwt.sign({ userid, personel_id }, process.env.SECRET, { expiresIn: '8h' });

module.exports = { isInvalidField, validateUser, generateAuthToken };
