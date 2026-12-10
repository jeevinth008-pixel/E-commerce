const path = require('path');
const readline = require('readline');
const bcrypt = require('bcrypt');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const { pool } = require('../src/config/db');
const { isValidEmail } = require('../src/utils/validation');

function parseArgs(argv) {
  const args = {};
  for (const token of argv) {
    if (token.startsWith('--')) {
      const [key, ...rest] = token.slice(2).split('=');
      if (key && rest.length > 0) {
        args[key] = rest.join('=');
      }
    }
  }
  return args;
}

function askQuestion(rl, promptText) {
  return new Promise((resolve) => {
    rl.question(promptText, (answer) => resolve(answer.trim()));
  });
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  let name = args.name || process.env.ADMIN_NAME || '';
  let email = (args.email || process.env.ADMIN_EMAIL || '').toLowerCase();
  let password = args.password || process.env.ADMIN_PASSWORD || '';

  if (!name || !email || !password) {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    try {
      if (!name) name = await askQuestion(rl, 'Admin full name: ');
      if (!email) email = (await askQuestion(rl, 'Admin email: ')).toLowerCase();
      if (!password) password = await askQuestion(rl, 'Admin password (min 8 chars): ');
    } finally {
      rl.close();
    }
  }

  if (name.length < 2) {
    throw new Error('Admin name must be at least 2 characters.');
  }
  if (!isValidEmail(email)) {
    throw new Error('Please provide a valid admin email address.');
  }
  if (password.length < 8) {
    throw new Error('Admin password must be at least 8 characters long.');
  }

  const passwordHash = await bcrypt.hash(password, 12);

  const [existing] = await pool.execute('SELECT id, role FROM users WHERE email = ?', [email]);
  if (existing.length > 0) {
    await pool.execute(
      'UPDATE users SET name = ?, password_hash = ?, role = ? WHERE id = ?',
      [name, passwordHash, 'admin', existing[0].id]
    );
    console.log(`Updated existing user (${email}) to role 'admin'.`);
  } else {
    await pool.execute(
      'INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)',
      [name, email, passwordHash, 'admin']
    );
    console.log(`Created new admin account: ${email}`);
  }
}

main()
  .then(async () => {
    await pool.end();
    process.exit(0);
  })
  .catch(async (err) => {
    console.error('Error creating admin:', err.message);
    await pool.end().catch(() => {});
    process.exit(1);
  });
