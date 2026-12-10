const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { pool } = require('../config/db');
const { getJwtSecret } = require('../middleware/auth');
const { AppError, asyncHandler } = require('../middleware/errorHandler');
const { isValidEmail, sanitizeText } = require('../utils/validation');

const SALT_ROUNDS = 12;

function signToken(user) {
  return jwt.sign(
    { id: user.id, email: user.email, role: user.role },
    getJwtSecret(),
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
}

const register = asyncHandler(async (req, res) => {
  const name = sanitizeText(req.body.name, 120);
  const email = sanitizeText(req.body.email, 191).toLowerCase();
  const password = typeof req.body.password === 'string' ? req.body.password : '';

  if (name.length < 2) {
    throw new AppError('Name must be at least 2 characters long.', 400);
  }
  if (!isValidEmail(email)) {
    throw new AppError('Please provide a valid email address.', 400);
  }
  if (password.length < 6) {
    throw new AppError('Password must be at least 6 characters long.', 400);
  }

  const [existing] = await pool.execute('SELECT id FROM users WHERE email = ?', [email]);
  if (existing.length > 0) {
    throw new AppError('An account with this email already exists.', 409);
  }

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

  // Public registration always assigns standard 'user' role (never 'admin').
  const [result] = await pool.execute(
    'INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)',
    [name, email, passwordHash, 'user']
  );

  const [rows] = await pool.execute(
    'SELECT id, name, email, role, created_at FROM users WHERE id = ?',
    [result.insertId]
  );

  const user = rows[0];
  const token = signToken(user);

  res.status(201).json({
    message: 'Registration successful.',
    user,
    token,
  });
});

const login = asyncHandler(async (req, res) => {
  const email = sanitizeText(req.body.email, 191).toLowerCase();
  const password = typeof req.body.password === 'string' ? req.body.password : '';

  if (!isValidEmail(email) || !password) {
    throw new AppError('Email and password are required.', 400);
  }

  const [rows] = await pool.execute(
    'SELECT id, name, email, password_hash, role, created_at FROM users WHERE email = ?',
    [email]
  );

  if (rows.length === 0) {
    throw new AppError('Invalid email or password.', 401);
  }

  const userRecord = rows[0];
  const isMatch = await bcrypt.compare(password, userRecord.password_hash);
  if (!isMatch) {
    throw new AppError('Invalid email or password.', 401);
  }

  const user = {
    id: userRecord.id,
    name: userRecord.name,
    email: userRecord.email,
    role: userRecord.role,
    created_at: userRecord.created_at,
  };
  const token = signToken(user);

  res.json({
    message: 'Login successful.',
    user,
    token,
  });
});

const getMe = asyncHandler(async (req, res) => {
  res.json({ user: req.user });
});

module.exports = {
  register,
  login,
  getMe,
};
