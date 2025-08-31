
'use server';

import { getDb } from '@/lib/sqlite';
import { ToolDefinition, ToolParameter } from '@/lib/types';
import fs from 'fs/promises';
import path from 'path';

/**
 * Retrieves all tool definitions from the database.
 * @returns A promise that resolves to an array of tool definitions.
 */
export async function getToolDefinitions(): Promise<ToolDefinition[]> {
  const db = await getDb();
  const rows = await db.all<any[]>('SELECT id, name, description, parameters, className FROM function_definitions ORDER BY name');
  
  // The 'parameters' column stores a JSON string, so we need to parse it.
  return rows.map(row => ({
    ...row,
    parameters: JSON.parse(row.parameters || '[]'),
  }));
}

/**
 * Adds a new tool definition to the database and creates the corresponding Java file.
 * @param tool The tool definition, including the Java code.
 * @returns The newly created tool definition.
 */
export async function addToolDefinition(tool: Omit<ToolDefinition, 'id'> & { javaCode: string }): Promise<ToolDefinition> {
  const { name, description, parameters, className, javaCode } = tool;
  const db = await getDb();

  // Basic validation to prevent creating empty or invalid files.
  if (!className.match(/^[a-zA-Z0-9_]+\.[A-Z][a-zA-Z0-9_]*$/)) {
    throw new Error('Invalid className format. Must be "packageName.ClassName".');
  }

  // Save tool definition to the database
  const result = await db.run(
    'INSERT INTO function_definitions (name, description, parameters, className) VALUES (?, ?, ?, ?)',
    name,
    description,
    JSON.stringify(parameters),
    className
  );

  if (result.lastID === undefined) {
    throw new Error('Failed to insert tool definition into database.');
  }

  // Save the Java code to a file
  await saveJavaFile(className, javaCode);

  const newTool = await db.get<any>(
    'SELECT * FROM function_definitions WHERE id = ?',
    result.lastID
  );

  if (!newTool) {
    throw new Error('Failed to retrieve newly created tool.');
  }

  return { ...newTool, parameters: JSON.parse(newTool.parameters || '[]') };
}

/**
 * Updates an existing tool definition and its Java file.
 * @param tool The tool definition to update.
 * @returns An object indicating success.
 */
export async function updateToolDefinition(tool: ToolDefinition & { javaCode: string }): Promise<{ success: boolean }> {
  const { id, name, description, parameters, className, javaCode } = tool;
  const db = await getDb();

  await db.run(
    'UPDATE function_definitions SET name = ?, description = ?, parameters = ?, className = ? WHERE id = ?',
    name,
    description,
    JSON.stringify(parameters),
    className,
    id
  );

  await saveJavaFile(className, javaCode);

  return { success: true };
}


/**
 * Deletes a tool definition from the database and removes its Java file.
 * @param id The ID of the tool to delete.
 * @returns A promise resolving to an object indicating success.
 */
export async function deleteToolDefinition(id: number): Promise<{ success: boolean }> {
    const db = await getDb();
    
    const tool = await db.get<ToolDefinition>('SELECT className FROM function_definitions WHERE id = ?', id);
    if (!tool) {
        throw new Error(`Tool with ID ${id} not found.`);
    }

    // Delete from database
    const result = await db.run('DELETE FROM function_definitions WHERE id = ?', id);
    if (result.changes === 0) {
        throw new Error(`Failed to delete tool with id: ${id}.`);
    }

    // Delete the associated .java file
    try {
        const javaFilePath = path.join(process.cwd(), 'java', 'src', `${tool.className.replace(/\./g, '/')}.java`);
        await fs.unlink(javaFilePath);
    } catch(error: any) {
        // If the file doesn't exist, we don't need to throw an error, just log it.
        if (error.code !== 'ENOENT') {
            console.error(`Failed to delete Java file for ${tool.className}:`, error);
        }
    }

    return { success: true };
}


/**
 * Saves or overwrites a Java source file for a given tool.
 * @param className The fully qualified class name (e.g., 'text.Summarize').
 * @param javaCode The Java source code to write to the file.
 */
async function saveJavaFile(className: string, javaCode: string): Promise<void> {
  const [packageName, simpleClassName] = className.split('.');
  const dirPath = path.join(process.cwd(), 'java', 'src', packageName);
  const filePath = path.join(dirPath, `${simpleClassName}.java`);

  // Ensure the package directory exists
  await fs.mkdir(dirPath, { recursive: true });

  // Write the file
  await fs.writeFile(filePath, javaCode, 'utf-8');
}


/**
 * Retrieves the Java source code for a given class name.
 * @param className The fully qualified class name (e.g., 'num.Add').
 * @returns The Java source code as a string.
 */
export async function getJavaCode(className: string): Promise<{ code: string }> {
    if (!className || !className.includes('.')) {
        return { code: `// Invalid class name: ${className}` };
    }
    const filePath = path.join(process.cwd(), 'java', 'src', `${className.replace(/\./g, '/')}.java`);
    try {
        const code = await fs.readFile(filePath, 'utf-8');
        return { code };
    } catch (error) {
        console.error(`Could not read file for ${className}:`, error);
        return { code: `// Could not load source code for ${className}.\n// It may have been deleted or moved.` };
    }
}
