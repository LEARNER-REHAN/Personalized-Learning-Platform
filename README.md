# Personalized Learning and Competency Assessment Platform

Complete starter project: React + Vite frontend, Node.js + Express backend, and MySQL database.

## Requirements
- Node.js 20+
- MySQL 8+
- npm

## 1. Database setup
Open MySQL Workbench and execute `server/sql/schema.sql`. It creates the `Learning` database and its tables using `IF NOT EXISTS` (it does not drop existing tables).

Recommended: create a dedicated DB user in Workbench (choose your own strong password):
```sql
CREATE USER IF NOT EXISTS 'learning_app'@'localhost' IDENTIFIED BY 'Choose_A_Strong_Password';
GRANT ALL PRIVILEGES ON Learning.* TO 'learning_app'@'localhost';
```

## 2. Configure and start backend
```bash
cd server
cp .env.example .env
```
Edit `server/.env` with your local DB credentials and a JWT secret of at least 32 characters:
```env
PORT=5001
NODE_ENV=development
DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=learning_app
DB_PASSWORD=YOUR_NEW_MYSQL_PASSWORD
DB_NAME=Learning
JWT_SECRET=use_a_long_random_secret_at_least_32_chars
CLIENT_ORIGIN=http://localhost:5173
```
Then:
```bash
npm install
npm run check-db
npm run seed
npm run dev
```
Backend health check: `http://localhost:5001/api/health`

## 3. Start frontend in a second terminal
From the project root:
```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```
Open the URL Vite prints (normally `http://localhost:5173`).

## Features included
- Student registration/login using JWT and bcrypt
- Topic catalogue and sample quizzes
- Quiz submission with server-side scoring
- Competency progress and assessment history
- Learning materials list
- Light/dark theme
- Responsive dashboard UI

## API overview
- `GET /api/health`
- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/auth/me` (Bearer token)
- `GET /api/topics`
- `GET /api/topics/me/progress` (Bearer token)
- `GET /api/topics/:id/questions` (Bearer token)
- `POST /api/topics/:id/submit` (Bearer token)
- `GET /api/materials?topic_id=1`
- `GET /api/assessments/me` (Bearer token)

## Notes
- Public registration creates student accounts only. Faculty/admin routes require roles assigned by a trusted administrator.
- This is a functional starter project, not a production-hardened deployment. Add rate limiting, HTTPS, stricter validation, and deployment secrets before production use.
