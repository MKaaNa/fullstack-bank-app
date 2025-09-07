const jwt = require('jsonwebtoken');

process.env.SECRET = 'test-secret-key-for-unit-tests';

const authMiddleware = require('../middleware/auth');
const { generateAuthToken, validateUser } = require('../utils/common');

jest.mock('../db/connect', () => {
  const query = jest.fn();
  return { pool: { query } };
});

const { pool } = require('../db/connect');

describe('Auth Middleware', () => {
  let req, res, next;

  beforeEach(() => {
    req = { header: jest.fn() };
    res = { status: jest.fn().mockReturnThis(), send: jest.fn() };
    next = jest.fn();
  });

  test('rejects request without Authorization header', async () => {
    req.header.mockReturnValue('');
    await authMiddleware(req, res, next);
    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });

  test('rejects request with invalid token format', async () => {
    req.header.mockReturnValue('InvalidToken');
    await authMiddleware(req, res, next);
    expect(res.status).toHaveBeenCalledWith(401);
  });

  test('rejects expired token', async () => {
    const token = jwt.sign({ userid: 1 }, process.env.SECRET, { expiresIn: '-1s' });
    req.header.mockReturnValue(`Bearer ${token}`);
    await authMiddleware(req, res, next);
    expect(res.status).toHaveBeenCalledWith(401);
  });

  test('rejects valid token not found in database', async () => {
    const token = jwt.sign({ userid: 1 }, process.env.SECRET, { expiresIn: '1h' });
    req.header.mockReturnValue(`Bearer ${token}`);
    pool.query.mockResolvedValue({ rows: [] });
    await authMiddleware(req, res, next);
    expect(res.status).toHaveBeenCalledWith(401);
  });

  test('passes with valid token and matching database record', async () => {
    const user = { userid: 1, first_name: 'Test', last_name: 'User', personel_id: 'P001' };
    const token = jwt.sign({ userid: 1 }, process.env.SECRET, { expiresIn: '1h' });
    req.header.mockReturnValue(`Bearer ${token}`);
    pool.query.mockResolvedValue({ rows: [user] });
    await authMiddleware(req, res, next);
    expect(next).toHaveBeenCalled();
    expect(req.user).toEqual(user);
    expect(req.token).toBe(token);
  });
});

describe('generateAuthToken', () => {
  test('generates a valid JWT with userid and personel_id', async () => {
    const token = await generateAuthToken({ userid: 5, personel_id: 'P005' });
    const decoded = jwt.verify(token, process.env.SECRET);
    expect(decoded.userid).toBe(5);
    expect(decoded.personel_id).toBe('P005');
  });

  test('token expires in 8 hours', async () => {
    const token = await generateAuthToken({ userid: 1, personel_id: 'P001' });
    const decoded = jwt.verify(token, process.env.SECRET);
    const diff = decoded.exp - decoded.iat;
    expect(diff).toBe(8 * 60 * 60);
  });
});
