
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

export async function getFileSystemItems(targetPathString?: string): Promise<FileSystemItem[]> {
  try {
    const db = await getDb();
    const dbItems = await db.all<DbFileItem[]>('SELECT id, name, type, parentId, content FROM file_system_items');

    let startNodeId: number | null = null;
    let pathResolved = true;

    if (targetPathString && targetPathString !== '/' && targetPathString.trim() !== '') {
      const segments = targetPathString.replace(/^\/+|\/+$/g, '').split('/'); // Normalize path and split
      let currentParentId: number | null = null;
      let pathFound = true;

      for (const segment of segments) {
        const foundItem = dbItems.find(
          (item) => item.name === segment && item.parentId === currentParentId && item.type === 'folder'
        );
        if (foundItem) {
          currentParentId = foundItem.id;
        } else {
          pathFound = false;
          break;
        }
      }
      if (pathFound) {
        startNodeId = currentParentId;
      } else {
        // Path not fully resolved or invalid
        pathResolved = false;
      }
    } else {
      // Root directory or empty path means list from root
      startNodeId = null;
    }
    
    if (!pathResolved) {
        // If path was specified but not resolved, return empty array.
        // This indicates "directory not found" to the caller.
        return [];
    }

    const tree = buildTree(dbItems, startNodeId);
    return tree;

  } catch (error) {
    console.error("Failed to fetch file system items from database:", error);
    return []; 
  }
}
