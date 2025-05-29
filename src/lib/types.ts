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

export interface Command {
  id: number;
  name: string;
  arguments_json: string; // JSON string array of arguments
  created_at: string; // ISO date string
}