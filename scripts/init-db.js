import Database from 'better-sqlite3';

const db = new Database('./db/database.sqlite');

// Create tables
db.prepare(`
  CREATE TABLE IF NOT EXISTS sites (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT UNIQUE,
    baseUrl TEXT
  )
`).run();

db.prepare(`
  CREATE TABLE IF NOT EXISTS pages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    siteId INTEGER,
    path TEXT,
    FOREIGN KEY(siteId) REFERENCES sites(id)
  )
`).run();

db.prepare(`
  CREATE TABLE IF NOT EXISTS test_results (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    pageId INTEGER,
    timestamp TEXT,
    diffPixels INTEGER,
    approved INTEGER DEFAULT 0,
    FOREIGN KEY(pageId) REFERENCES pages(id)
  )
`).run();

// Insert sample data
const siteStmt = db.prepare('INSERT OR IGNORE INTO sites (name, baseUrl) VALUES (?, ?)');
const pageStmt = db.prepare('INSERT OR IGNORE INTO pages (siteId, path) VALUES (?, ?)');

// Example site configuration
siteStmt.run('example', 'https://example.com');
const siteResult = db.prepare('SELECT id FROM sites WHERE name = ?').get('example');

if (siteResult) {
  pageStmt.run(siteResult.id, '/');
  pageStmt.run(siteResult.id, '/about');
}

console.log('Database initialized with sample data.');
db.close();