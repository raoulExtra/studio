
export interface Snippet {
  id: string;
  title: string;
  code: string;
  prompt?: string;
  language?: string; // e.g., 'javascript', 'python', etc.
  createdAt: string; // ISO date string
  updatedAt: string; // ISO date string
  tags?: string[]; // For enhanced search/categorization
}

export type FileSystemItemType = "file" | "folder";

export interface FileSystemItem {
  id: string;
  name: string;
  type: FileSystemItemType;
  children?: FileSystemItem[];
  content?: string; // For files, primarily
}

// Represents the definition of an argument for a command
export interface ArgumentDefinition {
  id: number;
  commandDefinitionId: number;
  argName: string; // The key used for this argument (e.g., "filePath", "shouldOverwrite")
  argDescription?: string; // User-friendly description
  isMandatory: boolean;
  exampleValue?: string; // Example of what a value might look like
  dataType: 'string' | 'number' | 'boolean' | 'json'; // Type of the argument
}

// Represents the definition of a command
export interface CommandDefinition {
  id: number;
  name: string; // Unique name for the command (e.g., "run_script", "delete_file")
  description?: string; // User-friendly description of what the command does
  // arguments can be fetched separately or joined if needed
}

// Represents an executed/logged command instance
export interface LoggedCommand {
  id: number;
  commandDefinitionId: number; // Foreign key to CommandDefinition
  commandName: string; // Denormalized name from CommandDefinition for easier display
  commandDescription?: string; // Denormalized description from CommandDefinition
  argumentValues: Record<string, any>; // The actual values provided for arguments, stored as JSON string in DB
  createdAt: string; // ISO date string of when the command was logged
}
