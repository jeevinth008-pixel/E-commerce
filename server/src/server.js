const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const app = require('./app');
const { testConnection } = require('./config/db');
const { getJwtSecret } = require('./middleware/auth');

const PORT = Number(process.env.PORT || 5000);

async function startServer() {
  try {
    getJwtSecret();
    await testConnection();
    app.listen(PORT, () => {
      console.log(`ShopEase API server listening on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('Failed to start ShopEase server:', err.message);
    process.exit(1);
  }
}

startServer();
