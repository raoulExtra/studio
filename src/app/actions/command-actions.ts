
'use server';

import { getDb, createFullCommandDefinitionInDb, updateFullCommandDefinitionInDb } from '@/lib/sqlite';
import type { LoggedCommand, CommandDefinition, ArgumentDefinition } from '@/lib/types';

/**
 * Adds a new command execution to the log.
 * @param commandName The name of the command definition.
 * @param argumentValues An object containing argument names and their values.
 * @returns The ID of the newly inserted command log entry.
 */
export async function addCommand(commandName: string, argumentValues: Record<string, any>): Promise<{ id: number }> {
  const db = await getDb();

  const commandDef = await db.get<CommandDefinition>('SELECT id FROM command_definitions WHERE name = ?', commandName);

  if (!commandDef) {
    throw new Error(`Command definition for "${commandName}" not found.`);
  }

  const result = await db.run(
    'INSERT INTO commands (command_definition_id, argument_values_json) VALUES (?, ?)',
    commandDef.id,
    JSON.stringify(argumentValues)
  );

  if (result.lastID === undefined) {
    throw new Error('Failed to insert command log, no ID returned.');
  }
  return { id: result.lastID };
}

/**
 * Retrieves all logged commands from the database.
 * @returns A promise that resolves to an array of logged commands.
 */
export async function getCommands(): Promise<LoggedCommand[]> {
  const db = await getDb();
  const rows = await db.all<any[]>(`
    SELECT 
      c.id, 
      c.command_definition_id, 
      cd.name as commandName,
      cd.description as commandDescription,
      c.argument_values_json, 
      c.created_at 
    FROM commands c
    JOIN command_definitions cd ON c.command_definition_id = cd.id
    ORDER BY c.created_at DESC
  `);

  return rows.map(row => ({
    id: row.id,
    commandDefinitionId: row.command_definition_id,
    commandName: row.commandName,
    commandDescription: row.commandDescription,
    argumentValues: row.argument_values_json ? JSON.parse(row.argument_values_json) : {},
    createdAt: row.created_at,
  }));
}

/**
 * Retrieves all command definitions from the database.
 * @returns A promise that resolves to an array of command definitions.
 */
export async function getCommandDefinitions(): Promise<CommandDefinition[]> {
  const db = await getDb();
  const definitions = await db.all<CommandDefinition[]>(
    'SELECT id, name, description FROM command_definitions ORDER BY name ASC'
  );
  return definitions;
}

/**
 * Retrieves argument definitions for a specific command.
 * @param commandDefinitionId The ID of the command definition.
 * @returns A promise that resolves to an array of argument definitions.
 */
export async function getArgumentDefinitions(commandDefinitionId: number): Promise<ArgumentDefinition[]> {
    const db = await getDb();
    const args = await db.all<ArgumentDefinition[]>(
        'SELECT id, command_definition_id as commandDefinitionId, arg_name as argName, arg_description as argDescription, is_mandatory as isMandatory, example_value as exampleValue, data_type as dataType FROM argument_definitions WHERE command_definition_id = ? ORDER BY id ASC',
        commandDefinitionId
    );
    return args;
}

/**
 * Creates a new command definition along with its arguments.
 * @param commandName The name for the new command.
 * @param commandDescription The description for the new command.
 * @param args An array of argument definitions for this command.
 * @returns The ID of the newly created command definition.
 */
export async function createFullCommandDefinition(
  commandName: string,
  commandDescription: string,
  args: Array<Omit<ArgumentDefinition, 'id' | 'commandDefinitionId'>>
): Promise<{ commandId: number }> {
  return createFullCommandDefinitionInDb(commandName, commandDescription, args);
}

/**
 * Updates an existing command definition along with its arguments.
 * @param commandId The ID of the command definition to update.
 * @param commandName The new name for the command.
 * @param commandDescription The new description for the command.
 * @param args An array of new argument definitions for this command.
 * @returns A promise resolving to an object indicating success.
 */
export async function updateFullCommandDefinition(
  commandId: number,
  commandName: string,
  commandDescription: string,
  args: Array<Omit<ArgumentDefinition, 'id' | 'commandDefinitionId'>>
): Promise<{ success: boolean }> {
    return updateFullCommandDefinitionInDb(commandId, commandName, commandDescription, args);
}
