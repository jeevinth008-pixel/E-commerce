const { pool } = require('../config/db');
const { AppError, asyncHandler } = require('../middleware/errorHandler');
const { isValidEmail, parsePositiveInt, sanitizeText } = require('../utils/validation');

const VALID_STATUSES = ['Pending', 'Confirmed', 'Shipped', 'Delivered', 'Cancelled'];

async function attachOrderItems(orders, connection = pool) {
  if (orders.length === 0) return [];
  const orderIds = orders.map((o) => o.id);
  const placeholders = orderIds.map(() => '?').join(', ');

  const [items] = await connection.execute(
    `SELECT id, order_id, product_id, product_name, product_image, unit_price, quantity, subtotal
     FROM order_items
     WHERE order_id IN (${placeholders})
     ORDER BY id ASC`,
    orderIds
  );

  const itemsByOrder = new Map();
  for (const item of items) {
    if (!itemsByOrder.has(item.order_id)) {
      itemsByOrder.set(item.order_id, []);
    }
    itemsByOrder.get(item.order_id).push(item);
  }

  return orders.map((order) => ({
    ...order,
    items: itemsByOrder.get(order.id) || [],
  }));
}

const createOrder = asyncHandler(async (req, res) => {
  const customerName = sanitizeText(req.body.customer_name, 120);
  const customerEmail = sanitizeText(req.body.customer_email, 191).toLowerCase();
  const customerPhone = sanitizeText(req.body.customer_phone, 30);
  const shippingAddress = sanitizeText(req.body.shipping_address, 255);
  const city = sanitizeText(req.body.city, 100);
  const state = sanitizeText(req.body.state, 100);
  const postalCode = sanitizeText(req.body.postal_code, 30);
  const country = sanitizeText(req.body.country || 'India', 100) || 'India';

  if (customerName.length < 2) {
    throw new AppError('Full name is required for delivery.', 400);
  }
  if (!isValidEmail(customerEmail)) {
    throw new AppError('Valid email address is required.', 400);
  }
  if (customerPhone.length < 7) {
    throw new AppError('Valid phone number is required.', 400);
  }
  if (shippingAddress.length < 5 || city.length < 2 || state.length < 2 || postalCode.length < 3) {
    throw new AppError('Complete delivery address (street, city, state, postal code) is required.', 400);
  }

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    // Lock product rows referenced by the user's cart to prevent concurrent stock race conditions.
    const [cartRows] = await connection.execute(`
      SELECT
        ci.id AS cart_item_id,
        ci.product_id,
        ci.quantity,
        p.name AS product_name,
        p.image_url AS product_image,
        p.price,
        p.stock
      FROM cart_items ci
      INNER JOIN products p ON p.id = ci.product_id
      WHERE ci.user_id = ?
      FOR UPDATE
    `, [req.user.id]);

    if (cartRows.length === 0) {
      throw new AppError('Your cart is empty. Add items before placing an order.', 400);
    }

    let totalAmount = 0;
    const preparedItems = [];

    for (const item of cartRows) {
      const qty = Number(item.quantity);
      const stock = Number(item.stock);
      const price = Number(item.price);

      if (stock < qty) {
        throw new AppError(
          `Insufficient stock for "${item.product_name}". Available: ${stock}, requested: ${qty}.`,
          400
        );
      }

      const [stockUpdate] = await connection.execute(
        'UPDATE products SET stock = stock - ? WHERE id = ? AND stock >= ?',
        [qty, item.product_id, qty]
      );

      if (stockUpdate.affectedRows !== 1) {
        throw new AppError(`Failed to reserve stock for "${item.product_name}". Please try again.`, 409);
      }

      const subtotal = Number((price * qty).toFixed(2));
      totalAmount += subtotal;
      preparedItems.push({
        product_id: item.product_id,
        product_name: item.product_name,
        product_image: item.product_image,
        unit_price: price.toFixed(2),
        quantity: qty,
        subtotal: subtotal.toFixed(2),
      });
    }

    totalAmount = Number(totalAmount.toFixed(2));

    const [orderResult] = await connection.execute(
      `INSERT INTO orders (
        user_id, customer_name, customer_email, customer_phone,
        shipping_address, city, state, postal_code, country,
        payment_method, status, total_amount
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        req.user.id,
        customerName,
        customerEmail,
        customerPhone,
        shippingAddress,
        city,
        state,
        postalCode,
        country,
        'Cash on Delivery',
        'Pending',
        totalAmount.toFixed(2),
      ]
    );

    const orderId = orderResult.insertId;

    for (const item of preparedItems) {
      await connection.execute(
        `INSERT INTO order_items (
          order_id, product_id, product_name, product_image, unit_price, quantity, subtotal
        ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          orderId,
          item.product_id,
          item.product_name,
          item.product_image,
          item.unit_price,
          item.quantity,
          item.subtotal,
        ]
      );
    }

    await connection.execute('DELETE FROM cart_items WHERE user_id = ?', [req.user.id]);

    const [createdOrders] = await connection.execute('SELECT * FROM orders WHERE id = ?', [orderId]);
    const [fullOrder] = await attachOrderItems(createdOrders, connection);

    await connection.commit();

    res.status(201).json({
      message: 'Order placed successfully! Cash on Delivery confirmed.',
      order: fullOrder,
    });
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }
});

const getMyOrders = asyncHandler(async (req, res) => {
  const [orders] = await pool.execute(
    'SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC, id DESC',
    [req.user.id]
  );

  const enrichedOrders = await attachOrderItems(orders);
  res.json({ orders: enrichedOrders });
});

const getOrderById = asyncHandler(async (req, res) => {
  const orderId = parsePositiveInt(req.params.id);
  if (!orderId) {
    throw new AppError('Invalid order ID.', 400);
  }

  const [orders] = await pool.execute('SELECT * FROM orders WHERE id = ?', [orderId]);
  if (orders.length === 0) {
    throw new AppError('Order not found.', 404);
  }

  const order = orders[0];
  if (order.user_id !== req.user.id && req.user.role !== 'admin') {
    throw new AppError('Access denied. You do not have permission to view this order.', 403);
  }

  const [enriched] = await attachOrderItems([order]);
  res.json({ order: enriched });
});

const cancelMyOrder = asyncHandler(async (req, res) => {
  const orderId = parsePositiveInt(req.params.id);
  if (!orderId) {
    throw new AppError('Invalid order ID.', 400);
  }

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    const [orders] = await connection.execute(
      'SELECT * FROM orders WHERE id = ? FOR UPDATE',
      [orderId]
    );

    if (orders.length === 0) {
      throw new AppError('Order not found.', 404);
    }

    const order = orders[0];
    if (order.user_id !== req.user.id) {
      throw new AppError('Access denied. You can only cancel your own orders.', 403);
    }

    if (order.status !== 'Pending') {
      throw new AppError(`Only Pending orders can be cancelled (current status: ${order.status}).`, 400);
    }

    const [items] = await connection.execute(
      'SELECT product_id, quantity FROM order_items WHERE order_id = ?',
      [orderId]
    );

    for (const item of items) {
      if (item.product_id) {
        await connection.execute(
          'UPDATE products SET stock = stock + ? WHERE id = ?',
          [item.quantity, item.product_id]
        );
      }
    }

    await connection.execute(
      'UPDATE orders SET status = ? WHERE id = ?',
      ['Cancelled', orderId]
    );

    const [updatedOrders] = await connection.execute('SELECT * FROM orders WHERE id = ?', [orderId]);
    const [enriched] = await attachOrderItems(updatedOrders, connection);

    await connection.commit();
    res.json({ message: 'Order cancelled and stock restored.', order: enriched });
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }
});

const getAllOrders = asyncHandler(async (req, res) => {
  const statusFilter = sanitizeText(req.query.status || '', 30);
  const search = sanitizeText(req.query.search || '', 120);

  const conditions = [];
  const params = [];

  if (statusFilter && statusFilter !== 'all') {
    if (!VALID_STATUSES.includes(statusFilter)) {
      throw new AppError('Invalid status filter.', 400);
    }
    conditions.push('o.status = ?');
    params.push(statusFilter);
  }

  if (search) {
    conditions.push('(o.customer_name LIKE ? OR o.customer_email LIKE ? OR CAST(o.id AS CHAR) = ?)');
    params.push(`%${search}%`, `%${search}%`, search);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const [orders] = await pool.execute(`
    SELECT o.*, u.name AS account_name, u.email AS account_email
    FROM orders o
    INNER JOIN users u ON u.id = o.user_id
    ${whereClause}
    ORDER BY o.created_at DESC, o.id DESC
  `, params);

  const enrichedOrders = await attachOrderItems(orders);
  res.json({ orders: enrichedOrders });
});

const updateOrderStatus = asyncHandler(async (req, res) => {
  const orderId = parsePositiveInt(req.params.id);
  const nextStatus = sanitizeText(req.body.status, 30);

  if (!orderId) {
    throw new AppError('Invalid order ID.', 400);
  }
  if (!VALID_STATUSES.includes(nextStatus)) {
    throw new AppError(`Invalid order status. Allowed: ${VALID_STATUSES.join(', ')}.`, 400);
  }

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    const [orders] = await connection.execute('SELECT * FROM orders WHERE id = ? FOR UPDATE', [orderId]);
    if (orders.length === 0) {
      throw new AppError('Order not found.', 404);
    }

    const currentStatus = orders[0].status;
    if (currentStatus === nextStatus) {
      const [enrichedSame] = await attachOrderItems(orders, connection);
      await connection.commit();
      return res.json({ message: 'Order status unchanged.', order: enrichedSame });
    }

    const [items] = await connection.execute(
      'SELECT product_id, product_name, quantity FROM order_items WHERE order_id = ?',
      [orderId]
    );

    // Restore stock when transitioning into Cancelled; re-reserve when leaving Cancelled.
    if (currentStatus !== 'Cancelled' && nextStatus === 'Cancelled') {
      for (const item of items) {
        if (item.product_id) {
          await connection.execute(
            'UPDATE products SET stock = stock + ? WHERE id = ?',
            [item.quantity, item.product_id]
          );
        }
      }
    } else if (currentStatus === 'Cancelled' && nextStatus !== 'Cancelled') {
      for (const item of items) {
        if (item.product_id) {
          const [updateResult] = await connection.execute(
            'UPDATE products SET stock = stock - ? WHERE id = ? AND stock >= ?',
            [item.quantity, item.product_id, item.quantity]
          );
          if (updateResult.affectedRows !== 1) {
            throw new AppError(
              `Cannot reactivate order: insufficient stock for "${item.product_name}".`,
              400
            );
          }
        }
      }
    }

    await connection.execute('UPDATE orders SET status = ? WHERE id = ?', [nextStatus, orderId]);

    const [updatedOrders] = await connection.execute(`
      SELECT o.*, u.name AS account_name, u.email AS account_email
      FROM orders o
      INNER JOIN users u ON u.id = o.user_id
      WHERE o.id = ?
    `, [orderId]);
    const [enriched] = await attachOrderItems(updatedOrders, connection);

    await connection.commit();
    res.json({
      message: `Order #${orderId} status updated to ${nextStatus}.`,
      order: enriched,
    });
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }
});

module.exports = {
  createOrder,
  getMyOrders,
  getOrderById,
  cancelMyOrder,
  getAllOrders,
  updateOrderStatus,
};
