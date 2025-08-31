
// This file should only be imported by server-side code (e.g., server actions)
import sqlite3 from 'sqlite3';
import { open, type Database } from 'sqlite';
import path from 'path';
import { normalizeTerm } from './utils';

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
  
  // EVERYTHING IS COMMENTED OUT TO PREVENT CRASHES.
  // WE WILL RE-ENABLE THIS STEP-BY-STEP.

  const newDbInstance = await open({
    filename: DB_FILE,
    driver: sqlite3.Database
  });
  
  db = newDbInstance;
  return db;


  /*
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
      entryDate DATETIME NOT NULL,
      createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // Simple migration: Add entryDate column if it doesn't exist
  try {
    const columns = await newDbInstance.all(`PRAGMA table_info(journey_entries)`);
    const hasEntryDate = columns.some(col => col.name === 'entryDate');

    if (!hasEntryDate) {
      console.log("Migrating 'journey_entries' table: Adding 'entryDate' column.");
      // Add column allowing NULLs temporarily
      await newDbInstance.exec('ALTER TABLE journey_entries ADD COLUMN entryDate DATETIME;');
      // Backfill existing rows with the createdAt date, then set the column to NOT NULL
      await newDbInstance.run('UPDATE journey_entries SET entryDate = createdAt WHERE entryDate IS NULL;');
      // This is tricky with sqlite, have to recreate table to add NOT NULL.
      // For simplicity, we'll just require it for new entries and allow old ones to be null
      // A better approach for production would be a more robust migration script.
      // We will now recreate the table to enforce the NOT NULL constraint.
       await newDbInstance.exec(`
        CREATE TABLE IF NOT EXISTS journey_entries_new (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          title TEXT NOT NULL,
          content TEXT NOT NULL,
          category TEXT NOT NULL CHECK(category IN ('Work', 'Health', 'Learning', 'Personal', 'Relationships', 'Finance')),
          mood TEXT NOT NULL CHECK(mood IN ('Happy', 'Content', 'Neutral', 'Challenged', 'Sad')),
          entryDate DATETIME NOT NULL,
          createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
        );
      `);
      await newDbInstance.exec(`
        INSERT INTO journey_entries_new (id, title, content, category, mood, entryDate, createdAt)
        SELECT id, title, content, category, mood, createdAt, createdAt FROM journey_entries;
      `);
      await newDbInstance.exec('DROP TABLE journey_entries;');
      await newDbInstance.exec('ALTER TABLE journey_entries_new RENAME TO journey_entries;');

    }
  } catch (e) {
      console.error("Could not perform migration check for journey_entries:", e);
  }
  
  
  // Seed journey_entries if empty
  const entryCountResult = await newDbInstance.get('SELECT COUNT(*) as count FROM journey_entries');
  if (entryCountResult && entryCountResult.count === 0) {
    const today = new Date().toISOString();
    await newDbInstance.run(
        `INSERT INTO journey_entries (title, content, category, mood, entryDate) VALUES (?, ?, ?, ?, ?)`,
        'My First Step',
        'Today, I decided to start this journey tracker. It feels like a positive first step towards being more mindful about my personal growth. I want to focus on learning new skills this month.',
        'Learning',
        'Happy',
        today
    );
     await newDbInstance.run(
        `INSERT INTO journey_entries (title, content, category, mood, entryDate) VALUES (?, ?, ?, ?, ?)`,
        'A Healthy Choice',
        'I went for a 30-minute walk today instead of watching TV. It was refreshing and cleared my head. Small choices like this make a big difference.',
        'Health',
        'Content',
        today
    );
  }

  // Create goals table - updated for multiple goals
  await newDbInstance.exec(`
    CREATE TABLE IF NOT EXISTS goals (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      category TEXT NOT NULL CHECK(category IN ('Work', 'Health', 'Learning', 'Personal', 'Relationships', 'Finance')),
      description TEXT NOT NULL,
      displayOrder INTEGER NOT NULL DEFAULT 0
    );
  `);

  // Simple migration: Add displayOrder column if it doesn't exist
  try {
    // PRAGMA table_info returns one row for each column in the table
    const columns = await newDbInstance.all(`PRAGMA table_info(goals)`);
    const hasDisplayOrder = columns.some(col => col.name === 'displayOrder');

    if (!hasDisplayOrder) {
      console.log("Migrating 'goals' table: Adding 'displayOrder' column.");
      await newDbInstance.exec('ALTER TABLE goals ADD COLUMN displayOrder INTEGER NOT NULL DEFAULT 0');
      // When migrating, we need to ensure existing goals get a display order.
      // We'll just order them by their ID for now.
      await newDbInstance.exec(`
        UPDATE goals 
        SET displayOrder = (SELECT COUNT(*) FROM goals g2 WHERE g2.category = goals.category AND g2.id <= goals.id) - 1
      `);
    }
  } catch (e) {
      // This might happen if the table doesn't exist yet, which is fine.
      console.error("Could not perform migration check:", e);
  }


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

  // Create link_en table
  await newDbInstance.exec(`
    CREATE TABLE IF NOT EXISTS link_en (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      src TEXT NOT NULL,
      target TEXT NOT NULL,
      degree_direction INTEGER NOT NULL,
      distance REAL NOT NULL,
      createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);
    
  // Seed link_en table if empty
  const linkCountResult = await newDbInstance.get('SELECT COUNT(*) as count FROM link_en');
  if (linkCountResult && linkCountResult.count === 0) {
      const terms = [
        'database', 'table', 'column', 'row', 'field', 'record', 'entry', 'index', 'key', 
        'primary key', 'foreign key', 'query', 'SQL', 'schema', 'view', 'trigger', 'procedure', 
        'function', 'normalization', 'denormalization', 'transaction', 'ACID', 'commit', 
        'rollback', 'join', 'select', 'insert', 'update', 'delete', 'data', 'information', 
        'metadata', 'cardinality', 'relationship', 'entity', 'attribute', 'constraint', 
        'null', 'unique', 'default', 'datatype', 'varchar', 'integer', 'boolean', 'date', 'blob'
      ];
      
      const relationships: { [key: string]: string[] } = {
          'database': ['table', 'schema', 'view', 'trigger', 'procedure', 'function', 'transaction', 'data'],
          'table': ['column', 'row', 'index', 'key', 'constraint'],
          'row': ['record', 'entry', 'field'],
          'column': ['field', 'attribute', 'datatype'],
          'key': ['primary key', 'foreign key', 'unique'],
          'query': ['select', 'insert', 'update', 'delete', 'join', 'SQL'],
          'SQL': ['query', 'DML', 'DDL', 'DCL'],
          'transaction': ['ACID', 'commit', 'rollback'],
          'entity': ['table', 'attribute', 'relationship'],
          'attribute': ['column', 'datatype'],
          'datatype': ['varchar', 'integer', 'boolean', 'date', 'blob'],
          'data': ['information', 'metadata'],
          'constraint': ['primary key', 'foreign key', 'unique', 'null', 'default', 'check']
      };

      const linksToInsert: { src: string; target: string; degree: number; distance: number }[] = [];

      // Create direct relationships
      for (const src of Object.keys(relationships)) {
          if (terms.includes(src)) {
              for (const target of relationships[src]) {
                  if (terms.includes(target)) {
                      linksToInsert.push({
                          src,
                          target,
                          degree: Math.floor(Math.random() * 360),
                          distance: Math.floor(Math.random() * 100) + 50
                      });
                  }
              }
          }
      }
      
      // Create some reverse relationships for reciprocity
      for (let i = 0; i < 20; i++) {
          const randomLink = linksToInsert[Math.floor(Math.random() * linksToInsert.length)];
          if (randomLink) {
             linksToInsert.push({
                src: randomLink.target,
                target: randomLink.src,
                degree: (randomLink.degree + 180) % 360,
                distance: randomLink.distance
             });
          }
      }

      // Create random links between any terms to ensure we have enough entries
      while(linksToInsert.length < 100) {
          const src = terms[Math.floor(Math.random() * terms.length)];
          const target = terms[Math.floor(Math.random() * terms.length)];
          if (src !== target) {
              const exists = linksToInsert.some(l => l.src === src && l.target === target);
              if (!exists) {
                  linksToInsert.push({
                      src,
                      target,
                      degree: Math.floor(Math.random() * 360),
                      distance: Math.floor(Math.random() * 200) + 20
                  });
              }
          }
      }

      for (const link of linksToInsert) {
          await newDbInstance.run(
              'INSERT INTO link_en (src, target, degree_direction, distance) VALUES (?, ?, ?, ?)',
              normalizeTerm(link.src),
              normalizeTerm(link.target),
              link.degree,
              link.distance
          );
      }
  }
  
  // Create function_definitions table for storing tool signatures
  await newDbInstance.exec(`
    CREATE TABLE IF NOT EXISTS function_definitions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      description TEXT,
      parameters TEXT, -- Storing parameters as a JSON string
      className TEXT NOT NULL UNIQUE -- The fully qualified Java class name
    );
  `);
  
    const funcCountResult = await newDbInstance.get('SELECT COUNT(*) as count FROM function_definitions');
    if (funcCountResult && funcCountResult.count === 0) {
      // Seed for numeric addition
      await newDbInstance.run(
        `INSERT OR IGNORE INTO function_definitions (name, description, parameters, className) VALUES (?, ?, ?, ?)`,
        'num.add',
        'Adds two numbers.',
        JSON.stringify([
            { "name": "num1", "type": "number", "description": "The first number." },
            { "name": "num2", "type": "number", "description": "The second number." }
        ]),
        'num.Add'
      );
      // Seed for string concatenation
      await newDbInstance.run(
        `INSERT OR IGNORE INTO function_definitions (name, description, parameters, className) VALUES (?, ?, ?, ?)`,
        'str.concat',
        'Concatenates two strings.',
        JSON.stringify([
            { "name": "str1", "type": "string", "description": "The first string." },
            { "name": "str2", "type": "string", "description": "The second string." }
        ]),
        'str.Concat'
    );
  }


  db = newDbInstance;
  return db;
  */
}

/**
 * Gets the singleton database instance.
 * Initializes the database if it hasn't been already.
 */
export async function getDb(): Promise<Database> {
  return initializeDb();
}

    
