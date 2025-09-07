# Bank Customer Management

A staff-facing banking web application: sign in, register customers, search them and switch them between active and passive.

## Stack
- Frontend: React, Material UI, AG Grid
- Backend: Node.js, Express
- Database: PostgreSQL
- Authentication: JWT with bcrypt password hashes

## What it does
- Staff sign-in and sign-out (tokens expire and are revoked on logout)
- Customer registration, lookup by national ID, active/passive status
- Account and deposit/withdraw endpoints (API only, no screens yet). Money movements run in one database transaction with a row lock and an ownership check.

## Running it
1. Create the database: `psql -U postgres -f server/scripts.sql`
2. Copy `.env.example` to `.env` and `server/.env.example` to `server/.env`, then set a long random `SECRET`.
3. Backend: `cd server`, `npm install`, `node create-user.js <11-digit id> <password> <name> <surname> <email>`, `npm start`
4. Frontend (project root): `npm install`, `npx react-scripts start`
