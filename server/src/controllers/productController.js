const { pool } = require('../config/db');
const { AppError, asyncHandler } = require('../middleware/errorHandler');
const { slugify } = require('../utils/slugify');
const {
  parsePositiveInt,
  parseNonNegativeNumber,
  parseNonNegativeInt,
  sanitizeText,
} = require('../utils/validation');

const SORT_MAP = {
  newest: 'p.created_at DESC, p.id DESC',
  price_asc: 'p.price ASC, p.id DESC',
  price_desc: 'p.price DESC, p.id DESC',
  name_asc: 'p.name ASC',
};

async function generateUniqueProductSlug(baseName, excludeId = null) {
  const baseSlug = slugify(baseName) || 'product';
  let candidate = baseSlug;
  let suffix = 1;

  while (true) {
    const query = excludeId
      ? 'SELECT id FROM products WHERE slug = ? AND id != ?'
      : 'SELECT id FROM products WHERE slug = ?';
    const params = excludeId ? [candidate, excludeId] : [candidate];
    const [rows] = await pool.execute(query, params);
    if (rows.length === 0) return candidate;
    suffix += 1;
    candidate = `${baseSlug}-${suffix}`;
  }
}

const getProducts = asyncHandler(async (req, res) => {
  const search = sanitizeText(req.query.search || '', 120);
  const category = sanitizeText(req.query.category || '', 120);
  const featured = req.query.featured;
  const sort = SORT_MAP[req.query.sort] ? req.query.sort : 'newest';
  const minPrice = req.query.minPrice !== undefined && req.query.minPrice !== ''
    ? parseNonNegativeNumber(req.query.minPrice)
    : null;
  const maxPrice = req.query.maxPrice !== undefined && req.query.maxPrice !== ''
    ? parseNonNegativeNumber(req.query.maxPrice)
    : null;

  const conditions = [];
  const params = [];

  if (search) {
    conditions.push('(p.name LIKE ? OR p.description LIKE ? OR c.name LIKE ?)');
    const pattern = `%${search}%`;
    params.push(pattern, pattern, pattern);
  }

  if (category && category !== 'all') {
    const categoryId = parsePositiveInt(category);
    if (categoryId) {
      conditions.push('p.category_id = ?');
      params.push(categoryId);
    } else {
      conditions.push('c.slug = ?');
      params.push(category);
    }
  }

  if (featured === 'true' || featured === '1') {
    conditions.push('p.is_featured = 1');
  }

  if (minPrice !== null) {
    conditions.push('p.price >= ?');
    params.push(minPrice);
  }

  if (maxPrice !== null) {
    conditions.push('p.price <= ?');
    params.push(maxPrice);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const orderBy = SORT_MAP[sort];

  const [rows] = await pool.execute(`
    SELECT
      p.id,
      p.category_id,
      c.name AS category_name,
      c.slug AS category_slug,
      p.name,
      p.slug,
      p.description,
      p.price,
      p.stock,
      p.image_url,
      p.is_featured,
      p.created_at,
      p.updated_at
    FROM products p
    INNER JOIN categories c ON c.id = p.category_id
    ${whereClause}
    ORDER BY ${orderBy}
  `, params);

  const products = rows.map((row) => ({
    ...row,
    is_featured: Boolean(row.is_featured),
  }));

  res.json({ products, count: products.length });
});

const getProductById = asyncHandler(async (req, res) => {
  const id = parsePositiveInt(req.params.id);
  const queryParam = id ? 'p.id = ?' : 'p.slug = ?';
  const paramValue = id || sanitizeText(req.params.id, 200);

  const [rows] = await pool.execute(`
    SELECT
      p.id,
      p.category_id,
      c.name AS category_name,
      c.slug AS category_slug,
      p.name,
      p.slug,
      p.description,
      p.price,
      p.stock,
      p.image_url,
      p.is_featured,
      p.created_at,
      p.updated_at
    FROM products p
    INNER JOIN categories c ON c.id = p.category_id
    WHERE ${queryParam}
  `, [paramValue]);

  if (rows.length === 0) {
    throw new AppError('Product not found.', 404);
  }

  const product = {
    ...rows[0],
    is_featured: Boolean(rows[0].is_featured),
  };

  res.json({ product });
});

const createProduct = asyncHandler(async (req, res) => {
  const name = sanitizeText(req.body.name, 180);
  const categoryId = parsePositiveInt(req.body.category_id);
  const description = sanitizeText(req.body.description, 5000);
  const price = parseNonNegativeNumber(req.body.price);
  const stock = parseNonNegativeInt(req.body.stock);
  const imageUrl = sanitizeText(req.body.image_url, 500);
  const isFeatured = req.body.is_featured ? 1 : 0;

  if (name.length < 2) {
    throw new AppError('Product name must be at least 2 characters long.', 400);
  }
  if (!categoryId) {
    throw new AppError('Please select a valid category.', 400);
  }
  if (description.length < 5) {
    throw new AppError('Product description must be at least 5 characters long.', 400);
  }
  if (price === null) {
    throw new AppError('Product price must be a valid non-negative number.', 400);
  }
  if (stock === null) {
    throw new AppError('Product stock must be a valid non-negative integer.', 400);
  }
  if (!imageUrl) {
    throw new AppError('Product image URL or uploaded image is required.', 400);
  }

  const [categoryRows] = await pool.execute('SELECT id FROM categories WHERE id = ?', [categoryId]);
  if (categoryRows.length === 0) {
    throw new AppError('Selected category does not exist.', 400);
  }

  const slug = await generateUniqueProductSlug(name);

  const [result] = await pool.execute(
    `INSERT INTO products (category_id, name, slug, description, price, stock, image_url, is_featured)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [categoryId, name, slug, description, price.toFixed(2), stock, imageUrl, isFeatured]
  );

  const [rows] = await pool.execute(`
    SELECT p.*, c.name AS category_name, c.slug AS category_slug
    FROM products p
    INNER JOIN categories c ON c.id = p.category_id
    WHERE p.id = ?
  `, [result.insertId]);

  res.status(201).json({
    message: 'Product created successfully.',
    product: { ...rows[0], is_featured: Boolean(rows[0].is_featured) },
  });
});

const updateProduct = asyncHandler(async (req, res) => {
  const id = parsePositiveInt(req.params.id);
  if (!id) {
    throw new AppError('Invalid product ID.', 400);
  }

  const [existingRows] = await pool.execute('SELECT * FROM products WHERE id = ?', [id]);
  if (existingRows.length === 0) {
    throw new AppError('Product not found.', 404);
  }
  const existing = existingRows[0];

  const name = req.body.name !== undefined ? sanitizeText(req.body.name, 180) : existing.name;
  const categoryId = req.body.category_id !== undefined
    ? parsePositiveInt(req.body.category_id)
    : existing.category_id;
  const description = req.body.description !== undefined
    ? sanitizeText(req.body.description, 5000)
    : existing.description;
  const price = req.body.price !== undefined
    ? parseNonNegativeNumber(req.body.price)
    : Number(existing.price);
  const stock = req.body.stock !== undefined
    ? parseNonNegativeInt(req.body.stock)
    : Number(existing.stock);
  const imageUrl = req.body.image_url !== undefined
    ? sanitizeText(req.body.image_url, 500)
    : existing.image_url;
  const isFeatured = req.body.is_featured !== undefined
    ? (req.body.is_featured ? 1 : 0)
    : existing.is_featured;

  if (name.length < 2) {
    throw new AppError('Product name must be at least 2 characters long.', 400);
  }
  if (!categoryId) {
    throw new AppError('Please select a valid category.', 400);
  }
  if (description.length < 5) {
    throw new AppError('Product description must be at least 5 characters long.', 400);
  }
  if (price === null) {
    throw new AppError('Product price must be a valid non-negative number.', 400);
  }
  if (stock === null) {
    throw new AppError('Product stock must be a valid non-negative integer.', 400);
  }
  if (!imageUrl) {
    throw new AppError('Product image URL is required.', 400);
  }

  const [categoryRows] = await pool.execute('SELECT id FROM categories WHERE id = ?', [categoryId]);
  if (categoryRows.length === 0) {
    throw new AppError('Selected category does not exist.', 400);
  }

  const slug = name !== existing.name
    ? await generateUniqueProductSlug(name, id)
    : existing.slug;

  await pool.execute(
    `UPDATE products
     SET category_id = ?, name = ?, slug = ?, description = ?, price = ?, stock = ?, image_url = ?, is_featured = ?
     WHERE id = ?`,
    [categoryId, name, slug, description, price.toFixed(2), stock, imageUrl, isFeatured, id]
  );

  const [rows] = await pool.execute(`
    SELECT p.*, c.name AS category_name, c.slug AS category_slug
    FROM products p
    INNER JOIN categories c ON c.id = p.category_id
    WHERE p.id = ?
  `, [id]);

  res.json({
    message: 'Product updated successfully.',
    product: { ...rows[0], is_featured: Boolean(rows[0].is_featured) },
  });
});

const deleteProduct = asyncHandler(async (req, res) => {
  const id = parsePositiveInt(req.params.id);
  if (!id) {
    throw new AppError('Invalid product ID.', 400);
  }

  const [result] = await pool.execute('DELETE FROM products WHERE id = ?', [id]);
  if (result.affectedRows === 0) {
    throw new AppError('Product not found.', 404);
  }

  res.json({ message: 'Product deleted successfully.' });
});

const uploadProductImage = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new AppError('Please select an image file to upload.', 400);
  }
  res.status(201).json({
    message: 'Image uploaded successfully.',
    imageUrl: `/uploads/${req.file.filename}`,
  });
});

module.exports = {
  getProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
  uploadProductImage,
};
