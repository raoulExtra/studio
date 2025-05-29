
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


export async function createDirectory(fullPath: string): Promise<{ success: boolean, message: string, newDirectory?: FileSystemItem }> {
  const db = await getDb();
  const normalizedPath = fullPath.replace(/^\/+|\/+$/g, ''); // Remove leading/trailing slashes

  if (!normalizedPath) {
    return { success: false, message: "Path cannot be empty." };
  }

  const segments = normalizedPath.split('/');
  const newDirName = segments.pop();

  if (!newDirName) {
    return { success: false, message: "Invalid path format." };
  }

  let parentId: number | null = null;
  if (segments.length > 0) {
    // Find parent directory
    let currentParentId: number | null = null;
    for (const segment of segments) {
      const foundParent = await db.get<DbFileItem>(
        'SELECT id FROM file_system_items WHERE name = ? AND type = ? AND (parentId IS NULL OR parentId = ?)',
        segment,
        'folder',
        currentParentId 
      );
      if (foundParent) {
        currentParentId = foundParent.id;
      } else {
        return { success: false, message: `Parent path segment "${segment}" not found or is not a folder.` };
      }
    }
    parentId = currentParentId;
  }

  // Check if directory already exists at this level
  const existingDir = await db.get<DbFileItem>(
    'SELECT id FROM file_system_items WHERE name = ? AND type = ? AND parentId IS ?',
    newDirName,
    'folder',
    parentId
  );

  if (existingDir) {
    return { success: false, message: `Directory "${newDirName}" already exists in this location.` };
  }

  try {
    const result = await db.run(
      'INSERT INTO file_system_items (name, type, parentId) VALUES (?, ?, ?)',
      newDirName,
      'folder',
      parentId
    );

    if (result.lastID) {
      const newDirectoryItem: FileSystemItem = {
        id: String(result.lastID),
        name: newDirName,
        type: 'folder',
      };
      return { success: true, message: `Directory "${fullPath}" created successfully.`, newDirectory: newDirectoryItem };
    } else {
      return { success: false, message: "Failed to create directory in database." };
    }
  } catch (error) {
    console.error("Error creating directory:", error);
    const errorMessage = error instanceof Error ? error.message : "Unknown database error.";
    return { success: false, message: `Failed to create directory: ${errorMessage}` };
  }
}

export async function removeDirectory(fullPath: string): Promise<{ success: boolean, message: string }> {
  const db = await getDb();
  const normalizedPath = fullPath.replace(/^\/+|\/+$/g, ''); // Remove leading/trailing slashes

  if (!normalizedPath) {
    return { success: false, message: "Path cannot be empty." };
  }

  const segments = normalizedPath.split('/');
  const dirToRemoveName = segments.pop();

  if (!dirToRemoveName) {
    return { success: false, message: "Invalid path format for directory to remove." };
  }

  let parentId: number | null = null;
  if (segments.length > 0) {
    // Find parent directory to determine the ID of the directory to remove
    let currentParentId: number | null = null;
    for (const segment of segments) {
      const foundParent = await db.get<DbFileItem>(
        'SELECT id FROM file_system_items WHERE name = ? AND type = ? AND (parentId IS NULL OR parentId = ?)',
        segment,
        'folder',
        currentParentId
      );
      if (foundParent) {
        currentParentId = foundParent.id;
      } else {
        return { success: false, message: `Parent path segment "${segment}" not found when trying to locate directory for removal.` };
      }
    }
    parentId = currentParentId;
  }

  // Find the directory to remove
  const dirToRemove = await db.get<DbFileItem>(
    'SELECT id, name, type FROM file_system_items WHERE name = ? AND type = ? AND parentId IS ?',
    dirToRemoveName,
    'folder', // Initially query for type 'folder'
    parentId
  );

  if (!dirToRemove) {
     // If not found as a folder, check if it exists as a file to give a more specific error
    const itemExistsAsFile = await db.get<DbFileItem>(
        'SELECT id, name, type FROM file_system_items WHERE name = ? AND type = ? AND parentId IS ?',
        dirToRemoveName,
        'file',
        parentId
    );
    if (itemExistsAsFile) {
        return { success: false, message: `Item "${normalizedPath}" is a file, not a directory. Cannot remove with 'rd'.` };
    }
    return { success: false, message: `Directory "${normalizedPath}" not found.` };
  }
  
  // This check is now more robust because we first specifically look for a folder.
  // If dirToRemove is found, it's guaranteed to be a folder due to the query above.
  // However, keeping an explicit check in case the query was broader is not harmful.
  if (dirToRemove.type !== 'folder') {
      // This case should ideally be caught by the specific queries above.
      return { success: false, message: `Item "${normalizedPath}" is not a directory.` };
  }

  // Check if the directory is empty
  const childrenCount = await db.get<{ count: number }>(
    'SELECT COUNT(*) as count FROM file_system_items WHERE parentId = ?',
    dirToRemove.id
  );

  if (childrenCount && childrenCount.count > 0) {
    return { success: false, message: `Directory "${dirToRemove.name}" is not empty.` };
  }

  try {
    const result = await db.run('DELETE FROM file_system_items WHERE id = ?', dirToRemove.id);
    if (result.changes && result.changes > 0) {
      return { success: true, message: `Directory "${normalizedPath}" removed successfully.` };
    } else {
      // This case might happen if the ID was found but delete affected 0 rows, which is unusual.
      return { success: false, message: `Failed to remove directory "${normalizedPath}" from database. No rows affected.` };
    }
  } catch (error) {
    console.error("Error removing directory:", error);
    const errorMessage = error instanceof Error ? error.message : "Unknown database error during removal.";
    return { success: false, message: `Failed to remove directory: ${errorMessage}` };
  }
}

