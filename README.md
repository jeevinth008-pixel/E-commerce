# ShopEase — Full-Stack E-Commerce Web Application

ShopEase is a full-stack e-commerce web application built with **React + Vite**, **Node.js + Express**, **MySQL**, **JWT + bcrypt**, and **Lucide React**. It includes a responsive customer storefront, persistent cart and Cash on Delivery checkout, real-time order tracking, and a protected role-based Admin Dashboard.

---

## Features

### Storefront & Customer Experience
- **Authentication:** Secure user registration (name, email, password), login, JWT session persistence, and logout. Public registration always assigns the `user` role.
- **Catalog & Discovery:** Promotional hero banner, category filtering, keyword search, price sorting (newest, low-to-high, high-to-low, A–Z), and product detail pages with live stock counts.
- **Shopping Cart:** Database-backed per-user cart with quantity adjustments, item removal, and live subtotal calculation.
- **Checkout & Orders:** Customer & delivery address validation, Cash on Delivery checkout, atomic stock deduction inside MySQL transactions, order history, cancellation of `Pending` orders (with stock restoration), and a visual 4-stage order tracker (`Pending`, `Confirmed`, `Shipped`, `Delivered`, `Cancelled`).

### Admin Dashboard (`/admin`)
- **Role-Protected Workspace:** Enforced by both JWT authentication and `admin` role middleware.
- **Analytics Overview:** Live total sales (excluding cancelled orders), total orders, total products, registered user count, recent orders, and low-stock alerts.
- **Product Management:** Create, edit, and delete products with category assignment, pricing, stock quantities, featured flags, image URLs, or direct image file upload (`POST /api/products/upload`).
- **Category Management:** Create, edit, and delete product categories.
- **Order Management:** Filter orders by status, inspect full shipping/item details, and update order statuses (cancelling an order automatically restores product stock).
- **User Directory:** View registered users, roles, order counts, and total spend.

---

## Project Structure

```text
Ecommerse/
├── client/                     # React + Vite frontend
│   ├── public/products/        # Local SVG product artwork
│   ├── src/
│   │   ├── api/                # Fetch API wrapper & helpers
│   │   ├── components/         # Navbar, Footer, ProductCard, ProtectedRoute, OrderStatusTracker, admin/*
│   │   ├── context/            # AuthContext, CartContext, ToastContext
│   │   ├── pages/              # Home, Products, ProductDetail, Cart, Checkout, Orders, Login, Register, AdminDashboard
│   │   └── styles/             # Responsive CSS design system
│   ├── .env
│   ├── package.json
│   └── vite.config.js
├── server/                     # Node.js + Express backend
│   ├── scripts/
│   │   └── createAdmin.js      # Secure CLI script to create/promote Admin accounts
│   ├── src/
│   │   ├── config/             # MySQL connection pool
│   │   ├── controllers/        # Auth, Category, Product, Cart, Order, Admin controllers
│   │   ├── middleware/         # JWT auth, role guard, Multer upload, error handler
│   │   ├── routes/             # Express REST API routes
│   │   ├── utils/              # Validation & slug helpers
│   │   ├── app.js
│   │   └── server.js
│   ├── uploads/                # Uploaded product images
│   ├── .env
│   └── package.json
├── database.sql                # MySQL schema (shopease_db) + initial seed categories & products
├── .env.example                # Environment variable template
├── .gitignore
└── README.md
```

---

## Prerequisites

- **Node.js** v18+ and **npm**
- **MySQL** 8.0+ or MariaDB (e.g., MySQL Server or XAMPP MySQL)

---

## Setup & Installation

### 1. Database Setup
Import `database.sql` into your MySQL server to create `shopease_db`, all normalized tables (`users`, `categories`, `products`, `cart_items`, `orders`, `order_items`), and initial seed categories/products:

```bash
mysql -u root -p < database.sql
```

*(On Windows PowerShell with XAMPP MySQL:)*
```powershell
Get-Content "database.sql" -Raw | & "C:\xampp\mysql\bin\mysql.exe" -u root
```

### 2. Environment Variables
Create `server/.env` and `client/.env` using the placeholders in `.env.example`:

**`server/.env`**
```env
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:5173

DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=shopease_db

JWT_SECRET=replace_with_a_long_random_secret_key
JWT_EXPIRES_IN=7d
```

**`client/.env`**
```env
VITE_API_URL=http://localhost:5000/api
```

### 3. Install Dependencies
```bash
cd server
npm install

cd ../client
npm install
```

### 4. Create the First Admin Account (Secure CLI)
Public registration never creates Admin accounts. Use the CLI script to securely create or promote your first Admin account:

```bash
cd server
npm run create-admin -- --name="ShopEase Admin" --email="admin@shopease.com" --password="YourStrongPassword123!"
```

You can also run `npm run create-admin` without flags for an interactive prompt.

---

## Running the Application

Start the backend API server (port `5000`):
```bash
cd server
npm run dev
```

In a separate terminal, start the frontend Vite dev server (port `5173`):
```bash
cd client
npm run dev
```

Open `http://localhost:5173` in your browser.

---

## REST API Endpoints

| Domain | Endpoints | Auth |
| --- | --- | --- |
| Health | `GET /api/health` | Public |
| Auth | `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me` | Public / JWT |
| Categories | `GET /api/categories`, `POST /api/categories`, `PUT /api/categories/:id`, `DELETE /api/categories/:id` | Public read / Admin write |
| Products | `GET /api/products`, `GET /api/products/:id`, `POST /api/products`, `POST /api/products/upload`, `PUT /api/products/:id`, `DELETE /api/products/:id` | Public read / Admin write |
| Cart | `GET /api/cart`, `POST /api/cart`, `PUT /api/cart/:itemId`, `DELETE /api/cart/:itemId`, `DELETE /api/cart/clear` | Authenticated User (owner-scoped) |
| Orders | `POST /api/orders`, `GET /api/orders`, `GET /api/orders/:id`, `PATCH /api/orders/:id/cancel` | Authenticated User (owner-scoped) |
| Admin | `GET /api/admin/stats`, `GET /api/admin/users`, `GET /api/admin/orders`, `PATCH /api/admin/orders/:id/status` | Admin Only |
