const fs = require('node:fs');
const path = require('node:path');
const initSqlJs = require('sql.js');

const dataDir = process.env.PFT_DATA_DIR || path.join(__dirname, 'data');
const databasePath = path.join(dataDir, 'finance-tracker.sqlite');
let database;
let initializing;

const requireDatabase = () => {
  if (!database) throw new Error('SQLite database has not been initialized');
  return database;
};

const persist = () => {
  const bytes = requireDatabase().export();
  fs.writeFileSync(databasePath, Buffer.from(bytes));
};

const readRows = (sql, parameters = []) => {
  const statement = requireDatabase().prepare(sql);
  try {
    statement.bind(parameters);
    const rows = [];
    while (statement.step()) rows.push(statement.getAsObject());
    return rows;
  } finally {
    statement.free();
  }
};

const db = {
  initialize() {
    if (database) return Promise.resolve();
    if (initializing) return initializing;

    initializing = (async () => {
      fs.mkdirSync(dataDir, { recursive: true });
      const SQL = await initSqlJs({
        locateFile: (file) => require.resolve(`sql.js/dist/${file}`)
      });
      const fileBytes = fs.existsSync(databasePath)
        ? new Uint8Array(fs.readFileSync(databasePath))
        : undefined;

      database = fileBytes ? new SQL.Database(fileBytes) : new SQL.Database();
      database.run('PRAGMA foreign_keys = ON');
      database.exec(`
        CREATE TABLE IF NOT EXISTS users (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          username TEXT NOT NULL UNIQUE,
          email TEXT NOT NULL UNIQUE,
          password_hash TEXT NOT NULL,
          role TEXT NOT NULL DEFAULT 'user'
            CHECK (role IN ('user', 'admin')),
          avatar TEXT,
          created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
          updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS transactions (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          type TEXT NOT NULL CHECK (type IN ('income', 'expense')),
          amount_cents INTEGER NOT NULL CHECK (amount_cents > 0),
          category TEXT NOT NULL,
          description TEXT NOT NULL DEFAULT '',
          date TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS budgets (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          category TEXT NOT NULL,
          amount_cents INTEGER NOT NULL CHECK (amount_cents >= 0),
          spent_cents INTEGER NOT NULL DEFAULT 0 CHECK (spent_cents >= 0),
          period TEXT NOT NULL DEFAULT 'monthly'
            CHECK (period IN ('daily', 'weekly', 'monthly', 'yearly')),
          created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS goals (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          title TEXT NOT NULL,
          description TEXT NOT NULL DEFAULT '',
          target_amount_cents INTEGER NOT NULL CHECK (target_amount_cents >= 0),
          current_amount_cents INTEGER NOT NULL DEFAULT 0
            CHECK (current_amount_cents >= 0),
          target_date TEXT,
          created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
        );
      `);
      persist();
    })();

    return initializing;
  },

  prepare(sql) {
    return {
      get(...parameters) {
        return readRows(sql, parameters)[0];
      },
      all(...parameters) {
        return readRows(sql, parameters);
      },
      run(...parameters) {
        requireDatabase().run(sql, parameters);
        const [result] = readRows(
          'SELECT changes() AS changes, last_insert_rowid() AS lastInsertRowid'
        );
        persist();
        return result;
      }
    };
  },

  exec(sql) {
    requireDatabase().exec(sql);
    persist();
  },

  pragma(command, options = {}) {
    const rows = readRows(`PRAGMA ${command}`);
    return options.simple ? Object.values(rows[0] || {})[0] : rows;
  },

  close() {
    if (!database) return;
    persist();
    database.close();
    database = null;
    initializing = null;
  },

  get databasePath() {
    return databasePath;
  }
};

module.exports = db;
