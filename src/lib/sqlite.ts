
// This file should only be imported by server-side code (e.g., server actions)
import sqlite3 from 'sqlite3';
import { open, type Database } from 'sqlite';
import path from 'path';

// Path to the SQLite database file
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
    driver: sqlite3.Database
  });

  await newDbInstance.run('PRAGMA journal_mode = WAL;');
  await newDbInstance.run('PRAGMA foreign_keys = ON;'); // Enable foreign key constraints

  // Create file_system_items table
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

  // Create command_definitions table
  await newDbInstance.exec(`
    CREATE TABLE IF NOT EXISTS command_definitions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      description TEXT
    );
  `);

  // Create argument_definitions table
  await newDbInstance.exec(`
    CREATE TABLE IF NOT EXISTS argument_definitions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      command_definition_id INTEGER NOT NULL,
      arg_name TEXT NOT NULL,
      arg_description TEXT,
      is_mandatory BOOLEAN NOT NULL DEFAULT 0,
      example_value TEXT,
      data_type TEXT NOT NULL DEFAULT 'string' CHECK(data_type IN ('string', 'number', 'boolean', 'json')),
      FOREIGN KEY (command_definition_id) REFERENCES command_definitions(id) ON DELETE CASCADE,
      UNIQUE (command_definition_id, arg_name)
    );
  `);

  // Modify/Create commands (log) table
  // Drop old table if exists to apply new schema (simple for dev, consider migrations for prod)
  // We check if the columns we want to remove exist before trying to alter.
  // This is a bit complex for SQLite, simpler to recreate if schema is drastically different in dev.
  // For simplicity, we'll try to add new columns and assume old ones might be there or not.
  // A more robust approach would be full migration logic.

  await newDbInstance.exec(`
    CREATE TABLE IF NOT EXISTS commands_new (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      command_definition_id INTEGER NOT NULL,
      argument_values_json TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (command_definition_id) REFERENCES command_definitions(id) ON DELETE CASCADE
    );
  `);

  // Check if old 'commands' table exists and if it's different
  const oldCommandsTableInfo = await newDbInstance.all("PRAGMA table_info(commands);");
  const oldTableHasNameColumn = oldCommandsTableInfo.some(col => col.name === 'name');
  
  if (oldTableHasNameColumn) { // Indicates old schema likely exists
    const tempCommandsData = await newDbInstance.all("SELECT * FROM commands;");
    await newDbInstance.exec("DROP TABLE IF EXISTS commands;");
    await newDbInstance.exec("ALTER TABLE commands_new RENAME TO commands;");
    // Here you might attempt to migrate data from tempCommandsData if needed and possible.
    // For now, we'll just start fresh with the new schema.
  } else if (oldCommandsTableInfo.length === 0) { // 'commands' table doesn't exist at all
     await newDbInstance.exec("ALTER TABLE commands_new RENAME TO commands;");
  }
  // If 'commands' exists and already has the new schema, commands_new won't be renamed, that's fine.
  // We can drop commands_new if it still exists and wasn't used.
  const commandsNewStillExists = await newDbInstance.get("SELECT name FROM sqlite_master WHERE type='table' AND name='commands_new';");
  if (commandsNewStillExists) {
    const commandsInfo = await newDbInstance.all("PRAGMA table_info(commands);");
    const commandsHasDefId = commandsInfo.some(col => col.name === 'command_definition_id');
    if(commandsHasDefId) { // if 'commands' has new schema, 'commands_new' is redundant
        await newDbInstance.exec("DROP TABLE IF EXISTS commands_new;");
    } else { // if 'commands' has old schema, and 'commands_new' wasn't renamed (should not happen with above logic)
        // This case implies an issue or manual intervention. For safety, leave commands_new.
        // Or, more aggressively:
        // await newDbInstance.exec("DROP TABLE IF EXISTS commands;");
        // await newDbInstance.exec("ALTER TABLE commands_new RENAME TO commands;");
    }
  }


  // Seed file_system_items if empty
  const fsCountResult = await newDbInstance.get('SELECT COUNT(*) as count FROM file_system_items');
  if (fsCountResult && fsCountResult.count === 0) {
    await newDbInstance.run('INSERT INTO file_system_items (id, name, type, parentId, content) VALUES (1, ?, ?, ?, ?)', 'snippets', 'folder', null, null);
    await newDbInstance.run('INSERT INTO file_system_items (id, name, type, parentId, content) VALUES (2, ?, ?, ?, ?)', 'script.js', 'file', 1, "console.log('Hello from script.js');");
    await newDbInstance.run('INSERT INTO file_system_items (id, name, type, parentId, content) VALUES (3, ?, ?, ?, ?)', 'styles.css', 'file', 1, "body { color: blue; }");
    await newDbInstance.run('INSERT INTO file_system_items (id, name, type, parentId, content) VALUES (4, ?, ?, ?, ?)', 'commands_docs', 'folder', 1, null); // Renamed 'commands' folder to avoid conflict
    await newDbInstance.run('INSERT INTO file_system_items (id, name, type, parentId, content) VALUES (5, ?, ?, ?, ?)', 'report.docx', 'file', 4, 'This is a mock DOCX file content.');
    await newDbInstance.run('INSERT INTO file_system_items (id, name, type, parentId, content) VALUES (6, ?, ?, ?, ?)', 'data.xlsx', 'file', 4, 'This is a mock XLSX file content.');
    await newDbInstance.run('INSERT INTO file_system_items (id, name, type, parentId, content) VALUES (7, ?, ?, ?, ?)', 'agents', 'folder', null, null);
    await newDbInstance.run('INSERT INTO file_system_items (id, name, type, parentId, content) VALUES (8, ?, ?, ?, ?)', 'photo1.jpg', 'file', 7, 'Mock JPEG content for photo1.');
    await newDbInstance.run('INSERT INTO file_system_items (id, name, type, parentId, content) VALUES (9, ?, ?, ?, ?)', 'photo2.png', 'file', 7, 'Mock PNG content for photo2.');
    await newDbInstance.run('INSERT INTO file_system_items (id, name, type, parentId, content) VALUES (10, ?, ?, ?, ?)', 'threads', 'folder', null, null);
  }

  // Seed command_definitions and argument_definitions if empty
  const cmdDefCount = await newDbInstance.get('SELECT COUNT(*) as count FROM command_definitions');
  if (cmdDefCount && cmdDefCount.count === 0) {
    // Command 1: run_script
    let result = await newDbInstance.run('INSERT INTO command_definitions (name, description) VALUES (?, ?)', 'run_script', 'Executes a specified script file.');
    const runScriptId = result.lastID;
    if (runScriptId) {
      await newDbInstance.run('INSERT INTO argument_definitions (command_definition_id, arg_name, arg_description, is_mandatory, example_value, data_type) VALUES (?, ?, ?, ?, ?, ?)', runScriptId, 'script_path', 'Path to the script file.', 1, '/path/to/your/script.js', 'string');
      await newDbInstance.run('INSERT INTO argument_definitions (command_definition_id, arg_name, arg_description, is_mandatory, example_value, data_type) VALUES (?, ?, ?, ?, ?, ?)', runScriptId, 'debug_mode', 'Enable debug logging.', 0, 'true', 'boolean');
    }

    // Command 2: list_files
    result = await newDbInstance.run('INSERT INTO command_definitions (name, description) VALUES (?, ?)', 'list_files', 'Lists files in a directory.');
    const listFilesId = result.lastID;
    if (listFilesId) {
      await newDbInstance.run('INSERT INTO argument_definitions (command_definition_id, arg_name, arg_description, is_mandatory, example_value, data_type) VALUES (?, ?, ?, ?, ?, ?)', listFilesId, 'directory_path', 'Path to the directory.', 1, '/home/user/documents', 'string');
      await newDbInstance.run('INSERT INTO argument_definitions (command_definition_id, arg_name, arg_description, is_mandatory, example_value, data_type) VALUES (?, ?, ?, ?, ?, ?)', listFilesId, 'recursive', 'List files recursively.', 0, 'false', 'boolean');
    }
  }
  
  // Seed commands (log) table if empty (using new structure)
  const loggedCmdCountResult = await newDbInstance.get('SELECT COUNT(*) as count FROM commands');
  if (loggedCmdCountResult && loggedCmdCountResult.count === 0) {
    const runScriptDef = await newDbInstance.get("SELECT id FROM command_definitions WHERE name = 'run_script'");
    if (runScriptDef) {
        await newDbInstance.run('INSERT INTO commands (command_definition_id, argument_values_json) VALUES (?, ?)', runScriptDef.id, JSON.stringify({ script_path: "/scripts/main.js", debug_mode: true }));
    }
    const listFilesDef = await newDbInstance.get("SELECT id FROM command_definitions WHERE name = 'list_files'");
    if (listFilesDef) {
        await newDbInstance.run('INSERT INTO commands (command_definition_id, argument_values_json) VALUES (?, ?)', listFilesDef.id, JSON.stringify({ directory_path: "/shared", recursive: false }));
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
