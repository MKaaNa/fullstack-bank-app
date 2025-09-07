const express = require('express');

process.env.SECRET = 'test-secret-key-for-unit-tests';

const jwt = require('jsonwebtoken');

const mockClient = {
  query: jest.fn(),
  release: jest.fn()
};

jest.mock('../db/connect', () => ({
  pool: { query: jest.fn() },
  getClient: jest.fn(() => Promise.resolve(mockClient))
}));

const transactionsRouter = require('../routes/transactions');

const app = express();
app.use(express.json());
app.use('/transactions', (req, res, next) => {
  req.user = { userid: 1, personel_id: 'P001' };
  req.token = 'mock-token';
  next();
}, transactionsRouter);

const request = require('supertest');

describe('POST /transactions/deposit/:id', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('rejects non-integer amount', async () => {
    const res = await request(app)
      .post('/transactions/deposit/1')
      .send({ deposit_amount: 10.5 });
    expect(res.status).toBe(400);
  });

  test('rejects negative amount', async () => {
    const res = await request(app)
      .post('/transactions/deposit/1')
      .send({ deposit_amount: -100 });
    expect(res.status).toBe(400);
  });

  test('rejects zero amount', async () => {
    const res = await request(app)
      .post('/transactions/deposit/1')
      .send({ deposit_amount: 0 });
    expect(res.status).toBe(400);
  });

  test('returns 404 when account not found', async () => {
    mockClient.query
      .mockResolvedValueOnce() // begin
      .mockResolvedValueOnce({ rows: [] }); // select for update
    const res = await request(app)
      .post('/transactions/deposit/999')
      .send({ deposit_amount: 100 });
    expect(res.status).toBe(404);
  });

  test('deposits successfully and returns new balance', async () => {
    mockClient.query
      .mockResolvedValueOnce() // begin
      .mockResolvedValueOnce({ rows: [{ total_balance: '500' }] }) // select for update
      .mockResolvedValueOnce() // insert
      .mockResolvedValueOnce() // update
      .mockResolvedValueOnce(); // commit
    const res = await request(app)
      .post('/transactions/deposit/1')
      .send({ deposit_amount: 200 });
    expect(res.status).toBe(200);
    expect(res.body.balance).toBe(700);
  });
});

describe('POST /transactions/withdraw/:id', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('rejects withdrawal exceeding balance', async () => {
    mockClient.query
      .mockResolvedValueOnce() // begin
      .mockResolvedValueOnce({ rows: [{ total_balance: '100' }] }); // select for update
    const res = await request(app)
      .post('/transactions/withdraw/1')
      .send({ withdraw_amount: 200 });
    expect(res.status).toBe(400);
  });

  test('withdraws successfully', async () => {
    mockClient.query
      .mockResolvedValueOnce() // begin
      .mockResolvedValueOnce({ rows: [{ total_balance: '500' }] }) // select for update
      .mockResolvedValueOnce() // insert
      .mockResolvedValueOnce() // update
      .mockResolvedValueOnce(); // commit
    const res = await request(app)
      .post('/transactions/withdraw/1')
      .send({ withdraw_amount: 200 });
    expect(res.status).toBe(200);
    expect(res.body.balance).toBe(300);
  });

  test('rolls back on database error', async () => {
    mockClient.query
      .mockResolvedValueOnce() // begin
      .mockResolvedValueOnce({ rows: [{ total_balance: '500' }] }) // select for update
      .mockRejectedValueOnce(new Error('DB error')); // insert fails
    const res = await request(app)
      .post('/transactions/withdraw/1')
      .send({ withdraw_amount: 100 });
    expect(res.status).toBe(500);
    expect(mockClient.query).toHaveBeenCalledWith('rollback');
    expect(mockClient.release).toHaveBeenCalled();
  });
});
