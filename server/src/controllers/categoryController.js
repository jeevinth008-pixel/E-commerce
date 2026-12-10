const { pool } = require('../config/db');
const { AppError, asyncHandler } = require('../middleware/errorHandler');
const { slugify } = require('../utils/slugify');
const { parsePositiveInt, sanitizeText } = require('../utils/validation');

async function generateUniqueCategorySlug(baseName, excludeId = null) {
  const baseSlug = slugify(baseName) || 'category';
  let candidate = baseSlug;
  let suffix = 1;

  while (true) {
    const query = excludeId
      ? 'SELECT id FROM categories WHERE slug = ? AND id != ?'
      : 'SELECT id FROM categories WHERE slug = ?';
    const params = excludeId ? [candidate, excludeId] : [candidate];
    const [rows] = await pool.execute(query, params);
    if (rows.length === 0) return candidate;
    suffix += 1;
    candidate = `${baseSlug}-${suffix}`;
  }
}

const getCategories = asyncHandler(async (req, res) => {
  const [rows] = await pool.execute(`
    SELECT
      c.id,
      c.name,
      c.slug,
      c.description,
      c.created_at,
      COUNT(p.id) AS product_count
    FROM categories c
    LEFT JOIN products p ON p.category_id = c.id
    GROUP BY c.id
    ORDER BY c.name ASC
  `);

  res.json({ categories: rows });
});

const createCategory = asyncHandler(async (req, res) => {
  const name = sanitizeText(req.body.name, 100);
  const description = sanitizeText(req.body.description || '', 500) || null;

  if (name.length < 2) {
    throw new AppError('Category name must be at least 2 characters long.', 400);
  }

  const slug = await generateUniqueCategorySlug(name);

  const [result] = await pool.execute(
    'INSERT INTO categories (name, slug, description) VALUES (?, ?, ?)',
    [name, slug, description]
  );

  const [rows] = await pool.execute('SELECT * FROM categories WHERE id = ?', [result.insertId]);

  res.status(201).json({
    message: 'Category created successfully.',
    category: { ...rows[0], product_count: 0 },
  });
});

const updateCategory = asyncHandler(async (req, res) => {
  const id = parsePositiveInt(req.params.id);
  if (!id) {
    throw new AppError('Invalid category ID.', 400);
  }

  const [existing] = await pool.execute('SELECT * FROM categories WHERE id = ?', [id]);
  if (existing.length === 0) {
    throw new AppError('Category not found.', 404);
  }

  const name = req.body.name !== undefined ? sanitizeText(req.body.name, 100) : existing[0].name;
  const description = req.body.description !== undefined
    ? (sanitizeText(req.body.description, 500) || null)
    : existing[0].description;

  if (name.length < 2) {
    throw new AppError('Category name must be at least 2 characters long.', 400);
  }

  const slug = name !== existing[0].name
    ? await generateUniqueCategorySlug(name, id)
    : existing[0].slug;

  await pool.execute(
    'UPDATE categories SET name = ?, slug = ?, description = ? WHERE id = ?',
    [name, slug, description, id]
  );

  const [rows] = await pool.execute(`
    SELECT c.*, COUNT(p.id) AS product_count
    FROM categories c
    LEFT JOIN products p ON p.category_id = c.id
    WHERE c.id = ?
    GROUP BY c.id
  `, [id]);

  res.json({
    message: 'Category updated successfully.',
    category: rows[0],
  });
});

const deleteCategory = asyncHandler(async (req, res) => {
  const id = parsePositiveInt(req.params.id);
  if (!id) {
    throw new AppError('Invalid category ID.', 400);
  }

  const [products] = await pool.execute(
    'SELECT COUNT(*) AS count FROM products WHERE category_id = ?',
    [id]
  );

  if (products[0].count > 0) {
    throw new AppError(
      'Cannot delete category while products are assigned to it. Reassign or remove those products first.',
      409
    );
  }

  const [result] = await pool.execute('DELETE FROM categories WHERE id = ?', [id]);
  if (result.affectedRows === 0) {
    throw new AppError('Category not found.', 404);
  }

  res.json({ message: 'Category deleted successfully.' });
});

module.exports = {
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory,
};
