# Laundry Manager — Order & Collection Management System

Full-stack web application for small laundry shops to manage customer intake, clothing items, wash stages (`Received`, `Washing`, `Ready`, `Collected`), overdue tracking, collections, and pricing.

## Tech Stack

- **Frontend:** React 19, React Router 7, Tailwind CSS 4, Vite
- **Backend:** Node.js (ESM), Express 5, Multer, JWT HTTP-only cookies, `bcryptjs`
- **Database:** PostgreSQL (`pg`)
- **Timezone:** `Asia/Kathmandu` for today, collection, and overdue date logic

## Prerequisites

- Node.js 20+
- PostgreSQL 15+

## Setup

### 1. Backend

```bash
cd backend
npm install
```

Create `backend/.env` with your local PostgreSQL and JWT settings:

```env
PORT=8000
NODE_ENV=development
DB_HOST=localhost
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=<your-db-password>
DB_NAME=laundry_manager_db
JWT_SECRET=<your-long-random-secret>
JWT_EXPIRES_IN=1d
CLIENT_URL=http://localhost:5173
```

Start the backend server (tables and default clothing prices initialize automatically):

```bash
npm run dev
```

*(Optional)* Seed sample accounts, prices, and orders:

```bash
npm run seed
```

### 2. Frontend

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`. Vite proxies `/api/*` requests to `http://localhost:8000`.

## Running Tests (`node --test`)

### Unit Tests (No Database Required)

Backend unit tests (Nepali phone validation, `Asia/Kathmandu` date boundaries, order item validation, Owner-only delete RBAC):

```bash
cd backend
npm test
```

Frontend unit tests (`Asia/Kathmandu` overdue/midnight boundary helpers and form validators):

```bash
cd frontend
npm test
```

### Database Integration Tests (Separate Test DB Only)

Database tests refuse to run against `laundry_manager_db` and verify `SELECT current_database()` before any write. Create the separate test database once:

```bash
createdb -h localhost -p 5432 -U postgres laundry_manager_test
```

Run database integration tests or all backend tests:

```bash
cd backend
npm run test:db
npm run test:all
```

### Lint & Build

```bash
cd frontend
npm run lint
npm run build
```

## API Collection

Import `postman_collection.json` into Postman, set `baseUrl` (`http://localhost:8000`), and enter a test account password where `<your-password>` appears.
