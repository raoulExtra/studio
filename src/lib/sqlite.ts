
// This file should only be imported by server-side code (e.g., server actions)
import sqlite3 from 'sqlite3';
import { open, type Database } from 'sqlite';
import path from 'path';
import type { ArgumentDefinition } from '@/lib/types'; // Added for type safety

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

  await newDbInstance.exec(`
    CREATE TABLE IF NOT EXISTS commands (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      command_definition_id INTEGER NOT NULL,
      argument_values_json TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (command_definition_id) REFERENCES command_definitions(id) ON DELETE CASCADE
    );
  `);

  // Seed file_system_items if empty
  const fsCountResult = await newDbInstance.get('SELECT COUNT(*) as count FROM file_system_items');
  if (fsCountResult && fsCountResult.count === 0) {
    await newDbInstance.run('INSERT INTO file_system_items (id, name, type, parentId, content) VALUES (1, ?, ?, ?, ?)', 'snippets', 'folder', null, null);
    await newDbInstance.run('INSERT INTO file_system_items (id, name, type, parentId, content) VALUES (2, ?, ?, ?, ?)', 'script.js', 'file', 1, "console.log('Hello from script.js');");
    await newDbInstance.run('INSERT INTO file_system_items (id, name, type, parentId, content) VALUES (3, ?, ?, ?, ?)', 'styles.css', 'file', 1, "body { color: blue; }");
    await newDbInstance.run('INSERT INTO file_system_items (id, name, type, parentId, content) VALUES (4, ?, ?, ?, ?)', 'commands_docs', 'folder', 1, null);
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
    let result = await newDbInstance.run('INSERT INTO command_definitions (name, description) VALUES (?, ?)', 'run_script', 'Executes a specified script file.');
    const runScriptId = result.lastID;
    if (runScriptId) {
      await newDbInstance.run('INSERT INTO argument_definitions (command_definition_id, arg_name, arg_description, is_mandatory, example_value, data_type) VALUES (?, ?, ?, ?, ?, ?)', runScriptId, 'script_path', 'Path to the script file.', 1, '/path/to/your/script.js', 'string');
      await newDbInstance.run('INSERT INTO argument_definitions (command_definition_id, arg_name, arg_description, is_mandatory, example_value, data_type) VALUES (?, ?, ?, ?, ?, ?)', runScriptId, 'debug_mode', 'Enable debug logging.', 0, 'true', 'boolean');
    }

    result = await newDbInstance.run('INSERT INTO command_definitions (name, description) VALUES (?, ?)', 'list_files', 'Lists files in a directory.');
    const listFilesId = result.lastID;
    if (listFilesId) {
      await newDbInstance.run('INSERT INTO argument_definitions (command_definition_id, arg_name, arg_description, is_mandatory, example_value, data_type) VALUES (?, ?, ?, ?, ?, ?)', listFilesId, 'directory_path', 'Path to the directory.', 0, '/', 'string');
      await newDbInstance.run('INSERT INTO argument_definitions (command_definition_id, arg_name, arg_description, is_mandatory, example_value, data_type) VALUES (?, ?, ?, ?, ?, ?)', listFilesId, 'recursive', 'List files recursively (not yet implemented).', 0, 'false', 'boolean');
    }

    result = await newDbInstance.run('INSERT INTO command_definitions (name, description) VALUES (?, ?)', 'md', 'Creates a new directory.');
    const mdId = result.lastID;
    if (mdId) {
        await newDbInstance.run('INSERT INTO argument_definitions (command_definition_id, arg_name, arg_description, is_mandatory, example_value, data_type) VALUES (?, ?, ?, ?, ?, ?)', mdId, 'path', 'The full path of the new directory (e.g., /new_folder or /parent/new_folder).', 1, '/new_folder', 'string');
    }

    result = await newDbInstance.run('INSERT INTO command_definitions (name, description) VALUES (?, ?)', 'rd', 'Removes an empty directory.');
    const rdId = result.lastID;
    if (rdId) {
        await newDbInstance.run('INSERT INTO argument_definitions (command_definition_id, arg_name, arg_description, is_mandatory, example_value, data_type) VALUES (?, ?, ?, ?, ?, ?)', rdId, 'path', 'The full path of the directory to remove (e.g., /empty_folder).', 1, '/empty_folder', 'string');
    }
  }
  
  const loggedCmdCountResult = await newDbInstance.get('SELECT COUNT(*) as count FROM commands');
  if (loggedCmdCountResult && loggedCmdCountResult.count === 0) {
    const runScriptDef = await newDbInstance.get< { id: number } >("SELECT id FROM command_definitions WHERE name = 'run_script'");
    if (runScriptDef) {
        await newDbInstance.run('INSERT INTO commands (command_definition_id, argument_values_json) VALUES (?, ?)', runScriptDef.id, JSON.stringify({ script_path: "/scripts/main.js", debug_mode: true }));
    }
    const listFilesDef = await newDbInstance.get< { id: number } >("SELECT id FROM command_definitions WHERE name = 'list_files'");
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

/**
 * Creates a new command definition along with its arguments in a transaction.
 */
export async function createFullCommandDefinitionInDb(
  commandName: string,
  commandDescription: string,
  args: Array<Omit<ArgumentDefinition, 'id' | 'commandDefinitionId'>>
): Promise<{ commandId: number }> {
  const db = await getDb();
  try {
    await db.run('BEGIN TRANSACTION;');
    const cmdResult = await db.run(
      'INSERT INTO command_definitions (name, description) VALUES (?, ?)',
      commandName,
      commandDescription
    );
    const commandId = cmdResult.lastID;
    if (!commandId) {
      throw new Error('Failed to create command definition.');
    }

    for (const arg of args) {
      await db.run(
        'INSERT INTO argument_definitions (command_definition_id, arg_name, arg_description, is_mandatory, example_value, data_type) VALUES (?, ?, ?, ?, ?, ?)',
        commandId,
        arg.argName,
        arg.argDescription,
        arg.isMandatory,
        arg.example_value,
        arg.dataType
      );
    }
    await db.run('COMMIT;');
    return { commandId };
  } catch (error) {
    await db.run('ROLLBACK;');
    console.error('Failed to create full command definition:', error);
    // Check for unique constraint violation for command name
    if (error instanceof Error && error.message.includes('UNIQUE constraint failed: command_definitions.name')) {
      throw new Error(`Command name "${commandName}" already exists.`);
    }
    throw error; // Re-throw to be handled by the caller
  }
}

/**
 * Updates an existing command definition and its arguments in a transaction.
 */
export async function updateFullCommandDefinitionInDb(
  commandId: number,
  commandName: string,
  commandDescription: string,
  args: Array<Omit<ArgumentDefinition, 'id' | 'commandDefinitionId'>>
): Promise<{ success: boolean }> {
  const db = await getDb();
  try {
    await db.run('BEGIN TRANSACTION;');

    // Update command definition
    const updateCmdResult = await db.run(
      'UPDATE command_definitions SET name = ?, description = ? WHERE id = ?',
      commandName,
      commandDescription,
      commandId
    );

    if (updateCmdResult.changes === 0) {
      throw new Error(`Command definition with ID ${commandId} not found.`);
    }

    // Delete old arguments
    await db.run('DELETE FROM argument_definitions WHERE command_definition_id = ?', commandId);

    // Insert new arguments
    for (const arg of args) {
      await db.run(
        'INSERT INTO argument_definitions (command_definition_id, arg_name, arg_description, is_mandatory, example_value, data_type) VALUES (?, ?, ?, ?, ?, ?)',
        commandId,
        arg.argName,
        arg.argDescription,
        arg.isMandatory,
        arg.example_value,
        arg.dataType
      );
    }

    await db.run('COMMIT;');
    return { success: true };
  } catch (error) {
    await db.run('ROLLBACK;');
    console.error('Failed to update full command definition:', error);
     if (error instanceof Error && error.message.includes('UNIQUE constraint failed: command_definitions.name')) {
      throw new Error(`Command name "${commandName}" already exists or conflicts with another command.`);
    }
    throw error;
  }
}
