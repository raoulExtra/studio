
'use server';

import { getDb } from '@/lib/sqlite';
import type { JourneyEntry, JourneyCategory, JourneyMood, Goal } from '@/lib/types';

/**
 * Adds a new journey entry to the database.
 * @returns The newly created journey entry.
 */
export async function addJourneyEntry(
    title: string, 
    content: string, 
    category: JourneyCategory, 
    mood: JourneyMood,
    entryDate: Date
): Promise<JourneyEntry> {
  const db = await getDb();
  const result = await db.run(
    'INSERT INTO journey_entries (title, content, category, mood, entryDate) VALUES (?, ?, ?, ?, ?)',
    title,
    content,
    category,
    mood,
    entryDate.toISOString() // Convert date to ISO string for DB
  );

  if (result.lastID === undefined) {
    throw new Error('Failed to insert journey entry, no ID returned.');
  }

  const newEntry = await db.get<JourneyEntry>(
      'SELECT * FROM journey_entries WHERE id = ?',
      result.lastID
  );

  if (!newEntry) {
      throw new Error('Failed to retrieve newly created journey entry.');
  }

  return newEntry;
}

/**
 * Updates an existing journey entry in the database.
 * @returns An object indicating success.
 */
export async function updateJourneyEntry(
    id: number,
    title: string, 
    content: string, 
    category: JourneyCategory, 
    mood: JourneyMood,
    entryDate: Date
): Promise<{ success: boolean }> {
  const db = await getDb();
  const result = await db.run(
    'UPDATE journey_entries SET title = ?, content = ?, category = ?, mood = ?, entryDate = ? WHERE id = ?',
    title,
    content,
    category,
    mood,
    entryDate.toISOString(), // Convert date to ISO string for DB
    id
  );
   if (result.changes === 0) {
      throw new Error(`Failed to update journey entry with id: ${id}. Entry not found.`);
  }
  return { success: result.changes > 0 };
}


/**
 * Retrieves all journey entries from the database, ordered by most recent first.
 * @returns A promise that resolves to an array of journey entries.
 */
export async function getJourneyEntries(): Promise<JourneyEntry[]> {
  const db = await getDb();
  const entries = await db.all<JourneyEntry[]>(`
    SELECT 
      id,
      title,
      content,
      category,
      mood,
      entryDate,
      createdAt
    FROM journey_entries
    ORDER BY entryDate DESC, createdAt DESC
  `);
  return entries;
}

/**
 * Deletes a journey entry from the database.
 * @param id The ID of the entry to delete.
 * @returns A promise resolving to an object indicating success.
 */
export async function deleteJourneyEntry(id: number): Promise<{ success: boolean }> {
  const db = await getDb();
  const result = await db.run('DELETE FROM journey_entries WHERE id = ?', id);
  if (result.changes === 0) {
      console.warn(`Attempted to delete non-existent journey entry with id: ${id}`);
  }
  return { success: result.changes > 0 };
}


/**
 * Retrieves all goals from the database, returned as a dictionary mapping category to a list of goals.
 * @returns A promise that resolves to a dictionary of goal lists.
 */
export async function getGoalsByCategory(): Promise<Record<JourneyCategory, Goal[]>> {
  const db = await getDb();
  const goals = await db.all<Goal[]>('SELECT id, category, description, displayOrder FROM goals ORDER BY category, displayOrder ASC');
  
  const goalsByCategory = {} as Record<JourneyCategory, Goal[]>;

  // Initialize with empty arrays for all categories
  const ALL_CATEGORIES: JourneyCategory[] = ['Work', 'Health', 'Learning', 'Personal', 'Relationships', 'Finance'];
  for (const category of ALL_CATEGORIES) {
      goalsByCategory[category] = [];
  }

  // Populate with goals from DB
  for (const goal of goals) {
    if (goalsByCategory[goal.category]) {
        goalsByCategory[goal.category].push(goal);
    }
  }
  return goalsByCategory;
}

/**
 * Adds a new goal to a specific category.
 * @param category The category to add the goal to.
 * @param description The description of the new goal.
 * @returns The newly created goal object.
 */
export async function addGoal(category: JourneyCategory, description: string): Promise<Goal> {
    const db = await getDb();
    
    // Find the max displayOrder for the given category to append the new goal at the end.
    const result = await db.get<{ maxOrder: number | null }>(
        'SELECT MAX(displayOrder) as maxOrder FROM goals WHERE category = ?',
        category
    );
    const newOrder = result?.maxOrder !== null ? result.maxOrder + 1 : 0;
    
    const insertResult = await db.run(
        'INSERT INTO goals (category, description, displayOrder) VALUES (?, ?, ?)',
        category,
        description,
        newOrder
    );

    if (insertResult.lastID === undefined) {
        throw new Error('Failed to insert new goal.');
    }

    return {
        id: insertResult.lastID,
        category,
        description,
        displayOrder: newOrder,
    };
}


/**
 * Updates a goal's description.
 * @param id The ID of the goal to update.
 * @param description The new description for the goal.
 * @returns A promise resolving to an object indicating success.
 */
export async function updateGoal(id: number, description: string): Promise<{ success: boolean }> {
  const db = await getDb();
  const result = await db.run(
    'UPDATE goals SET description = ? WHERE id = ?',
    description,
    id
  );
  if (result.changes === 0) {
      throw new Error(`Failed to update goal with id: ${id}. Goal not found.`);
  }
  return { success: result.changes > 0 };
}

/**
 * Deletes a goal from the database.
 * @param id The ID of the goal to delete.
 * @returns A promise resolving to an object indicating success.
 */
export async function deleteGoal(id: number): Promise<{ success: boolean }> {
    const db = await getDb();
    const result = await db.run('DELETE FROM goals WHERE id = ?', id);
    if (result.changes === 0) {
        throw new Error(`Failed to delete goal with id: ${id}. Goal not found.`);
    }
    return { success: result.changes > 0 };
}


/**
 * Updates the order of goals within a category.
 * @param category The category whose goals are being reordered.
 * @param orderedIds An array of goal IDs in their new desired order.
 * @returns A promise resolving to an object indicating success.
 */
export async function updateGoalOrder(category: JourneyCategory, orderedIds: number[]): Promise<{ success: true }> {
    const db = await getDb();
    
    try {
        await db.run('BEGIN TRANSACTION');
        
        for (let i = 0; i < orderedIds.length; i++) {
            const goalId = orderedIds[i];
            await db.run(
                'UPDATE goals SET displayOrder = ? WHERE id = ? AND category = ?',
                i,
                goalId,
                category
            );
        }
        
        await db.run('COMMIT');
        return { success: true };
    } catch (error) {
        await db.run('ROLLBACK');
        console.error('Failed to update goal order:', error);
        throw new Error('Failed to update goal order.');
    }
}
