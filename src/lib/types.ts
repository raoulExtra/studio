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
