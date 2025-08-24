
// This file should only be imported by server-side code (e.g., server actions)
import sqlite3 from 'sqlite3';
import { open, type Database } from 'sqlite';
import path from 'path';

// Path to the SQLite database file
const DB_FILE = path.join(process.cwd(), 'journey.sqlite');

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
    driver: sqlite3.Database
  });

  await newDbInstance.run('PRAGMA journal_mode = WAL;');

  // Create journey_entries table
  await newDbInstance.exec(`
    CREATE TABLE IF NOT EXISTS journey_entries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      content TEXT NOT NULL,
      category TEXT NOT NULL CHECK(category IN ('Work', 'Health', 'Learning', 'Personal', 'Relationships', 'Finance')),
      mood TEXT NOT NULL CHECK(mood IN ('Happy', 'Content', 'Neutral', 'Challenged', 'Sad')),
      createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);
  
  // Seed journey_entries if empty
  const entryCountResult = await newDbInstance.get('SELECT COUNT(*) as count FROM journey_entries');
  if (entryCountResult && entryCountResult.count === 0) {
    await newDbInstance.run(
        `INSERT INTO journey_entries (title, content, category, mood) VALUES (?, ?, ?, ?)`,
        'My First Step',
        'Today, I decided to start this journey tracker. It feels like a positive first step towards being more mindful about my personal growth. I want to focus on learning new skills this month.',
        'Learning',
        'Happy'
    );
     await newDbInstance.run(
        `INSERT INTO journey_entries (title, content, category, mood) VALUES (?, ?, ?, ?)`,
        'A Healthy Choice',
        'I went for a 30-minute walk today instead of watching TV. It was refreshing and cleared my head. Small choices like this make a big difference.',
        'Health',
        'Content'
    );
  }

  // Create goals table - updated for multiple goals
  await newDbInstance.exec(`
    CREATE TABLE IF NOT EXISTS goals (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      category TEXT NOT NULL CHECK(category IN ('Work', 'Health', 'Learning', 'Personal', 'Relationships', 'Finance')),
      description TEXT NOT NULL,
      displayOrder INTEGER NOT NULL
    );
  `);

  // Drop old unique index if it exists
  await newDbInstance.exec(`DROP INDEX IF EXISTS idx_goals_category;`);
  // Create index on category for faster lookups
  await newDbInstance.exec(`CREATE INDEX IF NOT EXISTS idx_goals_category_order ON goals (category, displayOrder);`);

  // Seed goals if empty
  const goalCountResult = await newDbInstance.get('SELECT COUNT(*) as count FROM goals');
  if (goalCountResult && goalCountResult.count === 0) {
      const defaultGoals = [
          { category: 'Work', description: 'Improve communication skills in team meetings.', displayOrder: 0 },
          { category: 'Health', description: 'Exercise 3 times a week.', displayOrder: 0 },
          { category: 'Health', description: 'Drink 8 glasses of water daily.', displayOrder: 1 },
          { category: 'Learning', description: 'Dedicate 30 minutes each day to reading.', displayOrder: 0 },
          { category: 'Personal', description: 'Practice mindfulness for 10 minutes every morning.', displayOrder: 0 },
          { category: 'Relationships', description: 'Schedule quality time with a loved one each week.', displayOrder: 0 },
          { category: 'Finance', description: 'Create and stick to a monthly budget.', displayOrder: 0 }
      ];
      for (const goal of defaultGoals) {
          await newDbInstance.run('INSERT INTO goals (category, description, displayOrder) VALUES (?, ?, ?)', goal.category, goal.description, goal.displayOrder);
      }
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
