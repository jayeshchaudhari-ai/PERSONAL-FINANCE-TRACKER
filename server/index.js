const express = require('express');
const dotenv = require('dotenv');
const multer = require('multer');
const path = require('node:path');
const fs = require('node:fs');
const crypto = require('node:crypto');

dotenv.config();

const dataDir = process.env.PFT_DATA_DIR || path.join(__dirname, 'data');
const uploadsDir = path.join(dataDir, 'uploads');
fs.mkdirSync(uploadsDir, { recursive: true });

if (!process.env.JWT_SECRET || process.env.JWT_SECRET === 'your-secret-key') {
  const secretPath = path.join(dataDir, 'jwt-secret');
  try {
    process.env.JWT_SECRET = fs.readFileSync(secretPath, 'utf8').trim();
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    process.env.JWT_SECRET = crypto.randomBytes(32).toString('hex');
    fs.writeFileSync(secretPath, process.env.JWT_SECRET, { flag: 'wx', mode: 0o600 });
  }
}

const db = require('./db');
const authRoutes = require('./routes/auth');
const transactionRoutes = require('./routes/transactions');
const goalRoutes = require('./routes/goals');
const budgetRoutes = require('./routes/budgets');

const app = express();
const PORT = Number(process.env.PFT_API_PORT) || 5001;
const allowedOrigins = new Set([
  'http://localhost:5174',
  'http://127.0.0.1:5174',
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:3000',
  'http://127.0.0.1:3000',
  'app://',
  'null'
]);

app.use((req, res, next) => {
  const origin = req.headers.origin;
  if (origin && allowedOrigins.has(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Credentials', 'true');
    res.setHeader('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    res.setHeader('Vary', 'Origin');
  }

  if (req.method === 'OPTIONS') return res.status(204).end();
  return next();
});

app.use((req, res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.path}`);
  next();
});

app.use(express.json());

const storage = multer.diskStorage({
  destination: (req, file, callback) => {
    const avatarDir = path.join(uploadsDir, 'avatars');
    fs.mkdirSync(avatarDir, { recursive: true });
    callback(null, avatarDir);
  },
  filename: (req, file, callback) => {
    const uniqueName = `${Date.now()}-${crypto.randomBytes(8).toString('hex')}`;
    callback(null, uniqueName + path.extname(file.originalname));
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, callback) => {
    const allowedTypes = new Set(['image/jpeg', 'image/png', 'image/gif']);
    if (!allowedTypes.has(file.mimetype)) {
      return callback(new Error('Only JPEG, PNG, and GIF images are allowed'));
    }
    return callback(null, true);
  }
}).single('avatar');

app.use((req, res, next) => {
  upload(req, res, (error) => {
    if (error) return res.status(400).json({ msg: error.message });
    return next();
  });
});

app.use('/uploads', express.static(uploadsDir));

app.get('/', (req, res) => {
  res.send('Personal Finance Tracker API');
});

app.use('/api/auth', authRoutes);
app.use('/api/transactions', transactionRoutes);
app.use('/api/goals', goalRoutes);
app.use('/api/budgets', budgetRoutes);

app.use((error, req, res, next) => {
  console.error('Unhandled server error:', error);
  res.status(500).json({ success: false, message: 'Internal server error' });
});

let server;

const startServer = async () => {
  if (server) return server;

  await db.initialize();
  server = await new Promise((resolve, reject) => {
    const listeningServer = app.listen(PORT, '127.0.0.1', () => {
      listeningServer.removeListener('error', reject);
      console.log(`Local API running on http://127.0.0.1:${PORT}`);
      console.log(`SQLite database: ${db.databasePath}`);
      resolve(listeningServer);
    });
    listeningServer.once('error', reject);
  });

  return server;
};

const stopServer = async () => {
  if (server) {
    const listeningServer = server;
    server = null;
    await new Promise((resolve, reject) => {
      listeningServer.close((error) => error ? reject(error) : resolve());
    });
  }
  db.close();
};

if (require.main === module) {
  startServer().catch((error) => {
    console.error('Failed to start local API:', error);
    process.exitCode = 1;
  });

  process.once('SIGINT', () => {
    stopServer().then(() => process.exit(0)).catch((error) => {
      console.error('Failed to stop local API:', error);
      process.exitCode = 1;
    });
  });
  process.once('SIGTERM', () => {
    stopServer().then(() => process.exit(0)).catch((error) => {
      console.error('Failed to stop local API:', error);
      process.exitCode = 1;
    });
  });
}

module.exports = { startServer, stopServer };
