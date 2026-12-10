const { pool } = require('../config/db');
const { AppError, asyncHandler } = require('../middleware/errorHandler');
const { parsePositiveInt, parseNonNegativeInt } = require('../utils/validation');

async function fetchUserCart(userId) {
  const [rows] = await pool.execute(`
    SELECT
      ci.id,
      ci.product_id,
      ci.quantity,
      p.name,
      p.slug,
      p.price,
      p.stock,
      p.image_url,
      c.name AS category_name,
      ROUND(p.price * ci.quantity, 2) AS subtotal
    FROM cart_items ci
    INNER JOIN products p ON p.id = ci.product_id
    INNER JOIN categories c ON c.id = p.category_id
    WHERE ci.user_id = ?
    ORDER BY ci.created_at DESC
  `, [userId]);

  let totalItems = 0;
  let totalAmount = 0;

  const items = rows.map((row) => {
    const quantity = Number(row.quantity);
    const price = Number(row.price);
    const subtotal = Number((price * quantity).toFixed(2));
    totalItems += quantity;
    totalAmount += subtotal;
    return {
      ...row,
      quantity,
      price,
      subtotal,
    };
  });

  return {
    items,
    totalItems,
    totalAmount: Number(totalAmount.toFixed(2)),
  };
}

const getCart = asyncHandler(async (req, res) => {
  const cart = await fetchUserCart(req.user.id);
  res.json(cart);
});

const addToCart = asyncHandler(async (req, res) => {
  const productId = parsePositiveInt(req.body.product_id);
  const quantity = req.body.quantity !== undefined ? parsePositiveInt(req.body.quantity) : 1;

  if (!productId) {
    throw new AppError('Invalid product ID.', 400);
  }
  if (!quantity) {
    throw new AppError('Quantity must be a positive integer.', 400);
  }

  const [products] = await pool.execute('SELECT id, name, stock FROM products WHERE id = ?', [productId]);
  if (products.length === 0) {
    throw new AppError('Product not found.', 404);
  }

  const product = products[0];
  if (product.stock <= 0) {
    throw new AppError(`${product.name} is currently out of stock.`, 400);
  }

  const [existingRows] = await pool.execute(
    'SELECT id, quantity FROM cart_items WHERE user_id = ? AND product_id = ?',
    [req.user.id, productId]
  );

  const currentQty = existingRows.length > 0 ? Number(existingRows[0].quantity) : 0;
  const nextQty = currentQty + quantity;

  if (nextQty > product.stock) {
    throw new AppError(
      `Only ${product.stock} unit(s) of ${product.name} available in stock.`,
      400
    );
  }

  if (existingRows.length > 0) {
    await pool.execute(
      'UPDATE cart_items SET quantity = ? WHERE id = ? AND user_id = ?',
      [nextQty, existingRows[0].id, req.user.id]
    );
  } else {
    await pool.execute(
      'INSERT INTO cart_items (user_id, product_id, quantity) VALUES (?, ?, ?)',
      [req.user.id, productId, nextQty]
    );
  }

  const cart = await fetchUserCart(req.user.id);
  res.status(201).json({
    message: `${product.name} added to cart.`,
    ...cart,
  });
});

const updateCartItem = asyncHandler(async (req, res) => {
  const itemId = parsePositiveInt(req.params.itemId);
  const quantity = parseNonNegativeInt(req.body.quantity);

  if (!itemId) {
    throw new AppError('Invalid cart item ID.', 400);
  }
  if (quantity === null) {
    throw new AppError('Quantity must be a non-negative integer.', 400);
  }

  const [rows] = await pool.execute(`
    SELECT ci.id, ci.user_id, ci.product_id, p.name, p.stock
    FROM cart_items ci
    INNER JOIN products p ON p.id = ci.product_id
    WHERE ci.id = ? AND ci.user_id = ?
  `, [itemId, req.user.id]);

  if (rows.length === 0) {
    throw new AppError('Cart item not found.', 404);
  }

  const item = rows[0];
  if (quantity === 0) {
    await pool.execute('DELETE FROM cart_items WHERE id = ? AND user_id = ?', [itemId, req.user.id]);
    const cart = await fetchUserCart(req.user.id);
    return res.json({ message: 'Item removed from cart.', ...cart });
  }

  if (quantity > item.stock) {
    throw new AppError(`Only ${item.stock} unit(s) of ${item.name} available in stock.`, 400);
  }

  await pool.execute(
    'UPDATE cart_items SET quantity = ? WHERE id = ? AND user_id = ?',
    [quantity, itemId, req.user.id]
  );

  const cart = await fetchUserCart(req.user.id);
  res.json({ message: 'Cart updated.', ...cart });
});

const removeCartItem = asyncHandler(async (req, res) => {
  const itemId = parsePositiveInt(req.params.itemId);
  if (!itemId) {
    throw new AppError('Invalid cart item ID.', 400);
  }

  const [result] = await pool.execute(
    'DELETE FROM cart_items WHERE id = ? AND user_id = ?',
    [itemId, req.user.id]
  );

  if (result.affectedRows === 0) {
    throw new AppError('Cart item not found.', 404);
  }

  const cart = await fetchUserCart(req.user.id);
  res.json({ message: 'Item removed from cart.', ...cart });
});

const clearCart = asyncHandler(async (req, res) => {
  await pool.execute('DELETE FROM cart_items WHERE user_id = ?', [req.user.id]);
  res.json({
    message: 'Cart cleared.',
    items: [],
    totalItems: 0,
    totalAmount: 0,
  });
});

module.exports = {
  getCart,
  addToCart,
  updateCartItem,
  removeCartItem,
  clearCart,
};
