
// This file should only be imported by server-side code (e.g., server actions)
import sqlite3 from 'sqlite3';
import { open, type Database } from 'sqlite';
import path from 'path';

// Path to the SQLite database file
// process.cwd() gives the root of your Next.js project
const DB_FILE = path.join(process.cwd(), 'mydb.sqlite');

// Singleton instance of the database
let db: Database | null = null;

/**
 * Initializes the database connection, creates tables if they don't exist,
 * and seeds initial data if the tables are empty.
 * This function is idempotent and will only perform initialization once.
 */
async function initializeDb(): Promise<Database> {
  if (db) {
    return db;
  }

  const newDbInstance = await open({
    filename: DB_FILE,
    driver: sqlite3.Database // Use the verbose mode for more detailed logs during development
  });

  // Enable WAL mode for better concurrency and performance.
  await newDbInstance.run('PRAGMA journal_mode = WAL;');

  // Create file_system_items table if it doesn't exist
  await newDbInstance.exec(`
    CREATE TABLE IF NOT EXISTS file_system_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      type TEXT NOT NULL CHECK(type IN ('file', 'folder')),
      parentId INTEGER NULL,
      content TEXT NULL,
      FOREIGN KEY (parentId) REFERENCES file_system_items(id) ON DELETE CASCADE
    );
  `);

  // Check if the table is empty
  const countResult = await newDbInstance.get('SELECT COUNT(*) as count FROM file_system_items');
  
  if (countResult && countResult.count === 0) {
    // Seed data only if the table is empty
    // Using batch inserts for efficiency
    const itemsToInsert = [
      { name: 'snippets', type: 'folder', parentId: null, content: null, id: 1 },
      { name: 'script.js', type: 'file', parentId: 1, content: "console.log('Hello from script.js');", id: 2 },
      { name: 'styles.css', type: 'file', parentId: 1, content: "body { color: blue; }", id: 3 },
      { name: 'commands', type: 'folder', parentId: 1, content: null, id: 4 },
      { name: 'report.docx', type: 'file', parentId: 4, content: 'This is a mock DOCX file content.', id: 5 },
      { name: 'data.xlsx', type: 'file', parentId: 4, content: 'This is a mock XLSX file content.', id: 6 },
      { name: 'agents', type: 'folder', parentId: null, content: null, id: 7 },
      { name: 'photo1.jpg', type: 'file', parentId: 7, content: 'Mock JPEG content for photo1.', id: 8 },
      { name: 'photo2.png', type: 'file', parentId: 7, content: 'Mock PNG content for photo2.', id: 9 },
      { name: 'threads', type: 'folder', parentId: null, content: null, id: 10 },
    ];

    // It's important to insert parent items before their children if IDs are managed by the app for parentId reference.
    // SQLite's AUTOINCREMENT handles IDs, so we insert and then can reference parentId correctly
    // For simplicity in seeding, we'll insert in order where parentId refers to an already inserted item's ID.
    // This simplified seeding assumes IDs 1, 4, 7, 10 are folders.

    await newDbInstance.run('INSERT INTO file_system_items (id, name, type, parentId, content) VALUES (1, ?, ?, ?, ?)', 'snippets', 'folder', null, null);
    await newDbInstance.run('INSERT INTO file_system_items (id, name, type, parentId, content) VALUES (2, ?, ?, ?, ?)', 'script.js', 'file', 1, "console.log('Hello from script.js');");
    await newDbInstance.run('INSERT INTO file_system_items (id, name, type, parentId, content) VALUES (3, ?, ?, ?, ?)', 'styles.css', 'file', 1, "body { color: blue; }");
    await newDbInstance.run('INSERT INTO file_system_items (id, name, type, parentId, content) VALUES (4, ?, ?, ?, ?)', 'commands', 'folder', 1, null);
    await newDbInstance.run('INSERT INTO file_system_items (id, name, type, parentId, content) VALUES (5, ?, ?, ?, ?)', 'report.docx', 'file', 4, 'This is a mock DOCX file content.');
    await newDbInstance.run('INSERT INTO file_system_items (id, name, type, parentId, content) VALUES (6, ?, ?, ?, ?)', 'data.xlsx', 'file', 4, 'This is a mock XLSX file content.');
    await newDbInstance.run('INSERT INTO file_system_items (id, name, type, parentId, content) VALUES (7, ?, ?, ?, ?)', 'agents', 'folder', null, null);
    await newDbInstance.run('INSERT INTO file_system_items (id, name, type, parentId, content) VALUES (8, ?, ?, ?, ?)', 'photo1.jpg', 'file', 7, 'Mock JPEG content for photo1.');
    await newDbInstance.run('INSERT INTO file_system_items (id, name, type, parentId, content) VALUES (9, ?, ?, ?, ?)', 'photo2.png', 'file', 7, 'Mock PNG content for photo2.');
    await newDbInstance.run('INSERT INTO file_system_items (id, name, type, parentId, content) VALUES (10, ?, ?, ?, ?)', 'threads', 'folder', null, null);
  }

  db = newDbInstance;
  return db;
}

/**
 * Gets the singleton database instance.
 * Initializes the database if it hasn't been already.
 */
export async function getDb(): Promise<Database> {
  return initializeDb();
}
