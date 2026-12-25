# Laundry Manager Backend

Node.js + Express 5 + PostgreSQL backend for **Laundry Manager: Laundry Order and Collection Management System**, built in the same architecture and style as `39A_Web_NishantDangaura/backend`.

## Tech Stack

- **Runtime**: Node.js (ESM)
- **Framework**: Express 5
- **Database**: PostgreSQL (`pg`)
- **Authentication**: JWT stored in `httpOnly` cookies (`jsonwebtoken`, `cookie-parser`, `bcryptjs`) with `Bearer` token fallback

## Setup

1. Copy `.env.example` to `.env` (or edit the existing `.env`) with your PostgreSQL credentials:

   ```bash
   cp .env.example .env
   ```

2. Install dependencies (already present if copied, or run):

   ```bash
   npm install
   ```

3. Seed sample users, clothing prices, customers, and orders (optional):

   ```bash
   npm run seed
   ```

   Seeded demo accounts use the password configured in `src/scripts/seed.js`:
   - **Shop Owner**: `owner@laundrymanager.com`
   - **Shop Staff**: `bikash@laundrymanager.com`

4. Start the server:

   ```bash
   npm run dev
   ```

## Running Tests

- Unit tests (no database required): `npm test`
- Database integration tests (requires `laundry_manager_test`; refuses `laundry_manager_db`): `npm run test:db`
- All backend tests: `npm run test:all`

## Database Schema (ERD)

- `users` (`id`, `name`, `email`, `password_hash`, `role` [`owner` | `staff`], `shift`, `created_at`)
- `customers` (`customer_id`, `full_name`, `phone`, `address`, `created_at`)
- `clothing_types` (`type_id`, `type_name`, `price_per_item`, `created_at`)
- `laundry_orders` (`order_id`, `order_code`, `customer_id`, `created_by`, `order_date`, `collection_date`, `status` [`Received` | `Washing` | `Ready` | `Collected`], `rack_location`, `total_amount`, `collected_at`, `created_at`, `updated_at`)
- `order_items` (`item_id`, `order_id`, `type_id`, `quantity`, `colour`, `notes`, `unit_price`, `subtotal`)

## API Endpoints

### Health & Info
- `GET /` — Health greeting
- `GET /api/health` — Server status
- `GET /api/about` — Project metadata

### Auth (`/api/auth`)
- `POST /api/auth/register` — Register staff or owner account
- `POST /api/auth/login` — Login and set `token` cookie
- `POST /api/auth/logout` — Clear auth cookie
- `GET /api/auth/me` — Get current logged-in user (Protected)

### Dashboard (`/api/dashboard`)
- `GET /api/dashboard` — Workload counts (`totalActive`, `received`, `washing`, `ready`, `collected`, `overdue`, `dueToday`, revenue) & `recentActiveBatches` (Protected)

### Customers (`/api/customers`)
- `GET /api/customers?search=` — List/search customers with order counts (Protected)
- `GET /api/customers/:id` — Get customer by ID (Protected)
- `POST /api/customers` — Create customer (Protected)
- `PUT /api/customers/:id` — Update customer (Protected)
- `DELETE /api/customers/:id` — Delete customer (Protected)

### Clothing Types & Pricing (`/api/clothing-types`)
- `GET /api/clothing-types` — List all clothing types & prices (Protected)
- `GET /api/clothing-types/:id` — Get clothing type by ID (Protected)
- `POST /api/clothing-types` — Add clothing type (Owner only)
- `PUT /api/clothing-types/:id` — Update clothing type/price (Owner only)
- `PATCH /api/clothing-types/:id` — Partially update clothing type/price (Owner only)
- `DELETE /api/clothing-types/:id` — Delete clothing type (Owner only)

### Laundry Orders & Collection (`/api/orders`)
- `GET /api/orders?search=&status=&date=&overdue=&page=&limit=` — Paginated, searchable, filterable order list (Protected)
- `GET /api/orders/collection?overdue=&search=` — Ready-for-collection queue sorted by `collection_date`, with overdue highlights and tab counts (Protected)
- `GET /api/orders/:id` — Get full order with customer & clothing items (accepts numeric `order_id` or `order_code` like `NL-101`) (Protected)
- `POST /api/orders` — Create order + clothing items in a transaction with automatic server-side subtotal & total calculation (Protected)
- `PUT /api/orders/:id` — Update order details/items (Protected)
- `PATCH /api/orders/:id/status` — Update order status (`Received`, `Washing`, `Ready`, `Collected`) (Protected)
- `PATCH /api/orders/:id/collection-date` — Update collection date (Protected)
- `PATCH /api/orders/:id/collect` — Mark order as `Collected` (Protected)
- `DELETE /api/orders/:id` — Delete order (Owner only)
