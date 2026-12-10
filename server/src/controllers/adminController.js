const { pool } = require('../config/db');
const { asyncHandler } = require('../middleware/errorHandler');

const getDashboardStats = asyncHandler(async (req, res) => {
  const [[salesRow]] = await pool.execute(
    "SELECT COALESCE(SUM(total_amount), 0) AS totalSales FROM orders WHERE status != 'Cancelled'"
  );
  const [[ordersRow]] = await pool.execute('SELECT COUNT(*) AS totalOrders FROM orders');
  const [[productsRow]] = await pool.execute('SELECT COUNT(*) AS totalProducts FROM products');
  const [[usersRow]] = await pool.execute('SELECT COUNT(*) AS totalUsers FROM users');

  const [statusRows] = await pool.execute(
    'SELECT status, COUNT(*) AS count FROM orders GROUP BY status'
  );

  const [lowStockProducts] = await pool.execute(`
    SELECT p.id, p.name, p.stock, p.price, p.image_url, c.name AS category_name
    FROM products p
    INNER JOIN categories c ON c.id = p.category_id
    WHERE p.stock <= 15
    ORDER BY p.stock ASC, p.id ASC
    LIMIT 6
  `);

  const [recentOrders] = await pool.execute(`
    SELECT id, customer_name, customer_email, total_amount, status, created_at
    FROM orders
    ORDER BY created_at DESC, id DESC
    LIMIT 6
  `);

  res.json({
    stats: {
      totalSales: Number(salesRow.totalSales || 0),
      totalOrders: Number(ordersRow.totalOrders || 0),
      totalProducts: Number(productsRow.totalProducts || 0),
      totalUsers: Number(usersRow.totalUsers || 0),
    },
    ordersByStatus: statusRows,
    lowStockProducts,
    recentOrders,
  });
});

const getAllUsers = asyncHandler(async (req, res) => {
  const [users] = await pool.execute(`
    SELECT
      u.id,
      u.name,
      u.email,
      u.role,
      u.created_at,
      COUNT(o.id) AS order_count,
      COALESCE(SUM(CASE WHEN o.status != 'Cancelled' THEN o.total_amount ELSE 0 END), 0) AS total_spent
    FROM users u
    LEFT JOIN orders o ON o.user_id = u.id
    GROUP BY u.id
    ORDER BY u.created_at DESC, u.id DESC
  `);

  res.json({ users });
});

module.exports = {
  getDashboardStats,
  getAllUsers,
};
