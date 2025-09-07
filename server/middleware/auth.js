const jwt = require('jsonwebtoken');
const { pool } = require('../db/connect');

const authMiddleware = async function (req, res, next) {
  const header = req.header('Authorization') || '';
  if (!header.startsWith('Bearer ')) {
    return res.status(401).send({ auth_error: 'No token provided or invalid format.' });
  }
  const token = header.slice('Bearer '.length);

  try {
    const { userid } = jwt.verify(token, process.env.SECRET);
    // A token that was removed by logout is no longer accepted.
    const result = await pool.query(
      `SELECT u.userid, u.first_name, u.last_name, u.personel_id
         FROM bank_user u JOIN tokens t ON t.userid = u.userid
        WHERE u.userid = $1 AND t.access_token = $2`,
      [userid, token]
    );
    if (!result.rows[0]) {
      return res.status(401).send({ auth_error: 'User not found or session ended.' });
    }
    req.user = result.rows[0];
    req.token = token;
    next();
  } catch (error) {
    console.error('Authentication error:', error.message);
    res.status(401).send({ auth_error: 'Authentication failed.' });
  }
};

module.exports = authMiddleware;
