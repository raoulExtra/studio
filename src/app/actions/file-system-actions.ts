
'use server';

import { getDb } from '@/lib/sqlite';
import type { FileSystemItem, FileSystemItemType } from '@/lib/types';

interface DbFileItem {
  id: number;
  name: string;
  type: FileSystemItemType;
  parentId: number | null;
  content?: string | null;
}

// Helper function to recursively build the tree
function buildTree(items: DbFileItem[], parentId: number | null): FileSystemItem[] {
  return items
    .filter((item) => item.parentId === parentId)
    .map((item) => {
      const children = item.type === 'folder' ? buildTree(items, item.id) : undefined;
      const mappedItem: FileSystemItem = {
        id: String(item.id), // Ensure id is string for FileSystemItem
        name: item.name,
        type: item.type,
        content: item.content || (item.type === 'file' ? '' : undefined), // Provide empty string for files if content is null
        children: children?.length ? children : undefined, // Only include children if they exist
      };
      return mappedItem;
    })
    .sort((a, b) => { // Enhanced sorting: folders first, then by name
      if (a.type === 'folder' && b.type !== 'folder') return -1;
      if (a.type !== 'folder' && b.type === 'folder') return 1;
      return a.name.localeCompare(b.name);
    });
}

export async function getFileSystemItems(): Promise<FileSystemItem[]> {
  try {
    const db = await getDb(); // This also initializes and seeds if necessary
    
    // Fetch all items. The buildTree function will handle nesting.
    const dbItems = await db.all<DbFileItem[]>('SELECT id, name, type, parentId, content FROM file_system_items');
    
    // Build the tree starting from top-level items (parentId is null)
    const tree = buildTree(dbItems, null);
    return tree;

  } catch (error) {
    console.error("Failed to fetch file system items from database:", error);
    // In case of an error, return an empty array.
    // Consider more sophisticated error handling for production.
    return []; 
  }
}
