const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const express = require('express');
const cors = require('cors');
const authMiddleware = require('./middleware/auth');

if (!process.env.SECRET) {
  throw new Error('SECRET is not set. Copy server/.env.example to server/.env.');
}

const app = express();
app.use(express.json());
app.use(cors({ origin: process.env.CORS_ORIGIN || 'http://localhost:3000' }));

app.use('/api/auth', require('./routes/auth'));
// Customer data is personal data: every route below needs a signed-in staff member.
app.use('/api/musteri', authMiddleware, require('./routes/customer'));
app.use('/api/newcustomer', authMiddleware, require('./routes/newCustomer'));
app.use('/api/accounts', authMiddleware, require('./routes/account'));
app.use('/api/transactions', authMiddleware, require('./routes/transactions'));

if (require.main === module) {
  const PORT = process.env.PORT || 5005;
  app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
}

module.exports = app;
