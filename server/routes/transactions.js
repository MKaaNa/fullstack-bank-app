const express = require('express');
const { getClient } = require('../db/connect');
const Router = express.Router();

class RequestError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

// Moves money on one of the signed-in user's own accounts inside a single transaction.
const move = (sign, column) => async (req, res) => {
  const amount = req.body[column];
  if (!Number.isInteger(amount) || amount <= 0) {
    return res.status(400).send({ error: 'Amount must be a positive whole number.' });
  }

  let client;
  try {
    client = await getClient();
    await client.query('begin');
    // FOR UPDATE locks the row, so two parallel requests cannot spend the same balance.
    const result = await client.query(
      'select total_balance from account where account_id=$1 and userid=$2 for update',
      [req.params.id, req.user.userid]
    );
    if (!result.rows[0]) throw new RequestError(404, 'Account not found.');

    const balance = Number(result.rows[0].total_balance) + sign * amount;
    if (balance < 0) throw new RequestError(400, "You don't have enough balance in your account");

    await client.query(
      `insert into transactions(transaction_date, ${column}, account_id, balance) values(now(),$1,$2,$3)`,
      [amount, req.params.id, balance]
    );
    await client.query('update account set total_balance=$1 where account_id=$2', [balance, req.params.id]);
    await client.query('commit');
    res.send({ balance });
  } catch (error) {
    if (client) await client.query('rollback');
    if (error instanceof RequestError) return res.status(error.status).send({ error: error.message });
    console.error('Transaction error:', error.message);
    res.status(500).send({ error: 'The transaction could not be completed.' });
  } finally {
    if (client) client.release();
  }
};

Router.post('/deposit/:id', move(1, 'deposit_amount'));
Router.post('/withdraw/:id', move(-1, 'withdraw_amount'));

module.exports = Router;
