
'use server';

import { getDb } from '@/lib/sqlite';
import type { Command } from '@/lib/types';

/**
 * Adds a new command to the database.
 * @param name The name of the command.
 * @param argumentsJson A JSON string representing an array of arguments.
 * @returns The ID of the newly inserted command.
 */
export async function addCommand(name: string, argumentsJson: string): Promise<{ id: number }> {
  const db = await getDb();
  const result = await db.run(
    'INSERT INTO commands (name, arguments_json) VALUES (?, ?)',
    name,
    argumentsJson
  );
  if (result.lastID === undefined) {
    throw new Error('Failed to insert command, no ID returned.');
  }
  return { id: result.lastID };
}

/**
 * Retrieves all commands from the database.
 * @returns A promise that resolves to an array of commands.
 */
export async function getCommands(): Promise<Command[]> {
  const db = await getDb();
  // Cast to Command[] is safe here as we control the table schema.
  const commands = await db.all<Command[]>('SELECT id, name, arguments_json, created_at FROM commands ORDER BY created_at DESC');
  return commands;
}
