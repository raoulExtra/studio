
'use server';

import { FileItem as DbFileItem, Snippet as DbSnippet, sequelize } from "@/lib/database";
import type { FileSystemItem, FileSystemItemType } from "@/lib/types";

// Helper function to recursively build the tree
function buildTree(items: DbFileItem[], parentId: number | null): FileSystemItem[] {
  return items
    .filter((item) => item.parentId === parentId)
    .map((item) => {
      const children = item.type === 'folder' ? buildTree(items, item.id as number) : undefined;
      // Ensure 'id' is converted to string as expected by FileSystemItem type
      const mappedItem: FileSystemItem = {
        id: String(item.id),
        name: item.name,
        type: item.type as FileSystemItemType,
        content: item.associatedSnippet?.content || (item.type === 'file' ? '' : undefined),
        children: children?.length ? children : undefined, // Only include children if they exist
      };
      return mappedItem;
    });
}

export async function getFileSystemItems(): Promise<FileSystemItem[]> {
  try {
    // Ensure database is synchronized before querying, especially if it's being created on the fly.
    // In a production setup, migrations would handle schema, and sync might not be needed here.
    await sequelize.sync(); 
    
    const dbItems = await DbFileItem.findAll({
      include: [{
        model: DbSnippet,
        as: 'associatedSnippet',
        attributes: ['content'], // Only fetch content
      }],
      order: [['name', 'ASC']], // Optional: order items by name
    });

    // Convert raw Sequelize model instances to plain objects
    const plainItems = dbItems.map(item => item.get({ plain: true })) as (DbFileItem & { associatedSnippet?: DbSnippet })[];
    
    // Filter for top-level items (parentId is null) and build the tree from there.
    // The `buildTree` function will handle nesting.
    // The root of our display is the 'Coordinator' folder, which should be the only one with parentId null.
    const coordinatorFolder = plainItems.find(item => item.name === 'Coordinator' && item.parentId === null);

    if (coordinatorFolder) {
        // If Coordinator folder exists, build its children
        return buildTree(plainItems, coordinatorFolder.id as number);
    }
    
    // Fallback or if 'Coordinator' is not the absolute root and we want all top-level items
    return buildTree(plainItems, null);

  } catch (error) {
    console.error("Failed to fetch file system items:", error);
    return []; // Return empty array on error
  }
}
